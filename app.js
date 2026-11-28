// 入口：把各个模块接起来——登录流程、切换页面、按钮事件、跨天检查。
// 具体逻辑都在 js/ 下面，这里只负责"什么时候调用谁"。
import { onUserChanged, login, logout } from "./js/auth.js";
import { startListeners, stopListeners, saveDecision, setRating, deleteDecision } from "./js/db.js";
import { state, resetState, foodById } from "./js/state.js";
import { $, todayStr, toast } from "./js/utils.js";
import { initMap, renderMapMarkers, resetMapFit, refreshMapSize } from "./js/map.js";
import { renderChips, renderToday, renderFoods, renderConfirm } from "./js/render.js";
import { openFoodDialog, initFoodDialog } from "./js/dialog.js";

// ───────────────────────── views ─────────────────────────
function showView(name) {
  for (const v of ["loading", "login", "denied", "app"]) $(`#view-${v}`).hidden = v !== name;
  if (name === "app") refreshMapSize();
}

function renderAll() { renderToday(); renderMapMarkers(); renderChips(); renderFoods(); renderConfirm(); }

// 哪个集合变了就重画哪几块
const RENDER_ON = {
  places: () => { renderMapMarkers(); renderChips(); renderFoods(); },
  foods: () => { renderFoods(); renderConfirm(); },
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
  initMap(selectPlace);
  renderAll();
  listen();
});

$("#btn-login").addEventListener("click", async () => {
  $("#login-error").textContent = "";
  try {
    await login();
  } catch (e) {
    if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
    $("#login-error").textContent = e.code === "auth/unauthorized-domain"
      ? "这个域名还没加到 Firebase Auth 的 Authorized domains"
      : `登录失败：${e.message}`;
  }
});
$("#btn-logout").addEventListener("click", logout);
$("#btn-logout-denied").addEventListener("click", logout);

// 页面开着跨过午夜，或者手机从后台切回来，都重新算"今天"
function checkDayRollover() {
  if (state.user && todayStr() !== state.today) {
    state.pendingFoodId = null;
    listen();
    renderAll();
  }
}
setInterval(checkDayRollover, 60_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkDayRollover(); });

// ───────────────────────── actions ─────────────────────────
function selectPlace(id) {
  state.selectedPlaceId = id;
  state.pendingFoodId = null;
  renderMapMarkers(); renderChips(); renderFoods(); renderConfirm();
}

$("#place-chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-id]");
  if (b) selectPlace(b.dataset.id);
});

$("#foods").addEventListener("click", (e) => {
  const edit = e.target.closest("[data-edit]");
  if (edit) { openFoodDialog(foodById(edit.dataset.edit)); return; }
  const card = e.target.closest(".food");
  if (!card) return;
  const f = foodById(card.dataset.id);
  if (!f || f.active === false) return;
  state.pendingFoodId = state.pendingFoodId === f.id ? null : f.id;
  renderFoods(); renderConfirm();
});

$("#btn-confirm-cancel").addEventListener("click", () => {
  state.pendingFoodId = null; renderFoods(); renderConfirm();
});

$("#btn-confirm").addEventListener("click", async () => {
  const f = foodById(state.pendingFoodId);
  if (!f) return;
  state.pendingFoodId = null;
  renderConfirm();
  try {
    await saveDecision(f);
    toast("已确认 ✅");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (e) {
    toast(`保存失败：${e.message}`);
  }
});

$("#today").addEventListener("click", async (e) => {
  const rate = e.target.closest("[data-rate]");
  const undo = e.target.closest("[data-undo]");
  try {
    if (rate) {
      const d = state.decisions.find((x) => x.id === rate.dataset.doc);
      if (!d) return;
      const v = rate.dataset.rate;
      await setRating(d.id, d.rating === v ? null : v);
    } else if (undo) {
      await deleteDecision(undo.dataset.undo);
      toast("已撤销");
    }
  } catch (err) {
    toast(`操作失败：${err.message}`);
  }
});

$("#chk-inactive").addEventListener("change", (e) => { state.showInactive = e.target.checked; renderFoods(); });
$("#btn-add").addEventListener("click", () => openFoodDialog(null));

initFoodDialog();
