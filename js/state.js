// 全局状态：Firestore 推来的数据 + 界面状态。所有模块共用这一个对象。
import { todayStr } from "./utils.js";
import { MEMBERS } from "../config.js";

export const state = {
  user: null,
  today: todayStr(),
  places: [],
  foods: [],
  decisions: [],          // 最近 HISTORY_DAYS 天，两个人的
  selectedPlaceId: null,
  viewMode: "tabs",       // "tabs" | "map"，见 layout.js
  showInactive: false,
  collapsedShops: new Set(),   // 折叠起来的店（"placeId|店名"），见 collapse.js
  editingFoodId: null,
};

// 登录 / 登出 / 换账号时清空数据
export function resetState(user) {
  Object.assign(state, {
    user, places: [], foods: [], decisions: [],
    selectedPlaceId: null,
  });
}

export const myUid = () => state.user?.uid;
export const placeById = (id) => state.places.find((p) => p.id === id);
export const foodById = (id) => state.foods.find((f) => f.id === id);
// 一家店的点单链接（存在这家店每样食物上，保存时会保持一致；旧食物可能没有，取第一个非空的）
export const shopOrderUrl = (placeId, shop) =>
  state.foods.find((f) => f.placeId === placeId && f.shop === shop && f.orderUrl)?.orderUrl ?? "";

// config.js 里配了 UID 的人：{ name, idx }（idx 决定头像颜色）；没配就是 null
export function memberOf(uid) {
  const idx = MEMBERS.findIndex((m) => m.uid && m.uid === uid);
  return idx >= 0 ? { name: MEMBERS[idx].name, idx } : null;
}
// 对方：只有两个人，自己配上了就能推出对方是谁（对方今天还没选的时候也能显示名字）
export function otherMember() {
  if (!memberOf(myUid())) return null;
  const idx = MEMBERS.findIndex((m) => m.uid && m.uid !== myUid());
  return idx >= 0 ? { name: MEMBERS[idx].name, idx } : null;
}
export const whoLabel = (d) => memberOf(d.uid)?.name ?? (d.uid === myUid() ? "你" : (d.name || "TA"));
