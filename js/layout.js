// 两种查看方式（右上角切换，每台设备记自己的选择）：
//   tabs：地点切换 + 下面直接是食物列表（默认；这个模式下不加载地图）
//   map ：只有地图，点地点从底部弹出那个地点的食物列表
// 食物面板 #foods-panel 只有一份：tabs 模式放在页面里，map 模式搬进底部弹窗。
import { state } from "./state.js";
import { $ } from "./utils.js";
import { initMap, renderMapMarkers, refreshMapSize } from "./map.js";

const KEY = "eatwhat.viewMode";
const sheet = $("#place-sheet");
const panel = $("#foods-panel");

export function loadViewMode() {
  state.viewMode = localStorage.getItem(KEY) === "map" ? "map" : "tabs";
}

// 按 state.viewMode 显示对应区域，并把食物面板放到对应位置
export function applyViewMode(onSelectPlace) {
  const isMap = state.viewMode === "map";
  $("#map-wrap").hidden = !isMap;
  $("#place-chips").hidden = isMap;
  document.querySelectorAll("[data-mode]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.mode === state.viewMode)));
  if (isMap) {
    $("#sheet-body").append(panel);
    initMap(onSelectPlace);   // 第一次进地图模式才创建地图；容器这时已经可见，尺寸才量得对
    refreshMapSize();
    renderMapMarkers();
  } else {
    closePlaceSheet();
    $("#foods-home").append(panel);
  }
}

export function setViewMode(mode, onSelectPlace) {
  state.viewMode = mode;
  localStorage.setItem(KEY, mode);
  applyViewMode(onSelectPlace);
}

export function openPlaceSheet() {
  if (!sheet.open) sheet.showModal();
  $("#sheet-body").scrollTop = 0;
}
export function closePlaceSheet() { if (sheet.open) sheet.close(); }

export function initPlaceSheet() {
  $("#btn-sheet-close").addEventListener("click", closePlaceSheet);
  // 点弹窗外面的暗色背景也能关
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closePlaceSheet(); });
}
