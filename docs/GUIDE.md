# 🍜 今晚吃什么 · 开发与部署指南

静态前端（GitHub Pages）+ Firestore + Google 登录。没有自己的后端。

| 文件 | 作用 |
|---|---|
| `index.html` | 页面和样式 |
| `app.js` | 入口：把下面的模块接起来（登录流程、按钮事件、跨天检查） |
| `js/firebase.js` | 初始化 Firebase；SDK 只在这里引入，升级版本只改这个文件 |
| `js/auth.js` | Google 登录 / 登出 |
| `js/db.js` | 所有 Firestore 读写和实时监听（字段要和 `firestore.rules` 对得上） |
| `js/state.js` | 全局状态和查找函数 |
| `js/render.js` | 把状态画成 HTML：地点按钮、今天、食物列表、确认栏 |
| `js/map.js` | Leaflet 地图和地点标记 |
| `js/layout.js` | 两种查看方式（列表 / 地图）切换，地图模式的底部弹窗 |
| `js/dialog.js` | 添加 / 编辑食物弹窗 |
| `js/pickdialog.js` | 点「吃这个」后的确认弹窗（可选填备注） |
| `js/collapse.js` | 店分组的收起 / 展开状态（存在这台设备的 localStorage） |
| `js/theme.js` | 配色切换（四套，存在这台设备的 localStorage）；颜色变量在 `index.html` 的 `:root` 和 `[data-theme]` 里 |
| `js/utils.js` | 小工具：DOM、转义、日期、价格格式、toast |
| `js/icons.js` | 线条 SVG 图标 |
| `config.js` | Firebase 配置 + 两个人的称呼（`MEMBERS`），需要你填 |
| `icon-180.png` | 添加到主屏幕时的图标（和页面 logo 一样，用默认配色「朱砂金辉」；favicon 由 `js/theme.js` 跟着配色换） |
| `firestore.rules` | 安全规则，贴到 Firebase 控制台 |

repo 里**没有**邮箱和地点坐标，可以放公开 repo。邮箱在 Firestore 的 `allowlist` 集合里，坐标在 `places` 集合里，都要登录且在白名单里才读得到。

---

## 一次性设置（约 15 分钟）

### 1. 建 Firebase 项目
1. 打开 https://console.firebase.google.com → **Add project**（Google Analytics 可以关掉）
2. 保持在 **Spark（免费）** 计划，MVP1 不需要 Blaze

### 2. 注册 Web App，填 `config.js`
1. 项目设置 ⚙️ → **Your apps** → 点 `</>` 添加 Web app（不用勾 Hosting）
2. 把 `apiKey`、`authDomain`、`projectId`、`appId` 复制到 `config.js`

### 2.5 填两个人的称呼（可选）
`config.js` 的 `MEMBERS` 里填两个人的 Firebase UID 和名字，头像上就会显示名字（第一个人用主色，第二个人用点缀色，跟着配色变）。
UID 在第一次登录后，控制台 **Authentication** → **Users** 的 **User UID** 列里能看到。UID 不是秘密，可以 push。
不填的话头像显示「你」/「TA」。

### 3. 开 Google 登录
1. 左侧菜单 **Security** → **Authentication** → **Sign-in method** 标签 → 启用 **Google** → **Save**
   （新版控制台里 Authentication 在 **Security** 分类下。如果页面上有开始使用之类的按钮，先点它。Authentication 没开，登录会报 `CONFIGURATION_NOT_FOUND`）
2. **Security** → **Authentication** → **Settings** → **Authorized domains** → 添加 `<你的GitHub用户名>.github.io`
   （`localhost` 默认已经在里面）

### 4. 建 Firestore
1. **Firestore Database** → **Create database**
2. 位置选 **`asia-southeast1`（Singapore）**，建好后不能改
3. 选 **Production mode**

### 5. 贴安全规则
**Firestore** → **Rules** → 把 `firestore.rules` 全部内容贴进去 → **Publish**

（或者用 CLI：`firebase deploy --only firestore:rules`）

### 6. 加白名单（`allowlist` 集合）
**Firestore** → **Data** → **Start collection** → 集合 ID 填 `allowlist`

为你们两个人各建一个文档：
- **Document ID = Google 邮箱，全小写**，例如 `rex@gmail.com`
- 随便加一个字段，例如 `who` (string) = `rex`

> 文档 ID 必须和 Google 账号邮箱一字不差，否则登录后会显示"没有权限"。

### 7. 加 3 个地点（`places` 集合）
集合 ID 填 `places`，建 3 个文档，Document ID 随便（例如 `p1` `p2` `p3`，不要用真实地名）：

| 字段 | 类型 | 例子 |
|---|---|---|
| `name` | string | `公司楼下` |
| `geo` | **geopoint** | `1.2830, 103.8510`（纬度、经度） |
| `order` | number | `1` |

坐标：在 Google Maps 上右键地点 → 点第一行的坐标就会复制。**`geo` 类型一定要选 geopoint**，把纬度（例如 `1.2830`）和经度（例如 `103.8510`）分别填进去，否则地图上不会显示。

食物不用在控制台加，登录后在页面里点「＋ 添加」。

### 8. 本地先试一下
```bash
cd <项目文件夹>
python3 -m http.server 8000
# 打开 http://localhost:8000
```
要用 http server 打开，直接双击 `index.html`（`file://`）不行，ES module 和 Google 登录都需要 http。

