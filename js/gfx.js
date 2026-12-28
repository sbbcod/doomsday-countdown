/* 美术：图标图集、场景图、战斗小人。图由 tools/art/ 里的脚本生成；缺图时返回空，界面照旧显示原来的图标 */
(function () {
  'use strict';
  const X = window.GameGfxData || { icons: {}, pics: {}, sprites: {}, fields: [] };
  const DIR = 'assets/art/';
  const D = window.GameData;

  // 图标：cat = item / card / build / act / sys / fac；cls 决定大小
  function icon(cat, key, cls) {
    const c = X.icons[cat] && X.icons[cat][key]; if (!c) return '';
    return `<i class="pic ${cls || ''}" style="background-image:url(${DIR}i-${c[0]}.webp);background-position:${(c[1] % 4) / 3 * 100}% ${Math.floor(c[1] / 4) / 3 * 100}%"></i>`;
  }
  const pic = id => (X.pics[id] ? `${DIR}${X.pics[id]}.webp` : null);
  // 横幅图
  function banner(id, cls, cap) { const u = pic(id); return u ? `<div class="banner ${cls || ''}" style="background-image:url(${u})">${cap ? `<span>${cap}</span>` : ''}</div>` : ''; }

  // 表情符号 → 图标：弹窗标题、列表里单独出现的表情符号统一换成画好的图标
  const EMO = {};
  const put = (e, cat, key) => { if (e && !EMO[e] && X.icons[cat] && X.icons[cat][key]) EMO[e] = [cat, key]; };
  [['💰', 'act', '_money'], ['💵', 'act', '_money'], ['✨', 'act', '_points'], ['⚡', 'act', '_stamina'], ['❤️', 'act', '_hp'], ['💗', 'act', '_hp'], ['🎒', 'act', 'scav'], ['🔨', 'act', 'sfort'], ['🛡️', 'act', 'fort_steel'],
    ['🤝', 'act', 'factions'], ['🏗️', 'act', 'build'], ['🛠️', 'act', 'craft'], ['💱', 'act', 'market'], ['⚖️', 'act', 'market'], ['🏮', 'act', 'market'], ['📻', 'act', 'radio'], ['📡', 'sys', 'radar'], ['🧟', 'fac', '_zombie'], ['👑', 'fac', '_king'], ['🧬', 'fac', 'awakened'],
    ['🚢', 'act', 'repairboat'], ['⛵', 'act', 'sail'], ['🌙', 'act', 'sleep'], ['🧪', 'act', 'research'], ['🩹', 'act', 'heal'], ['🌱', 'act', 'farm'], ['📋', 'sys', '_task'], ['☀️', 'sys', '_daily'], ['📖', 'sys', 'truth'], ['💎', 'item', '_core'], ['📦', 'item', '_box'],
    ['🍚', 'item', 'rice'], ['🍞', 'item', 'can'], ['💧', 'item', 'water'], ['🪵', 'item', 'firewood'], ['💊', 'item', 'coldmed'], ['⚙️', 'item', 'parts'], ['🔋', 'item', 'battery'], ['🥣', 'item', 'hotpot'], ['🍜', 'item', 'noodle'], ['🥫', 'item', 'can'], ['🥬', 'item', 'veg'], ['🥩', 'item', 'veg'],
    ['🏠', 'card', 'normal'], ['🐯', 'fac', 'tiger'], ['⛪', 'fac', 'haven'], ['🌾', 'fac', 'farm'], ['🎣', 'fac', 'dock'], ['🏟️', 'fac', 'safe'], ['🐫', 'fac', 'caravan'], ['🕯️', 'fac', 'cult'], ['👁️', 'fac', 'cult'], ['🪖', 'fac', 'iron'], ['⛓️', 'build', 'prison'], ['🔒', 'build', '_door'],
    ['🎲', 'build', 'lounge'], ['🔥', 'act', '_morale'], ['🏕️', 'act', '_morale'], ['💼', 'act', 'work'], ['🏢', 'act', 'work'], ['🏦', 'act', 'bank'], ['🛍️', 'act', '_money'], ['👥', 'card', 'social'], ['💪', 'act', 'gym'], ['🚗', 'act', 'sellcar'], ['🛻', 'card', 'pickup'], ['🚛', 'act', 'truck'], ['🛵', 'card', 'rider'], ['🔑', 'act', 'unrent'], ['🏰', 'build', 'watchtower'], ['🧩', 'sys', 'truth'], ['🔍', 'sys', 'appraise'], ['➰', 'item', 'wire'], ['🧱', 'build', 'wall'], ['📒', 'act', 'collect'], ['🔧', 'sys', 'repair'], ['🗝️', 'build', 'stash'], ['💪', 'act', 'gym'], ['🗳️', 'act', 'factions'], ['🧊', 'sys', 'freeze'], ['🔮', 'card', 'prophet'], ['📚', 'card', 'memory'], ['🧭', 'card', 'expert'],
    ['🩸', 'act', 'heal'], ['💞', 'act', '_hp'], ['💚', 'act', '_hp'], ['💕', 'act', '_hp'], ['💓', 'act', '_hp'], ['🎯', 'act', 'drill'], ['📱', 'act', 'loan'], ['🏋️', 'act', 'gym'], ['🚕', 'act', 'sellcar'], ['🗺️', 'act', 'allies'], ['🔊', 'act', 'oversee'], ['📢', 'act', 'oversee'], ['👷', 'act', 'oversee'], ['✉️', 'act', 'unrent'], ['🚚', 'act', 'truck'], ['🧫', 'act', 'research'], ['📓', 'act', 'collect'], ['🏴', 'act', 'factions'], ['😴', 'act', 'srest'], ['🚪', 'build', '_door'], ['🛏️', 'build', 'bunks'], ['🏥', 'build', 'infirmary'], ['🏚️', 'build', 'breakwall'], ['🕳️', 'build', 'tunnel'], ['🔭', 'build', 'watchtower'], ['🏭', 'build', 'line'], ['🚲', 'build', 'bikegen'], ['🔌', 'build', 'bikegen'], ['🚰', 'build', 'cistern'], ['📹', 'build', '_camera'], ['🎖️', 'card', 'veteran'], ['🗣️', 'sys', 'talk'], ['💬', 'sys', 'talk'], ['📜', 'sys', '_task'], ['📝', 'sys', '_task'], ['🎁', 'sys', 'gift'], ['🥶', 'sys', 'freeze'], ['🧠', 'sys', 'mind'], ['📅', 'sys', 'signin'], ['🔫', 'item', 'pistol'], ['💉', 'item', 'serum'], ['🚧', 'item', 'barricade'], ['🏹', 'item', 'crossbow'], ['♻️', 'item', 'scrap'], ['🗡️', 'item', 'machete'], ['🔦', 'item', 'flashlight'], ['🛢️', 'item', 'diesel'], ['⛽', 'item', 'diesel'], ['🕸️', 'item', 'wire'], ['🔩', 'item', 'parts'], ['🪂', 'item', '_box'], ['🪓', 'item', 'axe'], ['🛸', 'item', 'drone'], ['🧥', 'item', 'raincoat'], ['🌧️', 'item', 'raincoat'], ['🥓', 'item', 'meat'], ['🐔', 'item', 'chicken'], ['🫙', 'item', 'pickle'], ['🍲', 'item', 'hotpot'], ['🍽️', 'item', 'hotpot'], ['📼', 'item', 'radio'], ['📺', 'item', 'radio'], ['🔪', 'fac', 'raiders'], ['⚔️', 'fac', 'raiders'], ['💀', 'fac', '_zombie'], ['🏫', 'fac', 'school'], ['⚓', 'fac', 'dock'],
  ].forEach(a => put(a[0], a[1], a[2]));
  if (D) {
    const each = (o, cat) => (Array.isArray(o) ? o : Object.keys(o || {}).map(k => Object.assign({ id: k }, o[k]))).forEach(x => x && put(x.icon, cat, x.id));
    each(D.ITEMS, 'item'); each(D.FACTIONS, 'fac'); each(D.ALLIES, 'fac'); each(D.BUILDS, 'build'); each(D.SHOP, 'sys');
    if (D.ORIGINS) { each(D.ORIGINS.JOB, 'card'); each(D.ORIGINS.BG, 'card'); each(D.ORIGINS.TRAIT, 'card'); }
    // 改造（防盗门、监控……）借用设施和行动的图
    Object.keys(D.UPGRADES || {}).forEach(k => { const c = X.icons.build && X.icons.build['_' + k] ? ['build', '_' + k] : X.icons.act && X.icons.act['up_' + k] ? ['act', 'up_' + k] : null; if (c) put(D.UPGRADES[k].icon, c[0], c[1]); });
  }
  const emo = (e, cls) => { const c = EMO[String(e || '').trim()]; return c ? icon(c[0], c[1], cls) : (e || ''); };

  // 文字开头的表情符号换成小图标，返回 HTML（文字会转义）
  const escT = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function lead(t) { const m = /^(\S+)\s+(.*)$/.exec(String(t)); return m && EMO[m[1]] ? `${emo(m[1], 'xs')} ${escT(m[2])}` : escT(t); }

  // 整个界面里的表情符号统一换成画好的小图标：盯着页面变化，谁新写进来就换谁（没有对应图的照旧）
  const PICTO = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
  const known = e => EMO[e] || EMO[e.replace(/\uFE0F/g, '')] || EMO[e + '\uFE0F'];
  const SKIP = { SCRIPT: 1, STYLE: 1, OPTION: 1, SELECT: 1, TEXTAREA: 1, INPUT: 1, TITLE: 1 };
  function swapText(n) {
    const t = n.nodeValue; if (!t || t.length > 6000) return; PICTO.lastIndex = 0; if (!PICTO.test(t)) return;
    const p = n.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest('svg, .keep-emo'))) return;
    let last = 0, hit = false; const f = document.createDocumentFragment();
    t.replace(PICTO, (e, i) => { const c = known(e); const h = c && icon(c[0], c[1], 'xs'); if (!h) return e; hit = true; if (i > last) f.append(t.slice(last, i)); const b = document.createElement('span'); b.innerHTML = h; f.append(b.firstChild); last = i + e.length; return e; });
    if (!hit) return; if (last < t.length) f.append(t.slice(last)); p.replaceChild(f, n);
  }
  function sweep(n) {
    if (n.nodeType === 3) return swapText(n);
    if (n.nodeType !== 1 || SKIP[n.nodeName]) return;
    const w = document.createTreeWalker(n, 4), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(swapText);
  }
  // 要等 lang.js 翻译完页面上写死的文字再开始，不然英文版对不上原文；由 ui.js 启动
  let started = false;
  function start() {
    if (started || typeof MutationObserver === 'undefined' || !document.body) return; started = true;
    sweep(document.body);
    new MutationObserver(R => R.forEach(r => { if (r.type === 'characterData') swapText(r.target); else r.addedNodes.forEach(sweep); })).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // 行动图标：联系人用头像，搬家用据点图，商店用店面图，其余用行动图集
  function act(id, cls) {
    let m;
    if ((m = /^npc_(\w+)/.exec(id))) { const P = window.GamePortraits; return P && P.has(m[1]) ? P.html(m[1], '', 'pic ' + (cls || '')) : ''; }
    if ((m = /^move_(\w+)/.exec(id))) return thumb('shelter-' + m[1], cls);
    if ((m = /^shop_(\w+)/.exec(id))) return thumb('store:' + m[1], cls);
    if ((m = /^up_(\w+)/.exec(id)) && X.icons.build && X.icons.build['_' + m[1]]) return icon('build', '_' + m[1], cls);
    return icon('act', id, cls);
  }
  function thumb(id, cls) { const u = pic(id); return u ? `<i class="pic thumb ${cls || ''}" style="background-image:url(${u})"></i>` : ''; }

  // 剧情区上方的场景：按阶段、天灾、第几幕选
  function sceneFor(s, e) {
    if (!s || !s.phase) return 'title';
    if (s.phase !== 'survival' && s.phase !== 'outbreak' && s.phase !== 'ending') return s.day >= 5 ? 'day-eve' : s.day >= 4 ? 'day-rush' : 'day-morning';
    if (s.phase === 'outbreak') return 'outbreak';
    const dis = e && e.disaster && e.disaster();
    if (dis && X.pics['dis-' + dis]) return 'dis-' + dis;
    const n = e && e.actNum ? e.actNum() : 1;
    return s.sDay % 3 === 2 && X.pics.camp ? 'camp' : 'act' + Math.min(4, Math.max(1, n));
  }

  // 弹窗配图：先按标题里的名字找（搜刮地点、商店、据点），再按事件编号找
  const EVENT_PIC = window.GameEventPics || {};
  const NAMES = [];
  if (D) {
    const add = (o, f) => (Array.isArray(o) ? o : Object.keys(o || {}).map(k => Object.assign({ id: k }, o[k]))).forEach(x => { if (x && x.name && pic(f(x.id))) NAMES.push([x.name, f(x.id)]); });
    add(D.SCAV, k => 'scav:' + k); add(D.STORES, k => 'store:' + k); add(D.SHELTERS, k => 'shelter-' + k);
  }
  NAMES.sort((a, b) => b[0].length - a[0].length);
  function picFor(o) {
    if (o.pic && pic(o.pic)) return o.pic;
    const t = String(o.title || '');
    const n = NAMES.find(x => t.indexOf(x[0]) >= 0); if (n) return n[1];
    const e = o.eid && EVENT_PIC[o.eid]; return e && pic(e) ? e : null;
  }

  // 战斗小人
  const imgs = {};
  function load(name) { if (!imgs[name]) { const im = new Image(); im.src = DIR + name + '.webp'; imgs[name] = im; } return imgs[name]; }
  function sprite(key) { const c = X.sprites[key]; if (!c) return null; const im = load(c[0]); return im.complete && im.naturalWidth ? { im, sx: (c[1] % 3) * 240, sy: Math.floor(c[1] / 3) * 240, w: 240, h: 240 } : null; }
  function field(k) { return X.fields.indexOf(k) >= 0 ? load('f-' + k) : null; }
  function preloadBattle(k) {
    const L = [...new Set(Object.keys(X.sprites).map(x => X.sprites[x][0]))].map(load); const f = field(k); if (f) L.push(f);
    return Promise.all(L.map(im => (im.complete ? 1 : new Promise(r => { im.onload = im.onerror = r; }))));
  }
  window.GameGfx = { start, icon, emo, lead, act, thumb, pic, banner, sceneFor, picFor, sprite, field, preloadBattle, has: (c, k) => !!(X.icons[c] && X.icons[c][k]) };
})();
