// 把 state 画成 HTML：地点按钮、今天的选择、食物列表、确认栏。只读 state，不写数据库。
import { TIMEZONE, GREY_DAYS } from "../config.js";
import { state, myUid, placeById, foodById, whoLabel } from "./state.js";
import { $, esc, shiftDate, daysBetween, fmtPrice, fullName } from "./utils.js";

export function renderChips() {
  $("#place-chips").innerHTML = state.places.map((p) =>
    `<button class="chip ${p.id === state.selectedPlaceId ? "active" : ""}" data-id="${esc(p.id)}">${esc(p.name)}</button>`,
  ).join("");
}

// ───────────── 今天 ─────────────
function decisionRow(label, d, isMe) {
  const pick = d
    ? `<span class="pick"><b>${esc(fullName(d.shopName, d.foodName))}</b> <small>@ ${esc(d.placeName)}${d.price != null ? " · " + fmtPrice(d.price) : ""}</small></span>`
    : `<span class="pick empty">还没决定…</span>`;
  const acts = isMe && d
    ? `<span class="acts">
         <button class="icon-btn ${d.rating === "up" ? "on" : ""}" data-rate="up" data-doc="${esc(d.id)}" aria-label="好吃">👍</button>
         <button class="icon-btn ${d.rating === "down" ? "on" : ""}" data-rate="down" data-doc="${esc(d.id)}" aria-label="不好吃">👎</button>
         <button class="icon-btn" data-undo="${esc(d.id)}" aria-label="撤销">↩️</button>
       </span>`
    : "";
  return `<div class="today-row"><span class="who">${esc(label)}</span>${pick}${acts}</div>`;
}

export function renderToday() {
  const el = $("#today");
  if (!state.user) { el.innerHTML = ""; return; }
  const todays = state.decisions.filter((d) => d.date === state.today);
  const mine = todays.find((d) => d.uid === myUid());
  const others = todays.filter((d) => d.uid !== myUid());
  const yesterday = shiftDate(state.today, -1);
  const yMine = state.decisions.find((d) => d.date === yesterday && d.uid === myUid());

  const label = new Date().toLocaleDateString("zh-CN", { timeZone: TIMEZONE, month: "long", day: "numeric", weekday: "short" });
  let html = `<h2>今天 · ${esc(label)}</h2>`;
  html += decisionRow("你", mine, true);
  html += others.length ? others.map((d) => decisionRow(d.name || "TA", d, false)).join("") : decisionRow("另一半", null, false);
  if (yMine && yMine.rating == null) {
    html += `<div class="rate-yesterday">昨天的 <b>${esc(fullName(yMine.shopName, yMine.foodName))}</b> 好吃吗？
      <button class="icon-btn" data-rate="up" data-doc="${esc(yMine.id)}">👍</button>
      <button class="icon-btn" data-rate="down" data-doc="${esc(yMine.id)}">👎</button></div>`;
  }
  el.innerHTML = html;
}

// ───────────── 食物列表 ─────────────
function lastEatenByFood() {
  const m = new Map();
  for (const d of state.decisions) {
    if (d.date > state.today) continue;
    const cur = m.get(d.foodId);
    if (!cur || d.date > cur.date) m.set(d.foodId, { date: d.date, who: [whoLabel(d)] });
    else if (d.date === cur.date && !cur.who.includes(whoLabel(d))) cur.who.push(whoLabel(d));
  }
  return m;
}

export function renderFoods() {
  const box = $("#foods");
  const place = placeById(state.selectedPlaceId);
  if (!place) {
    $("#foods-title").textContent = "选一个地点";
    $("#food-actions").hidden = true;
    box.innerHTML = `<p class="hint">${state.places.length
      ? "点地图上的地点 👆 看看那里有什么吃的"
      : "还没有地点数据，先在 Firebase 控制台添加 places"}</p>`;
    return;
  }
  $("#foods-title").textContent = place.name;
  $("#food-actions").hidden = false;

  const last = lastEatenByFood();
  const mine = state.decisions.find((d) => d.date === state.today && d.uid === myUid());
  const rows = state.foods
    .filter((f) => f.placeId === place.id && (state.showInactive || f.active !== false))
    .map((f) => {
      const l = last.get(f.id);
      return { f, l, ago: l ? daysBetween(l.date, state.today) : Infinity };
    })
    // 上架的在前；最久没吃 / 没吃过的排前面，正对"总吃昨天那个"
    .sort((a, b) => (a.f.active === false) - (b.f.active === false)
      || (b.ago - a.ago)
      || (a.f.shop ?? "").localeCompare(b.f.shop ?? "", "zh")
      || a.f.name.localeCompare(b.f.name, "zh"));

  if (!rows.length) {
    box.innerHTML = `<p class="hint">这里还没有吃的，点「＋ 添加」加一个吧</p>`;
    return;
  }

  box.innerHTML = rows.map(({ f, l, ago }) => {
    const inactive = f.active === false;
    const cls = [
      "food",
      !inactive && ago >= 1 && ago <= GREY_DAYS ? "recent" : "",
      inactive ? "inactive" : "",
      state.pendingFoodId === f.id ? "pending" : "",
      mine?.foodId === f.id ? "mine" : "",
    ].join(" ");
    const lastTxt = inactive ? "已下架（点 ✏️ 可恢复）"
      : !l ? "还没吃过"
      : ago === 0 ? `今天 · ${l.who.join("、")}`
      : `上次吃：${ago} 天前 · ${l.who.join("、")}`;
    const tags = (f.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
    return `<article class="${cls}" data-id="${esc(f.id)}">
      <div class="food-body">
        ${f.shop ? `<div class="food-shop">${esc(f.shop)}</div>` : ""}
        <div class="food-name">${esc(f.name)}</div>
        <div class="food-meta">${f.price != null ? `<span>${fmtPrice(f.price)}</span>` : ""}${tags}</div>
        ${f.note ? `<div class="food-note">${esc(f.note)}</div>` : ""}
        <div class="food-last">${esc(lastTxt)}</div>
      </div>
      <button class="icon-btn" data-edit="${esc(f.id)}" aria-label="编辑">✏️</button>
    </article>`;
  }).join("");
}

// ───────────── 确认栏 ─────────────
export function renderConfirm() {
  const f = foodById(state.pendingFoodId);
  if (!f || f.active === false) { state.pendingFoodId = null; $("#confirm-bar").hidden = true; return; }
  $("#confirm-text").innerHTML = `今晚吃 <b>${esc(fullName(f.shop, f.name))}</b>${f.price != null ? " · " + fmtPrice(f.price) : ""}？`;
  $("#confirm-bar").hidden = false;
}