### 9. 部署到 GitHub Pages
1. 新建一个 **public** repo，把整个项目（包括 `js/` 文件夹和 `config.js`）push 到 `main` 分支根目录
2. repo **Settings** → **Pages** → Source 选 **Deploy from a branch** → `main` / `(root)` → Save
3. 一两分钟后打开 `https://<用户名>.github.io/<repo名>/`

### 10. 手机上
用 Safari / Chrome 打开网址 → 登录 → 分享 → **添加到主屏幕**。

> iOS 从主屏幕图标打开（standalone 模式）时，Google 登录弹窗偶尔会有问题。如果登不进去，先在 Safari 里登录一次，或者干脆就用 Safari 打开。

---

## 怎么用

1. 右上角切换查看方式（每台设备记住自己的选择）：
   - **列表**（默认）：点地点切换，下面直接是那里的食物
   - **地图**：只显示地图，点地图上的地点，从底部弹出那里的食物；选好、点 ✕ 或点外面就收起
2. 食物按 **店名分组**（店名要一字不差才算同一家；添加食物时店名输入框会提示这个地点已有的店）。点店名收起 / 展开这家店（每台设备记住自己的，收起的店里有你今天选的会显示「已选」）；店名旁边的 ＋ 直接给这家店加食物。店的顺序看店里最久没吃的那样；店里面按 **最久没吃 → 最近吃过** 排序；7 天以上没吃（或者从没吃过）的标签用点缀色突出；最近 2 天吃过的会变淡（`config.js` 的 `GREY_DAYS` 可以改）
3. 点食物卡片上的 **「吃这个」** → 弹出确认，可以写备注（不要葱、多加辣…，可不填）→「就吃这个」加进今晚，卡片变成「已选」；可以选好几样，再点「已选」就取消。选完弹窗不会收起，方便接着加
4. 顶部卡片实时显示两个人各自的选择和备注，头像上是名字（`config.js` 的 `MEMBERS`）
5. 对方选的每一样下面有 👍 / 👎（「你觉得呢？」），点了对方那边会显示「觉得可以 / 不太行」，没点就显示「还没回应」；再点一下同一个就收回
6. 选定后在顶部给自己的每一样打分（好吃 / 不好吃）；昨天的还没打分，会提示你补一下
7. 顶部每一样右边的 ✕ 取消那一样（整条记录删掉，对方的回应也跟着没了），只改自己的，不影响对方
8. 今天选的不会改变列表顺序（排序只看今天之前的记录），免得卡片在手指下面跳走
9. 店有自己的点单网页的话，添加 / 编辑食物时填「点单链接」（没有 `https://` 会自动补上）。链接是整家店共用的：存在这家店每样食物上，保存时同一地点同名店的其他食物会一起改。填了之后店名旁边出现「点单」按钮，点了开新页面
10. 卡片右上角的铅笔编辑食物；「下架」是软删除，点列表右上角的「已下架」开关可以找回来
11. 右上角的调色板打开「配色」弹窗：四套配色点了马上生效，每台设备记住自己的（不进数据库，两个人可以用不同的）。「退出登录」也在这个弹窗里

---

## 数据结构

```
allowlist/{email}            （只能在控制台改）
places/{placeId}             name, geo, order               （只能在控制台改）
foods/{foodId}               placeId, shop(店名), name(食物), price|null, tags[], note,
                             active, orderUrl (店的点单链接，http(s) 或空，整家店一致), updatedAt, updatedBy
decisions/{YYYY-MM-DD}_{uid}_{foodId}
                             date, uid, name,
                             foodId, foodName, shopName, placeId, placeName, price,   ← 选择时的快照
                             note (选的时候的备注，≤100 字，可为空), rating ("up"|"down"|null),
                             reaction ("up"|"down"|null，对方的回应), decidedAt
```

- "今天"按 `Asia/Singapore` 算，不是 UTC
- `decisions` 每人每天每样食物一条（多选）。多选之前的旧记录 ID 是 `{YYYY-MM-DD}_{uid}`，规则允许它们继续打分、删除，但不能再用这种 ID 新建
- `decisions` 存了 `foodId` 和名字/价格的快照，以后做推荐时可以直接用，菜单改了也不影响历史
- 食物不能硬删除，只能下架，保证历史记录里的 `foodId` 永远指得到

## 安全说明

- `config.js` 里的 `apiKey` 本来就是公开的，安全靠 `firestore.rules`：必须是 Google 登录、邮箱已验证、而且邮箱在 `allowlist` 里，才能读写任何东西
- 规则还做了字段校验：每个人只能写/删自己的 `decisions`（唯一例外：可以改对方记录里的 `reaction` 这一个字段），`foods` 只能改不能删；`orderUrl` 只收 `http(s)://` 链接（挡住 `javascript:` 之类），前端显示前也会再检查一遍（`safeUrl()`）
- **建议发布规则后在控制台的 Rules Playground 里试几下**：用不在白名单里的邮箱模拟读取 `foods`，应该被拒绝；用你的邮箱写别人 uid 的 `decisions`，也应该被拒绝
- 可选加固：在 Google Cloud Console → APIs & Services → Credentials 里，把这个 API key 限制为 HTTP referrer `https://<用户名>.github.io/*` 和 `http://localhost:8000/*`

## 以后

- **推荐**：`decisions` 里已经有日期、谁、吃了什么、评分，攒一两个月就可以先做规则打分（距上次吃的天数 × 评分 × 频率）
- **图片**：要用的话需要升级 Blaze 才能用 Cloud Storage；`foods` 加一个 `imageUrl` 字段就行（记得同步改 `firestore.rules` 里的 `hasOnly` / `hasAll`）
