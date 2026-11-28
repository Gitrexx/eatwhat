// 把 state 画成 HTML：今天的选择、地点切换、食物列表。只读 state，不写数据库。
import { TIMEZONE, GREY_DAYS } from "../config.js";
import { state, myUid, placeById, whoLabel } from "./state.js";
import { $, esc, shiftDate, daysBetween, fmtPrice } from "./utils.js";
import { icon } from "./icons.js";

// 超过这么多天没吃（或者从没吃过）的，"多久没吃"标签用红色突出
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

function myBlock(d) {
  if (!d) {
    return `<div class="person"><div class="today-row">
      <div class="avatar">你</div>
      <div class="today-text"><span class="today-title empty">还没决定</span><span class="today-sub">从下面挑一个</span></div>
    </div></div>`;
  }
  return `<div class="person">
    <div class="today-row">
      <div class="avatar">你</div>
      <div class="today-text"><span class="today-title">${esc(d.foodName)}</span><span class="today-sub">${esc(sub(d))}</span></div>
      <button class="btn-pill" data-undo="${esc(d.id)}" aria-label="撤销我的选择">${icon.undo()}重选</button>
    </div>
    <div class="rate-row"><span class="label">吃得怎么样？</span>${rateButtons(d)}</div>
  </div>`;
}

function otherBlock(d) {
  if (!d) {
    return `<div class="person"><div class="today-row">
      <div class="avatar ta">TA</div>
      <div class="today-text"><span class="today-title empty">还没决定</span><span class="today-sub">另一半</span></div>
      <span class="status-dot"></span>
    </div></div>`;
  }
  return `<div class="person"><div class="today-row">
    <div class="avatar ta">TA</div>
    <div class="today-text"><span class="today-title">${esc(d.foodName)}</span><span class="today-sub">${esc([d.name, sub(d)].filter(Boolean).join(" · "))}</span></div>
  </div></div>`;
}

export function renderToday() {
  const el = $("#today");
  if (!state.user) { el.innerHTML = ""; return; }
  const todays = state.decisions.filter((d) => d.date === state.today);
  const mine = todays.find((d) => d.uid === myUid());
  const others = todays.filter((d) => d.uid !== myUid());
  const yesterday = shiftDate(state.today, -1);
  const yMine = state.decisions.find((d) => d.date === yesterday && d.uid === myUid());

  const now = new Date();
  const md = now.toLocaleDateString("zh-CN", { timeZone: TIMEZONE, month: "long", day: "numeric" });
  const wd = now.toLocaleDateString("zh-CN", { timeZone: TIMEZONE, weekday: "short" });
  $("#today-date").textContent = `${md} · ${wd}`;

  let html = myBlock(mine);
  html += others.length ? others.map(otherBlock).join("") : otherBlock(null);
  if (yMine && yMine.rating == null) {
    html += `<div class="rate-row yesterday" style="padding-left: 0">
      <span class="label">昨天的 <b>${esc(yMine.foodName)}</b> 好吃吗？</span>${rateButtons(yMine)}</div>`;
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
    box.innerHTML = `<p class="hint">这里还没有吃的，点右上角的 ＋ 加一个吧</p>`;
    return;
  }

  box.innerHTML = rows.map(({ f, l, ago }) => {
    const inactive = f.active === false;
    const isMine = mine?.foodId === f.id;
    const cls = [
      "food",
      !inactive && !isMine && ago >= 1 && ago <= GREY_DAYS ? "recent" : "",
      inactive ? "inactive" : "",
    ].join(" ");
    const tags = (f.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
    const extra = tags || f.note
      ? `<div class="food-extra">${tags}${f.note ? `<span class="food-note">${esc(f.note)}</span>` : ""}</div>` : "";
    const action = isMine ? `<span class="badge-ok">${icon.check()}今晚就它</span>`
      : inactive ? `<span class="food-off">已下架</span>`
      : `<button class="btn-pick" data-pick="${esc(f.id)}">吃这个</button>`;
    return `<article class="${cls}">
      <div class="food-top">
        <div class="food-main">
          <div class="food-title"><span class="food-name">${esc(f.name)}</span>${f.price != null ? `<span class="food-price">${fmtPrice(f.price)}</span>` : ""}</div>
          ${f.shop ? `<span class="food-shop">${icon.shop()}${esc(f.shop)}</span>` : ""}
          ${extra}
        </div>
        <button class="icon-btn" data-edit="${esc(f.id)}" aria-label="编辑 ${esc(f.name)}">${icon.edit()}</button>
      </div>
      <div class="food-bottom">
        <span class="last-pill ${!l || ago >= LONG_DAYS ? "long" : ""}">${icon.clock()}${esc(lastLabel(l, ago))}</span>
        ${action}
      </div>
    </article>`;
  }).join("");
}
