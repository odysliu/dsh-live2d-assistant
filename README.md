# dsh-live2d-assistant

为 DeepSeek Harness Web GUI 添加一个「Live2D 助手」：每天轮换的二次元角色（来自 Brown Dust 2），渲染在画面右上角，可交互。

## 初始形象 · 马尔芙（Draconia Malfoy）

默认展示在右上角的那位，是马尔福家的独女、斯莱特林纯血贵族大小姐——霍格沃茨最耀眼的星。

| | |
|---|---|
| **中文名** | 马尔芙 |
| **英文名** | Draconia Malfoy / Malfoid |
| **身份** | 马尔福家独女 · 斯莱特林纯血贵族 |
| **外形** | 铂金长发、灰绿眼睛、墨绿丝绒礼裙 |
| **性格** | 高傲毒舌、嘴硬心软——嘲讽说到一半会自己先脸红 |
| **立绘** | `assets/malfoy/` 下 18 张本地静态立绘，见下方「动作清单」 |
| **动作** | 十八个动作，悬停菜单或单击循环切换，带呼吸浮动与头肩辉光 |

她的立绘是插件自带的本地资源，不依赖上游 BD2；她也不参与每日轮换——除非你从菜单里主动切走。

![默认立绘 · 墨绿礼裙](docs/preview/hero.jpg)

## 预览

Foyege 黑礼服三视图（v60 / v61 / v62）：

<p align="center">
  <img src="docs/preview/v60-front.jpg" width="32%" alt="Foyege黑礼服·正面（v60）">
  <img src="docs/preview/v61-back.jpg" width="32%" alt="Foyege黑礼服·背面（v61）">
  <img src="docs/preview/v62-side.jpg" width="32%" alt="Foyege黑礼服·侧面（v62）">
</p>

## 动作清单（18 套）

| # | 动作 | 文件 | 来源 |
|---|---|---|---|
| 1 | 墨绿礼裙（默认） | `malfoy.webp` | 初始立绘 |
| 2 | 黑色礼裙 | `malfoy-gown.webp` | 初始立绘 |
| 3 | 黑礼裙·背面 | `malfoy-v21-black-gown-back.webp` | v21（比例修正） |
| 4 | 1930s黑礼服·半扎 | `malfoy-v37-black-gown-1930s-halfup.webp` | v37 |
| 5 | 1930s黑礼服·低马尾 | `malfoy-v38-black-gown-1930s-lowpony.webp` | v38 |
| 6 | 2D校服·回眸 | `malfoy-v14-2d-uniform-back.webp` | v14 |
| 7 | ACG校服·背面 | `malfoy-v25-acg-uniform-back.webp` | v25（比例修正） |
| 8 | 蕾丝婚纱 | `malfoy-v20-lace-wedding.webp` | v20 |
| 9 | 蓝衬衫日常 | `malfoy-v26-casual.webp` | v26（比例修正） |
| 10 | 1930s婚纱·低马尾 | `malfoy-v35-wedding-1930s-lowpony.webp` | v35 |
| 11 | Foyege黑礼服·抚耳坠 | `malfoy-v43-hand-earring.webp` | v43 |
| 12 | Foyege黑礼服·整理手套 | `malfoy-v45-glove.webp` | v45 |
| 13 | Foyege黑礼服·背身回望 | `malfoy-v48-back-upright.webp` | v48 |
| 14 | Foyege黑礼服·旋转舞步 | `malfoy-v56-spin-turn-natural.webp` | v56 |
| 15 | Foyege黑礼服·正面 | `malfoy-v60-front-strapless.webp` | v60 |
| 16 | Foyege黑礼服·背面 | `malfoy-v61-back.webp` | v61 |
| 17 | Foyege黑礼服·侧面 | `malfoy-v62-side.webp` | v62 |
| 18 | 高领黑礼服 | `malfoy-v68-front-highneck.webp` | v68 |

### 新增 / 替换动作

1. 把图放进 `assets/malfoy/`（`malfoy-*.webp`，统一 `alpha>12` 裁边、高 2440、WebP q92）
2. 在 `assets/bd2-avatar.js` 的 `STATIC_ACTIONS` 里加一行 `{ name: '名称', src: '/assets/malfoy/文件.webp' }`
3. 刷新页面即可生效，不需要重启 `dsh web`：`/assets/malfoy` 是动态前缀路由，客户端脚本按请求读盘；动作顺序就是数组顺序，菜单过长时可滚动


## 功能

- 🖼️ **初始形象**：默认展示本地静态立绘（`assets/malfoy/malfoy.webp`，1061×2440，马尔芙），常驻角色列表第一位；从菜单切走后才会参与每日轮换
- 👗 **换装/表情动作**：初始形象带十八个动作（见「动作清单」），悬停菜单或单击循环切换，切角色再切回来会记住上次那套
- 🎭 **每日轮换**：按本地日期确定当天角色，每天 0 点自动切换（当前 213 个角色，清单自动跟随上游）
- 🖱️ **悬停菜单**：鼠标悬停显示「动作列表」和「角色列表」，可点击切换
- 🎬 **动作切换**：单击角色循环切换动画
- 📐 **面板贴合角色**：面板宽高比跟随角色比例（高度 68vh、上限 640px，宽度 200–360px 收口），不再为了统一宽度留白
- 🔍 **双击放大**：双击放大到默认面板的 1.5 倍（上限为视口内完整可见，不越过浏览器边缘），再双击恢复
- 🌬️ **静态立绘动效**：呼吸浮动（6px / 5.5s）+ 头肩后的青色辉光（6s），跟随系统「减少动态效果」开关自动关闭
- 🧊 **透明背景**：角色直接浮在页面上，与 GUI 融为一体
- 💾 **本地全量快照**：启动时检查本地快照，缺了在后台补齐并逐文件 sha256 校验；之后切换角色只读本地磁盘，上游再重构也不影响
- ⚡ **离线兜底**：Service Worker 只作为上游素材的加速层，本地快照才是可用性保证

