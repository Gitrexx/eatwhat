// Leaflet 地图（L 是 index.html 里用 <script> 加载的全局变量）
import { state } from "./state.js";
import { esc } from "./utils.js";
import { icon } from "./icons.js";

let map = null;
let markerLayer = null;
let fittedOnce = false;
let onSelect = () => {};

export function initMap(onSelectPlace) {
  onSelect = onSelectPlace;
  if (map) return;
  // 初始视角只是新加坡全岛，真实地点从 Firestore 加载（登录后）才出现
  map = L.map("map", { zoomControl: false }).setView([1.3521, 103.8198], 11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  map.attributionControl.setPrefix(false);   // 只留 OpenStreetMap 署名（必须保留）
  markerLayer = L.layerGroup().addTo(map);
}

// 下次有地点数据时重新缩放到所有地点（换账号时用）
export function resetMapFit() { fittedOnce = false; }

// 地图容器从隐藏变成显示后，Leaflet 要重新量一下尺寸
export function refreshMapSize() {
  if (map) setTimeout(() => map.invalidateSize(), 0);
}

export function renderMapMarkers() {
  if (!map) return;
  markerLayer.clearLayers();
  const pts = [];
  for (const p of state.places) {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) continue;
    const active = p.id === state.selectedPlaceId;
    const pinIcon = L.divIcon({
      className: "pin-wrap",
      html: active
        ? `<div class="pin active">${icon.pin()}${esc(p.name)}</div>`
        : `<div class="pin"><span class="pin-dot"></span>${esc(p.name)}</div>`,
      iconSize: null,
      iconAnchor: [0, 0],
    });
    // 选中的地点叠在最上面，不被别的标记挡住
    L.marker([p.lat, p.lng], { icon: pinIcon, title: p.name, zIndexOffset: active ? 1000 : 0 })
      .on("click", () => onSelect(p.id))
      .addTo(markerLayer);
    pts.push([p.lat, p.lng]);
  }
  if (pts.length && !fittedOnce) {
    map.invalidateSize();   // 初始化后页面宽度可能变过（字体、滚动条），先重新量一下，不然右边会有空白条
    map.fitBounds(pts, { padding: [60, 60], maxZoom: 15 });
    fittedOnce = true;
  }
}
