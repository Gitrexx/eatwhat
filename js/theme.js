// 配色：四套，每台设备自己选，存在 localStorage，不进数据库——两个人可以各用各的。
// 颜色变量在 index.html 的 :root（默认）和 [data-theme="…"] 里；<head> 里有一行小脚本在页面画出来之前先套上，
// 这里负责校验、弹窗，以及 CSS 管不到的浏览器图标和地址栏颜色
import { $ } from "./utils.js";
import { icon } from "./icons.js";

const KEY = "eatwhat.theme";

// colors：弹窗里的色卡（原配色图上的四个颜色）
// accent / logo / bg：浏览器图标和地址栏颜色，要和 index.html 里同一套的 --accent / --logo-ink / --bg 一致
export const THEMES = [
  { id: "zhusha", name: "朱砂金辉", colors: ["#B9412E", "#D59B44", "#F4E7D2", "#4A2D26"], accent: "#B9412E", logo: "#F4CD84", bg: "#F4E7D2" },
  { id: "shiliu", name: "石榴绯霞", colors: ["#C84C5A", "#E9C2C8", "#DDA36A", "#F6E8DB"], accent: "#C84C5A", logo: "#FBE3C6", bg: "#F6E8DB" },
  { id: "baoxiang", name: "宝相青珊", colors: ["#278C97", "#C96B4D", "#E7D7B3", "#526174"], accent: "#227F8A", logo: "#E7D7B3", bg: "#F4ECD9" },
  { id: "qingjin", name: "青金月白", colors: ["#2C4F8E", "#F3F0E7", "#D1A156", "#B5BBC8"], accent: "#2C4F8E", logo: "#E2BE7E", bg: "#F3F0E7" },
];
const DEFAULT = THEMES[0];   // 默认那套写在 :root 里，不加 data-theme

let current = DEFAULT;
const dialog = $("#theme-dialog");

// 浏览器标签页上的小图标：和 logo 一样的碗，颜色跟配色走
function faviconHref(t) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='9' fill='${t.accent}'/>`
    + `<g transform='translate(4 4)' fill='none' stroke='${t.logo}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>`
    + `<path d='M3 11h18a9 9 0 0 1-18 0Z'/><path d='M8 3.5c0 1.6 1.2 1.6 1.2 3.5'/><path d='M12 3.5c0 1.6 1.2 1.6 1.2 3.5'/><path d='M16 3.5c0 1.6 1.2 1.6 1.2 3.5'/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function apply(t) {
  current = t;
  const root = document.documentElement;
  if (t === DEFAULT) delete root.dataset.theme;
  else root.dataset.theme = t.id;
  $('meta[name="theme-color"]').content = t.bg;
  $('link[rel="icon"]').href = faviconHref(t);
}

// 启动时调用：读保存的配色（没存过、存的是已经删掉的配色、读不了 → 默认）
export function loadTheme() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* 隐私模式等，用默认 */ }
  apply(THEMES.find((t) => t.id === saved) ?? DEFAULT);
}

function setTheme(id) {
  const t = THEMES.find((x) => x.id === id);
  if (!t) return;
  apply(t);
  try { localStorage.setItem(KEY, t.id); } catch { /* 存不了就只在这次打开时有效 */ }
  renderList();
}

// 色卡里的颜色都是上面写死的常量，不是用户数据，可以直接拼
function renderList() {
  $("#theme-list").innerHTML = THEMES.map((t) => `<button type="button" class="theme-opt" data-theme-id="${t.id}" aria-pressed="${t === current}">
      <span class="theme-swatches" aria-hidden="true">${t.colors.map((c) => `<span style="background:${c}"></span>`).join("")}</span>
      <span class="theme-name">${t.name}</span>
      <span class="theme-check">${icon.check(18)}</span>
    </button>`).join("");
}

export function openThemeDialog() {
  renderList();
  dialog.showModal();
}

export const closeThemeDialog = () => { if (dialog.open) dialog.close(); };

export function initThemeDialog() {
  $("#theme-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-id]");
    if (b) setTheme(b.dataset.themeId);
  });
  $("#btn-theme-close").addEventListener("click", closeThemeDialog);
  // 点弹窗外面的暗色背景也能关
  dialog.addEventListener("click", (e) => { if (e.target === dialog) closeThemeDialog(); });
}
