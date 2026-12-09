# dsh-live2d-assistant

为 DeepSeek Harness Web GUI 添加一个「Live2D 助手」：每天轮换的二次元角色（来自 Brown Dust 2），渲染在画面右上角，可交互。

## 功能

- 🎭 **每日轮换**：按本地日期确定当天角色，每天 0 点自动切换（当前 213 个角色，清单自动跟随上游）
- 🖱️ **悬停菜单**：鼠标悬停显示「动作列表」和「角色列表」，可点击切换
- 🎬 **动作切换**：单击角色循环切换动画
- 🔍 **双击放大**：双击角色放大（不超过输入框上边缘），再双击恢复
- 🧊 **透明背景**：角色直接浮在页面上，与 GUI 融为一体
- ⚡ **本地缓存**：Service Worker 缓存角色资源（素材路径内容寻址，可长期缓存），切换/刷新不再走网络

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

## 自检

```bash
# 起服务后：应返回当前脚本内容（长度随版本变化）
curl -s http://127.0.0.1:3080/assets/bd2-avatar.js | head -c 80
```

浏览器 devtools 里可用 `window.__bd2` 检查状态：`__bd2.roster().length`、`__bd2.resolveModel('000101')`。

## License

MIT
