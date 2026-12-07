# AGENTS.md

给 AI 编程助手（和人）看的项目说明。安装、部署、数据结构的细节见 `docs/GUIDE.md`，这里写的是**改代码时要遵守的规则**。

## 项目是什么

「今晚吃什么」：两个人用的晚饭选择小工具。在地图上选地点 → 看那里的食物 → 选一个今晚吃的 → 第二天打分。两个人的选择通过 Firestore 实时同步。

- 静态前端，部署在 GitHub Pages；后端只有 Firebase（Auth + Firestore），没有自己的服务器
- 只有白名单里的两个 Google 账号能用（`allowlist` 集合 + `firestore.rules`）
- 界面文字全部是**简体中文**

## ⚠️ 移动端优先

**这个 app 主要在手机上打开**（iOS Safari / Chrome，常常是"添加到主屏幕"后的 standalone 模式）。每个需求都先按手机来设计和检查，桌面只要不坏就行。

- 布局按竖屏窄屏（约 360–430px 宽）设计；`.view` 最大宽度 640px 居中，不要做桌面专用的多栏布局
- 点击区域至少 44×44px，按钮之间留够间距，避免误触
- 不要依赖 hover，手机上没有；所有操作都要能靠点击完成
- 固定在底部/顶部的元素（确认栏、toast）要用 `env(safe-area-inset-*)` 避开刘海和 Home 条；`viewport-fit=cover` 已经开着
- 输入框字号不要小于 16px，否则 iOS Safari 聚焦时会自动放大页面
- 数字输入用 `inputmode`（例如价格用 `inputmode="decimal"`），调出合适的键盘
- 弹窗用原生 `<dialog>`，宽度 `min(92vw, …)`，注意键盘弹出时内容不要被挡住
- 登录用 `signInWithPopup`，不要改成 redirect（Safari 阻止第三方存储，redirect 会失败）；standalone 模式下 popup 偶尔有问题，`docs/GUIDE.md` 里有说明
- 手机经常切后台：回到前台时要能恢复（现在有 `visibilitychange` 时重新检查"今天"）
- 改完界面在 Chrome DevTools 的设备模式（iPhone 尺寸）里看一遍

## 技术栈

- **没有框架、没有构建工具、没有 npm**。纯 HTML + CSS + 原生 ES module，浏览器直接跑
- Firebase JS SDK 和 Leaflet 都从 CDN 加载
- 不要引入 React / 打包工具 / npm 依赖，除非用户明确要求迁移

## 文件结构

```
index.html        页面结构和全部 CSS（<style> 里）
config.js         Firebase Web 配置 + 常量（时区、变灰天数、历史天数、两个人的称呼 MEMBERS）。公开的，要 push
app.js            入口：把模块接起来（登录流程、按钮事件、跨天检查）
js/firebase.js    初始化 Firebase；SDK 的 CDN 网址只在这里出现，其他模块从这里 import SDK 函数
js/auth.js        Google 登录 / 登出
js/db.js          所有 Firestore 读写和实时监听
js/state.js       全局 state 对象和查找函数（placeById、foodById…）
js/render.js      把 state 画成 HTML，只读 state，不写数据库
js/map.js         Leaflet 地图和标记（L 是 index.html 里加载的全局变量）
js/layout.js      两种查看方式（列表 / 地图）切换，和地图模式的底部弹窗
js/dialog.js      添加 / 编辑食物弹窗和表单校验
js/pickdialog.js  点「吃这个」后的确认弹窗（可选填备注 decisions.note）
js/collapse.js    店分组的收起 / 展开状态（localStorage，每台设备自己的，不进数据库）
js/theme.js       配色切换弹窗（四套，localStorage，每台设备自己的）；「退出登录」也在这个弹窗里
js/utils.js       小工具：$、esc、日期、价格格式、toast
js/icons.js       线条 SVG 图标（icon.xxx()），界面里不用 emoji 当图标
icon-180.png      添加到主屏幕的图标（默认配色）；favicon 由 theme.js 跟着配色生成，两者都和 icons.js 的 bowl 一致
firestore.rules   安全规则，要手动贴到 Firebase 控制台发布
README.md         项目介绍（给人看的，不写怎么搭建）
docs/GUIDE.md     开发与部署指南
```

## 代码约定

