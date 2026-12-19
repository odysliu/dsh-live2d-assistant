import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { test } from 'node:test'

const SRC = readFileSync(new URL('../assets/bd2-avatar.js', import.meta.url), 'utf8')

const LOCAL_MANIFEST = {
  schemaVersion: 1,
  releaseId: 'r1',
  complete: true,
  characters: [{
    id: '000101',
    name: 'Lathel',
    costume: 'Herb Tracker',
    version: '4.2.43',
    parseScale: 0.01,
    skel: '/assets/offline/r1/000101/char000101.skel',
    atlas: '/assets/offline/r1/000101/char000101.atlas'
  }]
}

const CDN_CATALOG = {
  items: [{ id: '009999', options: [{ id: 'standing', sceneUrl: 'data/prototype/abc/scenes/009999-standing.json' }] }]
}
const CDN_SCENE = {
  media: {
    standing: {
      version: '4.2.43',
      parseScale: 0.01,
      skeleton: { url: 'assets/spine/prototype/abc/009999/char009999.skel' },
      atlas: { url: 'assets/spine/prototype/abc/009999/char009999.atlas' }
    }
  }
}

/** 在 vm 里跑客户端脚本（readyState=loading → 不触发 boot），并统计上游请求。 */
function loadClient() {
  const hits = []
  const noop = () => {}
  const ctx = {
    console,
    URL,
    Response,
    Promise,
    Math,
    Date,
    JSON,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    fetch: async (url) => {
      hits.push(String(url))
      if (String(url).endsWith('/assets/offline/latest.json')) return new Response(JSON.stringify(LOCAL_MANIFEST))
      if (String(url).includes('data/prototype/009999.json')) return new Response(JSON.stringify(CDN_CATALOG))
      if (String(url).includes('scenes/009999-standing.json')) return new Response(JSON.stringify(CDN_SCENE))
      return new Response('not found', { status: 404 })
    },
    document: {
      readyState: 'loading',
      addEventListener: noop,
      createElement: () => ({ style: {}, className: '', appendChild: noop, remove: noop }),
      head: { appendChild: noop },
      body: null
    },
    navigator: {},
    localStorage: {
      _s: new Map(),
      getItem(k) { return this._s.has(k) ? this._s.get(k) : null },
      setItem(k, v) { this._s.set(k, String(v)) }
    },
    addEventListener: noop
  }
  ctx.window = ctx
  vm.createContext(ctx)
  vm.runInContext(SRC, ctx, { filename: 'bd2-avatar.js' })
  return { bd2: ctx.__bd2, hits }
}

test('local snapshot wins over the CDN', async () => {
  const { bd2, hits } = loadClient()
  const roster = bd2.roster()
  assert.equal(roster.length, 214, '初始形象 + 213 个上游角色')
  assert.equal(roster[0][0], 'malfoy', '初始形象必须排在菜单最上面')
  assert.equal(bd2.staticChar[0], 'malfoy')
  assert.equal(bd2.staticActions.length, 25, '二十五个动作：四个基础 + 十张定稿 + 八张 Foyege + 三视图 3 张')
  assert.equal(bd2.staticActions[1].src, '/assets/malfoy/malfoy-gown.webp')
  assert.equal(bd2.staticActions[2].src, '/assets/malfoy/malfoy-tease.webp')
  assert.equal(bd2.staticActions[3].src, '/assets/malfoy/malfoy-shy.webp')
  assert.equal(bd2.staticActions[4].src, '/assets/malfoy/malfoy-v11-black-gown-front.webp')
  assert.equal(bd2.staticActions[5].src, '/assets/malfoy/malfoy-v21-black-gown-back.webp')
  assert.equal(bd2.staticActions[9].src, '/assets/malfoy/malfoy-v17-acg-uniform-front.webp')
  assert.equal(bd2.staticActions[13].src, '/assets/malfoy/malfoy-v35-wedding-1930s-lowpony.webp')
  assert.equal(bd2.staticActions[14].src, '/assets/malfoy/malfoy-v40-black-gown-match.webp')
  assert.equal(bd2.staticActions[15].src, '/assets/malfoy/malfoy-v43-hand-earring.webp')
  assert.equal(bd2.staticActions[16].src, '/assets/malfoy/malfoy-v45-glove.webp')
  assert.equal(bd2.staticActions[17].src, '/assets/malfoy/malfoy-v48-back-upright.webp')
  assert.equal(bd2.staticActions[18].src, '/assets/malfoy/malfoy-v51-heart-side.webp')
  assert.equal(bd2.staticActions[19].src, '/assets/malfoy/malfoy-v52-hands-lookdown.webp')
  assert.equal(bd2.staticActions[20].src, '/assets/malfoy/malfoy-v54-chair-tilt.webp')
  assert.equal(bd2.staticActions[21].src, '/assets/malfoy/malfoy-v56-spin-turn-natural.webp')
  assert.equal(bd2.staticActions[22].src, '/assets/malfoy/malfoy-v60-front-strapless.webp')
  assert.equal(bd2.staticActions[23].src, '/assets/malfoy/malfoy-v61-back.webp')
  assert.equal(bd2.staticActions[24].src, '/assets/malfoy/malfoy-v62-side.webp')

  const local = await bd2.loadLocalManifest()
  assert.equal(local.releaseId, 'r1')
  assert.equal(local.byId['000101'].name, 'Lathel')

  hits.length = 0
  const model = await bd2.resolveModel('000101')
  assert.equal(model.source, 'local')
  assert.equal(model.skel, '/assets/offline/r1/000101/char000101.skel')
  assert.equal(model.atlas, '/assets/offline/r1/000101/char000101.atlas')
  assert.equal(model.scale, 0.01)
  assert.deepEqual(hits, [], '本地命中时不应再访问上游')

  hits.length = 0
  const remote = await bd2.resolveModel('009999')
  assert.equal(remote.source, 'remote')
  assert.match(remote.skel, /^https:\/\/bd2l2dviewer\.jelosus1\.dev\/assets\/spine\//)
  assert.equal(remote.scale, 0.01)
  assert.equal(hits.length, 2, '缺失时回源：catalog + scene 两次请求')
})

test('double-click zoom always stays inside the viewport', () => {
  const { bd2 } = loadClient()
  for (const [vw, vh] of [[1440, 900], [1280, 720], [390, 844], [1024, 1366]]) {
    for (const ba of [0.5, 1, 1.5, 2, 3]) {
      const { w, h } = bd2.fitZoom(ba, vw, vh)
      assert.ok(h > 0 && w > 0, `非正尺寸 ${vw}x${vh} ba=${ba}`)
      assert.ok(h <= vh - 28, `高度越过视口: ${h} > ${vh - 28} (${vw}x${vh} ba=${ba})`)
      assert.ok(w <= vw - 32, `宽度越过视口: ${w} > ${vw - 32} (${vw}x${vh} ba=${ba})`)
      assert.ok(Math.abs(w / h - 1 / ba) < 0.02, `比例失真 ba=${ba}`)
    }
  }
  // 同尺寸下放大必须比默认面板更高
  const baseH = Math.min(Math.max(360, 900 * 0.68), 640)
  assert.ok(bd2.fitZoom(2, 1440, 900).h > baseH)
})

test('missing local manifest degrades to the CDN without breaking', async () => {
  const { bd2 } = loadClient()
  // 直接调用 resolveModel（未 loadLocalManifest）→ 走上游
  const model = await bd2.resolveModel('009999')
  assert.equal(model.source, 'remote')
  assert.equal(bd2.local(), null)
})
