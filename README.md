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
| **立绘** | `assets/malfoy/` 下 25 张：墨绿礼裙（默认）、黑色礼裙、得意浅笑、垂眸含羞，以及 `malfoy-variants/final/` 定稿 10 张（黑礼裙正面/背面、1930s 黑礼服半扎/低马尾、2D 校服回眸、ACG 校服正面/背面、蕾丝婚纱、蓝衬衫日常、1930s 婚纱低马尾）与 `final/01_black_gown_foyege/` Foyege 黑礼服 8 张（母版、抚耳坠、整理手套、背身回望、按心口、双手交叠、侧坐木椅、旋转舞步） |
| **动作** | 二十五张本地静态立绘，悬停菜单或单击循环切换，带呼吸浮动与头肩辉光 |

她的立绘是插件自带的本地资源，不依赖上游 BD2；她也不参与每日轮换——除非你从菜单里主动切走。

## 功能

- 🖼️ **初始形象**：默认展示本地静态立绘（`assets/malfoy/malfoy.webp`，1061×2440，马尔芙），常驻角色列表第一位；从菜单切走后才会参与每日轮换
- 👗 **换装/表情动作**：初始形象带二十五个动作——墨绿礼裙 / 黑色礼裙 / 得意浅笑 / 垂眸含羞 / 黑礼裙·正面（v11） / 黑礼裙·背面（v21） / 1930s黑礼服·半扎（v37） / 1930s黑礼服·低马尾（v38） / 2D校服·回眸（v14） / ACG校服·正面（v17） / ACG校服·背面（v25） / 蕾丝婚纱（v20） / 蓝衬衫日常（v26） / 1930s婚纱·低马尾（v35） / Foyege黑礼服·母版（v40） / Foyege黑礼服·抚耳坠（v43） / Foyege黑礼服·整理手套（v45） / Foyege黑礼服·背身回望（v48） / Foyege黑礼服·按心口（v51） / Foyege黑礼服·双手交叠（v52） / Foyege黑礼服·侧坐木椅（v54） / Foyege黑礼服·旋转舞步（v56） / Foyege黑礼服·正面（v60） / Foyege黑礼服·背面（v61） / Foyege黑礼服·侧面（v62）（都在 `assets/malfoy/`），悬停菜单或单击循环切换，切角色再切回来会记住上次那套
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

浏览器 devtools 里可用 `window.__bd2` 检查状态：`__bd2.roster().length`、`__bd2.local()`（本地快照）、`__bd2.resolveModel('000101')`（`source` 会是 `local` 或 `remote`）。

## License

MIT
