// 入口：把各个模块接起来——登录流程、切换页面、按钮事件、跨天检查。
// 具体逻辑都在 js/ 下面，这里只负责"什么时候调用谁"。
import { onUserChanged, login, logout } from "./js/auth.js";
import { startListeners, stopListeners, setRating, setReaction, deleteDecision } from "./js/db.js";
import { state, resetState, foodById, placeById, myUid } from "./js/state.js";
import { $, todayStr, toast } from "./js/utils.js";
import { renderMapMarkers, resetMapFit, refreshMapSize } from "./js/map.js";
import { renderStaticIcons, renderChips, renderToday, renderFoods } from "./js/render.js";
import { openFoodDialog, initFoodDialog } from "./js/dialog.js";
import { openPickDialog, initPickDialog } from "./js/pickdialog.js";
import { loadCollapsed, toggleCollapsed } from "./js/collapse.js";
import { loadViewMode, applyViewMode, setViewMode, openPlaceSheet, initPlaceSheet } from "./js/layout.js";
import { loadTheme, openThemeDialog, closeThemeDialog, initThemeDialog } from "./js/theme.js";

// ───────────────────────── views ─────────────────────────
function showView(name) {
  for (const v of ["loading", "login", "denied", "app"]) $(`#view-${v}`).hidden = v !== name;
  if (name === "app") refreshMapSize();
}

function renderAll() { renderToday(); renderMapMarkers(); renderChips(); renderFoods(); }

// 列表模式下总要有一个选中的地点（默认第一个）；地图模式下等用户点
function ensurePlaceSelected() {
  if (state.viewMode === "tabs" && !placeById(state.selectedPlaceId) && state.places.length) {
    state.selectedPlaceId = state.places[0].id;
  }
}

// 哪个集合变了就重画哪几块
const RENDER_ON = {
  places: () => { ensurePlaceSelected(); renderMapMarkers(); renderChips(); renderFoods(); },
  foods: () => { renderFoods(); },
  decisions: () => { renderToday(); renderFoods(); },
};

function onListenError(err) {
  console.error(err);
  if (err.code === "permission-denied") {
    stopListeners();
    $("#denied-email").textContent = state.user?.email ?? "";
    showView("denied");
  } else {
    toast(`加载失败：${err.message}`);
  }
}

const listen = () => startListeners((kind) => RENDER_ON[kind](), onListenError);

// ───────────────────────── auth ─────────────────────────
onUserChanged((user) => {
  stopListeners();
  resetState(user);
  resetMapFit();
  if (!user) { showView("login"); return; }
  showView("app");
  applyViewMode(selectPlace);
  renderAll();
  listen();
});

// 点登录后先切到 loading 页：手机上 Google 登录是新标签页 / 全屏弹窗，
// 登完回到这一页时登录状态还要一会儿才到，不切的话会先看到登录页、以为没登上。
// 用户直接关掉 Google 页面时，Firebase 要好几秒才发现，所以给一个「取消」。
let loginAttempt = 0;   // 取消后旧的 login() 才失败，用它丢掉过期的结果

function showLoading(text, cancellable) {
  $("#loading-text").textContent = text;
  $("#btn-login-cancel").hidden = !cancellable;
  showView("loading");
}

$("#btn-login").addEventListener("click", async () => {
  const attempt = ++loginAttempt;
  $("#login-error").textContent = "";
  showLoading("正在登录…", true);
  try {
    await login();   // 成功后由 onUserChanged 切到 app 页
  } catch (e) {
    if (attempt !== loginAttempt) return;
    showView("login");
    if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
    $("#login-error").textContent = e.code === "auth/unauthorized-domain"
      ? "这个域名还没加到 Firebase Auth 的 Authorized domains"
      : e.code === "auth/popup-blocked"
        ? "登录窗口被浏览器拦住了，请允许弹出窗口后再试"
        : `登录失败：${e.message}`;
  }
});
$("#btn-login-cancel").addEventListener("click", () => { loginAttempt++; showView("login"); });
$("#btn-theme").addEventListener("click", openThemeDialog);
$("#btn-logout").addEventListener("click", () => { closeThemeDialog(); logout(); });
$("#btn-logout-denied").addEventListener("click", logout);

