import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * @module dsh-live2d-assistant
 *
 * Host-side Cordis plugin for the DeepSeek Harness Web surface. It owns the
 * live2d assistant's browser assets and their delivery:
 *
 *   - serves the client script, the spine runtime, and the Service Worker
 *     over explicit webserver routes (so the plugin is self-contained and
 *     does not require touching the frontend dist);
 *   - registers an index.html tap that injects the client script tag.
 *
 * The client script (`assets/bd2-avatar.js`) is a self-contained browser
 * module: it renders a daily-rotating BD2 character (spine), adds hover
 * menus (actions + characters), action switching, and double-click zoom.
 * Character spine assets are fetched from the BD2 L2D Viewer CDN and cached
 * locally by the bundled Service Worker.
 */

/** Stable Cordis plugin name. */
const name = "live2d-assistant";

/** Services required before this plugin can mount. */
const inject = ["webServer"];

/** Resolve a bundled asset path (assets live beside lib/ at package root). */
function assetPath(rel) {
  return fileURLToPath(new URL(rel, import.meta.url));
}

/**
 * Build a node:http route handler that serves one bundled asset.
 *
 * The file is read per request (not snapshotted at mount), so editing an asset
 * takes effect on reload instead of requiring a `dsh web` restart; responses
 * carry `no-cache` so the browser revalidates rather than reusing a stale copy.
 */
function assetHandler(rel, type) {
  const file = assetPath(rel);
  return (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      res.end();
      return;
    }
    let content;
    try {
      content = readFileSync(file, "utf8");
    } catch (error) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      res.end(`cannot read asset ${rel}: ${error.message}\n`);
      return;
    }
    res.writeHead(200, { "content-type": type, "cache-control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : content);
  };
}

/** 同 assetHandler，但以二进制返回（图片等）。 */
function binaryAssetHandler(rel, type) {
  const file = assetPath(rel);
  return (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      res.end();
      return;
    }
    let buf;
    try {
      buf = readFileSync(file);
    } catch (error) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      res.end(`cannot read asset ${rel}: ${error.message}\n`);
      return;
    }
    res.writeHead(200, { "content-type": type, "content-length": buf.length, "cache-control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : buf);
  };
}

const CLIENT_SCRIPT = "/assets/bd2-avatar.js";
const ASSETS_PREFIX = "/assets/malfoy";
/** 立绘目录：assets/malfoy/，只认 *.webp；前缀独立，不会挡住前端自己的 /assets/* 资源。 */
const AVATAR_FILE = /^[a-z0-9-]+\.webp$/;
const SPINE_RUNTIME = "/assets/vendor/spine-player.min.js";
const SERVICE_WORKER = "/sw.js";
const OFFLINE_PREFIX = "/assets/offline";

/** 本地全量快照目录（可用 BD2_OFFLINE_DIR 覆盖，测试用）。 */
const OFFLINE_DIR = process.env.BD2_OFFLINE_DIR || fileURLToPath(new URL("../assets/offline", import.meta.url));
const SYNC_SCRIPT = fileURLToPath(new URL("../scripts/sync-assets.mjs", import.meta.url));

/** 同步失败后的重试间隔，避免每次启动都重新拉 450MB。 */
const SYNC_RETRY_MS = 6 * 60 * 60 * 1000;

const CONTENT_TYPES = {
  ".json": "application/json; charset=utf-8",
  ".atlas": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".skel": "application/octet-stream",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8"
};

