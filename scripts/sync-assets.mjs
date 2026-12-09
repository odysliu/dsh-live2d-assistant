#!/usr/bin/env node
/**
 * 把上游 BD2 L2D Viewer 的全部角色素材同步到本地并做完整性校验。
 *
 * 上游 2026-12 起是 manifest 驱动 + 内容寻址的，路径随发版变化，不能写死；
 * 这里按 data/standing-previews.json → data/prototype/<id>.json → scene JSON 解析出
 * skeleton / atlas / pages，逐个下载后按 manifest 里的 sha256 + bytes 校验。
 *
 * 用法：
 *   node scripts/sync-assets.mjs                        # 同步到 assets/offline
 *   node scripts/sync-assets.mjs --out .bd2-offline      # 换目标目录
 *   node scripts/sync-assets.mjs --verify-only           # 只校验已有文件
 *   node scripts/sync-assets.mjs --concurrency 8
 *
 * 产物：
 *   <out>/<releaseId>/<characterId>/<file>
 *   <out>/<releaseId>/manifest.json   （每个文件的 url/sha256/bytes，供运行时与校验使用）
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

const SITE = 'https://bd2l2dviewer.jelosus1.dev/'

function parseArgs(argv) {
  const out = { out: 'assets/offline', concurrency: 6, verifyOnly: false, limit: 0, quiet: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--out') out.out = argv[++i]
    else if (a === '--concurrency') out.concurrency = Number(argv[++i])
    else if (a === '--limit') out.limit = Number(argv[++i])
    else if (a === '--verify-only') out.verifyOnly = true
    else if (a === '--quiet') out.quiet = true
    else if (a === '--help' || a === '-h') {
      console.log('usage: node scripts/sync-assets.mjs [--out dir] [--concurrency n] [--limit n] [--verify-only] [--quiet]')
      process.exit(0)
    } else throw new Error(`unknown arg: ${a}`)
  }
  return out
}

const args = parseArgs(process.argv.slice(2))
const log = (...a) => { if (!args.quiet) console.log(...a) }

async function getJSON(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res.json()
}

async function pool(items, n, worker) {
  let cursor = 0
  const run = async () => {
    while (cursor < items.length) {
      const idx = cursor++
      await worker(items[idx], idx)
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, run))
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

/** 解析某个角色 standing 场景里的全部素材条目。 */
async function resolveCharacter(id) {
  const cat = await getJSON(`${SITE}data/prototype/${id}.json`)
  const item = cat.items?.[0]
  if (!item) throw new Error(`catalog 缺 item: ${id}`)
  const opt = item.options?.find(o => o.id === 'standing') ?? item.options?.[0]
  if (!opt?.sceneUrl) throw new Error(`catalog 缺 standing 场景: ${id}`)
  const scene = await getJSON(new URL(opt.sceneUrl, SITE).href)
  const media = scene.media || {}
  const ent = media.standing || media[Object.keys(media)[0]]
  if (!ent?.skeleton || !ent?.atlas) throw new Error(`场景缺 spine 素材: ${id}`)
  const files = [
    { role: 'skeleton', ...ent.skeleton },
    { role: 'atlas', ...ent.atlas },
    ...Object.entries(ent.pages || {}).map(([name, f]) => ({ role: 'page', page: name, ...f }))
  ].map(f => ({ ...f, url: new URL(f.url, SITE).href }))
  return {
    id,
    sceneUrl: new URL(opt.sceneUrl, SITE).href,
    sceneSha256: opt.sceneSha256,
    version: ent.version,
    parseScale: ent.parseScale,
    files
  }
}

const index = await getJSON(`${SITE}data/standing-previews.json`)
const release = await getJSON(`${SITE}data/content-release.json`)
const releaseId = release.releaseId || index.revision
const labels = new Map()
for (const it of index.items || []) {
  if (it.kind !== 'character' || !it.id) continue
  const label = it.label || it.id
  const cut = label.indexOf(': ')
  labels.set(it.id, cut > 0 ? [label.slice(0, cut), label.slice(cut + 2)] : [label, ''])
}
const characterIds = [...labels.keys()].sort()
const wanted = args.limit > 0 ? characterIds.slice(0, args.limit) : characterIds

