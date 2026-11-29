// 和业务无关的小工具：DOM、转义、日期、格式化、toast
import { TIMEZONE } from "../config.js";

export const $ = (sel) => document.querySelector(sel);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function todayStr() {
  // en-CA 的格式正好是 YYYY-MM-DD；toISOString() 是 UTC，新加坡早上 8 点前会算成昨天
  return new Date().toLocaleDateString("en-CA", { timeZone: TIMEZONE });
}
const ymdToUTC = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
export const shiftDate = (s, n) => new Date(ymdToUTC(s) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((ymdToUTC(b) - ymdToUTC(a)) / 86400000);

// 只认 http(s) 链接，其他（javascript: 之类）一律当没有，防止数据里混进能执行代码的链接
export function safeUrl(s) {
  try {
    const u = new URL(String(s ?? ""));
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch {
    return "";
  }
}

export const fmtPrice = (p) => (typeof p === "number" ? `S$${Number.isInteger(p) ? p : p.toFixed(2)}` : "");

let toastTimer;
export function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  // 用 popover 把 toast 放进 top layer，这样底部弹窗 / 编辑弹窗开着时也能看到（先关再开，叠到最上面）
  if (t.showPopover) {
    if (t.matches(":popover-open")) t.hidePopover();
    t.showPopover();
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { if (t.hidePopover) t.hidePopover(); else t.hidden = true; }, 2500);
}