function readJSON(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

/** 把 latest.json 里的 /assets/offline/... 路径映射回磁盘绝对路径（越界返回 null）。 */
function offlinePath(root, urlPath) {
  const rel = String(urlPath || "").replace(`${OFFLINE_PREFIX}/`, "");
  if (!rel || rel.split("/").some((seg) => !seg || seg.startsWith("."))) return null;
  const file = resolve(root, rel);
  return file.startsWith(resolve(root) + sep) ? file : null;
}

/**
 * 本地快照是否可用：latest.json 存在、标记 complete，且每个角色的 skel/atlas 都真的在盘上。
 * 只做 stat，不重算哈希（全量 sha256 由 sync 脚本负责，约 7s）。
 */
function offlineStatus(root) {
  const latest = readJSON(join(root, "latest.json"), null);
  if (!latest || !Array.isArray(latest.characters) || !latest.characters.length) {
    return { ready: false, reason: "no-manifest" };
  }
  if (latest.complete === false) return { ready: false, reason: "partial", releaseId: latest.releaseId };
  for (const c of latest.characters) {
    for (const urlPath of [c.skel, c.atlas]) {
      const file = offlinePath(root, urlPath);
      if (!file) return { ready: false, reason: "bad-path", id: c.id };
      try {
        if (!statSync(file).isFile()) return { ready: false, reason: "missing-file", id: c.id };
      } catch {
        return { ready: false, reason: "missing-file", id: c.id };
      }
    }
  }
  return { ready: true, releaseId: latest.releaseId, characters: latest.characters.length };
}

/**
 * 启动时确保本地有一份可用快照：缺失/不完整就在后台拉起同步脚本（不阻塞挂载）。
 * 成功与否都不影响插件启动——客户端会自动回源到上游。
 */
function ensureOfflineStore(root, { now = Date.now(), spawnSync = spawn } = {}) {
  const status = offlineStatus(root);
  if (status.ready) return status;
  const stateFile = join(root, ".sync-state.json");
  const state = readJSON(stateFile, {});
  const lastAttempt = Number(state.lastAttempt) || 0;
  if (lastAttempt && now - lastAttempt < SYNC_RETRY_MS) return { ...status, skipped: "recent", state };
  try {
    mkdirSync(root, { recursive: true });
    writeFileSync(stateFile, JSON.stringify({ lastAttempt: now, pid: process.pid, reason: status.reason }));
  } catch {
    return { ...status, skipped: "unwritable" };
  }
  try {
    const child = spawnSync(process.execPath, [SYNC_SCRIPT, "--out", root, "--quiet"], {
      detached: true,
      stdio: "ignore",
      env: process.env
    });
    child.unref?.();
    return { ...status, started: true };
  } catch (error) {
    return { ...status, started: false, error: String(error && error.message || error) };
  }
}

/** 本地快照的静态文件服务（prefix 路由）：内容寻址，除 latest.json 外都可长缓存。 */
function createOfflineHandler(root) {
  const base = resolve(root);
  return (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      res.end();
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url ?? "/", "http://offline").pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    const file = offlinePath(base, pathname);
    if (!file) {
      res.writeHead(404);
      res.end();
      return;
    }
    let stat;
    try {
      stat = statSync(file);
    } catch {
      res.writeHead(404);
      res.end();
      return;
    }
    if (!stat.isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
    const dot = file.lastIndexOf(".");
    const type = CONTENT_TYPES[dot === -1 ? "" : file.slice(dot)] || "application/octet-stream";
    const immutable = !file.endsWith("latest.json");
    res.writeHead(200, {
      "content-type": type,
      "content-length": stat.size,
      "cache-control": immutable ? "public, max-age=31536000, immutable" : "no-cache"
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    createReadStream(file)
      .on("error", () => {
        try { res.destroy(); } catch { /* already gone */ }
      })
      .pipe(res);
  };
}

/**
 * Mount the plugin: register the static routes and the index tap.
 * @param ctx - plugin context carrying the webServer service.
 */
function apply(ctx) {
  const webServer = ctx.webServer;
  // 挂到插件作用域上：插件热重载/卸载时路由会被回收，否则重新加载会撞
  // "webserver: duplicate exact route"（因为旧路由还挂在 server 上）
  const bind = (register) => {
    const wrapped = () => register();
    return typeof ctx.effect === "function" ? ctx.effect(wrapped) : wrapped();
  };
  const route = (r) => bind(() => webServer.register(r));

  route({
    kind: "exact",
    path: CLIENT_SCRIPT,
    handler: assetHandler("../assets/bd2-avatar.js", "text/javascript; charset=utf-8")
  });

  route({
    kind: "prefix",
    path: ASSETS_PREFIX,
    handler: (req, res) => {
      let pathname;
      try {
        pathname = decodeURIComponent(new URL(req.url ?? "/", "http://assets").pathname);
      } catch {
        res.writeHead(400);
        res.end();
        return;
      }
      const file = pathname.slice(ASSETS_PREFIX.length + 1);
      if (!AVATAR_FILE.test(file) || !existsSync(fileURLToPath(new URL(`../assets/malfoy/${file}`, import.meta.url)))) {
        res.writeHead(404);
        res.end();
        return;
      }
      binaryAssetHandler(`../assets/malfoy/${file}`, "image/webp")(req, res);
    }
  });

  route({
    kind: "exact",
    path: SPINE_RUNTIME,
    handler: assetHandler("../assets/spine-player.min.js", "text/javascript; charset=utf-8")
  });

  route({
    kind: "exact",
    path: SERVICE_WORKER,
    handler: assetHandler("../assets/sw.js", "text/javascript; charset=utf-8")
  });

  route({
    kind: "prefix",
    path: OFFLINE_PREFIX,
    handler: createOfflineHandler(OFFLINE_DIR)
  });

  bind(() => webServer.tapIndex((html) => {
    if (html.includes(CLIENT_SCRIPT)) return html;
    return html.replace("</body>", `    <script src="${CLIENT_SCRIPT}"></script>\n  </body>`);
  }));

  // 启动检查：有完整快照就直接用，缺了才在后台补（不阻塞、不联网校验）
  try {
    ensureOfflineStore(OFFLINE_DIR);
  } catch (error) {
    ctx.logger?.warn?.(`live2d: offline store check failed: ${error && error.message}`);
  }
}

export { name, inject, apply, createOfflineHandler, offlineStatus, ensureOfflineStore, OFFLINE_DIR, OFFLINE_PREFIX };