log(`release ${releaseId} · 角色 ${wanted.length} / ${characterIds.length} · 目标 ${args.out}`)

const root = join(args.out, releaseId)
const resolved = []
const failures = []
await pool(wanted, args.concurrency, async id => {
  try {
    resolved.push(await resolveCharacter(id))
  } catch (e) {
    failures.push({ id, stage: 'resolve', error: String(e.message || e) })
  }
})
log(`解析完成：${resolved.length} 成功 / ${failures.length} 失败`)

let downloaded = 0
let bytes = 0
let skipped = 0
let bad = 0

await pool(resolved.flatMap(r => r.files.map(f => ({ r, f }))), args.concurrency, async ({ r, f }) => {
  const name = f.page || f.url.split('/').pop()
  const dest = join(root, r.id, name)
  try {
    let buf = null
    if (existsSync(dest)) buf = await readFile(dest)
    if (buf && f.sha256 && sha256(buf) === f.sha256 && (!f.bytes || buf.length === f.bytes)) {
      skipped++
      bytes += buf.length
      return
    }
    if (args.verifyOnly) {
      bad++
      failures.push({ id: r.id, file: name, error: buf ? 'sha256 不匹配' : '文件缺失' })
      return
    }
    const res = await fetch(f.url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    buf = Buffer.from(await res.arrayBuffer())
    if (f.bytes && buf.length !== f.bytes) throw new Error(`长度不符 ${buf.length} != ${f.bytes}`)
    if (f.sha256 && sha256(buf) !== f.sha256) throw new Error('sha256 不匹配')
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, buf)
    downloaded++
    bytes += buf.length
  } catch (e) {
    bad++
    failures.push({ id: r.id, file: name, error: String(e.message || e) })
  }
})

const manifest = {
  schemaVersion: 1,
  releaseId,
  indexRevision: index.revision,
  site: SITE,
  syncedAt: new Date().toISOString(),
  characters: resolved
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map(r => ({
      id: r.id,
      version: r.version,
      parseScale: r.parseScale,
      sceneUrl: r.sceneUrl,
      sceneSha256: r.sceneSha256,
      files: r.files.map(f => {
        const name = f.page || f.url.split('/').pop()
        return { name, role: f.role, path: `${r.id}/${name}`, sha256: f.sha256, bytes: f.bytes }
      })
    }))
}

if (resolved.length) {
  await mkdir(root, { recursive: true })
  await writeFile(join(root, 'manifest.json'), JSON.stringify(manifest, null, 1))
}

// 运行时指针：插件直接读这个文件决定「本地优先」还是回源
const complete = failures.length === 0 && manifest.characters.length === characterIds.length
const latest = {
  schemaVersion: 1,
  releaseId,
  site: SITE,
  syncedAt: manifest.syncedAt,
  complete,
  partial: !complete,
  characters: manifest.characters.map((c) => {
    const [name, costume] = labels.get(c.id) || ['', '']
    const pick = (role) => c.files.find((f) => f.role === role)
    const skel = pick('skeleton')
    const atlas = pick('atlas')
    return {
      id: c.id,
      name,
      costume,
      version: c.version,
      parseScale: c.parseScale,
      skel: `/assets/offline/${releaseId}/${skel.path}`,
      atlas: `/assets/offline/${releaseId}/${atlas.path}`,
      bytes: c.files.reduce((n, f) => n + (f.bytes || 0), 0)
    }
  })
}
if (complete || !existsSync(join(args.out, 'latest.json'))) {
  await writeFile(join(args.out, 'latest.json'), JSON.stringify(latest, null, 1))
}

const mb = n => (n / 1048576).toFixed(1)
log(`文件：新增 ${downloaded} / 命中 ${skipped} / 失败 ${bad}`)
log(`体积：${mb(bytes)} MB`)
if (failures.length) {
  log('失败明细（前 10）：')
  for (const f of failures.slice(0, 10)) log('  ', JSON.stringify(f))
  process.exitCode = 1
} else {
  log(`OK —— ${manifest.characters.length} 个角色、${manifest.characters.reduce((n, c) => n + c.files.length, 0)} 个文件全部校验通过`)
  log(`清单：${join(root, 'manifest.json')}`)
  log(`运行时指针：${join(args.out, 'latest.json')}（${complete ? 'complete' : 'partial'}）`)
}
