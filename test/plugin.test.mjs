import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { Writable } from 'node:stream'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

// 本地快照目录在模块加载时读取，所以先造好 fixture 再 import 插件
const OFFLINE_ROOT = mkdtempSync(join(tmpdir(), 'bd2-offline-'))
process.env.BD2_OFFLINE_DIR = OFFLINE_ROOT

const RELEASE = 'r1'
const CHAR = '000101'
const SKEL_BYTES = Buffer.from('FAKE-SPINE-BINARY-0123456789')
const ATLAS_TEXT = 'char000101.png\nsize:2048,1024\n'

function seedStore(root, { complete = true, dropAtlas = false } = {}) {
  mkdirSync(join(root, RELEASE, CHAR), { recursive: true })
  writeFileSync(join(root, RELEASE, CHAR, 'char000101.skel'), SKEL_BYTES)
  if (!dropAtlas) writeFileSync(join(root, RELEASE, CHAR, 'char000101.atlas'), ATLAS_TEXT)
  writeFileSync(join(root, 'latest.json'), JSON.stringify({
    schemaVersion: 1,
    releaseId: RELEASE,
    complete,
    characters: [{
      id: CHAR,
      name: 'Test',
      costume: 'Fixture',
      version: '4.2.43',
      parseScale: 0.01,
      skel: `/assets/offline/${RELEASE}/${CHAR}/char000101.skel`,
      atlas: `/assets/offline/${RELEASE}/${CHAR}/char000101.atlas`
    }]
  }))
}

seedStore(OFFLINE_ROOT)

const plugin = await import(new URL('../lib/index.js', import.meta.url).href)

function mountPlugin() {
  const routes = new Map()
  let tap
  plugin.apply({
    webServer: {
      register({ path, handler }) { routes.set(path, handler) },
      tapIndex(fn) { tap = fn }
    }
  })
  return { routes, tap }
}

/** 真实 Writable 桩：既能接 res.end(body)，也能接 createReadStream().pipe(res)。 */
function call(handler, method = 'GET', url = '/assets/bd2-avatar.js') {
  return new Promise((resolve, reject) => {
    const out = { status: 0, headers: {}, body: '' }
    const chunks = []
    const timer = setTimeout(() => reject(new Error(`no response for ${method} ${url}`)), 2000)
    const res = new Writable({
      write(chunk, _enc, cb) { chunks.push(Buffer.from(chunk)); cb() }
    })
    res.writeHead = (status, headers) => { out.status = status; out.headers = headers ?? {} }
    res.on('finish', () => {
      clearTimeout(timer)
      out.body = Buffer.concat(chunks).toString('utf8')
      resolve(out)
    })
    res.on('error', (e) => { clearTimeout(timer); reject(e) })
    handler({ method, url }, res)
  })
}

const { routes, tap } = mountPlugin()
const offline = routes.get('/assets/offline')

test('serves the current client script with no-cache', async () => {
  const local = readFileSync(new URL('../assets/bd2-avatar.js', import.meta.url), 'utf8')
  const res = await call(routes.get('/assets/bd2-avatar.js'))
  assert.equal(res.status, 200)
  assert.equal(res.headers['content-type'], 'text/javascript; charset=utf-8')
  assert.equal(res.headers['cache-control'], 'no-cache')
  assert.equal(res.body, local, '路由必须返回磁盘上的当前内容（不做启动快照）')
  assert.equal((await call(routes.get('/assets/bd2-avatar.js'), 'POST')).status, 405)
  assert.equal((await call(routes.get('/assets/bd2-avatar.js'), 'HEAD')).body, '')
})

test('serves the bundled spine 4.2 runtime', async () => {
  const res = await call(routes.get('/assets/vendor/spine-player.min.js'))
  assert.equal(res.status, 200)
  assert.ok(res.body.length > 240_000 && res.body.length < 300_000, `unexpected runtime size ${res.body.length}`)
  assert.ok(res.body.includes('SpinePlayer'), 'runtime 必须是 spine-player IIFE')
})

test('routes are bound to the plugin scope so a reload can re-register', async () => {
  // 模拟 DSH 的热重载：先 apply → effect dispose → 再 apply，不应撞 duplicate route
  const live = new Map()
  const disposers = []
  const stub = {
    webServer: {
      register(route) {
        if (live.has(route.path)) throw new Error(`webserver: duplicate exact route "${route.path}"`)
        live.set(route.path, route)
        return () => live.delete(route.path)
      },
      tapIndex() { return () => {} }
    },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
    }
  }
  plugin.apply(stub)
  assert.ok(live.size >= 3)
  for (const d of disposers.splice(0)) d()
  assert.equal(live.size, 0, '卸载后路由必须被回收')
  plugin.apply(stub)   // 重载：旧路由已回收，不应报错
  assert.ok(live.size >= 3)
})

