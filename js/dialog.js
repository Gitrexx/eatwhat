// 添加 / 编辑食物的弹窗
import { state, foodById, shopOrderUrl } from "./state.js";
import { $, esc, toast, safeUrl } from "./utils.js";
import { saveFood } from "./db.js";

const form = $("#food-form");
const dialog = $("#food-dialog");
// 用户自己动过链接框就不再自动填，免得改店名时把刚输入的链接冲掉
let urlTouched = false;

// 链接是店的：按当前地点 + 店名带出这家店已有的链接
function syncShopUrl() {
  if (urlTouched) return;
  const el = form.elements;
  el.orderUrl.value = shopOrderUrl(el.placeId.value, el.shop.value.trim());
}

// 店名输入框的候选：这个地点已有的店（分组靠店名一字不差，选现成的不容易打错）
function fillShopOptions(placeId) {
  const shops = [...new Set(state.foods.filter((f) => f.placeId === placeId && f.shop).map((f) => f.shop))]
    .sort((a, b) => a.localeCompare(b, "zh"));
  $("#shop-options").innerHTML = shops.map((s) => `<option value="${esc(s)}"></option>`).join("");
}

// food 为空就是新建；prefill.shop：从店分组标题上的 ＋ 进来时预填店名
export function openFoodDialog(food, prefill = {}) {
  state.editingFoodId = food?.id ?? null;
  const el = form.elements;
  el.placeId.innerHTML = state.places.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
  el.placeId.value = food?.placeId ?? state.selectedPlaceId ?? state.places[0]?.id ?? "";
  el.shop.value = food?.shop ?? prefill.shop ?? "";
  fillShopOptions(el.placeId.value);
  el.name.value = food?.name ?? "";
  el.price.value = food?.price ?? "";
  el.tags.value = (food?.tags ?? []).join(", ");
  el.note.value = food?.note ?? "";
  urlTouched = false;
  syncShopUrl();
  $("#dialog-title").textContent = food ? "编辑" : "添加食物";
  const t = $("#btn-toggle-active");
  t.hidden = !food;
  t.textContent = food?.active === false ? "恢复上架" : "下架";
  dialog.showModal();
}

// 读表单 + 校验；不合法就 toast 并返回 null
function readForm(active) {
  const el = form.elements;
  const shop = el.shop.value.trim();
  const name = el.name.value.trim();
  const priceRaw = el.price.value.trim();
  const price = priceRaw === "" ? null : Math.round(Number(priceRaw) * 100) / 100;
  if (!shop) { toast("店名不能为空"); return null; }
  if (!name) { toast("食物不能为空"); return null; }
  if (price !== null && !(Number.isFinite(price) && price >= 0 && price < 10000)) { toast("价格不对"); return null; }
  // 粘贴的链接常常没有 https://，帮忙补上；补完还不是 http(s) 链接就不收
  const urlRaw = el.orderUrl.value.trim();
  const orderUrl = urlRaw ? safeUrl(/^[a-z][a-z0-9+.-]*:/i.test(urlRaw) ? urlRaw : `https://${urlRaw}`) : "";
  if (urlRaw && !orderUrl) { toast("点单链接不对"); return null; }
  if (orderUrl.length > 500) { toast("点单链接太长了"); return null; }
  const tags = [...new Set(el.tags.value.split(/[,，、]/).map((s) => s.trim()).filter(Boolean))]
    .slice(0, 10).map((s) => s.slice(0, 20));
  return {
    placeId: el.placeId.value,
    shop: shop.slice(0, 50),
    name: name.slice(0, 50),
    price,
    tags,
    note: el.note.value.trim().slice(0, 200),
    active,
    orderUrl,
  };
}

async function submit(active) {
  const fields = readForm(active);
  if (!fields) return;
  const id = state.editingFoodId;
  dialog.close();
  try {
    await saveFood(id, fields);
    toast(active ? "已保存" : "已下架");
  } catch (e) {
    toast(`保存失败：${e.message}`);
  }
}

export function initFoodDialog() {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const existing = foodById(state.editingFoodId);
    submit(existing ? existing.active !== false : true);
  });
  $("#btn-toggle-active").addEventListener("click", () => {
    const existing = foodById(state.editingFoodId);
    if (existing) submit(existing.active === false);
  });
  $("#btn-dialog-cancel").addEventListener("click", () => dialog.close());
  form.elements.placeId.addEventListener("change", (e) => { fillShopOptions(e.target.value); syncShopUrl(); });
  form.elements.shop.addEventListener("input", syncShopUrl);
  form.elements.orderUrl.addEventListener("input", () => { urlTouched = true; });
}
