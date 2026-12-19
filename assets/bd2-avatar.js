/*!
 * BD2 每日立绘 · 直接渲染进 DSH 会话区（spine，无 UI、背景透明）
 * 资源: https://bd2l2dviewer.jelosus1.dev/ （上游 2026-12 迁到 Cloudflare Pages，manifest 驱动）
 * 渲染: @esotericsoftware/spine-player 4.2.120（素材统一为 Spine 4.2.43）
 * 逻辑: 按本地日期选角色，每天 0 点轮换；只渲染角色本身，无按钮无菜单
 */
(function () {
  'use strict';
  // 角色表快照：BD2-L2D-Viewer release 2026-12-03（data/standing-previews.json，213 个角色）。
  // 运行时会从上游重新拉取清单覆盖（见 loadRoster），这里只是离线回退 + 首次启动的兜底。
  var CHARS = [
  ["000101", "Lathel", "Herb Tracker"],
  ["000102", "Lathel", "Lonely Survivor"],
  ["000103", "Lathel", "Homunculus"],
  ["000104", "Lathel", "Dark Knight"],
  ["000105", "Lathel", "Promise of Vengeance"],
  ["000106", "Lathel", "Pool Party"],
  ["000201", "Justia", "Knight of Blood"],
  ["000202", "Justia", "White Reaper"],
  ["000203", "Justia", "Blood Glutton"],
  ["000204", "Justia", "Kendo Club"],
  ["000206", "Justia", "Pool Party"],
  ["000296", "Justia", "Hot Summer Dream"],
  ["000301", "Scheherazade", "The Lapis Witch"],
  ["000303", "Scheherazade", "The Magic School Professor"],
  ["000304", "Scheherazade", "Code Name S"],
  ["000306", "Scheherazade", "Pool Party"],
  ["000396", "Scheherazade", "Deliberate Ace"],
  ["000401", "Gray", "The Sharpshooter of the Mist"],
  ["000402", "Gray", "B-Rank Manager"],
  ["000403", "Gray", "Vanguard"],
  ["000406", "Gray", "Pool Party"],
  ["000501", "Rou", "White Cat"],
  ["000502", "Rou", "Red Riding Hood"],
  ["000504", "Rou", "Nature's Claw"],
  ["000506", "Rou", "Stray Cat"],
  ["000601", "Olstein", "The Fiend Scholar"],
  ["000604", "Olstein", "Sage of Blue Clouds"],
  ["000701", "Eclipse", "Dimension Witch"],
  ["000706", "Eclipse", "Nightmare Bunny"],
  ["000707", "Eclipse", "Beach Vacation"],
  ["000708", "Eclipse", "Dream Bride"],
  ["000801", "Rubia", "Thorn of the Desert"],
  ["000804", "Rubia", "The Empress of the Ocean"],
  ["000806", "Rubia", "Maid Name C"],
  ["000807", "Rubia", "Maid Bikini"],
  ["001001", "Sylvia", "Desert Flower"],
  ["001002", "Sylvia", "The Sword Queen"],
  ["001004", "Sylvia", "Admiral"],
  ["001006", "Sylvia", "Bikini Agent"],
  ["001092", "Sylvia", "Crimson Lotus"],
  ["001101", "Teresse", "Angel of Destruction"],
  ["001106", "Teresse", "Medical Club"],
  ["001107", "Teresse", "Beachside Angel"],
  ["001197", "Teresse", "Milky Bikini"],
  ["001201", "Liatris", "Rodev's Star"],
  ["001206", "Liatris", "Neon Stalker"],
  ["001207", "Liatris", "Maid Name R"],
  ["001297", "Liatris", "Sweet Temptation"],
  ["002401", "Diana", "Adventurer of the Unknown"],
  ["002403", "Diana", "Magical Innovator"],
  ["002406", "Diana", "Anti-dystopia"],
  ["003001", "Layla", "Anvil of Creation"],
  ["003101", "Elpis", "Hand of Salvation"],
  ["003201", "Loen", "Last Hope"],
  ["003202", "Loen", "Track and Field Team"],
  ["003203", "Loen", "Celebrity Bunny"],
  ["003301", "Nebris", "Labyrinth Gatekeeper"],
  ["003302", "Nebris", "Laid-back Lifeguard"],
  ["003303", "Nebris", "New Hire"],
  ["003392", "Nebris", "Lucky Bikini"],
  ["003401", "Morpeah", "Beach Vacation"],
  ["003402", "Morpeah", "Daydream Bunny"],
  ["003403", "Morpeah", "Apostle"],
  ["003501", "Sacred Justia", "Reclaimed Destiny"],
  ["003502", "Sacred Justia", "Pure Santa"],
  ["003601", "Olivier", "Faithful Wings"],
  ["003602", "Olivier", "Apostle"],
  ["003603", "Olivier", "Fallen Wings"],
  ["003604", "Olivier", "Retired Legend"],
  ["003694", "Olivier", "Magical Winter"],
  ["003701", "Blade", "Apostle"],
  ["003702", "Blade", "Onsen Swordfighter"],
  ["003703", "Blade", "Young Lady"],
  ["003793", "Blade", "Tender Dream"],
  ["003801", "Liberta", "Dark Saintess"],
  ["003802", "Liberta", "Onsen Manager"],
  ["003803", "Liberta", "Miracle Rose"],
  ["003892", "Liberta", "Hedonist"],
  ["003901", "Sonya", "Shadowed Dream"],
  ["003902", "Sonya", "Little Pumpkin Girl"],
  ["004001", "Darian", "Prophetic Dream"],
  ["004002", "Darian", "Bittersweet Bunny"],
  ["004091", "Darian", "Herald of Enlightenment"],
  ["004101", "Tyr", "Starlight Guardian"],
  ["004102", "Tyr", "Innocent Bunny"],
  ["004192", "Tyr", "Clumsy Wuff"],
  ["004201", "Palette", "Shattered Dream"],
  ["004202", "Palette", "Miracle Violet"],
  ["004301", "Nekyndalia", "Deadeye"],
  ["004302", "Nekyndalia", "Unraveling Mummy"],
  ["020001", "Eris", "Esteemed Adventurer"],
  ["020002", "Eris", "Your Very Own Cat"],
  ["020101", "Roxy", "Respected Master"],
  ["020102", "Roxy", "Emerging Desire"],
  ["020201", "Yomi", "Gentle Destroyer"],
  ["020301", "Yozakura", "Fist of Conviction"],
  ["020401", "Yumi", "Dancing Snowflake"],
  ["020501", "Hikage", "Kind Ruthlessness"],
  ["020601", "Goblin Slayer", "Orcbolg"],
  ["020701", "Priestess", "Earth Mother Believer"],
  ["020801", "High Elf Archer", "Daughter of Starwind"],
  ["020901", "Sword Maiden", "Supreme God Archbishop"],
  ["021001", "Ikaruga", "Noble Flame"],
  ["021101", "Kyouka Uzen", "Eternal Chains"],
  ["021201", "Tenka Izumo", "Ame-no-Mitori"],
  ["021291", "Tenka Izumo", "Special Date"],
  ["021301", "Ren Yamashiro", "Lord of the Cosmos"],
  ["021391", "Ren Yamashiro", "Role Reversal"],
  ["060301", "Alec", "The Destruction"],
  ["060302", "Alec", "Sword Breaker"],
  ["060402", "Celia", "Descendant of the Great Witch"],
  ["060403", "Celia", "Masquerade Bunny"],
  ["060501", "Anastasia", "Gentle Maid"],
  ["060502", "Anastasia", "Fire Graffiti"],
  ["060601", "Lecliss", "Killer Doll"],
  ["060602", "Lecliss", "Android Queen"],
  ["060701", "Rafina", "Steel Engine"],
  ["060702", "Rafina", "Code Name A"],
  ["060706", "Rafina", "Game Club"],
  ["060801", "Elise", "Lovely Lady"],
  ["060802", "Elise", "Code Name O"],
  ["060804", "Elise", "Naive Lady"],
  ["061001", "Helena", "Top Idol"],
  ["061002", "Helena", "B-Rank Idol"],
  ["061003", "Helena", "Sunny Inn Hand"],
  ["061092", "Helena", "Rising Star"],
  ["061101", "Eleaneer", "Piercing Magic Bow"],
  ["061102", "Eleaneer", "B-Rank Idol"],
  ["061103", "Eleaneer", "Shadow Bunny"],
  ["061302", "Dalvi", "Bright Moon"],
  ["061305", "Dalvi", "Summer Vacation"],
  ["061306", "Dalvi", "Tricky Lover"],
  ["061392", "Dalvi", "Butterfly Dream"],
  ["061402", "Zenith", "Robin Hood"],
  ["061404", "Zenith", "Poolside Guardian"],
  ["061492", "Zenith", "Stranger Bunny"],
  ["062001", "Andrew", "Loyal Butler"],
  ["062002", "Andrew", "Specialist"],
  ["063001", "Ingrid", "Kardis' Bullet"],
  ["063301", "Cynthia", "Warmth within the Severe Cold"],
  ["063401", "Julie", "Healer"],
  ["065102", "Yuri", "Whitebolt"],
  ["065103", "Yuri", "Comeback Idol"],
  ["065193", "Yuri", "Forever Mascot"],
  ["065802", "Nartas", "Anonymous Sage"],
  ["066401", "Angelica", "The Fallen"],
  ["066402", "Angelica", "Pool Party"],
  ["066403", "Angelica", "Neon Savior"],
  ["066801", "Refithea", "The Gluttonous"],
  ["066802", "Refithea", "Pure White Blessing"],
  ["066803", "Refithea", "Poolside Fairy"],
  ["066902", "Glacia", "Alice"],
  ["066906", "Glacia", "Disciplinary Committee"],
  ["066907", "Glacia", "Heavenly Guardian Successor"],
  ["067002", "Ventana", "Snow White"],
  ["067003", "Ventana", "Comeback Idol"],
  ["067004", "Ventana", "Onsen Practitioner"],
  ["067101", "Granhildr", "The Void"],
  ["067102", "Granhildr", "Comeback Idol"],
  ["067103", "Granhildr", "Boo Ghost"],
  ["067104", "Granhildr", "Combat Medic"],
  ["067201", "Venaka", "DJ"],
  ["067202", "Venaka", "Wind Dancer"],
  ["067203", "Venaka", "Cheers to Victory"],
  ["067301", "Levia", "Track and Field Captain"],
  ["067302", "Levia", "Night of Jealousy"],
  ["067303", "Levia", "Overheat"],
  ["067401", "Michaela", "Beachside Justice"],
  ["067402", "Michaela", "Queen of Signatures"],
  ["067403", "Michaela", "Acting Archbishop"],
  ["067491", "Michaela", "True Liberation"],
  ["067502", "Luvencia", "Deal Snatcher"],
  ["067503", "Luvencia", "Wild Dog"],
  ["067504", "Luvencia", "Ocean Vanguard"],
  ["067592", "Luvencia", "Override Santa"],
  ["067601", "Wilhelmina", "Iron Monarch"],
  ["067603", "Wilhelmina", "Water Park Queen"],
  ["067604", "Wilhelmina", "Frozen Queen"],
  ["067701", "Granadair", "Shrine Maiden of Purification"],
  ["067702", "Granadair", "Queen of Gluttis"],
  ["067801", "Mamonir", "Night of Death"],
  ["067803", "Mamonir", "Miracle Marine"],
  ["067804", "Mamonir", "Miracle Santa"],
  ["067901", "Aquila", "Savage Warrior"],
  ["067902", "Aquila", "Sealed Desires"],
  ["068001", "Valze", "Night of Betrayal"],
  ["068002", "Valze", "Dominant Santa"],
  ["100101", "Gynt", "Lugo Hunter"],
  ["100201", "Fred", "Lugo Defense Force"],
  ["100301", "Lisianne", "Wandering Priest"],
  ["100401", "Remnunt", "Combat Doctor"],
  ["100501", "Wiggle", "Bomb Fanatic"],
  ["100502", "Wiggle", "Bomb in the Hoodie"],
  ["100601", "Lucrezia", "Seductive Wings"],
  ["100801", "Bernie", "Righteous Raider Girl"],
  ["101101", "Seir", "Demon's Daughter"],
  ["101102", "Seir", "B-Rank Idol"],
  ["101103", "Seir", "New Hire"],
  ["101201", "Jayden", "Beautiful Girl Devotee"],
  ["101202", "Jayden", "Manga Research Club"],
  ["101301", "Emma", "Haggard Delinquent"],
  ["101302", "Emma", "School Queen"],
  ["101401", "Samay", "Kind Liberator"],
  ["101402", "Samay", "Kind Student"],
  ["101501", "Kry", "Liberated Marauder"],
  ["101502", "Kry", "Violent Student"],
  ["101601", "Celia", "The Curse"],
  ["103201", "Carlson", "The Mercenary Knight"],
  ["103301", "Lydia", "Apprentice Spearman"],
  ["103401", "Rigenette", "Little Hunter"],
  ["103501", "Beatrice", "The Mighty Warrior of the Tribe"],
  ["103601", "Maria", "Archmage"],
  ["103701", "Arines", "Priest of Vitality"]
  ];
  // 渲染库多源加载：本地 dist 优先（同源零网络依赖），unpkg / jsdelivr 备用。
  // 上游 2026-12 把素材全部重导为 Spine 4.2.43，4.1 runtime 读不了，必须跟 4.2 线。
  var SPINE_VERSION = '4.2.120';
  var SPINE_CDNS = [
    '/assets/vendor/spine-player.min.js',
    'https://unpkg.com/@esotericsoftware/spine-player@' + SPINE_VERSION + '/dist/iife/spine-player.min.js',
    'https://cdn.jsdelivr.net/npm/@esotericsoftware/spine-player@' + SPINE_VERSION + '/dist/iife/spine-player.min.js'
  ];
  // 上游站点 2026-12-04 迁到 Cloudflare Pages（GitHub Pages 只剩跳转页），素材改为
  // manifest 驱动：data/prototype/<id>.json → scene → media（skel/atlas 带 revision 前缀）。
  var SITE = 'https://bd2l2dviewer.jelosus1.dev/';
  // 插件自带的本地全量快照（scripts/sync-assets.mjs 产出，由 host 端 prefix 路由提供）
  var OFFLINE_PREFIX = '/assets/offline/';
  var LOCAL = null;
  var ROSTER_URL = SITE + 'data/standing-previews.json';
  var ROSTER_KEY = 'bd2-roster-v2';
  var ROSTER_TTL = 7 * 24 * 60 * 60 * 1000;
  // 初始形象：本地静态立绘（assets/malfoy/*.webp），常驻角色表第一位
  var STATIC_CHAR = ['malfoy', '马尔芙', '初始形象'];
  // 初始形象的动作 = 换装；第一项是默认姿
  var STATIC_ACTIONS = [
    { name: '墨绿礼裙', src: '/assets/malfoy/malfoy.webp' },
    { name: '黑色礼裙', src: '/assets/malfoy/malfoy-gown.webp' },
    { name: '得意浅笑', src: '/assets/malfoy/malfoy-tease.webp' },
    { name: '垂眸含羞', src: '/assets/malfoy/malfoy-shy.webp' },
    { name: '黑礼裙·正面', src: '/assets/malfoy/malfoy-v11-black-gown-front.webp' },
    { name: '黑礼裙·背面', src: '/assets/malfoy/malfoy-v21-black-gown-back.webp' },
    { name: '1930s黑礼服·半扎', src: '/assets/malfoy/malfoy-v37-black-gown-1930s-halfup.webp' },
    { name: '1930s黑礼服·低马尾', src: '/assets/malfoy/malfoy-v38-black-gown-1930s-lowpony.webp' },
    { name: '2D校服·回眸', src: '/assets/malfoy/malfoy-v14-2d-uniform-back.webp' },
    { name: 'ACG校服·正面', src: '/assets/malfoy/malfoy-v17-acg-uniform-front.webp' },
    { name: 'ACG校服·背面', src: '/assets/malfoy/malfoy-v25-acg-uniform-back.webp' },
    { name: '蕾丝婚纱', src: '/assets/malfoy/malfoy-v20-lace-wedding.webp' },
    { name: '蓝衬衫日常', src: '/assets/malfoy/malfoy-v26-casual.webp' },
    { name: '1930s婚纱·低马尾', src: '/assets/malfoy/malfoy-v35-wedding-1930s-lowpony.webp' },
    { name: 'Foyege黑礼服·母版', src: '/assets/malfoy/malfoy-v40-black-gown-match.webp' },
    { name: 'Foyege黑礼服·抚耳坠', src: '/assets/malfoy/malfoy-v43-hand-earring.webp' },
    { name: 'Foyege黑礼服·整理手套', src: '/assets/malfoy/malfoy-v45-glove.webp' },
    { name: 'Foyege黑礼服·背身回望', src: '/assets/malfoy/malfoy-v48-back-upright.webp' },
    { name: 'Foyege黑礼服·按心口', src: '/assets/malfoy/malfoy-v51-heart-side.webp' },
    { name: 'Foyege黑礼服·双手交叠', src: '/assets/malfoy/malfoy-v52-hands-lookdown.webp' },
    { name: 'Foyege黑礼服·侧坐木椅', src: '/assets/malfoy/malfoy-v54-chair-tilt.webp' },
    { name: 'Foyege黑礼服·旋转舞步', src: '/assets/malfoy/malfoy-v56-spin-turn-natural.webp' },
    { name: 'Foyege黑礼服·正面', src: '/assets/malfoy/malfoy-v60-front-strapless.webp' },
    { name: 'Foyege黑礼服·背面', src: '/assets/malfoy/malfoy-v61-back.webp' },
    { name: 'Foyege黑礼服·侧面', src: '/assets/malfoy/malfoy-v62-side.webp' }
  ];
  var PANEL_W = 'clamp(240px, 24vw, 340px)';

  var state = { container: null, player: null, char: null, obs: null, loaded: false, cam: null, bounds: null, anims: null, animIdx: 0, zoomed: false, clickTimer: null, suppressClick: false, drag: null };

  function todayKey() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  // fmix32 收尾混合：旧实现 (k*C)^(h>>>16) 的低位相关性太强，按日期取模后
  // 分布严重偏斜（204 个角色两年只轮到 102 个）。换成 murmur3 的 fmix32 后
  // 两年可覆盖 200/204，十年 204/204。
  function pickIndex() {
    var h = todayKey() >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) % DAILY.length;
  }

  // ---- 角色清单：初始形象置顶 + 上游角色（优先上次拉到的版本，回退内置快照）----
  var DAILY = CHARS;
  var ROSTER = [STATIC_CHAR].concat(CHARS);

  // 上游清单条目 → [id, 角色名, 服装名]
  function rosterFromIndex(idx) {
    var items = (idx && idx.items) || [];
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || it.kind !== 'character' || !it.id) continue;
      var label = it.label || it.id;
      var cut = label.indexOf(': ');
      out.push(cut > 0 ? [it.id, label.slice(0, cut), label.slice(cut + 2)] : [it.id, label, '']);
    }
    out.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return out;
  }

  function loadRoster() {
    try {
      var raw = window.localStorage && localStorage.getItem(ROSTER_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.items && o.items.length) {
          if (Date.now() - (o.ts || 0) > ROSTER_TTL) refreshRoster();
          return o.items;
        }
      }
    } catch (e) {}
    refreshRoster();
    return CHARS;
  }

  // 后台刷新：只写缓存，下次页面加载生效（避免当天角色中途跳变）
  function refreshRoster() {
    fetchJSON(ROSTER_URL).then(function (idx) {
      var items = rosterFromIndex(idx);
      if (!items.length) return;
      try {
        localStorage.setItem(ROSTER_KEY, JSON.stringify({ ts: Date.now(), items: items }));
      } catch (e) {}
    }).catch(function () {});
  }

  function absUrl(u) {
    return /^https?:/i.test(u) ? u : SITE + String(u).replace(/^\//, '');
  }

  function fetchJSON(url) {
    return fetch(url, { credentials: 'omit' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
  }

  // 读本地快照指针；没有就当没有（回源上游）
  function loadLocalManifest() {
    return fetchJSON(OFFLINE_PREFIX + 'latest.json').then(function (m) {
      var byId = {};
      (m && m.characters || []).forEach(function (c) { if (c && c.id) byId[c.id] = c; });
      LOCAL = { releaseId: m.releaseId, complete: m.complete !== false, byId: byId };
      return LOCAL;
    }).catch(function () {
      LOCAL = null;
      return null;
    });
  }

  // 解析某个角色当天的 standing 场景 → spine 素材地址 + 解析缩放
  function resolveModel(id) {
    var local = LOCAL && LOCAL.byId[id];
    if (local && local.skel && local.atlas) {
      // 本地快照优先：同源、已校验、离线可用
      return Promise.resolve({
        skel: local.skel,
        atlas: local.atlas,
        version: local.version || '',
        scale: local.parseScale > 0 ? local.parseScale : 1,
        source: 'local'
      });
    }
    return fetchJSON(SITE + 'data/prototype/' + id + '.json').then(function (cat) {
      var item = cat && cat.items && cat.items[0];
      var opts = (item && item.options) || [];
      var opt = null;
      for (var i = 0; i < opts.length; i++) if (opts[i].id === 'standing') opt = opts[i];
      if (!opt) opt = opts[0];
      if (!opt || !opt.sceneUrl) throw new Error('catalog 里没有可用场景: ' + id);
      return fetchJSON(absUrl(opt.sceneUrl));
    }).then(function (scene) {
      var media = (scene && scene.media) || {};
      var ent = media.standing || media[Object.keys(media)[0]];
      if (!ent || !ent.skeleton || !ent.atlas) throw new Error('场景里没有 spine 素材: ' + id);
      return {
        skel: absUrl(ent.skeleton.url),
        atlas: absUrl(ent.atlas.url),
        version: ent.version || '',
        // 上游把模型按 1/100 导出，场景用 parseScale 声明解析缩放
        scale: ent.parseScale > 0 ? ent.parseScale : 1,
        source: 'remote'
      };
    });
  }

  var STYLE = [
    '#bd2-live{position:fixed;top:14px;right:16px;width:clamp(240px,22vw,320px);height:min(62vh,540px);z-index:9999;pointer-events:none;display:flex;align-items:flex-end;justify-content:center;overflow:visible}',
    '#bd2-live canvas{pointer-events:auto;cursor:pointer}',
    '#bd2-live .bd2-static{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;pointer-events:auto;user-select:none;-webkit-user-drag:none;z-index:1;will-change:transform;animation:bd2-breath 5.5s ease-in-out infinite}',
    '#bd2-live .bd2-glow{position:absolute;inset:-10% -55% 42% -55%;border-radius:50%;pointer-events:none;z-index:0;opacity:.28;will-change:opacity,transform;background:radial-gradient(closest-side,rgba(120,235,190,.75),rgba(90,180,255,.30) 55%,transparent 80%);filter:blur(34px);animation:bd2-glow 6s ease-in-out infinite}',
    '@keyframes bd2-breath{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-6px) scale(1.004)}}',
    '@keyframes bd2-glow{0%,100%{opacity:.20;transform:scale(.95)}50%{opacity:.50;transform:scale(1.07)}}',
    '@media (prefers-reduced-motion: reduce){#bd2-live .bd2-static,#bd2-live .bd2-glow{animation:none}}',
    '#bd2-live .bd2-menu{position:absolute;top:0;right:calc(100% + 8px);width:206px;max-height:100%;display:flex;flex-direction:column;background:rgba(10,20,38,.95);border:1px solid rgba(120,170,220,.32);border-radius:10px;overflow:hidden;pointer-events:auto;z-index:10001;box-shadow:0 10px 26px rgba(5,12,25,.55);font-family:"PingFang SC",system-ui,sans-serif;animation:bd2-in .15s ease both}',
    '#bd2-live .bd2-menu .bd2-head{flex:0 0 auto;padding:8px 10px;font-size:11px;font-weight:600;color:#e8f1fb;border-bottom:1px solid rgba(120,170,220,.18);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#bd2-live .bd2-menu .bd2-sec{flex:0 0 auto;padding:6px 10px 3px;font-size:10px;color:#7fd0ff;letter-spacing:.5px}',
    '#bd2-live .bd2-menu .bd2-list{overflow-y:auto;flex:1;min-height:36px;padding:2px 6px 6px}',
    '#bd2-live .bd2-menu .bd2-list button{display:block;width:100%;text-align:left;background:transparent;border:0;color:#c6d8ee;font:11px/1.6 "PingFang SC",system-ui,sans-serif;padding:3px 8px;border-radius:6px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#bd2-live .bd2-menu .bd2-list button:hover{background:rgba(120,170,220,.18);color:#fff}',
    '#bd2-live .bd2-menu .bd2-list button.active{background:rgba(90,160,230,.3);color:#fff}',
    '#bd2-live .bd2-menu .bd2-list::-webkit-scrollbar{width:6px}',
    '#bd2-live .bd2-menu .bd2-list::-webkit-scrollbar-thumb{background:rgba(120,170,220,.3);border-radius:3px}',
    '#bd2-live canvas,#bd2-live .spine-player{width:100% !important;height:100% !important}',
    '#bd2-live .bd2-load{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:26px;height:26px;border:3px solid rgba(140,175,215,.18);border-top-color:rgba(140,175,215,.75);border-radius:50%;animation:bd2-spin .8s linear infinite}',
    '@keyframes bd2-spin{to{transform:translate(-50%,-50%) rotate(360deg)}}',
    '#bd2-live.bd2-hide{display:none}'
  ].join('\n');

  // 面板内状态文字（跟随 spinner 显示加载到哪一步）
  function clearStatus() {
    if (!state.container) return;
    var t = state.container.querySelector('.bd2-status');
    if (t) t.remove();
  }

  function setStatus(text) {
    if (!state.container) return;
    var t = state.container.querySelector('.bd2-status');
    if (!t) {
      t = document.createElement('div');
      t.className = 'bd2-status';
      t.style.cssText = 'position:absolute;left:50%;top:calc(45% + 26px);transform:translateX(-50%);font:10.5px/1.5 "PingFang SC",system-ui,sans-serif;color:#8fa9c8;text-align:center;white-space:nowrap';
      state.container.appendChild(t);
    }
    t.textContent = text;
  }

  function loadSpineLib() {
    if (window.spine && window.spine.SpinePlayer) return Promise.resolve(window.spine);
    return new Promise(function (resolve, reject) {
      var idx = 0;
      function tryNext() {
        if (idx >= SPINE_CDNS.length) { reject(new Error('渲染库全部源加载失败')); return; }
        var s = document.createElement('script');
        s.src = SPINE_CDNS[idx++];
        var done = false;
        var timer = setTimeout(function () { if (!done) { s.remove(); tryNext(); } }, 8000);
        s.onload = function () { done = true; clearTimeout(timer); resolve(window.spine); };
        s.onerror = function () { done = true; clearTimeout(timer); tryNext(); };
        document.head.appendChild(s);
      }
      tryNext();
    });
  }

  function pageBgColor() {
    // 沿祖先链找第一个非透明的背景色，与 dsh 主题保持一致
    var el = document.body;
    while (el) {
      var c = getComputedStyle(el).backgroundColor;
      if (c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)' && !/rgba\(0,\s*0,\s*0,\s*0\)/.test(c)) return c;
      el = el.parentElement;
    }
    return 'rgb(13, 22, 36)';
  }
  function rgbToHex(rgb) {
    var m = rgb.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (!m) return '#0d1624';
    return '#' + [m[1], m[2], m[3]].map(function (v) {
      var h = (+v).toString(16);
      return h.length === 1 ? '0' + h : h;
    }).join('');
  }

  // 相机适配（官方机制）：config.viewport = 角色包围盒原样（contain，完整显示）。
  // SpinePlayer 渲染循环每帧用 currentViewport（由 setViewport 读 config.viewport 生成）驱动相机，
  // 并按其 contain 逻辑适配画布——角色永不被裁切，居中显示；
  // 角色可拖拽移动 + 双击放大（放大时面板比例跟随角色 → 完整且填满），无需为填满而裁切。
  function applyViewport(p) {
    if (!p || !p.skeleton || !p.canvas) return;
    try {
      // 使用固定 bounds（加载时计算），避免动画帧 pose 变化导致尺寸飘忽
      var b = state.bounds;
      if (!b || !(b.w > 0) || !(b.h > 0)) return;
      p.config.viewport = {
        x: b.x, y: b.y,
        width: b.w,
        height: b.h,
        padLeft: 0, padRight: 0, padTop: 0, padBottom: 0,
        transitionTime: 0,
        // 必须保留：SpinePlayer.setViewport 内部会访问 viewport.animations[动画名]
        animations: {}
      };
      // 重播当前动画，触发 setViewport 应用新的 config.viewport
      if (state.anims && state.anims.length) {
        try {
          p.setAnimation(state.anims[state.animIdx] || state.anims[0], true);
          p.play && p.play();
        } catch (e) {}
      }
    } catch (e) {}
  }

  // 把错误转成可读信息（含堆栈前两行，便于定位）
  function errDetail(e) {
    if (!e) return '未知错误';
    var msg = e.message || String(e);
    var stack = e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : '';
    return msg + (stack ? '\n' + stack : '');
  }

  // 在面板中央显示错误/提示信息（替代无限转圈）
  function showMsg(msg) {
    if (!state.container) return;
    state.container.innerHTML = '';
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:14px;font:11px/1.7 "PingFang SC",system-ui,sans-serif;color:#e0a9a9;word-break:break-all;white-space:pre-wrap';
    d.textContent = msg;
    state.container.appendChild(d);
  }

  var hideTimer = null;
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      var m = state.container && state.container.querySelector('.bd2-menu');
      if (m) m.remove();
    }, 350);
  }
  function cancelHide() { clearTimeout(hideTimer); }

  // 输入框（composer）上边缘的视口 Y 坐标；找不到时用视口高度 - 160 兜底

  // 角色宽高比（放大时面板按此比例，让「高度填满 + 宽度完整」同时成立）
  function charAspect() {
    return state.bounds && state.bounds.w > 0 ? state.bounds.h / state.bounds.w : 2.0;
  }

  // 双击放大/恢复：最大高度不超过输入框上边缘
  // 默认尺寸也跟随角色比例：高度 68vh（上限 640），宽度按比例推，再收口到 [200, 360]
  // 这样窄立绘不会被塞进 320 宽的面板里两侧留白，宽角色也不会被压扁
  function layoutPanel() {
    var c = state.container;
    if (!c || state.zoomed) return;
    var ba = charAspect();
    var vh = window.innerHeight;
    var h = Math.min(Math.max(360, vh * 0.68), 640);
    var maxW = Math.min(360, window.innerWidth - 40);
    var w = Math.round(h / ba);
    if (w > maxW) { w = maxW; h = Math.round(w * ba); }
    else if (w < 200) { w = 200; h = Math.round(w * ba); }
    if (h > vh - 40) { h = vh - 40; w = Math.round(h / ba); }
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    if (state.loaded && state.player) applyViewport(state.player);
  }

  // 放大尺寸：在视口内尽量放大（默认高度的 1.5 倍），但绝不越过浏览器边缘
  // 四周各留 12px，默认位置 top:14px / right:16px 也在留白内
  function fitZoom(ba, vw, vh) {
    var baseH = Math.min(Math.max(360, vh * 0.68), 640);
    var maxH = Math.max(1, vh - 28);
    var maxW = Math.max(1, vw - 32);
    var h = Math.min(Math.round(baseH * 1.5), maxH);
    var w = Math.round(h / ba);
    if (w > maxW) { w = maxW; h = Math.round(w * ba); }   // 太宽的角色按宽度收口，保持比例
    return { w: w, h: h };
  }
  function zoomMetrics() {
    return fitZoom(charAspect(), window.innerWidth, window.innerHeight);
  }

  // 放大时把面板完整约束在视口内：拖拽过（left 已显式设置）就左右夹紧；
  // 未拖拽时保持 right:16px 锚定，宽度已在 fitZoom 里收口，不会越界。
  function clampZoom() {
    var c = state.container;
    if (!c) return;
    var vw = window.innerWidth, vh = window.innerHeight, m = 12;
    var rect = c.getBoundingClientRect();
    if (c.style.left && c.style.left !== 'auto') {
      var left = Math.min(Math.max(m, rect.left), Math.max(m, vw - rect.width - m));
      c.style.left = Math.round(left) + 'px';
    }
    var top = Math.min(Math.max(m, rect.top), Math.max(m, vh - rect.height - m));
    c.style.top = Math.round(top) + 'px';
  }
  function applyZoomLayout() {
    var c = state.container;
    if (!c || !state.zoomed) return;
    var m = zoomMetrics();
    c.style.width = m.w + 'px';
    c.style.height = m.h + 'px';
    clampZoom();
  }

  function toggleZoom() {
    var c = state.container;
    if (!c) return;
    if (!state.zoomed) {
      state.zoomed = true;
      applyZoomLayout();
    } else {
      // 恢复时不重置位置：保留拖拽/放大时设定的 left/top
      state.zoomed = false;
      layoutPanel();
    }
    if (state.loaded && state.player) {
      setTimeout(function () { applyViewport(state.player); }, 60);
    }
  }

  // 悬停时构建并显示「动作 + 角色」菜单
  function showMenus() {
    var c = state.container;
    if (!c || !state.char) return;
    var old = c.querySelector('.bd2-menu');
    if (old) old.remove();
    cancelHide();

    var menu = document.createElement('div');
    menu.className = 'bd2-menu';

    var head = document.createElement('div');
    head.className = 'bd2-head';
    head.textContent = (state.char[1] || state.char[0]) + ' · ' + (state.char[2] || '');
    menu.appendChild(head);

    // 动作列表（静态立绘没有动作，整段隐藏）
    if (state.anims && state.anims.length) {
      var secA = document.createElement('div');
      secA.className = 'bd2-sec';
      secA.textContent = '动作（点击切换）';
      menu.appendChild(secA);
      var listA = document.createElement('div');
      listA.className = 'bd2-list';
      // 动作列表按内容高度走，别和角色列表平分高度（动作只有几条，3 条就会被裁掉一条）
      listA.style.flex = '0 0 auto';
      listA.style.maxHeight = '42%';
      (state.anims || []).forEach(function (nm, i) {
        var b = document.createElement('button');
        b.textContent = nm;
        if (i === state.animIdx) b.classList.add('active');
        b.onclick = function () {
          applyAction(i);
          // 刷新高亮
          listA.querySelectorAll('button').forEach(function (x, j) { x.classList.toggle('active', j === state.animIdx); });
        };
        listA.appendChild(b);
      });
      menu.appendChild(listA);
    }

    // 角色列表
    var secC = document.createElement('div');
    secC.className = 'bd2-sec';
    secC.textContent = '角色（点击切换）';
    menu.appendChild(secC);
    var listC = document.createElement('div');
    listC.className = 'bd2-list';
    ROSTER.forEach(function (ch) {
      var b = document.createElement('button');
      b.textContent = (ch[1] || ch[0]) + (ch[2] ? ' · ' + ch[2] : '');
      if (ch[0] === state.char[0]) b.classList.add('active');
      b.onclick = function () {
        if (ch[0] === state.char[0]) return;
        state.char = ch;
        if (ch[0] === STATIC_CHAR[0] || (window.spine && window.spine.SpinePlayer)) {
          renderChar(ch);   // 重新加载渲染
          return;
        }
        showMsg('加载渲染库…');
        loadSpineLib()
          .then(function () { renderChar(ch); })
          .catch(function (e) { showMsg('渲染库加载失败: ' + errDetail(e)); });
      };
      listC.appendChild(b);
    });
    menu.appendChild(listC);

    menu.onmouseenter = cancelHide;
    menu.onmouseleave = scheduleHide;
    c.appendChild(menu);
  }

  // 在面板底部短暂显示当前动作名
  function showAnimName(nm) {
    if (!state.container) return;
    var old = state.container.querySelector('.bd2-anim');
    if (old) old.remove();
    var d = document.createElement('div');
    d.className = 'bd2-anim';
    d.style.cssText = 'position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:rgba(12,24,44,.72);color:#cfe4fb;font:11px/1.5 "PingFang SC",system-ui,sans-serif;padding:3px 12px;border-radius:999px;pointer-events:none;transition:opacity .4s;white-space:nowrap';
    d.textContent = '动作: ' + nm;
    state.container.appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; }, 1500);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2100);
  }

  // 通用交互：单击切动作（无动作时无效）、双击缩放、拖拽、悬停菜单
  function attachInteraction() {
    // 单击切换动作（延迟 260ms 区分双击）；双击放大/恢复；拖拽移动面板
    state.container.style.cursor = 'pointer';
    state.container.onclick = function (ev) {
      if (ev.target.closest && ev.target.closest('.bd2-menu')) return;  // 菜单内点击不切换
      if (state.suppressClick) return;  // 刚拖拽结束 → 忽略这次 click
      if (state.clickTimer) { clearTimeout(state.clickTimer); state.clickTimer = null; return; }  // 双击的第二次点击 → 交给 dblclick
      state.clickTimer = setTimeout(function () {
        state.clickTimer = null;
        if (!state.anims || !state.anims.length) return;
        if (!state.player && !state.staticImg) return;
        applyAction(state.animIdx + 1);
      }, 260);
    };
    state.container.ondblclick = function (ev) {
      if (ev.target.closest && ev.target.closest('.bd2-menu')) return;
      if (state.clickTimer) { clearTimeout(state.clickTimer); state.clickTimer = null; }
      toggleZoom();
    };
    // 拖拽移动：mousedown 记录起点，window 上跟踪 move/up
    state.container.onmousedown = function (ev) {
      if (ev.target.closest && ev.target.closest('.bd2-menu')) return;
      if (ev.button !== 0) return;
      var rect = state.container.getBoundingClientRect();
      state.drag = {
        startX: ev.clientX,
        startY: ev.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        moved: false
      };
      // 拖拽时收起悬停菜单
      var m = state.container.querySelector('.bd2-menu');
      if (m) m.remove();
      state.container.style.cursor = 'grabbing';
      ev.preventDefault();
    };
    // 悬停显示动作/角色菜单
    state.container.onmouseenter = showMenus;
    state.container.onmouseleave = scheduleHide;
  }

  // 统一切动作：spine 走 setAnimation，静态立绘走换图
  function applyAction(i) {
    if (!state.anims || !state.anims.length) return;
    var n = state.anims.length;
    i = ((i % n) + n) % n;
    state.animIdx = i;
    var nm = state.anims[i];
    if (state.player) {
      try {
        state.player.setAnimation(nm, true);
        state.player.play && state.player.play();
      } catch (e) {
        showAnimName('切换失败: ' + (e && e.message));
        return;
      }
    } else if (state.staticImg) {
      state.staticIdx = i;
      state.staticImg.src = STATIC_ACTIONS[i].src;
    } else {
      return;
    }
    showAnimName(nm);
  }

  // 静态立绘：不进 SpinePlayer，直接把图铺进面板（保持比例、可缩放/拖拽）

  function renderStatic(c) {
    if (state.clickTimer) { clearTimeout(state.clickTimer); state.clickTimer = null; }
    var container = state.container;
    if (!container) return;
    if (state.player) { try { state.player.dispose(); } catch (e) {} state.player = null; }
    container.innerHTML = '';
    state.loaded = false;
    state.anims = STATIC_ACTIONS.map(function (a) { return a.name; });
    if (typeof state.staticIdx !== 'number' || state.staticIdx < 0 || state.staticIdx >= STATIC_ACTIONS.length) state.staticIdx = 0;
    state.animIdx = state.staticIdx;
    var spin = document.createElement('div');
    spin.className = 'bd2-load';
    container.appendChild(spin);
    setStatus('加载本地形象…');
    var img = new Image();
    img.className = 'bd2-static';
    img.alt = c[1] || '';
    img.decoding = 'async';
    state.staticImg = img;
    var first = true;
    img.onload = function () {
      if (first) spin.remove();
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        // 复用缩放逻辑：charAspect() 读 state.bounds
        state.bounds = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
      }
      if (!container.querySelector('.bd2-glow')) {
        var glow = document.createElement('div');
        glow.className = 'bd2-glow';
        container.appendChild(glow);
      }
      if (first) {
        first = false;
        clearStatus();
        container.appendChild(img);
        state.loaded = true;
        attachInteraction();
      }
        layoutPanel();
        if (state.zoomed) applyZoomLayout();
    };
    img.onerror = function () {
      spin.remove();
      // 图片缺失（比如插件还没重启、路由未挂载）→ 回退到每日角色，不摆一个错误界面
      var fallback = DAILY && DAILY.length ? DAILY[pickIndex()] : null;
      if (fallback) {
        state.char = fallback;
        renderChar(fallback);
        return;
      }
      showMsg('本地形象加载失败：' + STATIC_ACTIONS[state.staticIdx].src);
    };
    img.src = STATIC_ACTIONS[state.staticIdx].src;
  }

  function renderChar(c) {
    try {
      renderCharInner(c);
    } catch (e) {
      showMsg('渲染出错: ' + errDetail(e));
    }
  }

  function renderCharInner(c) {
    if (!c || !c[0]) { showMsg('角色数据异常（' + String(c) + '），请刷新页面'); return; }
    if (c[0] === STATIC_CHAR[0]) { renderStatic(c); return; }
    if (state.clickTimer) { clearTimeout(state.clickTimer); state.clickTimer = null; }
    var container = state.container;
    if (state.player) { try { state.player.dispose(); } catch (e) {} state.player = null; }
    container.innerHTML = '';
    state.loaded = false;
    var spin = document.createElement('div');
    spin.className = 'bd2-load';
    container.appendChild(spin);
    setStatus('创建渲染器…');

    var spine = window.spine;
    if (!spine || !spine.SpinePlayer) { spin.remove(); showMsg('spine-player 库加载失败'); return; }

    // 先走上游 manifest 解析出真实素材地址（路径带 revision），再建播放器
    setStatus('解析角色资源…');
    resolveModel(c[0]).then(function (m) {
      if (state.char !== c || !state.container) return;   // 期间已切到别的角色
      startPlayer(m);
    }).catch(function (e) {
      spin.remove();
      showMsg('角色资源解析失败: ' + errDetail(e));
    });

    function startPlayer(m) {
      if (m.version && !/^4\.2\./.test(m.version)) {
        spin.remove();
        showMsg('素材版本不匹配（' + m.version + '），当前 runtime 只支持 Spine 4.2');
        return;
      }
      var p;
      try {
        p = new spine.SpinePlayer(container, {
          showControls: false,
          binaryUrl: m.skel,
          atlasUrl: m.atlas,
          scale: m.scale,
          skin: 'default',
          // 透明背景：用 8 位 hex（RGBA，alpha=0），'transparent' 字面量不被 spine 颜色解析器识别会回退成黑色
          backgroundColor: '#00000000',
          showLoading: false,
          premultipliedAlpha: false,
          alpha: true,
          preserveDrawingBuffer: true
        });
      } catch (e) {
        spin.remove();
        showMsg('SpinePlayer 初始化失败: ' + errDetail(e));
        return;
      }
      // 独立绝对超时（不依赖轮询）：25s 未就绪必报错
      var absTimer = setTimeout(function () {
        if (!state.loaded) {
          spin.remove();
          showMsg('加载超时（25s）\n' + m.skel + '\n请检查网络后刷新');
        }
      }, 25000);
      // 等待加载完成（轮询 skeleton 就绪，不依赖事件名）
      var tries = 0;
      setStatus('下载角色资源…（首次约 2-5 秒）');
      var iv = setInterval(function () {
        try {
          if (p.skeleton && p.skeleton.data && p.skeleton.data.animations && p.skeleton.data.animations.length) {
            clearInterval(iv);
            clearTimeout(absTimer);
            spin.remove();
            clearStatus();
            state.loaded = true;
            // 固定包围盒：在 setAnimation 之前（setup pose）算一次并存起来，
            // 之后所有适配都用这个固定值 —— 动画帧 pose 变化不会导致高度飘忽
            try {
              var V2 = window.spine && window.spine.Vector2;
              if (V2) {
                var off = new V2(), size = new V2();
                p.skeleton.getBounds(off, size);
                if (size.x > 0 && size.y > 0) {
                  state.bounds = { x: off.x, y: off.y, w: size.x, h: size.y };
                }
              }
            } catch (e) {}
            layoutPanel();
            var anims = p.skeleton.data.animations;
            state.anims = anims.map(function (a) { return a.name; });
            state.animIdx = 0;
            var name = state.anims.some(function (n) { return n === 'idle'; }) ? 'idle' : state.anims[0];
            state.animIdx = state.anims.indexOf(name);
            p.setAnimation(name, true);
            // 确保播放：SpinePlayer 加载完成后可能自动 pause，延迟再 play 一次
            setTimeout(function () { try { p.play && p.play(); } catch (e) {} }, 200);
            // 等动画应用后再一次性设置相机，避免被动画自带 viewport 覆盖
            setTimeout(function () { applyViewport(p); }, 60);
            attachInteraction();
          } else if (++tries % 20 === 0) {
            setStatus('下载角色资源…（' + Math.round(tries / 10) + 's）');
          }
        } catch (e) {}
      }, 100);
      state.player = p;
    }
  }

  function mount() {
    // 浮动面板：直接挂 body（fixed 定位），不再压缩会话空间
    var container = document.createElement('div');
    container.id = 'bd2-live';
    document.body.appendChild(container);

    var obs = new ResizeObserver(function () {
      if (state.loaded && state.player) applyViewport(state.player);
    });
    obs.observe(container);

    state.container = container; state.obs = obs;
    DAILY = loadRoster();
    ROSTER = [STATIC_CHAR].concat(DAILY);
    state.char = STATIC_CHAR;   // 初始形象常驻，不跟每日轮换
    // 初始形象是本地图片，不依赖渲染库：先把人像显示出来，再后台预热 spine（切角色时用）
    try { renderChar(state.char); } catch (e) { showMsg('渲染出错: ' + errDetail(e)); }
    loadLocalManifest();
    loadSpineLib().catch(function () {});
    return true;
  }

  function ensureMounted() {
    if (state.container && document.getElementById('bd2-live')) return;
    if (state.obs) { try { state.obs.disconnect(); } catch (e) {} }
    state = { container: null, player: null, char: null, obs: null, loaded: false, cam: null, bounds: null, anims: null, animIdx: 0, zoomed: false, clickTimer: null, suppressClick: false, drag: null };
    mount();
  }

  function scheduleNext() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    setTimeout(function () {
      ensureMounted();
      var c = DAILY[pickIndex()];
      var pinned = state.char && state.char[0] === STATIC_CHAR[0];   // 用户没切走就保持初始形象
      if (!pinned && state.container && state.char && c[0] !== state.char[0]) {
        state.char = c;
        if (window.spine && window.spine.SpinePlayer) renderChar(c);
        else loadSpineLib().then(function () { renderChar(c); });
      }
      scheduleNext();
    }, next - now);
  }

  function boot() {
    var s = document.createElement('style');
    s.textContent = STYLE;
    document.head.appendChild(s);
    // 注册 Service Worker：角色资源本地缓存（首次加载后切换/刷新不再走网络）
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function (e) {
        console.warn('[bd2] SW 注册失败', e);
      });
    }
    // 窗口变化时若处于放大状态，重新收敛到输入框上边缘以内（面板比例跟随角色，保持当前位置）
    window.addEventListener('resize', function () {
      if (state.zoomed && state.container) {
        applyZoomLayout();
        if (state.loaded && state.player) setTimeout(function () { applyViewport(state.player); }, 60);
      } else if (state.container) {
        layoutPanel();   // 未放大时按比例重排（窗口越窄面板越小）
      }
    });
    // 拖拽跟踪（window 级）：跟随 mousedown 起点移动面板
    window.addEventListener('mousemove', function (e) {
      var d = state.drag;
      if (!d) return;
      var dx = e.clientX - d.startX;
      var dy = e.clientY - d.startY;
      if (!d.moved && dx * dx + dy * dy < 25) return;  // 5px 内不算拖动
      d.moved = true;
      var c = state.container;
      c.style.left = Math.round(d.origLeft + dx) + 'px';
      c.style.top = Math.round(d.origTop + dy) + 'px';
    });
    window.addEventListener('mouseup', function () {
      var d = state.drag;
      if (!d) return;
      state.drag = null;
      if (state.container) state.container.style.cursor = 'pointer';
      if (d.moved) {
        // 拖拽结束：抑制紧接着的 click（避免误切动作）
        state.suppressClick = true;
        setTimeout(function () { state.suppressClick = false; }, 350);
      }
    });
    ensureMounted();
    if (!state.container) {
      new MutationObserver(function () { ensureMounted(); }).observe(document.body, { childList: true, subtree: true });
    } else {
      new MutationObserver(function () { ensureMounted(); }).observe(document.body, { childList: true, subtree: true });
    }
    scheduleNext();
  }

  // 自检/调试钩子：devtools 与 node 测试可直接调用（只读，不影响渲染）
  window.__bd2 = {
    site: SITE,
    runtime: SPINE_VERSION,
    roster: function () { return ROSTER; },
    staticChar: STATIC_CHAR,
    staticActions: STATIC_ACTIONS,
    local: function () { return LOCAL; },
    loadLocalManifest: loadLocalManifest,
    pickIndex: pickIndex,
    fitZoom: fitZoom,
    resolveModel: resolveModel
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