test('serves static avatars from /assets/malfoy without shadowing the frontend /assets', async () => {
  const handler = routes.get('/assets/malfoy')
  assert.ok(handler, '缺少 /assets/malfoy prefix 路由')
  assert.equal(routes.get('/assets'), undefined, '/assets 不能被插件占用（那是前端自己的资源路径）')
  for (const file of ['malfoy.webp', 'malfoy-gown.webp', 'malfoy-tease.webp', 'malfoy-shy.webp', 'malfoy-v11-black-gown-front.webp', 'malfoy-v21-black-gown-back.webp', 'malfoy-v37-black-gown-1930s-halfup.webp', 'malfoy-v38-black-gown-1930s-lowpony.webp', 'malfoy-v14-2d-uniform-back.webp', 'malfoy-v17-acg-uniform-front.webp', 'malfoy-v25-acg-uniform-back.webp', 'malfoy-v20-lace-wedding.webp', 'malfoy-v26-casual.webp', 'malfoy-v35-wedding-1930s-lowpony.webp', 'malfoy-v51-heart-side.webp', 'malfoy-v52-hands-lookdown.webp', 'malfoy-v56-spin-turn-natural.webp', 'malfoy-v54-chair-tilt.webp', 'malfoy-v40-black-gown-match.webp', 'malfoy-v43-hand-earring.webp', 'malfoy-v45-glove.webp', 'malfoy-v48-back-upright.webp', 'malfoy-v60-front-strapless.webp', 'malfoy-v61-back.webp', 'malfoy-v62-side.webp']) {
    const res = await call(handler, 'GET', `/assets/malfoy/${file}`)
    assert.equal(res.status, 200, file)
    assert.equal(res.headers['content-type'], 'image/webp')
    const size = readFileSync(new URL(`../assets/malfoy/${file}`, import.meta.url)).length
    assert.equal(res.headers['content-length'], size)
    assert.ok(size > 100_000 && size < 600_000, `unexpected ${file} size ${size}`)
  }
  assert.equal((await call(handler, 'GET', '/assets/malfoy/package.json')).status, 404)
  assert.equal((await call(handler, 'GET', '/assets/malfoy/missing.webp')).status, 404)
})

test('injects the client script into index.html exactly once', async () => {
  const html = tap('<html><body><div id="app"></div></body></html>')
  assert.ok(html.includes('<script src="/assets/bd2-avatar.js"></script>'))
  assert.equal(tap(html), html, 'index tap 必须幂等')
})

test('client script targets the new upstream site and 4.2 runtime', async () => {
  const src = readFileSync(new URL('../assets/bd2-avatar.js', import.meta.url), 'utf8')
  assert.ok(src.includes("var SITE = 'https://bd2l2dviewer.jelosus1.dev/'"), '站点常量缺失')
  assert.ok(src.includes("var SPINE_VERSION = '4.2.120'"), 'runtime 版本未升级')
  assert.ok(!src.includes('jelosus2.github.io'), '不能再用已 404 的 GitHub Pages 路径')
  assert.ok(!src.includes('4.1.55'), '不能残留 4.1 runtime 引用')
  assert.ok(src.includes('resolveModel'), 'manifest 解析入口缺失')
  assert.ok(src.includes('loadLocalManifest'), '本地快照优先逻辑缺失')
  assert.ok(src.includes("var STATIC_CHAR = ['malfoy'"), '初始形象缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy.webp'"), '初始形象图片路径缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-gown.webp'"), '换装动作图片路径缺失')
  assert.ok(src.includes("name: '黑色礼裙'"), '换装动作未注册')
  assert.ok(src.includes("'/assets/malfoy/malfoy-tease.webp'"), '第三个动作图片路径缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-shy.webp'"), '第四个动作图片路径缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v11-black-gown-front.webp'"), '黑礼裙正面缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v21-black-gown-back.webp'"), '黑礼裙背面缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v14-2d-uniform-back.webp'"), '2D 校服回眸缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v20-lace-wedding.webp'"), '蕾丝婚纱缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v35-wedding-1930s-lowpony.webp'"), '1930s 婚纱缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v51-heart-side.webp'"), '按心口姿势缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v54-chair-tilt.webp'"), '侧坐木椅姿势缺失')
  assert.ok(src.includes("'/assets/malfoy/malfoy-v40-black-gown-match.webp'"), 'Foyege 母版缺失')
  assert.ok(src.includes('window.__bd2'), '自检钩子缺失')
})

