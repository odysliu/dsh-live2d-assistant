import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const plugin = await import(new URL('../lib/index.js', import.meta.url).href)

/** 挂载插件，收集路由与 index tap（不需要真实 webServer）。 */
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

function call(handler, method = 'GET') {
  const out = { status: 0, headers: {}, body: '' }
  const res = {
    writeHead(status, headers) { out.status = status; out.headers = headers ?? {} },
    end(body) { if (body !== undefined) out.body = body }
  }
  handler({ method }, res)
  return out
}

const { routes, tap } = mountPlugin()

test('serves the current client script with no-cache', () => {
  const local = readFileSync(`${ROOT}assets/bd2-avatar.js`, 'utf8')
  const res = call(routes.get('/assets/bd2-avatar.js'))
  assert.equal(res.status, 200)
  assert.equal(res.headers['content-type'], 'text/javascript; charset=utf-8')
  assert.equal(res.headers['cache-control'], 'no-cache')
  assert.equal(res.body, local, '路由必须返回磁盘上的当前内容（不做启动快照）')
  assert.equal(call(routes.get('/assets/bd2-avatar.js'), 'POST').status, 405)
  assert.equal(call(routes.get('/assets/bd2-avatar.js'), 'HEAD').body, '')
})

test('serves the bundled spine 4.2 runtime', () => {
  const res = call(routes.get('/assets/vendor/spine-player.min.js'))
  assert.equal(res.status, 200)
  assert.ok(res.body.length > 240_000 && res.body.length < 300_000, `unexpected runtime size ${res.body.length}`)
  assert.ok(res.body.includes('SpinePlayer'), 'runtime 必须是 spine-player IIFE')
})

test('injects the client script into index.html exactly once', () => {
  const html = tap('<html><body><div id="app"></div></body></html>')
  assert.ok(html.includes('<script src="/assets/bd2-avatar.js"></script>'))
  assert.equal(tap(html), html, 'index tap 必须幂等')
})

test('client script targets the new upstream site and 4.2 runtime', () => {
  const src = readFileSync(`${ROOT}assets/bd2-avatar.js`, 'utf8')
  assert.ok(src.includes("var SITE = 'https://bd2l2dviewer.jelosus1.dev/'"), '站点常量缺失')
  assert.ok(src.includes("var SPINE_VERSION = '4.2.120'"), 'runtime 版本未升级')
  assert.ok(!src.includes('jelosus2.github.io'), '不能再用已 404 的 GitHub Pages 路径')
  assert.ok(!src.includes('4.1.55'), '不能残留 4.1 runtime 引用')
  assert.ok(src.includes('resolveModel'), 'manifest 解析入口缺失')
  assert.ok(src.includes('window.__bd2'), '自检钩子缺失')
})

test('character snapshot is sorted, unique and non-trivial', () => {
  const src = readFileSync(`${ROOT}assets/bd2-avatar.js`, 'utf8')
  const rows = [...src.matchAll(/^ {2}\["(\d{6})", "([^"]*)", "([^"]*)"\],?$/gm)].map(m => m[1])
  assert.ok(rows.length >= 200, `snapshot too small: ${rows.length}`)
  assert.equal(new Set(rows).size, rows.length, '角色 id 不能重复')
  assert.deepEqual([...rows].sort(), rows, '角色表需按 id 升序，便于 diff')
  assert.ok(!rows.includes('001103'), '已下架的 001103 不应出现')
})

test('service worker caches the new host with a versioned cache', () => {
  const sw = readFileSync(`${ROOT}assets/sw.js`, 'utf8')
  assert.ok(sw.includes("'bd2-assets-v2'"))
  assert.ok(sw.includes("'bd2l2dviewer.jelosus1.dev'"))
  assert.ok(sw.includes('/assets/spine/'))
  assert.ok(sw.includes('/data/'))
  assert.ok(!sw.includes('jelosus2.github.io'), 'SW 不应继续拦截旧域名')
  assert.equal(call(routes.get('/sw.js')).status, 200)
})
