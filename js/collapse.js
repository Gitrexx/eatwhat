// 店分组的折叠状态。每台设备记自己的（localStorage），只是个人偏好：
// 读写失败（隐私模式等）就当全部展开，不影响使用
import { state } from "./state.js";

const KEY = "eatwhat.collapsedShops";
// 同名的店可能在不同地点，所以带上地点 ID
const key = (placeId, shop) => `${placeId}|${shop}`;

export function loadCollapsed() {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || "[]");
    state.collapsedShops = new Set(Array.isArray(arr) ? arr : []);
  } catch {
    state.collapsedShops = new Set();
  }
}

export const isCollapsed = (placeId, shop) => state.collapsedShops.has(key(placeId, shop));

export function toggleCollapsed(placeId, shop) {
  const k = key(placeId, shop);
  if (!state.collapsedShops.delete(k)) state.collapsedShops.add(k);
  try { localStorage.setItem(KEY, JSON.stringify([...state.collapsedShops])); } catch { /* 存不了就只在这次打开时有效 */ }
}