test('character snapshot is sorted, unique and non-trivial', async () => {
  const src = readFileSync(new URL('../assets/bd2-avatar.js', import.meta.url), 'utf8')
  const rows = [...src.matchAll(/^ {2}\["(\d{6})", "([^"]*)", "([^"]*)"\],?$/gm)].map(m => m[1])
  assert.ok(rows.length >= 200, `snapshot too small: ${rows.length}`)
  assert.equal(new Set(rows).size, rows.length, '角色 id 不能重复')
  assert.deepEqual([...rows].sort(), rows, '角色表需按 id 升序，便于 diff')
  assert.ok(!rows.includes('001103'), '已下架的 001103 不应出现')
})

test('service worker caches the new host with a versioned cache', async () => {
  const sw = readFileSync(new URL('../assets/sw.js', import.meta.url), 'utf8')
  assert.ok(sw.includes("'bd2-assets-v2'"))
  assert.ok(sw.includes("'bd2l2dviewer.jelosus1.dev'"))
  assert.ok(sw.includes('/assets/spine/'))
  assert.ok(sw.includes('/data/'))
  assert.ok(!sw.includes('jelosus2.github.io'), 'SW 不应继续拦截旧域名')
  assert.equal((await call(routes.get('/sw.js'))).status, 200)
})

test('offline route serves snapshot files with immutable caching', async () => {
  assert.ok(offline, '缺少 /assets/offline prefix 路由')
  const res = await call(offline, 'GET', `/assets/offline/${RELEASE}/${CHAR}/char000101.skel`)
  assert.equal(res.status, 200)
  assert.equal(res.headers['content-type'], 'application/octet-stream')
  assert.equal(res.headers['content-length'], SKEL_BYTES.length)
  assert.match(res.headers['cache-control'], /immutable/)

  const atlas = await call(offline, 'GET', `/assets/offline/${RELEASE}/${CHAR}/char000101.atlas`)
  assert.equal(atlas.headers['content-type'], 'text/plain; charset=utf-8')

  const latest = await call(offline, 'GET', '/assets/offline/latest.json')
  assert.equal(latest.headers['cache-control'], 'no-cache', 'latest.json 会被覆盖，不能长缓存')

  assert.equal((await call(offline, 'HEAD', `/assets/offline/${RELEASE}/${CHAR}/char000101.skel`)).body, '')
  assert.equal((await call(offline, 'POST', '/assets/offline/latest.json')).status, 405)
})

test('offline route rejects traversal, dotfiles and missing files', async () => {
  assert.equal((await call(offline, 'GET', `/assets/offline/${RELEASE}/%2e%2e%2f%2e%2e%2fetc%2fpasswd`)).status, 404)
  assert.equal((await call(offline, 'GET', '/assets/offline/.sync-state.json')).status, 404)
  assert.equal((await call(offline, 'GET', `/assets/offline/${RELEASE}/${CHAR}/nope.skel`)).status, 404)
  assert.equal((await call(offline, 'GET', `/assets/offline/${RELEASE}`)).status, 404, '目录不应当成文件返回')
})

test('offlineStatus detects a usable snapshot and its absence', async () => {
  const status = plugin.offlineStatus(OFFLINE_ROOT)
  assert.equal(status.ready, true)
  assert.equal(status.releaseId, RELEASE)
  assert.equal(status.characters, 1)

  const empty = mkdtempSync(join(tmpdir(), 'bd2-empty-'))
  assert.equal(plugin.offlineStatus(empty).ready, false)

  const broken = mkdtempSync(join(tmpdir(), 'bd2-broken-'))
  seedStore(broken, { dropAtlas: true })
  assert.deepEqual(plugin.offlineStatus(broken).reason, 'missing-file')
})

test('ensureOfflineStore spawns a background sync only when needed and not recently attempted', async () => {
  const empty = mkdtempSync(join(tmpdir(), 'bd2-sync-'))
  const calls = []
  const fakeSpawn = (...args) => { calls.push(args); return { unref() {} } }

  const first = plugin.ensureOfflineStore(empty, { spawnSync: fakeSpawn, now: 1_000_000 })
  assert.equal(first.started, true)
  assert.equal(calls.length, 1)
  assert.ok(calls[0][1].includes('--out'), '必须把目标目录传给同步脚本')

  const second = plugin.ensureOfflineStore(empty, { spawnSync: fakeSpawn, now: 1_000_000 + 60_000 })
  assert.equal(second.skipped, 'recent', '6 小时内不重复拉起')
  assert.equal(calls.length, 1)

  const ready = plugin.ensureOfflineStore(OFFLINE_ROOT, { spawnSync: fakeSpawn, now: 9_999_999 })
  assert.equal(ready.ready, true)
  assert.equal(calls.length, 1, '已有完整快照时不应拉起同步')
})
