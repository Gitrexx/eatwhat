// 点「吃这个」后的确认弹窗：可选填备注（不要葱、多加辣…），备注跟着这次选择存进 decisions
import { placeById } from "./state.js";
import { $, fmtPrice, toast } from "./utils.js";
import { saveDecision } from "./db.js";

const dialog = $("#pick-dialog");
const form = $("#pick-form");
let food = null;

export function openPickDialog(f) {
  food = f;
  $("#pick-title").textContent = `今晚吃 ${f.name}`;
  $("#pick-sub").textContent = [f.shop, placeById(f.placeId)?.name, f.price != null ? fmtPrice(f.price) : ""]
    .filter(Boolean).join(" · ");
  form.elements.note.value = "";
  dialog.showModal();
}

export function initPickDialog() {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = food;
    if (!f) return;
    const note = form.elements.note.value.trim().slice(0, 100);
    food = null;   // 先清掉再关，防止连点提交两次
    dialog.close();
    try {
      await saveDecision(f, note);
      toast(`今晚吃：${f.name}`);
    } catch (err) {
      toast(`保存失败：${err.message}`);
    }
  });
  $("#btn-pick-cancel").addEventListener("click", () => dialog.close());
  // 点弹窗外面的暗色背景也能关
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
}