- **只有 `js/db.js` 碰数据库**；界面模块不直接 import Firestore
- **只有 `js/firebase.js` 从 CDN import Firebase SDK**，升级版本只改这一个文件
- 渲染方式：数据变了 → 更新 `state` → 调用对应的 `render*()` 用 `innerHTML` 重画。`app.js` 里的 `RENDER_ON` 决定哪个集合变了重画哪几块
- 拼 HTML 时，**所有来自数据的字符串都必须用 `esc()` 转义**
- 事件用委托（在容器上监听，用 `data-*` 属性找目标），因为列表会被整块重画
- 新功能按职责新建 `js/xxx.js`，在 `app.js` 里接上；不要把逻辑塞回 `app.js`
- 注释用中文，写"为什么"而不是"做了什么"
- **颜色只用 CSS 变量**（`var(--accent)` 等），不要在样式里写死颜色，否则切换配色时那一块不会跟着变。新加的颜色先在 `:root` 定义，再看每个 `[data-theme]` 要不要覆盖

## 数据规则（改字段前必读）

- 给 `foods` 或 `decisions` 加/改字段时，**必须同步改 `firestore.rules`** 里对应的 `hasOnly` / `hasAll` 和类型校验，否则写入会被拒绝（`permission-denied`）。然后提醒用户把新规则贴到控制台发布
- 新加的字段如果旧文档里没有，只放进 `hasOnly`，不要放进 `hasAll`，并且在规则里写成"不存在或者合法"，否则旧数据无法更新（参考 `decisions.shopName`）
- 食物：`shop` = 店名，`name` = 食物名；列表按 `shop` 分组（店名是分组标题，卡片里不再重复），卡片上食物名是标题。分组靠店名一字不差，所以添加食物时用 datalist 提示已有店名
- `foods.orderUrl` 是**店**的点单链接，但没有单独的店集合，所以存在每样食物上：`db.js` 的 `saveFood()` 用一个 batch 把同一地点同名店的其他食物一起改，保证一致；读的时候用 `state.js` 的 `shopOrderUrl()`。后加的字段，旧食物没有。渲染链接前必须过 `utils.js` 的 `safeUrl()`（只认 http/https），规则里也只收 `http(s)://`
- 地点坐标是 Firestore **geopoint** 字段 `geo`，`db.js` 读取时展开成 `lat` / `lng`
- 食物不能硬删除，只能 `active: false` 下架，保证历史记录里的 `foodId` 永远有效
- `decisions` 可以多选：文档 ID 是 `YYYY-MM-DD_uid_foodId`，每人每天每样一条，存的是选择时的快照（名字、价格），菜单改了不影响历史。多选之前的旧记录 ID 是 `YYYY-MM-DD_uid`，代码里按 `date` + `uid` + `foodId` 找记录，不要靠拼 ID 去找
- `decisions.note` 是选的时候的备注（≤100 字），后加的字段，旧记录没有；和 `foods.note`（菜单上的备注）不是一回事
- `decisions.reaction` 是**对方**的 👍/👎（"看到了"），`rating` 是自己吃完的评分，别搞混。规则里对方只能改 `reaction` 这一个字段（`diff().affectedKeys().hasOnly(['reaction'])`）。取消选择是删整条，回应跟着消失，不用单独清
- 头像上的名字来自 `config.js` 的 `MEMBERS`（按 UID 对应），用 `state.js` 的 `memberOf()` / `whoLabel()`，不要在界面里写死名字
- "今天"一律用 `todayStr()`（按 `config.js` 的 `TIMEZONE`，新加坡时间），**不要用 `toISOString()` 取日期**，那是 UTC
- `places` 和 `allowlist` 只能在 Firebase 控制台改，前端只读

## 本地运行和测试

```bash
python3 -m http.server 8000   # 打开 http://localhost:8000
```

- 必须走 http，`file://` 打不开（ES module 和 Google 登录都需要 http）
- 没有自动化测试。改完至少：语法检查（`node --check`，把 `.js` 复制成 `.mjs` 再检查），然后在浏览器里登录走一遍相关流程
- 浏览器会缓存 ES module：DevTools → Network 勾 **Disable cache**，或者 `Cmd + Shift + R` 强制刷新
- 需要真实 Google 账号登录才能测登录后的功能；AI 助手做不到的部分要明确告诉用户自己测

## 文档

- `README.md` 只写项目介绍和功能，**不写安装、部署、代码结构**；加了用户能感知的新功能时更新它的「功能」一节
- `docs/GUIDE.md` 是开发与部署指南（Firebase 设置步骤、文件说明、数据结构、安全说明）；改了文件结构、数据字段、设置步骤时同步更新它和本文件
- `CLAUDE.md` 只是指向本文件，规则都写在这里