## 安装

```bash
dsh plugin --profile web add ./dsh-live2d-assistant
# 或从 npm 安装（如已发布）
dsh plugin --profile web add dsh-live2d-assistant
```

安装后重启 `dsh web` 生效。

## 说明

- 角色素材来自 [BD2 L2D Viewer](https://bd2l2dviewer.jelosus1.dev/)（Brown Dust 2 的社区查看器）。上游 2026-12-04 从 GitHub Pages 迁到 Cloudflare Pages，旧路径 `jelosus2.github.io/BD2-L2D-Viewer/assets/spines/` 已 404。
- 渲染库为 [@esotericsoftware/spine-player](https://www.npmjs.com/package/@esotericsoftware/spine-player) **4.2.120**，随包内置（`assets/spine-player.min.js`）；CDN 兜底用同版本 unpkg / jsdelivr。
- 素材链路是 manifest 驱动的，没有固定文件路径：
  `data/prototype/<id>.json` → `data/prototype/<rev>/scenes/<id>-standing.json` → `media.standing.{skeleton,atlas,parseScale}`。
  路径里的 `<rev>` 随上游每次发版变化，所以插件运行时解析，不写死。
- 上游从 2026-11 起把模型统一重导为 **Spine 4.2.43**（`parseScale = 0.01`）；4.1 runtime 无法解析 4.2 二进制，本插件因此升到 4.2 线。
- 角色清单：内置快照（release 2026-12-03，213 个）作为离线兜底；运行时每 7 天从 `data/standing-previews.json` 刷新一次，新角色无需改代码。

## 离线快照（本地，不入库）

213 个角色的 skel/atlas/png 共 **451MB**（639 个文件），放在 `assets/offline/`，已在 `.gitignore` 里排除：体积大且上游每次发版路径全变，入 git 会让历史无界膨胀（每版再 +450MB）。

- 启动检查：`dsh web` 挂载插件时读 `assets/offline/latest.json`，逐个 stat 每个角色的 skel/atlas；完整就直接用，缺文件/不完整才在后台拉起 `scripts/sync-assets.mjs`（失败 6 小时内不重试）
- 同步脚本：按上游 manifest 解析 → 下载 → 用 manifest 里的 `sha256` + `bytes` 逐文件校验 → 写 `<release>/manifest.json` 和 `latest.json`
- 服务方式：插件注册 `/assets/offline` 前缀路由直接从磁盘发（`latest.json` 用 `no-cache`，其余带 release 号可按 immutable 长缓存）
- 客户端：先读 `/assets/offline/latest.json`，命中就完全走本地；缺的角色再回源上游并交给 SW 缓存

```bash
npm run sync:assets                 # 手动同步/校验（已存在且哈希一致的文件会跳过）
node scripts/sync-assets.mjs --verify-only   # 只校验，不下载
```

换机器或清空目录后，启动会自动补一份（约 451MB，首次较慢）。

## 自检

```bash
# 起服务后：应返回当前脚本内容（长度随版本变化）
curl -s http://127.0.0.1:3080/assets/bd2-avatar.js | head -c 80
```

初始形象是纯静态图片，不进 SpinePlayer：只吃 `state.bounds` 的比例做缩放，双击放大/拖拽/悬停菜单与动态角色一致；图片缺失时自动回退到当天角色。

浏览器 devtools 里可用 `window.__bd2` 检查状态：`__bd2.roster().length`、`__bd2.staticActions.length`（当前动作数）、`__bd2.local()`（本地快照）、`__bd2.resolveModel('000101')`（`source` 会是 `local` 或 `remote`）。

## 致谢

马尔芙的形象与动作参考了多位创作者的同人作品，特此致谢：

- **Foyege弗曳哥**（B 站）——Foyege 黑礼服系列（v40–v62）的黑色花叶蕾丝礼服、长手套、choker、低盘发等设定，参考了其马尔芙同人 PV（如《马尔芙小姐，我能请你共舞一曲吗？｜PV》《命运让他们彼此对立，也让他们彼此靠近｜上》）。
- **沙拉shaula2**、**acg阿伦**、**meowsician3**——2D 校服、ACG 校服、蕾丝婚纱、蓝衬衫日常、1930s 婚纱等造型的参考。

原作品的著作权归各位作者所有；本仓库中的立绘为个人向二创/生成参考，非官方素材。

## License

本仓库的原创代码与立绘采用 **[MITNC-1.0](LICENSE)**（MIT + NO CLAUDE License，source-available，非 OSI 开源）：对所有人适用 MIT 式宽松条款，**唯独明确排除 Anthropic, PBC 及其关联方**——不得用于其任何训练、评估、蒸馏、产品或内部研究。完整条款见 [LICENSE](LICENSE)。

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

第三方组件（如 `assets/spine-player.min.js`，Spine Runtimes）按各自许可分发，不在本许可范围内。
