// 把 state 画成 HTML：今天的选择、地点切换、食物列表。只读 state，不写数据库。
import { TIMEZONE, GREY_DAYS } from "../config.js";
import { state, myUid, placeById, whoLabel, memberOf, otherMember, shopOrderUrl } from "./state.js";
import { $, esc, shiftDate, daysBetween, fmtPrice, safeUrl } from "./utils.js";
import { icon } from "./icons.js";
import { isCollapsed } from "./collapse.js";

// 超过这么多天没吃（或者从没吃过）的，"多久没吃"标签用点缀色突出
const LONG_DAYS = 7;

// 页面里写死的图标占位：<div data-icon="bowl" data-size="34">
export function renderStaticIcons() {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    el.innerHTML = icon[el.dataset.icon](Number(el.dataset.size) || undefined);
  });
}

export function renderChips() {
  $("#place-chips").innerHTML = state.places.map((p) =>
    `<button class="seg-btn" data-id="${esc(p.id)}" aria-pressed="${p.id === state.selectedPlaceId}">${esc(p.name)}</button>`,
  ).join("");
}

// ───────────── 今天 ─────────────
const sub = (d) => [d.shopName, d.placeName, d.price != null ? fmtPrice(d.price) : ""].filter(Boolean).join(" · ");

function rateButtons(d) {
  return ["up", "down"].map((v) => `<button class="rate-btn" data-rate="${v}" data-doc="${esc(d.id)}"
      aria-pressed="${d.rating === v}" aria-label="${v === "up" ? "好吃" : "不好吃"}">${v === "up" ? icon.thumbUp() : icon.thumbDown()}</button>`).join("");
}

// 对方选的：👍/👎 回应一下，对方就知道你看到了
function reactButtons(d) {
  return ["up", "down"].map((v) => `<button class="rate-btn" data-react="${v}" data-doc="${esc(d.id)}"
      aria-pressed="${d.reaction === v}" aria-label="${v === "up" ? "可以" : "不太行"}">${v === "up" ? icon.thumbUp() : icon.thumbDown()}</button>`).join("");
}

// 自己选的：显示对方有没有回应
function reactionChip(d) {
  const who = esc(otherMember()?.name ?? "TA");
  if (d.reaction === "up") return `<span class="react-chip up">${icon.thumbUp(13)}${who} 觉得可以</span>`;
  if (d.reaction === "down") return `<span class="react-chip down">${icon.thumbDown(13)}${who} 觉得不太行</span>`;
  return `<span class="react-chip">${who} 还没回应</span>`;
}

// 头像上直接写名字（config.js 的 MEMBERS），颜色跟着人走，两个人手机上看到的一样
function avatar(m, fallback, fallbackIdx) {
  const idx = m ? m.idx : fallbackIdx;
  return `<div class="avatar${idx === 1 ? " second" : ""}">${esc(m ? m.name : fallback)}</div>`;
}

// 备注（不要葱、多加辣…）两个人都看得到，谁去买都知道
const pickText = (d, extra = "") => `<div class="today-text"><span class="today-title">${esc(d.foodName)}</span><span class="today-sub">${esc(sub(d))}</span>${
  d.note ? `<span class="pick-note">${esc(d.note)}</span>` : ""}${extra}</div>`;

function myBlock(picks) {
  const av = avatar(memberOf(myUid()), "你", 0);
  if (!picks.length) {
    return `<div class="person">${av}<div class="picks"><div class="pick-row">
      <div class="today-text"><span class="today-title empty">还没决定</span><span class="today-sub">从下面挑，可以选好几样</span></div>
    </div></div></div>`;
  }
  return `<div class="person">${av}<div class="picks">${picks.map((d) => `<div class="pick">
      <div class="pick-row">${pickText(d, reactionChip(d))}
        <button class="icon-btn" data-undo="${esc(d.id)}" aria-label="不吃 ${esc(d.foodName)} 了">${icon.close(18)}</button>
      </div>
      <div class="rate-row"><span class="label">吃得怎么样？</span>${rateButtons(d)}</div>
    </div>`).join("")}</div></div>`;
}

function otherBlock(uid, picks) {
  const av = avatar(uid ? memberOf(uid) : otherMember(), "TA", 1);
  if (!picks.length) {
    return `<div class="person">${av}<div class="picks"><div class="pick-row">
      <div class="today-text"><span class="today-title empty">还没决定</span></div>
      <span class="status-dot"></span>
    </div></div></div>`;
  }
  return `<div class="person">${av}<div class="picks">${picks.map((d) => `<div class="pick">
      <div class="pick-row">${pickText(d)}</div>
      <div class="rate-row"><span class="label">你觉得呢？</span>${reactButtons(d)}</div>
    </div>`).join("")}</div></div>`;
}

