// 所有 Firestore 读写都在这里。字段要和 firestore.rules 里的 hasOnly / hasAll 对得上。
import {
  db, collection, doc, query, where, onSnapshot,
  setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch,
} from "./firebase.js";
import { HISTORY_DAYS } from "../config.js";
import { state, placeById } from "./state.js";
import { todayStr, shiftDate } from "./utils.js";

// ───────────── 实时监听 ─────────────
let unsubs = [];

// 监听 places / foods / 最近的 decisions，数据写进 state，
// 然后调用 onChange("places" | "foods" | "decisions") 让界面重画
export function startListeners(onChange, onError) {
  stopListeners();
  state.today = todayStr();
  const since = shiftDate(state.today, -HISTORY_DAYS);
  unsubs = [
    onSnapshot(collection(db, "places"), (snap) => {
      state.places = snap.docs.map((d) => {
        const data = d.data();
        // 坐标存在 geopoint 字段 `geo` 里，这里展开成 lat/lng 方便地图用
        return { id: d.id, ...data, lat: data.geo?.latitude, lng: data.geo?.longitude };
      })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      onChange("places");
    }, onError),

    onSnapshot(collection(db, "foods"), (snap) => {
      state.foods = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onChange("foods");
    }, onError),

    onSnapshot(query(collection(db, "decisions"), where("date", ">=", since)), (snap) => {
      state.decisions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onChange("decisions");
    }, onError),
  ];
}

export function stopListeners() { unsubs.forEach((u) => u()); unsubs = []; }

// ───────────── decisions ─────────────
// 文档 ID = 日期_uid_foodId：每人每天可以选好几样，每样一条（各自打分、各自撤销），碰不到对方的。
// 多选之前的旧记录 ID 是 日期_uid，照样能读、能打分、能删。
// note：选的时候的特殊要求（不要葱、多加辣…），可以是空字符串
export function saveDecision(food, note = "") {
  const u = state.user;
  const date = todayStr();
  return setDoc(doc(db, "decisions", `${date}_${u.uid}_${food.id}`), {
    date,
    uid: u.uid,
    name: (u.displayName || u.email.split("@")[0]).slice(0, 50),
    foodId: food.id,
    foodName: food.name,       // 快照：以后菜单改名/涨价，历史记录不受影响
    shopName: food.shop ?? "",
    placeId: food.placeId,
    placeName: placeById(food.placeId)?.name ?? "",
    price: food.price ?? null,
    note: String(note).slice(0, 100),
    rating: null,
    reaction: null,   // 对方的 👍/👎，表示"看到了"。取消选择会删掉整条，回应也就跟着没了
    decidedAt: serverTimestamp(),
  });
}

export const setRating = (decisionId, rating) =>
  updateDoc(doc(db, "decisions", decisionId), { rating });

// 给对方的选择回应 👍/👎（null = 收回）。规则只允许对方改这一个字段
export const setReaction = (decisionId, reaction) =>
  updateDoc(doc(db, "decisions", decisionId), { reaction });

export const deleteDecision = (decisionId) => deleteDoc(doc(db, "decisions", decisionId));

// ───────────── foods ─────────────
// fields: { placeId, shop, name, price, tags, note, active, orderUrl }；id 为空就是新建
// 点单链接是整家店共用的，但没有单独的"店"集合，链接存在每样食物上。
// 所以保存时把同一地点、同名店的其他食物也改成同一个链接（一个 batch，要么全成要么全不成），保证一家店只有一个链接
export function saveFood(id, fields) {
  const meta = { updatedAt: serverTimestamp(), updatedBy: state.user.uid };
  const ref = id ? doc(db, "foods", id) : doc(collection(db, "foods"));
  const batch = writeBatch(db);
  batch.set(ref, { ...fields, ...meta });
  for (const f of state.foods) {
    if (f.id !== ref.id && f.placeId === fields.placeId && f.shop === fields.shop && (f.orderUrl ?? "") !== fields.orderUrl) {
      batch.update(doc(db, "foods", f.id), { orderUrl: fields.orderUrl, ...meta });
    }
  }
  return batch.commit();
}
