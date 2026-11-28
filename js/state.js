// 全局状态：Firestore 推来的数据 + 界面状态。所有模块共用这一个对象。
import { todayStr } from "./utils.js";

export const state = {
  user: null,
  today: todayStr(),
  places: [],
  foods: [],
  decisions: [],          // 最近 HISTORY_DAYS 天，两个人的
  selectedPlaceId: null,
  pendingFoodId: null,    // 点了但还没确认
  showInactive: false,
  editingFoodId: null,
};

// 登录 / 登出 / 换账号时清空数据
export function resetState(user) {
  Object.assign(state, {
    user, places: [], foods: [], decisions: [],
    selectedPlaceId: null, pendingFoodId: null,
  });
}

export const myUid = () => state.user?.uid;
export const placeById = (id) => state.places.find((p) => p.id === id);
export const foodById = (id) => state.foods.find((f) => f.id === id);
export const whoLabel = (d) => (d.uid === myUid() ? "你" : (d.name || "TA"));