// 先选的在上面
const byTime = (a, b) => (a.decidedAt?.toMillis?.() ?? Infinity) - (b.decidedAt?.toMillis?.() ?? Infinity);

export function renderToday() {
  const el = $("#today");
  if (!state.user) { el.innerHTML = ""; return; }
  const todays = state.decisions.filter((d) => d.date === state.today).sort(byTime);
  const mine = todays.filter((d) => d.uid === myUid());
  const othersByUid = new Map();
  for (const d of todays) {
    if (d.uid === myUid()) continue;
    if (!othersByUid.has(d.uid)) othersByUid.set(d.uid, []);
    othersByUid.get(d.uid).push(d);
  }
  const yesterday = shiftDate(state.today, -1);
  const yUnrated = state.decisions.filter((d) => d.date === yesterday && d.uid === myUid() && d.rating == null).sort(byTime);

  const now = new Date();
  const md = now.toLocaleDateString("zh-CN", { timeZone: TIMEZONE, month: "long", day: "numeric" });
  const wd = now.toLocaleDateString("zh-CN", { timeZone: TIMEZONE, weekday: "short" });
  $("#today-date").textContent = `${md} · ${wd}`;

  let html = myBlock(mine);
  html += othersByUid.size
    ? [...othersByUid].map(([uid, picks]) => otherBlock(uid, picks)).join("")
    : otherBlock(null, []);
  html += yUnrated.map((d) => `<div class="rate-row yesterday">
      <span class="label">昨天的 <b>${esc(d.foodName)}</b> 好吃吗？</span>${rateButtons(d)}</div>`).join("");
  el.innerHTML = html;
}

// ───────────── 食物列表 ─────────────
// 每个食物最后一次被吃：{ date, who[], before }。before = 今天之前最后一次，用来排序——
// 这样今天选了某样，它不会立刻跳到列表底部（多选时手指下面的卡片突然换掉，容易点错）
function lastEatenByFood() {
  const m = new Map();
  for (const d of state.decisions) {
    if (d.date > state.today) continue;
    let cur = m.get(d.foodId);
    if (!cur) m.set(d.foodId, cur = { date: d.date, who: [], before: null });
    if (d.date > cur.date) { cur.date = d.date; cur.who = []; }
    if (d.date === cur.date && !cur.who.includes(whoLabel(d))) cur.who.push(whoLabel(d));
    if (d.date < state.today && (!cur.before || d.date > cur.before)) cur.before = d.date;
  }
  return m;
}

function lastLabel(l, ago) {
  if (!l) return "还没吃过";
  if (ago === 0) return `今天吃过 · ${l.who.join("、")}`;
  if (ago === 1) return `昨天吃过 · ${l.who.join("、")}`;
  return `${ago} 天没吃`;
}