// 页面开着跨过午夜，或者手机从后台切回来，都重新算"今天"
function checkDayRollover() {
  if (state.user && todayStr() !== state.today) {
    listen();
    renderAll();
  }
}
setInterval(checkDayRollover, 60_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkDayRollover(); });

// ───────────────────────── actions ─────────────────────────
function selectPlace(id) {
  state.selectedPlaceId = id;
  renderMapMarkers(); renderChips(); renderFoods();
  if (state.viewMode === "map") openPlaceSheet();
}

document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.mode === state.viewMode) return;
  setViewMode(b.dataset.mode, selectPlace);
  ensurePlaceSelected();
  renderAll();
}));

$("#place-chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-id]");
  if (b) selectPlace(b.dataset.id);
});

$("#foods").addEventListener("click", async (e) => {
  const edit = e.target.closest("[data-edit]");
  if (edit) { openFoodDialog(foodById(edit.dataset.edit)); return; }
  const toggleShop = e.target.closest("[data-toggle-shop]");
  if (toggleShop) { toggleCollapsed(state.selectedPlaceId, toggleShop.dataset.toggleShop); renderFoods(); return; }
  const addShop = e.target.closest("[data-add-shop]");
  if (addShop) { openFoodDialog(null, { shop: addShop.dataset.addShop }); return; }
  const pick = e.target.closest("[data-pick]");
  const unpick = e.target.closest("[data-unpick]");
  const btn = pick || unpick;
  if (!btn) return;
  // 多选：「吃这个」弹出确认（可写备注）加一样，「已选」再点一下取消。选完不关底部弹窗、不滚动，方便接着加
  const f = foodById(btn.dataset.pick || btn.dataset.unpick);
  if (!f) return;
  if (pick) {
    if (f.active !== false) openPickDialog(f);
    return;
  }
  btn.disabled = true;   // 防止连点；列表会随数据更新整块重画
  try {
    // 旧记录（多选之前，ID 是 日期_uid）也是按 foodId 找，一起能删
    const ds = state.decisions.filter((d) => d.date === state.today && d.uid === myUid() && d.foodId === f.id);
    await Promise.all(ds.map((d) => deleteDecision(d.id)));
    toast(`不吃 ${f.name} 了`);
  } catch (err) {
    btn.disabled = false;
    toast(`操作失败：${err.message}`);
  }
});

$("#today").addEventListener("click", async (e) => {
  const rate = e.target.closest("[data-rate]");
  const react = e.target.closest("[data-react]");
  const undo = e.target.closest("[data-undo]");
  try {
    if (react) {
      const d = state.decisions.find((x) => x.id === react.dataset.doc);
      if (!d) return;
      const v = react.dataset.react;
      await setReaction(d.id, d.reaction === v ? null : v);   // 再点一下同一个就收回
    } else if (rate) {
      const d = state.decisions.find((x) => x.id === rate.dataset.doc);
      if (!d) return;
      const v = rate.dataset.rate;
      await setRating(d.id, d.rating === v ? null : v);
    } else if (undo) {
      await deleteDecision(undo.dataset.undo);
      toast("已取消");
    }
  } catch (err) {
    toast(`操作失败：${err.message}`);
  }
});

$("#btn-inactive").addEventListener("click", () => { state.showInactive = !state.showInactive; renderFoods(); });
$("#btn-add").addEventListener("click", () => openFoodDialog(null));

loadTheme();
loadViewMode();
loadCollapsed();
renderStaticIcons();
initFoodDialog();
initPickDialog();
initPlaceSheet();
initThemeDialog();