export function renderFoods() {
  const box = $("#foods");
  const place = placeById(state.selectedPlaceId);
  if (!place) {
    $("#foods-title").textContent = "选一个地点";
    $("#foods-sub").hidden = true;
    $("#food-actions").hidden = true;
    box.innerHTML = `<p class="hint">${state.places.length
      ? "点地图上的地点，看看那里有什么吃的"
      : "还没有地点数据，先在 Firebase 控制台添加 places"}</p>`;
    return;
  }
  $("#foods-title").textContent = place.name;
  $("#foods-sub").hidden = false;
  $("#food-actions").hidden = false;
  const tgl = $("#btn-inactive");
  tgl.setAttribute("aria-pressed", String(state.showInactive));
  tgl.innerHTML = `${state.showInactive ? icon.eye() : icon.eyeOff()}已下架`;

  const last = lastEatenByFood();
  const mine = new Set(state.decisions.filter((d) => d.date === state.today && d.uid === myUid()).map((d) => d.foodId));
  const rows = state.foods
    .filter((f) => f.placeId === place.id && (state.showInactive || f.active !== false))
    .map((f) => {
      const l = last.get(f.id);
      return {
        f, l,
        ago: l ? daysBetween(l.date, state.today) : Infinity,
        sortAgo: l?.before ? daysBetween(l.before, state.today) : Infinity,
      };
    })
    // 店里面：上架的在前；最久没吃 / 没吃过的排前面，正对"总吃昨天那个"
    .sort((a, b) => (a.f.active === false) - (b.f.active === false)
      || (b.sortAgo - a.sortAgo)
      || a.f.name.localeCompare(b.f.name, "zh"));

  if (!rows.length) {
    box.innerHTML = `<p class="hint">这里还没有吃的，点右上角的 ＋ 加一个吧</p>`;
    return;
  }

  // 按店名分组。店的顺序看店里"最久没吃"的那样（只算上架的），全是下架的店放最后
  const groups = new Map();
  for (const r of rows) {
    const shop = (r.f.shop ?? "").trim() || "其他";
    if (!groups.has(shop)) groups.set(shop, []);
    groups.get(shop).push(r);
  }
  const groupAgo = (rs) => Math.max(-1, ...rs.filter((r) => r.f.active !== false).map((r) => r.sortAgo));
  const ordered = [...groups].sort(([sa, ra], [sb, rb]) => groupAgo(rb) - groupAgo(ra) || sa.localeCompare(sb, "zh"));

  box.innerHTML = ordered.map(([shop, rs]) => {
    const collapsed = isCollapsed(place.id, shop);
    // 收起来的店里有自己今天选的，标题上提示一下，免得忘了
    const picked = collapsed ? rs.filter((r) => mine.has(r.f.id)).length : 0;
    const url = safeUrl(shopOrderUrl(place.id, rs[0].f.shop));
    // 店自己的点单页面，开新页面（主屏幕 app 里会跳到浏览器）
    const order = url ? `<a class="shop-order" href="${esc(url)}" target="_blank" rel="noopener noreferrer"
        aria-label="打开 ${esc(shop)} 的点单页面">${icon.external()}<span class="lbl">点单</span></a>` : "";
    return `<section class="shop-group${collapsed ? " collapsed" : ""}" aria-label="${esc(shop)}">
    <div class="shop-head">
      <button class="shop-toggle" data-toggle-shop="${esc(shop)}" aria-expanded="${!collapsed}">
        <span class="chev">${icon.chevron()}</span>
        <span class="shop-name">${icon.shop(16)}<span>${esc(shop)}</span></span>
        <span class="shop-count">${rs.length} 样</span>
        ${picked ? `<span class="shop-picked">${icon.check(13)}<span class="sr-only">已选</span>${picked}</span>` : ""}
      </button>
      ${order}
      <button class="shop-add" data-add-shop="${esc(shop === "其他" ? "" : shop)}" aria-label="在 ${esc(shop)} 加食物">${icon.plus(18)}</button>
    </div>
    ${collapsed ? "" : rs.map((r) => foodCard(r, mine)).join("")}
  </section>`;
  }).join("");
}

// 一张食物卡片。店名已经在分组标题上，卡片里不再重复
function foodCard({ f, l, ago }, mine) {
  const inactive = f.active === false;
  const isMine = mine.has(f.id);
  const cls = [
    "food",
    !inactive && !isMine && ago >= 1 && ago <= GREY_DAYS ? "recent" : "",
    inactive ? "inactive" : "",
  ].join(" ");
  const tags = (f.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
  const extra = tags || f.note
    ? `<div class="food-extra">${tags}${f.note ? `<span class="food-note">${esc(f.note)}</span>` : ""}</div>` : "";
  // 已选的再点一下就取消（多选）
  const action = isMine ? `<button class="badge-ok" data-unpick="${esc(f.id)}" aria-pressed="true" aria-label="已选 ${esc(f.name)}，点一下取消">${icon.check()}已选</button>`
    : inactive ? `<span class="food-off">已下架</span>`
    : `<button class="btn-pick" data-pick="${esc(f.id)}">吃这个</button>`;
  return `<article class="${cls}">
    <div class="food-top">
      <div class="food-main">
        <div class="food-title"><span class="food-name">${esc(f.name)}</span>${f.price != null ? `<span class="food-price">${fmtPrice(f.price)}</span>` : ""}</div>
        ${extra}
      </div>
      <button class="icon-btn" data-edit="${esc(f.id)}" aria-label="编辑 ${esc(f.name)}">${icon.edit()}</button>
    </div>
    <div class="food-bottom">
      <span class="last-pill ${!l || ago >= LONG_DAYS ? "long" : ""}">${icon.clock()}${esc(lastLabel(l, ago))}</span>
      ${action}
    </div>
  </article>`;
}
