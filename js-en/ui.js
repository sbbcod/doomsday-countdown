/* 界面层：渲染 + 实现引擎需要的 io 接口 + 存档 */
(function () {
  'use strict';
  const D = window.GameData;
  const { ITEMS, CAT_ORDER, CAT_NAMES, SHELTERS, UPGRADES, NPCS, SHOP, SKILLS, CONFIG } = D;
  const A = window.GameAudio;
  const GI = window.GameIcons;
  const ic = (n, cls) => GI.svg(n, cls);
  // 画好的图标（没有图时退回单色图标 / 表情符号）
  const GX = window.GameGfx || { icon: () => '', emo: e => e || '', lead: t => esc(t), act: () => '', thumb: () => '', pic: () => null, banner: () => '', sceneFor: () => null, picFor: () => null };
  if (GX.start) GX.start();   // 页面上的表情符号从这里开始自动换成画好的图标
  const itemIc = (id, cls) => GX.icon('item', id, cls) || ic(ITEMS[id].gi);
  const ACT_GI = { shop_gold: 'gold-bar', collect: 'tied-scroll', mortgage: 'bank', unrent: 'door', work: 'notebook', resign: 'hand-bag', credit: 'money-stack', loan: 'money-stack', bank: 'bank', stock: 'dice-six-faces-four', sellcar: 'city-car', sellhouse: 'house',
    shop_market: 'shopping-cart', shop_pharmacy: 'first-aid-kit', shop_hardware: 'hammer-nails', shop_outdoor: 'backpack', shop_wholesale: 'truck', shop_online: 'cardboard-box-closed', shop_military: 'kevlar-vest', shop_farm: 'chicken', shop_digital: 'delivery-drone', truck: 'truck',
    up_door: 'padlock', up_storeroom: 'wooden-crate', up_blastdoor: 'shield-reflect', buycar: 'city-car', up_sandbag: 'brick-wall', up_holes: 'crosshair', up_searchlight: 'flashlight', up_efence: 'electric', up_turret: 'crossbow', up_bars: 'shield', up_camera: 'radio-tower', up_shelves: 'wooden-crate', up_tank: 'water-gallon', fort_board: 'planks', fort_steel: 'metal-plate', move_villa: 'family-house', move_bunker: 'biohazard', move_farmhouse: 'house', move_factory: 'toolbox', move_boat: 'water-tank', move_tower: 'radio-tower',
    gym: 'muscle-up', firstaidc: 'health-normal', fight: 'fist', drive: 'city-car', nap: 'bed', sleep: 'moon',
    scav: 'backpack', sfort: 'hammer-nails', guard: 'campfire', heal: 'first-aid-kit', farm: 'sprout', radio: 'pocket-radio', drill: 'targeted', srest: 'bed', send: 'moon' };
  const SHOP_GI = { gift: 'cardboard-box-closed', credit: 'money-stack', talk: 'conversation', timecard: 'hourglass', body: 'muscle-up', lottery: 'dice-six-faces-four', combat: 'fist', radar: 'radar-sweep', heal: 'heart-plus', signin: 'calendar', space: 'portal', barrier: 'shield', truth: 'brain',
    ration: 'meal', aqua: 'water-bottle', ammopack: 'bullets', box: 'gift-trap', repair: 'hammer-nails', stealth: 'ghost', scavenger: 'eye-target', leader: 'crown', space2: 'portal', freeze: 'ice-cube', spring: 'well', radar3: 'satellite-communication', appraise: 'magnifying-glass', forecast: 'sun-cloud', mind: 'brain', puppet: 'heart-key' };
  const CAT_COLOR = { food: '#f0a04b', water: '#4fb3ff', med: '#ff6b8b', weapon: '#c9d0da', tool: '#ffd36a', build: '#c99062', energy: '#f2e35c', misc: '#9ad07a' };
  document.querySelectorAll('[data-gi]').forEach(el => { el.innerHTML = GX.icon(el.dataset.pc || 'act', el.dataset.pk || '', 'xs') || ic(el.dataset.gi); });
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => '¥' + Math.round(n).toLocaleString('en-US');
  const isMobile = () => window.matchMedia('(max-width: 860px)').matches;
  const INSTANT = /[?&]instant=1/.test(location.search); // 调试：跳过所有打字动画
  window.__INSTANT = INSTANT;

  // ---------------- 存档 ----------------
  // ?slot=xxx 可以用独立存档位（方便测试）
  let KEY = CONFIG.saveKey;
  try { const sl = new URLSearchParams(location.search).get('slot'); if (sl) KEY += '_' + sl.replace(/\W/g, ''); } catch (e) { /* 忽略 */ }
  const Save = {
    read() {
      let s = null;
      try { const t = localStorage.getItem(KEY); s = t ? JSON.parse(t) : null; } catch (e) { return null; }
      if (s && window.GameLang && window.GameLang.fixSave(s)) Save.write(s);   // 换了语言：存档里的名字、任务跟着换
      return s;
    },
    write(s) { try { if (s) s.lang = window.GAME_LANG === 'en' ? 'en' : 'zh'; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 存储不可用时静默 */ } },
    clear() { try { localStorage.removeItem(KEY); } catch (e) { /* 忽略 */ } },
  };

  // ---------------- 串行队列：保证文字、弹窗按顺序出现 ----------------
  let queue = Promise.resolve();
  const enqueue = fn => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };
  let fast = false;          // 点击剧情区加速
  let pendingPops = {};
  let prevStats = {};

  // ---------------- 剧情文字（打字机） ----------------
  const story = $('story');
  function scrollStory() { story.scrollTop = story.scrollHeight; }
  function addLineInstant(t, c) {
    const p = document.createElement('p'); p.className = c ? 'l-' + c : ''; p.textContent = t; story.appendChild(p);
    while (story.children.length > 220) story.removeChild(story.firstChild);
  }
  function typeLine(t, c) {
    return new Promise(res => {
      const p = document.createElement('p'); p.className = c ? 'l-' + c : '';
      story.appendChild(p);
      while (story.children.length > 220) story.removeChild(story.firstChild);
      if (fast || document.hidden || INSTANT) { p.textContent = t; scrollStory(); return res(); }
      let i = 0;
      const step = () => {
        if (fast) { p.textContent = t; scrollStory(); return setTimeout(res, 10); }
        i += 2; p.textContent = t.slice(0, i); scrollStory();
        if (i % 6 === 0) A.play('type');
        if (i < t.length) setTimeout(step, 18); else setTimeout(res, c === 'title' ? 260 : 120);
      };
      step();
    });
  }
  story.addEventListener('click', () => { fast = true; });
  // 过夜时的小事折叠成一行，点开才看：一晚上能刷二十多行，会把重要的消息冲走
  const FOLD_NAME = { work: 'Today\'s jobs', night: 'Overnight details', morning: 'Morning details' };
  let foldEl = null, foldKey = '';
  function foldLine(t, key) {
    const seg = key.split(':')[1];
    if (!foldEl || foldKey !== key || !foldEl.isConnected) {
      foldEl = document.createElement('details'); foldEl.className = 'l-fold'; foldKey = key;
      foldEl.innerHTML = '<summary><b></b><span></span></summary>'; foldEl._n = 0; foldEl._ic = [];
      story.appendChild(foldEl);
      while (story.children.length > 220) story.removeChild(story.firstChild);
    }
    const p = document.createElement('p'); p.className = 'l-dim'; p.textContent = t; foldEl.appendChild(p);
    const m = /^\p{Extended_Pictographic}\uFE0F?/u.exec(t); if (m && foldEl._ic.indexOf(m[0]) < 0 && foldEl._ic.length < 7) foldEl._ic.push(m[0]);
    foldEl._n++;
    foldEl.querySelector('b').textContent = `${FOLD_NAME[seg]} · ${foldEl._n} items`;
    foldEl.querySelector('summary span').textContent = foldEl._ic.join(' ');
    scrollStory();
  }

  function markMobileStory() {
    if (!isMobile()) return;
    const b = document.querySelector('#mobile-tabs [data-tab="story"]');
    if (b && !b.classList.contains('active')) b.classList.add('badge');
  }

  // ---------------- 弹窗：系统提示 ----------------
  function showSystem(text) {
    return new Promise(res => {
      const box = $('sysbox'), body = $('sys-body'), ok = $('sys-ok');
      box.hidden = false; body.textContent = ''; ok.disabled = true;
      let i = 0, done = false;
      const finish = () => { done = true; body.textContent = text; ok.disabled = false; ok.focus(); };
      const step = () => {
        if (done) return;
        i += 1; body.innerHTML = esc(text.slice(0, i)) + '<span class="cursor">&nbsp;</span>';
        if (i % 3 === 0) A.play('type');
        if (i < text.length) setTimeout(step, 26); else finish();
      };
      box.onclick = e => { if (!done && e.target !== ok) finish(); };
      ok.onclick = () => { if (!done) return finish(); box.hidden = true; box.onclick = null; A.play('click'); fast = false; res(); };
      if (INSTANT) finish(); else step();
    });
  }

  // ---------------- 弹窗：选择 ----------------
  // 右上角的 ✕：点它等于点弹窗自己的「关闭 / 算了」按钮，长弹窗不用滑到底
  function addCloseX(b, target) {
    if (!target) return;
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'modal-x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Close');
    x.addEventListener('click', e => { e.stopPropagation(); target.click(); });
    b.prepend(x); b.classList.add('has-x');
  }
  function openModal(html, cls) {
    const m = $('modal'), b = $('modal-box');
    closePop();
    b.className = 'modal-box' + (cls ? ' ' + cls : '');
    b.onclick = null;   // 弹窗盒子是同一个元素，上一个弹窗的点击处理要清掉
    b.innerHTML = html; m.hidden = false; b.scrollTop = 0;
    addCloseX(b, b.querySelector('[id$="-close"], #shop-cancel, [data-it="close"]'));
    return b;
  }
  function closeModal() { $('modal').hidden = true; $('modal-box').innerHTML = ''; }

  // 最后一个选项是「算了 / 不去了 / 返回」这类，或者只有一个「知道了」，就给 ✕
  // 头像：有图显示图，没图显示原来的表情符号
  const PORT = window.GamePortraits || { has: () => false, html: (x, e) => e || '' };
  const FACE = (x, emoji, cls) => PORT.html(x, emoji, cls);
  // 对话的说话人：标题或正文以某个有头像的队员（或亲友）的名字开头，例如「沈夜 · Rank 3」「大壮的训练营」
  function speakerOf(o) {
    const s = engine.s; const t = o.title || ''; if (!s || !t) return null;
    const L = (s.team || []).concat(s.reserve || []).filter(m => m.name && m.name.length >= 2 && PORT.has(m));
    Object.keys(NPCS).forEach(k => { if (PORT.has(k)) L.push({ key: k, name: NPCS[k].name }); });
    if (o.who && PORT.has(o.who)) return typeof o.who === 'object' ? { key: PORT.keyOf(o.who), name: o.who.name || (NPCS[o.who.id] || {}).name } : { key: o.who, name: (NPCS[o.who] || {}).name || '' };
    const bare = z => String(z).replace(/^[^\p{L}\p{N}]+/u, '');      // 去掉开头的图标和引号
    const x = bare(o.text || ''), h = bare(t);
    return L.sort((a, b) => b.name.length - a.name.length).find(m => h.indexOf(m.name) === 0 || x.indexOf(m.name) === 0) || L.find(m => t.indexOf(m.name) >= 0) || null;   // 标题或正文以 TA 的名字开头，或者标题里提到 TA
  }
  const CANCEL_RE = /^(算了|不去了|返回|取消|Never mind|Forget it|Back|Cancel)/; // i18n-ok
  function showChoice(o) {
    return new Promise(res => {
      const btns = o.options.map((op, i) => `<button class="choice ${op.pic && GX.pic(op.pic) ? 'has-th' : ''}" data-i="${i}" ${op.disabled ? 'disabled' : ''}>${op.pic ? GX.thumb(op.pic, 'ch-th') : ''}${esc(op.label)}${op.desc || op.reason ? `<small>${op.desc ? esc(op.desc) : ''}${op.disabled && op.reason ? ` <span class="why">(${esc(op.reason)})</span>` : ''}</small>` : ''}</button>`).join('');
      const sp = speakerOf(o);
      // 和势力打交道：标题里有势力的名字，就显示他们的头领
      const fid = !sp && Object.keys(D.FACTIONS).find(k => String(o.title || '').indexOf(D.FACTIONS[k].name) >= 0 && PORT.faction && PORT.faction(k));
      const face = sp ? `<div class="talk-face">${FACE(sp, '', 'face-l')}<b>${esc(sp.name)}</b></div>` : fid ? `<div class="talk-face">${FACE(PORT.faction(fid), '', 'face-l')}<b>${esc(D.FACTIONS[fid].leader || '')}</b></div>` : '';
      const pid = GX.picFor(o);
      const b = openModal(`${pid ? GX.banner(pid, 'top') : ''}<div class="modal-title">${o.icon && !pid && String(o.title || '').indexOf(o.icon) !== 0 ? `<span class="mt-ic">${GX.emo(o.icon)}</span>` : ''}${esc(o.title || '')}</div>${face ? `<div class="talk">${face}<div class="talk-body">` : ''}${o.text ? `<div class="modal-text">${esc(o.text)}</div>` : ''}${face ? '</div></div>' : ''}${btns}`);
      b.querySelectorAll('.choice').forEach(btn => btn.addEventListener('click', () => {
        A.play('click'); closeModal(); fast = false; res(+btn.dataset.i);
      }));
      const li = o.options.length - 1, last = o.options[li];
      if (last && !last.disabled && (o.options.length === 1 || CANCEL_RE.test(last.label || ''))) addCloseX(b, b.querySelector(`.choice[data-i="${li}"]`));
    });
  }

  // ---------------- 弹窗：商店 ----------------
  // 吃的、喝的、药按大类买（＋10 格 / 买满，系统按价格搭配具体商品），点「明细」可以逐件挑；其他东西照旧逐件买
  function showShop(o) {
    return new Promise(res => {
      const cart = {};
      const st = o.store;
      const itemOf = id => o.items.find(x => x.id === id);
      const rowHTML = it => {
        const I = ITEMS[it.id];
        return `<div class="shop-row" data-id="${it.id}"><div class="ic" style="color:${CAT_COLOR[I.cat]}">${itemIc(it.id)}</div><div class="info"><div class="nm">${esc(I.name)} <span class="pr">${fmt(it.price)}/${I.unit}</span> <span class="ds">· ${I.fresh ? 'no storage space' : `${I.space} slot(s)`}${it.max < 99 ? ` · limit ${it.max}` : ''}${engine.count(it.id) ? ` · have ${engine.count(it.id)}` : ''}</span></div><div class="ds">${esc(I.desc)}</div></div><div class="stepper"><button data-d="-1">−</button><span>0</span><button data-d="1">＋</button></div></div>`;
      };
      // 这家店卖的大类
      const classes = (D.SUPPLY || []).map(c => Object.assign({}, c, { have: c.items.map(itemOf).filter(Boolean) })).filter(c => c.have.length);
      const inClass = {}; classes.forEach(c => c.have.forEach(it => { inClass[it.id] = c.id; }));
      const others = o.items.filter(it => !inClass[it.id]);
      const unitCost = c => { // 这一类最便宜的「每份」价格
        const v = c.have.map(it => { const I = ITEMS[it.id]; const n = c.per ? (I[c.per] || 0) : 1; return n ? it.price / n : Infinity; });
        return Math.min.apply(null, v);
      };
      const clsHTML = c => `<div class="sup-row" data-cls="${c.id}"><div class="sup-ic">${itemIc(c.have[0].id)}</div><div class="info"><div class="nm">${esc(c.name)} <span class="pr">about ${fmt(Math.round(unitCost(c)))}/${c.per === 'food' ? 'food portions' : c.per === 'water' ? 'water portions' : 'unit'}</span></div><div class="ds">${esc(c.tip)}</div><div class="sup-got" data-got="${c.id}"></div></div><div class="sup-btns"><button class="btn btn-sm" data-cd="-10">−10 slots</button><button class="btn btn-sm" data-cd="10">+10 slots</button><button class="btn btn-sm" data-cd="max">Fill up</button><button class="btn btn-sm sup-more" data-more="${c.id}">Details ▾</button></div></div><div class="sup-detail" data-detail="${c.id}" hidden>${c.have.map(rowHTML).join('')}</div>`;
      const head = o.online
        ? `Arrives: day ${o.eta} ${o.eta > 5 ? ' (after the end!)' : ''}${o.day >= 3 ? ' · deliveries are backed up, may be late' : ''} · room for ${o.carry} ${(o.carry) == 1 ? 'slot' : 'slots'} ${o.reserved ? ` ( ${o.reserved} ${(o.reserved) == 1 ? 'slot' : 'slots'} already on the way)` : ''}`
        : `You can carry up to ${o.carry} ${(o.carry) == 1 ? 'slot' : 'slots'} this trip · warehouse space left ${o.free} ${(o.free) == 1 ? 'slot' : 'slots'} ${o.reserved ? ` (deliveries on the way still need ${o.reserved} ${(o.reserved) == 1 ? 'slot' : 'slots'} — leave room, or they won't fit when they arrive)` : ''}`;
      const full = o.free <= 0
        ? `<div class="modal-text bad">⚠️ Your storage is full: there is nowhere to put anything you buy. Build "Storage shelving" or "Expand the storeroom", or move somewhere bigger (the factory and the bunker have the most storage).</div>`
        : o.online && o.carry <= 0
          ? `<div class="modal-text bad">⚠️ You can't order right now: earlier online orders are still on the way and need ${o.reserved} ${(o.reserved) == 1 ? 'slot' : 'slots'}, so the warehouse is holding room for them (free space: ${o.free} ${(o.free) == 1 ? 'slot' : 'slots'}, all taken). Wait for the delivery, or expand your storage first.</div>` : '';
      const body = (classes.length ? `<div class="shop-sec">Stock up by type</div>${classes.map(clsHTML).join('')}` : '') + (others.length ? `${classes.length ? '<div class="shop-sec">Other goods</div>' : ''}${others.map(rowHTML).join('')}` : '');
      const b = openModal(`${GX.banner('store:' + o.storeId, 'top') || GX.banner('store:online', 'top')}<div class="modal-title">${esc(st.name)}</div><div class="modal-text">${esc(head)}</div>${full}<div class="shop-list">${body}</div><div class="shop-foot"><div class="shop-sum" id="shop-sum"></div><div class="shop-btns"><button class="btn" id="shop-cancel">Never mind</button><button class="btn btn-primary" id="shop-ok">Check out (takes ${st.slots} h)</button></div></div>`, 'wide');
      const calc = () => {
        let total = 0, space = 0, stored = 0;
        for (const k in cart) { const it = itemOf(k); total += it.price * cart[k]; space += ITEMS[k].space * cart[k]; if (!ITEMS[k].fresh) stored += ITEMS[k].space * cart[k]; }
        return { total, space, stored };
      };
      const carryCap = o.carry, storeCap = o.online ? o.carry : o.free;
      const canAdd = id => { const it = itemOf(id); const c = calc(); const I = ITEMS[id]; return (cart[id] || 0) < it.max && c.space + I.space <= carryCap && (I.fresh || c.stored + I.space <= storeCap) && c.total + it.price <= o.money; };
      // 往一个大类里加 n 格：按每份的价格从便宜到贵轮流放，保证有搭配
      const addClass = (cid, n) => {
        const c = classes.find(x => x.id === cid); if (!c) return 0;
        const L = c.have.slice().sort((a, b) => { const A = ITEMS[a.id], B = ITEMS[b.id]; const pa = c.per ? a.price / (A[c.per] || 1) : a.price, pb = c.per ? b.price / (B[c.per] || 1) : b.price; return pa - pb; });
        let got = 0, stuck = 0, i = 0;
        while (got < n && stuck < L.length) { const it = L[i % L.length]; i++; if (canAdd(it.id) && got + ITEMS[it.id].space <= n) { cart[it.id] = (cart[it.id] || 0) + 1; got += ITEMS[it.id].space; stuck = 0; } else stuck++; }
        return got;
      };
      const removeClass = (cid, n) => {
        const c = classes.find(x => x.id === cid); if (!c) return;
        let left = n; const L = c.have.slice().sort((a, b) => b.price - a.price);
        while (left > 0 && L.some(it => cart[it.id])) { for (const it of L) { if (left <= 0) break; if (cart[it.id]) { cart[it.id]--; if (!cart[it.id]) delete cart[it.id]; left -= ITEMS[it.id].space; } } }
      };
      const render = () => {
        const { total, space, stored } = calc();
        const bad1 = total > o.money, bad2 = space > carryCap || stored > storeCap;
        $('shop-sum').innerHTML = `<span class="${bad1 ? 'bad' : ''}">Total ${fmt(total)} / balance ${fmt(o.money)}</span><span class="${bad2 ? 'bad' : ''}">Carry ${space} / ${carryCap} ${(carryCap) == 1 ? 'slot' : 'slots'} ${storeCap !== carryCap ? ` · into storage ${stored} / ${storeCap} ${(storeCap) == 1 ? 'slot' : 'slots'}` : ''}</span>`;
        $('shop-ok').disabled = !space || bad1 || bad2;
        b.querySelectorAll('.shop-row').forEach(r => {
          const id = r.dataset.id; const it = itemOf(id); const q = cart[id] || 0;
          r.querySelector('.stepper span').textContent = q;
          r.querySelector('[data-d="-1"]').disabled = q <= 0;
          r.querySelector('[data-d="1"]').disabled = !canAdd(id);
        });
        classes.forEach(c => {
          let slots = 0, portions = 0; c.have.forEach(it => { const q = cart[it.id] || 0; slots += q * ITEMS[it.id].space; portions += q * (c.per ? ITEMS[it.id][c.per] || 0 : 1); });
          const g = b.querySelector(`[data-got="${c.id}"]`); if (g) g.textContent = slots ? `Chosen: ${slots} ${(slots) == 1 ? 'slot' : 'slots'} · ${portions} ${c.per === 'food' ? 'food portions' : c.per === 'water' ? 'water portions' : 'unit'}` : '';
          const row = b.querySelector(`[data-cls="${c.id}"]`); if (!row) return;
          const any = c.have.some(it => canAdd(it.id));
          row.querySelector('[data-cd="-10"]').disabled = !slots;
          row.querySelector('[data-cd="10"]').disabled = !any;
          row.querySelector('[data-cd="max"]').disabled = !any;
        });
      };
      b.onclick = e => {   // 不能用 addEventListener：每进一次商店会多挂一份，「明细」点一下等于点两下
        const st1 = e.target.closest('.stepper button');
        if (st1) { const id = st1.closest('.shop-row').dataset.id; const d = +st1.dataset.d; if (d > 0 && !canAdd(id)) return; cart[id] = Math.max(0, (cart[id] || 0) + d); if (!cart[id]) delete cart[id]; A.play('click'); render(); return; }
        const cd = e.target.closest('[data-cd]');
        if (cd) { const cid = cd.closest('[data-cls]').dataset.cls; const v = cd.dataset.cd; if (v === 'max') addClass(cid, 9999); else if (+v > 0) addClass(cid, +v); else removeClass(cid, -v); A.play('click'); render(); return; }
        const more = e.target.closest('[data-more]');
        if (more) { const d = b.querySelector(`[data-detail="${more.dataset.more}"]`); d.hidden = !d.hidden; more.textContent = d.hidden ? 'Details ▾' : 'Hide ▴'; A.play('click'); }
      };
      $('shop-cancel').onclick = () => { closeModal(); res(null); };
      $('shop-ok').onclick = () => { closeModal(); fast = false; res(cart); };
      render();
    });
  }

  // ---------------- 末日演出 ----------------
  function showCinematic(lines) {
    return new Promise(res => {
      const box = $('cinematic'), txt = $('cine-text'), ok = $('cine-ok');
      box.hidden = false; txt.innerHTML = ''; ok.hidden = true;
      if (GX.pic('outbreak')) box.style.setProperty('--cine', `url(${GX.pic('outbreak')})`);
      let i = 0;
      const next = () => {
        if (i >= lines.length) { ok.hidden = false; return; }
        let t = lines[i++]; let c = '';
        const m = /^\[(sys|dim|big)\]/.exec(t); if (m) { c = 'c-' + m[1]; t = t.slice(m[0].length); }
        const p = document.createElement('p'); p.className = c; p.textContent = t; txt.appendChild(p);
        if (i === 4 || i === 6) { box.classList.add('shake'); setTimeout(() => box.classList.remove('shake'), 500); A.play('hit'); }
        if (c === 'c-sys') A.play('ding');
        if (INSTANT) next(); else setTimeout(next, c === 'c-big' ? 1600 : 1300);
      };
      next();
      ok.onclick = () => { box.hidden = true; A.play('click'); res(); };
    });
  }

  // ---------------- 结局 ----------------
  function showEnding(r) {
    Save.clear();
    return new Promise(res => {
      const st = r.stats; const sc = r.score;
      const rows = sc.parts.map(p => `<tr><td>${esc(p[0])}: ${esc(p[1])}</td><td>+${p[2]}</td></tr>`).join('');
      const b = openModal(`<div class="ending">${GX.banner('end-' + r.id, 'top tall') || `<div class="e-icon">${r.ending.icon}</div>`}<div class="e-name">Ending · ${esc(r.ending.name)}</div><div class="e-text">${esc(r.text)}</div>${r.ending.kind === 'lose' && engine.review ? (L => L.length ? `<div class="e-review"><b>📋 How this run was lost</b>${L.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '')(engine.review(r.id)) : ''}${engine.epilogue ? `<div class="e-epi"><b>Epilogue</b>${engine.epilogue().map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''}\n <div class="grade ${sc.grade}">${sc.grade}</div><div style="color:var(--dim)">Total score ${sc.total}</div>\n <table class="stats-table">${rows}\n <tr><td>Zombies killed</td><td>${st.kills}</td></tr><tr><td>Go scavenging</td><td>${st.scavs} ${(st.scavs) == 1 ? 'time' : 'times'}</td></tr>\n <tr><td>System quests completed</td><td>${st.tasksDone} </td></tr><tr><td>Companions lost</td><td>${st.deaths} </td></tr>\n <tr><td>Money raised before the end</td><td>${fmt(st.raised)}</td></tr></table>\n ${r.gallery ? `<div class="e-gal">${r.gallery.isNew ? '<b>✨ New ending unlocked!</b> ' : ''} Ending Gallery ${r.gallery.got}/${r.gallery.total}</div>` : ''}\n <div class="shop-btns"><button class="btn" id="btn-gal">📖 Ending Gallery</button><button class="btn btn-danger" id="btn-again">Play again</button></div></div>`);
      b.querySelector('#btn-again').onclick = () => { closeModal(); showTitle(); };
      b.querySelector('#btn-gal').onclick = () => openGallery(() => showEnding(r));
      res(); // 结局画面留在屏幕上，但不阻塞后续队列
    });
  }

  // ---------------- 系统商城 ----------------
  let shopTab = 'all';
  function shopRow(it, deal) {
    const s = engine.s; const why = engine.shopState(it); const n = s.shopBought[it.id] || 0; const pr = engine.shopPrice(it);
    const cnt = it.limit >= 99 ? (n ? ` <span class="ds">· redeemed ${n} ${(n) == 1 ? 'time' : 'times'}</span>` : '') : it.limit > 1 ? ` <span class="ds">· ${n}/${it.limit}</span>` : '';
    return `<div class="shop-row ${deal ? 'deal' : ''}"><div class="ic sysic">${GX.icon('sys', it.id) || ic(SHOP_GI[it.id] || 'sparkles')}</div><div class="info"><div class="nm">${esc(it.name)} <span class="pr">${pr} ${(pr) == 1 ? 'point' : 'points'}</span>${deal ? ` <s class="ds">${it.price}</s> <span class="tag-deal">30% off today</span>` : ''}${cnt}</div><div class="ds">${esc(it.desc)}</div></div><button class="btn btn-sys btn-sm" data-id="${it.id}" ${why ? 'disabled' : ''}>${why ? esc(why) : 'Redeem'}</button></div>`;
  }
  function coreTab() {
    const s = engine.s; const cur = s.ability; const AB = D.ABILITIES; const CT = D.CORE_TIERS;
    const need = lv => `${D.ABILITY_COST[lv]} ${CT[D.ABILITY_TIER[lv]].icon}${CT[D.ABILITY_TIER[lv]].name}`;
    let h = `<div class="core-intro">${ic('crystal-growth')}<div>Cores come in four tiers: ⚪Tier 1 (brutes, ordinary mutants), 🔵Tier 2 (leaders of big hordes, zombie dens), 🟣Tier 3 (mutant lairs), 🟡Tier 4 (the Zombie King).<b>The higher the tier, the more you have to hunt for it</b> — use "Attack" on the threats on the radar.<br>Awakening takes ${need(0)}, Lv2 takes ${need(1)}, Lv3 takes ${need(2)}. One person can only awaken one ability.</div></div>`;
    h += `<div class="core-tiers">${[1, 2, 3, 4].map(k => `<span>${CT[k].icon}${esc(CT[k].name)} <b>${engine.coreCount(k)}</b></span>`).join('')}</div>`;
    h += Object.keys(AB).map(id => {
      const X = AB[id]; const mine = cur && cur.id === id; const lv = mine ? cur.lv : 0;
      const why = cur && !mine ? 'Another ability awakened' : lv >= 3 ? 'Max level' : engine.coreCount(D.ABILITY_TIER[lv]) < D.ABILITY_COST[lv] ? `Needs ${need(lv)}` : null;
      return `<div class="ab-card ${mine ? 'mine' : ''}" style="--ac:${X.color}"><div class="ab-ic">${ic(X.gi)}</div><div class="ab-main"><div class="nm">${X.name}${mine ? ` <span class="lv">Lv${lv}</span>` : ''}</div>${X.desc.map((d, i) => `<div class="ab-lv ${i < lv ? 'got' : ''}">Lv${i + 1}: ${esc(d)}</div>`).join('')}</div><button class="btn btn-sys btn-sm" data-awaken="${id}" ${why ? 'disabled' : ''}>${why ? esc(why) : lv ? `Advance (${need(lv)})` : `Awaken (${need(0)})`}</button></div>`;
    }).join('');
    h += [1, 2, 3, 4].map(k => {
      const cn = engine.coreCount(k); if (!cn && k > 1) return '';
      return `<div class="shop-row core2"><div class="ic sysic">${ic('crystal-shine')}</div><div class="info"><div class="nm">${CT[k].icon}${esc(CT[k].name)}→ points <span class="pr">1 → ${CT[k].pts} ${(CT[k].pts) == 1 ? 'point' : 'points'}</span></div><div class="ds">You have ${cn}. ${k > 1 ? `Can also be shattered into 3 ${esc(CT[k - 1].name)}.` : 'The System takes any cores you can\'t use.'}</div></div><div class="c2-btns">${k > 1 ? `<button class="btn btn-sm" data-cbreak="${k}" ${cn < 1 ? 'disabled' : ''}>Shatter ×1</button>` : ''}${[1, 5].map(n => `<button class="btn btn-sys btn-sm" data-c2p="${n}" data-tier="${k}" ${cn < n ? 'disabled' : ''}>×${n}</button>`).join('')}<button class="btn btn-sys btn-sm" data-c2p="${cn}" data-tier="${k}" ${cn < 1 ? 'disabled' : ''}>All ${cn > 1 ? ` (+${cn * CT[k].pts})` : ''}</button></div></div>`;
    }).join('');
    return h;
  }
  // 兑换完重新渲染时保留滚动位置，不用每次都往下拉
  const shopY = () => $('modal-box').scrollTop;
  function openSysShop(tab, keepY) {
    const s = engine.s; if (!s || (s.phase !== 'prep' && s.phase !== 'survival')) return;
    if (tab) shopTab = tab;
    const deals = engine.todayDeals();
    const si = engine.signinState(); const r = si.reward;
    const filled = si.can ? (si.next - 1) % 7 : (si.streak % 7 || (si.streak ? 7 : 0));
    const boxes = Array.from({ length: 7 }, (_, i) => `<span class="sg-day ${i < filled ? 'done' : ''} ${si.can && i === filled ? 'today' : ''}">${i === 6 ? '💎' : (i + 1) % 3 === 0 ? '🎁' : i + 1}</span>`).join('');
    const rwText = [`Points +${r.points}`, r.food ? `Food +${r.food}` : '', r.water ? `Water +${r.water}` : '', r.cores ? `Cores +${r.cores}` : ''].filter(Boolean).join(' · ');
    const signin = `<div class="signin"><div class="sg-l"><b>${ic('calendar')} Daily check-in</b><small>${si.can ? `Today is streak day ${si.next}: ${rwText}` : `Checked in today · streak ${si.streak} ${(si.streak) == 1 ? 'day' : 'days'}, come back tomorrow`}</small><div class="sg-days">${boxes}</div></div><button class="btn btn-sys" id="sys-signin" ${si.can ? '' : 'disabled'}>${si.can ? 'Check-in' : 'Checked in'}</button></div>`;
    const tabs = `<div class="shop-tabs">${D.SHOP_CATS.map(([k, n]) => `<button data-tab="${k}" class="${shopTab === k ? 'on' : ''}">${n}${k === 'core' && s.cores ? ` <b>${s.cores}</b>` : ''}</button>`).join('')}</div>`;
    let body;
    if (shopTab === 'core') body = coreTab();
    else {
      const list = SHOP.filter(it => shopTab === 'all' || it.cat === shopTab);
      const dealRows = shopTab === 'all' ? SHOP.filter(it => deals.indexOf(it.id) >= 0) : [];
      body = (dealRows.length ? `<div class="shop-sec">⚡ Today's deals (refresh daily)</div>${dealRows.map(it => shopRow(it, true)).join('')}<div class="shop-sec">All items</div>` : '') + list.map(it => shopRow(it, deals.indexOf(it.id) >= 0)).join('');
    }
    const b = openModal(`<div class="modal-title">✨ System Shop</div><div class="modal-text">Points <b class="pts">${s.points}</b> · Cores <b class="cores">${s.cores || 0}</b> (earn points from System quests, check-ins and payback moments)</div>${signin}${tabs}<div class="shop-list">${body}</div><div class="shop-btns"><button class="btn" id="sys-close">Close</button></div>`, 'wide sysm');
    if (keepY) b.scrollTop = keepY;
    b.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('click', () => { A.play('click'); openSysShop(t.dataset.tab); }));
    b.querySelectorAll('[data-id]').forEach(btn => btn.addEventListener('click', async () => { const y = shopY(); closeModal(); await engine.buyShop(btn.dataset.id); render(); openSysShop(null, y); }));
    b.querySelectorAll('[data-awaken]').forEach(btn => btn.addEventListener('click', async () => { const y = shopY(); closeModal(); await engine.awaken(btn.dataset.awaken); render(); openSysShop('core', y); }));
    b.querySelectorAll('[data-c2p]').forEach(btn => btn.addEventListener('click', async () => { const y = shopY(); const n = +btn.dataset.c2p, k = +btn.dataset.tier || 1; await engine.coresToPoints(n, k); A.play('coin'); toast(`Traded ${n} ${D.CORE_TIERS[k].name}, points +${n * D.CORE_TIERS[k].pts}`); render(); openSysShop('core', y); }));
    b.querySelectorAll('[data-cbreak]').forEach(btn => btn.addEventListener('click', () => { const y = shopY(); A.play('click'); engine.breakCore(+btn.dataset.cbreak); render(); openSysShop('core', y); }));
    const sg = b.querySelector('#sys-signin'); if (sg) sg.onclick = async () => { const y = shopY(); const rr = await engine.signIn(); if (rr) { A.play('coin'); toast('Checked in!'); } render(); openSysShop(null, y); };
    $('sys-close').onclick = closeModal;
  }

  // ---------------- 人物档案 ----------------
  function openProfile(uid) {
    const s = engine.s; if (!s) return;
    if (!uid) return openSelf();
    const P = engine.profile(uid); if (!P) return;
    const m = P.m;
    const nat = P.nature ? `<span class="pf-nat" style="color:${P.nature.color}">${P.nature.icon} ${P.nature.name}</span><small>${esc(P.nature.desc)}</small>` : `<span class="pf-nat unk">???</span><small>${esc(P.hint)}</small>`;
    const lc = m.loyal >= 70 ? 'hi' : m.loyal >= 40 ? 'mid' : 'lo';
    const b = openModal(`<div class="pf">\n <div class="pf-head"><div class="pf-ic ${PORT.has(m) ? 'has-face' : ''}">${FACE(m, m.icon, 'face-m')}</div><div class="pf-hd"><div class="pf-name">${esc(m.name)}<span class="pf-tag">${esc(P.bio.tag || '')}</span></div><div class="pf-sub">Combat ${m.combat}${m.skill ? ' · ' + esc(SKILLS[m.skill]) : ''} · Health ${Math.max(0, m.hp)}/${m.hpMax}${m.infected ? ' · 🩸infected' : ''} · Together ${Math.max(0, engine.joinedDays(m))} ${(Math.max(0, engine.joinedDays(m))) == 1 ? 'day' : 'days'} ${s.phase === 'survival' ? ` · stress ${Math.round(m.stress || 0)}` : ''}${engine.bondRank && D.BONDS && Object.keys(D.BONDS).some(id => engine.bondMember(id) === m) ? ` · 💞 Rank ${engine.bondRank(Object.keys(D.BONDS).find(id => engine.bondMember(id) === m))}` : ''}</div></div></div>\n <div class="pf-row"><span class="k">Loyalty</span><div class="loyal ${lc}"><i style="width:${m.loyal}%"></i></div><b>${m.loyal}</b></div>\n <div class="pf-row nat"><span class="k">Nature</span><div>${nat}</div></div>\n <div class="pf-bio">${P.pages.map(t => `<p>${esc(t)}</p>`).join('')}${P.locked ? `<p class="locked">🔒 Still ${P.locked} profile pages locked (talk more, raise loyalty ${P.wish ? ', help with their wish' : ''})</p>` : ''}</div>\n ${P.wish ? `<div class="pf-wish ${P.quest ? 'done' : ''}">${P.quest ? '✅' : '💭'} Wish: ${esc(P.wish)}</div>` : ''}\n <div class="pf-acts">${P.acts.map(a => `<button class="btn btn-sm ${a.danger ? 'btn-danger' : 'btn-sys'}" data-pa="${a.id}" ${a.disabled ? 'disabled' : ''}>${ic(a.gi)} ${esc(a.label)}<small>${esc(a.disabled && a.reason ? a.reason : a.desc)}</small></button>`).join('')}</div>\n <div class="shop-btns"><button class="btn" id="pf-close">Close</button></div></div>`, 'wide');
    b.querySelectorAll('[data-pa]').forEach(btn => btn.addEventListener('click', async () => { A.play('click'); closeModal(); await engine.memberAct(uid, btn.dataset.pa); render(); if (engine.memUid(uid) && btn.dataset.pa !== 'expel') openProfile(uid); }));
    $('pf-close').onclick = closeModal;
  }
  function openSelf() {
    const s = engine.s; const cards = engine.originCards(); const ab = s.ability ? D.ABILITIES[s.ability.id] : null;
    openModal(`<div class="pf"><div class="pf-head"><div class="pf-ic ${PORT.has('player') ? 'has-face' : ''}">${FACE('player', '🧑', 'face-m')}</div><div class="pf-hd"><div class="pf-name">${esc(s.name)}<span class="pf-tag">Host</span></div><div class="pf-sub">Power ${engine.playerBase()} · Health ${Math.max(0, s.hp)}/${s.hpMax} · Stamina ${s.stamina}/${s.staminaMax}</div></div></div>\n <div class="pf-bio">${cards.map(c => `<p>${GX.emo(c.icon, 'xs')} <b>${esc(c.name)}</b>(${c.rarity}): ${esc(c.desc)}</p>`).join('')}\n <p>${ab ? `${ab.icon} Ability:<b>${ab.name} Lv${s.ability.lv}</b>—${esc(ab.desc[s.ability.lv - 1])}` : '💎 No ability awakened yet.'} Cores: ${s.cores || 0}.</p>\n ${s.phase === 'survival' && engine.karmaName ? `<p>${(s.karma || 0) >= 0 ? '☯️' : '🩸'} Karma <b>${s.karma || 0}</b>(${engine.karmaName()}). Rescuing people and sharing food raise it; robbery, trafficking and leaving people to die lower it. Below -30, you're on the road to "Wasteland Tyrant".</p>` : ''}\n <p class="locked">Five days ago you were an ordinary office worker. Then the System found you.</p></div>\n ${engine.socLv ? `<div class="pf-sec">Social stats</div><div class="soc-list">${Object.keys(D.SOC).map(k => { const X = D.SOC[k]; const lv = engine.socLv(k); return `<div class="soc"><span>${X.icon} ${esc(X.name)}</span><span class="soc-dots">${'●'.repeat(lv)}${'○'.repeat(5 - lv)}</span><small>${esc(X.lv[lv - 1])}</small></div>`; }).join('')}</div>\n ${D.DOCS ? `<div class="pf-sec">📜 Collectibles ${(s.docs || []).length}/${D.DOCS.length}<small>sometimes found while scavenging, clearing, salvaging or on expeditions</small></div><div class="doc-list">${D.DOCS.map((d, i) => (s.docs || []).indexOf(i) >= 0 ? `<button class="doc" data-doc="${i}">${d.icon} ${esc(d.title)}</button>` : '<span class="doc off">???</span>').join('')}</div>` : ''}\n <div class="pf-sec">Bonds</div><div class="bond-list">${Object.keys(D.BONDS).map(id => { const B = D.BONDS[id]; const b = engine.bond(id); const r = b ? b.rank : 0; const open = engine.bondOpen(id);
        return `<div class="bond ${open ? '' : 'off'}"><div class="bond-h">${B.icon} <b>${esc(open ? engine.bondName(id) : '???')}</b> <span class="fac-cat">Rank ${r}</span>${b && b.lover ? ' 💕' : ''}${B.romance ? '<span class="fac-cat">Romance</span>' : ''}</div><div class="bond-bar"><i style="width:${r * 10}%"></i></div><small>${esc(open ? B.desc : engine.bondWhy(id) || '')}</small>${[2, 4, 6, 8, 10].map(k => `<div class="bond-ab ${r >= k ? 'got' : ''}">R${k}: ${esc(B.abil[k])}</div>`).join('')}</div>`; }).join('')}</div>` : ''}\n <div class="shop-btns"><button class="btn" id="pf-close">Close</button></div></div>`, 'wide');
    document.querySelectorAll('#modal-box [data-doc]').forEach(b => b.addEventListener('click', async () => { A.play('click'); const d = D.DOCS[+b.dataset.doc]; await showChoice({ title: d.title, icon: d.icon, text: d.text, options: [{ label: 'Put it back' }] }); openSelf(); }));
    $('pf-close').onclick = closeModal;
  }
  function openNpcBio(k) {
    const N = NPCS[k]; const B = D.BIOS[k]; if (!N || !B) return;
    openModal(`<div class="pf"><div class="pf-head"><div class="pf-ic ${PORT.has(k) ? 'has-face' : ''}">${FACE(k, N.icon, 'face-m')}</div><div class="pf-hd"><div class="pf-name">${esc(N.name)}<span class="pf-tag">${esc(B.tag)}</span></div><div class="pf-sub">${esc(N.rel)} · coming to meet you the night before the end</div></div></div><div class="pf-bio"><p>${esc(B.pages[0])}</p></div>${B.wish ? `<div class="pf-wish">💭 Wish: ${esc(B.wish)}</div>` : ''}<div class="shop-btns"><button class="btn" id="pf-close">Close</button></div></div>`, 'wide');
    $('pf-close').onclick = closeModal;
  }
  // ---------------- 盘点 / 日程 ----------------
  function openStock() {
    const d = engine.stockData(); const by = {};
    d.rows.forEach(r => { (by[r.I.cat] = by[r.I.cat] || []).push(r); });
    const days = v => Math.floor(v / Math.max(1, d.ppl));
    openModal(`<div class="modal-title">📦 Take stock</div><div class="modal-text">${d.ppl} ${(d.ppl) == 1 ? 'person' : 'people'} · warehouse ${d.used}/${d.cap} ${(d.cap) == 1 ? 'slot' : 'slots'} ${d.ration !== 'normal' ? ` · meals: ${engine.rationOf().name}` : ''}</div>\n <div class="stk-sum"><div>🍞 Food <b>${d.food}</b><small>Lasts ${days(d.food)} ${(days(d.food)) == 1 ? 'day' : 'days'}</small></div><div>💧 Water <b>${d.water}</b><small>Lasts ${days(d.water)} ${(days(d.water)) == 1 ? 'day' : 'days'}</small></div><div>⚡ Power <b>${d.solar ? '☀️' : ''}${d.power}</b><small>${d.solar ? 'Solar + ' : ''}${d.power} ${(d.power) == 1 ? 'day' : 'days'}</small></div><div>🏹 Bolts <b>${d.bolts}</b><small>🔫 Ammo ${d.ammo} · 💎 ${d.cores}</small></div></div>\n ${CAT_ORDER.filter(c => by[c]).map(c => `<div class="stk-cat"><div class="stk-h" style="color:${CAT_COLOR[c]}">${CAT_NAMES[c]}</div><div class="stk-items">${by[c].map(r => `<span class="stk-i" title="${esc(r.I.desc)}">${ic(r.I.gi)}${esc(r.I.name)} ×${r.n}<small>${r.n * r.I.space} ${(r.n * r.I.space) == 1 ? 'slot' : 'slots'}</small></span>`).join('')}</div></div>`).join('') || '<div class="modal-text">The warehouse is empty.</div>'}\n <div class="shop-btns"><button class="btn" id="stk-close">Close</button></div>`, 'wide');
    $('stk-close').onclick = closeModal;
  }
  function openCalendar() {
    const list = engine.calendarData();
    openModal(`<div class="modal-title">📅 Schedule</div><div class="cal-list">${list.map(x => `<div class="cal-row ${x.kind || ''}"><b>${esc(x.day)}</b><span>${esc(x.text)}</span></div>`).join('')}</div><div class="shop-btns"><button class="btn" id="cal-close">Close</button></div>`, 'wide');
    $('cal-close').onclick = closeModal;
  }
  // ---------------- 房间：点家具弹出的小菜单 ----------------
  let pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function openHot(hot, ev) {
    closePop();
    const opts = engine.roomOpts(hot);
    const t = ev.target.closest('[data-tip]');
    if (!opts.length) { if (t) toast(t.dataset.tip); return; }
    const el = document.createElement('div'); el.className = 'rpop';
    el.innerHTML = `<div class="rpop-h">${esc(window.GameRoom.HOT_NAME[hot] || '')}${t ? `<small>${esc(t.dataset.tip)}</small>` : ''}</div>` + opts.map(o => `<button data-k="${o.key}" ${o.disabled ? 'disabled' : ''}>${esc(o.label)}${(o.disabled && o.reason) || o.desc ? `<small>${esc(o.disabled && o.reason ? o.reason : o.desc)}</small>` : ''}</button>`).join('');
    document.body.appendChild(el);
    if (isMobile()) el.classList.add('sheet');
    const W = el.offsetWidth, H = el.offsetHeight;
    let x = ev.clientX + 10, y = ev.clientY + 10;
    if (x + W > innerWidth - 8) x = Math.max(8, innerWidth - W - 8);
    if (y + H > innerHeight - 8) y = Math.max(8, ev.clientY - H - 10);
    if (!isMobile()) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
    pop = el; A.play('click');
    el.addEventListener('click', async e => {
      e.stopPropagation();
      const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
      A.play('click'); closePop(); fast = false;
      const r = await engine.roomDo(hot, b.dataset.k);
      if (r && r.ui === 'stock') openStock();
      if (r && r.ui === 'calendar') openCalendar();
      render();
    });
  }
  document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target)) closePop(); }, true);
  function roomClick(e) {
    if (e.target.closest('.rzoom')) { openRoomFull(); return; }
    const p = e.target.closest('[data-uid]');
    if (p) { const say = p.dataset.say; if (say) toast(`${p.querySelector('.rpn') ? p.querySelector('.rpn').textContent : ''}: "${say}"`); openProfile(+p.dataset.uid); return; }
    const fk = e.target.closest('[data-fac]');
    if (fk) { const F = D.BUILDS[fk.dataset.fac]; toast(`${F.icon} ${F.name}: ${F.desc}`); return; }
    const h = e.target.closest('[data-hot]');
    if (h && engine.s && (engine.s.phase === 'prep' || engine.s.phase === 'survival')) { openHot(h.dataset.hot, e); return; }
    const t = e.target.closest('[data-tip]'); if (t) toast(t.dataset.tip);
  }
  // 房间、雷达下面的最新动态
  const feedLines = [];
  function pushFeed(t, c) { feedLines.push([t, c]); while (feedLines.length > 4) feedLines.shift(); renderFeed(); }
  function renderFeed() {
    const html = feedLines.map(([t, c]) => `<p class="l-${c || ''}">${esc(t)}</p>`).join('');
    document.querySelectorAll('.rfeed').forEach(f => { f.innerHTML = html; });
    if (window.GameRadar) window.GameRadar.feed(feedLines);
  }
  async function radarAct(id) {
    A.play('click'); fast = false;
    const k = id.split(':')[0];
    if (['scav', 'rescue', 'cache', 'raid'].indexOf(k) >= 0) { if (isMobile()) switchTab('center'); setCenterTab('story'); }
    await engine.radarDo(id);
    render();
  }

  // ---------------- io 接口 ----------------
  const io = {
    log(t, c) {
      markMobileStory(); pushFeed(t, c);
      const k = engine && engine._fold && c === 'dim' && /^\p{Extended_Pictographic}/u.test(t) ? `${engine._fold === 'morning' ? engine.s.sDay - 1 : engine.s.sDay}:${engine._fold}` : null;
      return enqueue(() => (k ? foldLine(t, k) : typeLine(t, c)));
    },
    system(t) { return enqueue(() => showSystem(t)); },
    choose(o) { return enqueue(() => showChoice(o)); },
    shop(o) { return enqueue(() => showShop(o)); },
    cinematic(l) { return enqueue(() => showCinematic(l)); },
    battle(p) { return enqueue(() => window.GameTD.open(p)); },
    ending(r) { return enqueue(() => { showEnding(r); }); },
    update() { render(); },
    sfx(n) { A.play(n); },
    toast(t) { toast(t); },
    factions() { openFactions(); },
    pop(id) { pendingPops[id] = true; },
    save(s) { Save.write(s); },
    fx(kind) {
      enqueue(() => {
        if (kind === 'shake') { const l = $('layout'); l.classList.remove('shake'); void l.offsetWidth; l.classList.add('shake'); }
        if (kind === 'hurt') { document.body.classList.remove('flash-red'); void document.body.offsetWidth; document.body.classList.add('flash-red'); }
      });
    },
  };

  function toast(t) {
    const d = document.createElement('div'); d.className = 'toast-item'; d.textContent = t;
    $('toast').appendChild(d); setTimeout(() => d.remove(), 2500);
  }

  const engine = new window.GameEngine(io);
  window.__engine = engine; // 方便调试

  // ---------------- 渲染 ----------------
  function setStat(id, val, low) {
    const el = $(id); const str = String(val);
    if (prevStats[id] !== undefined && prevStats[id] !== str) { const w = el.parentElement; w.classList.remove('flash'); void w.offsetWidth; w.classList.add('flash'); }
    prevStats[id] = str; el.textContent = str;
    el.parentElement.classList.toggle('low', !!low);
  }

  function render() {
    const s = engine.s; if (!s) return;
    const surv = s.phase === 'survival' || s.phase === 'ending';
    // 顶栏
    if (!surv) {
      const hour = CONFIG.startHour + s.slot;
      $('tb-day').textContent = `Day ${Math.min(s.day, 5)} `;
      $('tb-clock').textContent = `${String(hour).padStart(2, '0')}:00 · ${engine.slotsLeft()} h left ${s.today.weather ? ' · ' + s.today.weather : ''}`;
      const left = Math.max(0, (6 - s.day) * 24 - s.slot);
      $('tb-countdown').textContent = `Doomsday in: ${Math.floor(left / 24)} d ${left % 24} h`;
      $('tb-countdown').classList.remove('calm');
    } else {
      const act = D.actOf ? D.actOf(Math.min(s.sDay, CONFIG.surviveDays)) : null;
      $('tb-day').textContent = `Day ${Math.min(s.sDay, CONFIG.surviveDays)} ${act ? ` · ${act.name}` : ''}`;
      $('tb-day').title = act ? `Act ${'1234'[act.n - 1]} "${act.name}"` : '';
      $('tb-clock').textContent = `Daytime · AP ${s.ap}/${Math.max(s.ap, s.apMax || (CONFIG.survivalAP + (engine.abilityLv('spd') >= 3 ? 1 : 0)))}${s.today.weather ? ' · ' + s.today.weather : ''}${s.ration && s.ration !== 'normal' ? ` · ${engine.rationOf().name}` : ''}`;
      const left = Math.max(0, CONFIG.surviveDays - s.sDay);
      $('tb-countdown').textContent = left ? (s.sDay < CONFIG.evacDay ? `First evacuation in ${CONFIG.evacDay - s.sDay} ${(CONFIG.evacDay - s.sDay) == 1 ? 'day' : 'days'}` : `Last evacuation in: ${left} ${(left) == 1 ? 'day' : 'days'}`) : 'Tonight is the final night';
      $('tb-countdown').classList.add('calm');
    }
    setStat('st-money', fmt(s.money));
    setStat('st-points', s.points);
    setStat('st-stamina', `${s.stamina}/${s.staminaMax}`, s.stamina < 25);
    setStat('st-hp', `${Math.max(0, s.hp)}/${s.hpMax}`, s.hp < s.hpMax * 0.35);
    $('st-morale-wrap').hidden = !surv;
    setStat('st-morale', s.morale, s.morale < 30);
    $('st-cores-wrap').hidden = !((engine.coreAny ? engine.coreAny() : s.cores) || s.ability);
    setStat('st-cores', engine.coreText ? engine.coreText() : s.cores || 0);
    $('btn-shop').classList.toggle('dot', (s.phase === 'prep' || s.phase === 'survival') && engine.signinState().can);

    renderActions(); renderTasks(); renderInventory(); renderShelter(); renderTeam(); renderPerks();
    if (centerTab === 'room') { window.GameRoom.render($('room'), engine); renderBaseHub(); }
    if (centerTab === 'radar') window.GameRadar.render($('radar'), engine, radarAct);
    renderFeed();
    const bt = document.getElementById('battle');
    if (!bt || bt.hidden) A.ambient(s.phase === 'prep' || s.phase === 'intro' ? 'city' : s.phase === 'survival' ? 'survival' : s.phase === 'ending' ? 'end' : null);
    A.rain(!!(s.today && s.today.rain) && s.phase !== 'ending' && (!bt || bt.hidden));
    document.body.dataset.phase = s.phase;
  }

  const collapsed = { home: true, train: true };      // 准备期有五十多个行动：改房子、锻炼先收起来，标题上写着有几项
  function renderActions() {
    const groups = engine.listActions();
    const busy = engine.busy;
    $('action-hint').textContent = engine.s.phase === 'survival' ? `action point ${engine.s.ap}` : '';
    const s0 = engine.s; const canRoutine = s0.phase === 'survival' || (engine.signinState && engine.signinState().can);
    $('actions').innerHTML = (canRoutine && engine.dailyRoutine ? `<button class="routine" id="btn-routine" ${busy ? 'disabled' : ''}>☀️ Daily Routine<small>${s0.phase === 'survival' ? 'check in, talk with everyone, room chores, work on prisoners' : 'Daily check-in'} — costs no action points</small></button>` : '') + groups.map(g => `<div class="act-group ${collapsed[g.id] ? 'collapsed' : ''}" data-g="${g.id}"><div class="act-group-head"><span>${GX.lead(g.name)}</span><em>${g.actions.length}</em></div><div class="act-list">${g.actions.map(a =>
      `<button class="act" data-id="${a.id}" ${a.enabled && !busy ? '' : 'disabled'}><div class="act-name"><span class="act-ic">${GX.act(a.id) || (ACT_GI[a.id] ? ic(ACT_GI[a.id]) : GX.emo(a.icon))}</span><span class="act-title">${esc(a.name)}</span><span class="act-cost">${esc(a.cost)}</span></div><div class="act-desc">${esc(a.desc || '')}</div>${a.reason && a.reason !== 'hidden' ? `<div class="act-reason">${esc(a.reason)}</div>` : ''}</button>`).join('')}</div></div>`).join('');
  }
  $('actions').addEventListener('click', e => {
    const head = e.target.closest('.act-group-head');
    if (head) { const g = head.parentElement.dataset.g; collapsed[g] = !collapsed[g]; head.parentElement.classList.toggle('collapsed'); return; }
    if (e.target.closest('#btn-routine')) {
      A.play('click'); fast = false;
      engine.dailyRoutine().then(done => { toast(done.length ? `☀️ ${done.join(' · ')}` : 'Today\'s routine is all done'); render(); });
      return;
    }
    const btn = e.target.closest('.act'); if (!btn || btn.disabled) return;
    A.play('click');
    if (btn.dataset.id === 'build') { hubTab = 'fac'; facCat = 'all'; if (isMobile()) switchTab('base'); else setCenterTab('room'); return; }
    if (isMobile()) switchTab('center');
    if (centerTab === 'room') setCenterTab('story');
    fast = false;
    engine.act(btn.dataset.id).then(render);
    render();
  });

  // 剧情区上方的场景图：跟着阶段、天灾、幕数走；夜里换成夜景
  function renderScene() {
    const el = $('scene'); if (!el) return; const s = engine.s;
    const id = GX.sceneFor(s, engine); const u = id && GX.pic(id);
    el.hidden = !u || centerTab !== 'story'; if (!u) return;
    if (el.dataset.id !== id) { el.dataset.id = id; el.style.backgroundImage = `url(${u})`; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    const act = s.phase === 'survival' && engine.actNum && D.ACTS ? D.ACTS[engine.actNum() - 1] : null;
    const dis = s.phase === 'survival' && engine.disaster && engine.disaster();
    const cap = s.phase === 'prep' ? `Days until the end: ${Math.max(0, CONFIG.prepDays - s.day + 1)} ` : s.phase === 'survival' ? `Day ${s.sDay} ${act ? ` · ${act.name}` : ''}${dis ? ` · ${D.DISASTERS[dis].name}` : ''}` : '';
    el.innerHTML = `<span class="sc-cap">${esc(cap)}</span><span class="sc-sub">${esc(SHELTERS[s.shelter.id].name)}</span>`;
  }
  function renderTasks() {
    const s = engine.s;
    let html = '';
    if (s.phase === 'prep' && s.tasks.length) {
      html = `<div class="tasks-title">[System quests · day ${s.day} ]</div>` + s.tasks.map(t => `<div class="task ${t.done ? 'done' : ''}"><span>◆ ${esc(t.text)}</span><span class="rw">${t.reward} pts</span></div>`).join('');
    } else if (s.phase === 'survival' && s.sTask) {
      html = `<div class="tk-col"><div class="tasks-title">[System quest]</div><div class="task"><span>◆ ${esc(s.sTask.text)} (due day ${s.sTask.deadline})</span><span class="rw">${s.sTask.reward} pts</span></div></div>`;
    }
    const DG = engine.dangers ? engine.dangers() : [];
    if (DG.length) html = `<div class="danger-box">${DG.map(d => `<div class="danger"><b>⚠️ ${esc(d.t)}</b><small>${esc(d.fix)}</small></div>`).join('')}</div>` + html;
    if (s.phase === 'survival' && engine.goalState) {
      const G = engine.goalState(); if (G.length) html += `<div class="tk-col"><div class="tasks-title">[Act ${engine.actNum()} goals]</div>` + G.map(g => `<div class="task ${g.done ? 'done' : ''}"><span>${g.done ? '✓' : '◆'} ${esc(g.t)}</span></div>`).join('') + '</div>';
    }
    if (s.phase === 'survival') {
      const p = engine.defenseParts();
      html += `<div class="task" style="color:#f1d6a8"><span>🛡️ Defense ${engine.defense()} (structures ${p.base + p.build} · wire ${p.wire} · people ${p.people} · lighting ${p.light}${p.extra ? ` · other ${p.extra}` : ''})</span><span class="rw">Tonight ${engine.nightLabel ? engine.nightLabel() : ''}${s.perks.radar ? ` 🧟${s.tonight}` : ''}</span></div>`;
    }
    // 手机上折叠成一行摘要，点开看全部
    if (html) {
      const sum = [];
      if (DG.length) sum.push(`⚠️ ${DG[0].t}${DG.length > 1 ? ` and ${DG.length} more` : ''}`);
      if (s.phase === 'prep' && s.tasks.length) sum.push(`Tasks ${s.tasks.filter(x => x.done).length}/${s.tasks.length}`);
      if (s.phase === 'survival' && s.sTask) sum.push('1 System quest');
      if (s.phase === 'survival' && engine.goalState) { const G = engine.goalState(); if (G.length) sum.push(`Goals ${G.filter(g => g.done).length}/${G.length}`); }
      if (s.phase === 'survival') sum.push(`🛡️${engine.defense()}`, `Tonight ${engine.nightLabel ? engine.nightLabel() : ''}`);
      html = `<button class="tasks-bar" type="button" data-tasks-toggle="1"><span>📋 ${esc(sum.join(' · '))}</span><b>${tasksOpen ? 'Hide ▴' : 'Show ▾'}</b></button><div class="tasks-body">${html}</div>`;
    }
    $('tasks').innerHTML = html;
    $('tasks').classList.toggle('collapsed', !tasksOpen);
    $('tasks').hidden = !html || centerTab !== 'story';
    renderScene();
  }
  let tasksOpen = false;
  try { tasksOpen = localStorage.getItem('doomsday_tasks_open') === '1'; } catch (e) { tasksOpen = false; }
  $('tasks').addEventListener('click', e => {
    if (!e.target.closest('[data-tasks-toggle]')) return;
    tasksOpen = !tasksOpen; A.play('click');
    try { localStorage.setItem('doomsday_tasks_open', tasksOpen ? '1' : '0'); } catch (e) { /* 存不了就算了 */ }
    renderTasks();
  });

  // ---------------- 仓库管理 ----------------
  let invCat = 'all', invSort = 'cat';
  const SORT_NAME = { cat: 'By category', count: 'By count', space: 'By space', dur: 'By durability' };
  const lastDays = d => (d === Infinity ? 'Self-sufficient' : `Lasts ${d} ${(d) == 1 ? 'day' : 'days'}`);
  function minDur(k) { if (!D.DURABLE || !D.DURABLE[k] || !engine.durArr) return null; const a = engine.durArr(k); return a.length ? a[a.length - 1] : null; }
  function durCls(d) { return d >= 50 ? 'ok' : d >= 20 ? 'mid' : 'low'; }
  function renderInventory() {
    const s = engine.s; const cap = engine.cap(); const used = engine.used();
    const onWay = engine.orderSpace ? engine.orderSpace() : 0;
    $('cap-text').textContent = `${used} / ${cap} ${(cap) == 1 ? 'slot' : 'slots'} ${onWay ? ` · deliveries on the way: ${onWay} ${(onWay) == 1 ? 'slot' : 'slots'}` : ''}${engine.yardCap && engine.yardUsed() ? ` · materials yard ${engine.yardUsed()}/${engine.yardCap()}` : ''}`;
    const fill = $('cap-fill'); fill.style.width = Math.min(100, used / cap * 100) + '%'; fill.classList.toggle('full', used / cap > 0.9);
    const surv = s.phase === 'survival' && engine.supplyOverview;
    if (surv) {
      const o = engine.supplyOverview();
      const flow = (inc, need) => `<small class="flow">+${Math.round(inc * 10) / 10} / -${Math.round(need * 10) / 10}</small>`;
      $('supply-summary').innerHTML = `<div class="sup ${o.foodDays < 4 ? 'warn' : ''}">${GX.icon('item', 'can', 'xs') || '🍞'} Food<b>${o.food}</b>${lastDays(o.foodDays)}${flow(o.foodIn, o.foodNeed)}${o.fresh ? `<small class="flow">fresh: ${o.fresh}</small>` : ''}</div>`
        + `<div class="sup ${o.waterDays < 4 ? 'warn' : ''}">${GX.icon('item', 'water', 'xs') || '💧'} Water<b>${o.water}</b>${lastDays(o.waterDays)}${flow(o.waterIn, o.waterNeed)}</div>`
        + `<div class="sup ${!o.powerSelf && o.powerDays < 3 ? 'warn' : ''}">${GX.icon('item', 'battery', 'xs') || '⚡'} Power<b>${o.powerSelf ? 'Self-sufficient' : o.powerDays}</b>${o.powerSelf ? 'enough every day' : `Lasts ${o.powerDays} ${(o.powerDays) == 1 ? 'day' : 'days'}`}</div>`
        + `<div class="sup sm ${o.winter && o.wood < 3 ? 'warn' : ''}">${GX.icon('item', 'firewood', 'xs') || '🪵'} Charcoal <b>${o.wood}</b></div><div class="sup sm ${o.meds < 3 ? 'warn' : ''}">${GX.icon('item', 'coldmed', 'xs') || '💊'} Medicine <b>${o.meds}</b></div><div class="sup sm">${GX.icon('item', 'parts', 'xs') || '⚙️'} Parts <b>${o.parts}</b></div>`
        + (o.warn.length ? `<div class="sup-warn">⚠️ About to break: ${esc(o.warn.join(', '))}</div>` : '');
    } else {
      const people = 1 + s.team.length + (s.phase === 'prep' ? Object.keys(s.npcs).filter(k => s.npcs[k].believed && !NPCS[k].mocker).length : 0);
      const food = engine.foodTotal(), water = engine.waterTotal();
      const pw = engine.powerDays(); const solar = Math.min(2, engine.count('solar'));
      $('supply-summary').innerHTML = `<div class="sup ${food < people * 3 ? 'warn' : ''}">${GX.icon('item', 'can', 'xs') || '🍞'} Food<b>${food}</b>${people} ${(people) == 1 ? 'person' : 'people'}, lasts ${Math.floor(food / people)} ${(Math.floor(food / people)) == 1 ? 'day' : 'days'}</div><div class="sup ${water < people * 3 ? 'warn' : ''}">${GX.icon('item', 'water', 'xs') || '💧'} Water<b>${water}</b>Lasts ${Math.floor(water / people)} ${(Math.floor(water / people)) == 1 ? 'day' : 'days'}</div><div class="sup ${!solar && pw < 3 ? 'warn' : ''}">${GX.icon('item', 'battery', 'xs') || '⚡'} Power<b>${solar ? '☀️' + (pw ? '+' + pw : '') : pw}</b>${solar ? 'Solar' : `Lasts ${pw} ${(pw) == 1 ? 'day' : 'days'}`}</div>`;
    }
    const broken = Object.values(s.broken || {}).reduce((x, y) => x + y, 0);
    const stashOn = engine.stashCap && engine.stashCap();
    const cats = [['all', 'All']].concat(CAT_ORDER.filter(c => Object.keys(s.inv).some(k => ITEMS[k].cat === c)).map(c => [c, CAT_NAMES[c]]));
    if (!cats.some(c => c[0] === invCat)) invCat = 'all';
    $('inv-tools').innerHTML = `<div class="inv-btns">${s.phase === 'survival' ? `<button data-inv="meals" class="inv-meal">${engine.rationOf().icon} Meals: ${esc(engine.rationOf().name)}${(s.waterRule || 'normal') !== 'normal' ? ` · ${esc(engine.waterRuleOf().name)}` : ''}</button><button data-inv="ledger">📒 Ledger</button><button data-inv="rules">⚙️ Rules</button>` : ''}${stashOn ? `<button data-inv="stash">🗝️ Stash ${engine.stashUsed()}/${stashOn}</button>` : ''}${broken ? `<button data-inv="broken" class="hot">🔧 Broken ${broken}</button>` : ''}<button data-inv="sort">↕ ${SORT_NAME[invSort]}</button></div>
      <div class="inv-cats">${cats.map(([k, n]) => `<button data-icat="${k}" class="${invCat === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    let keys = Object.keys(s.inv).filter(k => invCat === 'all' || ITEMS[k].cat === invCat);
    const cmp = { cat: (a, b) => CAT_ORDER.indexOf(ITEMS[a].cat) - CAT_ORDER.indexOf(ITEMS[b].cat), count: (a, b) => s.inv[b] - s.inv[a], space: (a, b) => s.inv[b] * ITEMS[b].space - s.inv[a] * ITEMS[a].space, dur: (a, b) => (minDur(a) == null ? 999 : minDur(a)) - (minDur(b) == null ? 999 : minDur(b)) };
    keys.sort(cmp[invSort]);
    $('inventory').innerHTML = keys.length ? keys.map(k => {
      const I = ITEMS[k]; const d = minDur(k); const keep = s.keep && s.keep[k]; const lock = s.lock && s.lock[k];
      return `<div class="inv-cell ${pendingPops[k] ? 'pop' : ''}" data-item="${k}" style="--cc:${CAT_COLOR[I.cat]}" title="${esc(`${I.name} (${CAT_NAMES[I.cat]})×${s.inv[k]}, each ${I.unit} takes ${I.space} ${(I.space) == 1 ? 'slot' : 'slots'}\n${I.desc}`)}">${itemIc(k)}<span class="q">${s.inv[k]}</span>${lock ? '<span class="lk">🔒</span>' : keep ? `<span class="lk kp">keep ${keep}</span>` : ''}${d != null ? `<span class="dur ${durCls(d)}"><i style="width:${Math.max(4, d)}%"></i></span>` : ''}</div>`;
    }).join('') : `<div class="inv-empty">${Object.keys(s.inv).length ? 'Nothing in this category.' : 'The warehouse is empty.<br>In five days, every slot here will be a matter of life and death.'}</div>`;
  }
  $('inv-tools').addEventListener('click', e => {
    const c = e.target.closest('[data-icat]'); if (c) { invCat = c.dataset.icat; A.play('click'); renderInventory(); return; }
    const b = e.target.closest('[data-inv]'); if (!b) return; A.play('click');
    const k = b.dataset.inv;
    if (k === 'sort') { const order = Object.keys(SORT_NAME); invSort = order[(order.indexOf(invSort) + 1) % order.length]; renderInventory(); }
    else if (k === 'ledger') openLedger(); else if (k === 'rules') openRules(); else if (k === 'meals') openMeals(); else if (k === 'stash') openStash(); else if (k === 'broken') openBroken();
  });
  $('inventory').addEventListener('click', e => { const c = e.target.closest('[data-item]'); if (c) { A.play('click'); openItem(c.dataset.item); } });
  const goods = (o, sign) => Object.keys(o).map(k => k === 'food' ? `🍚Food ${sign}${o[k]}` : k === 'water' ? `💧Water ${sign}${o[k]}` : ITEMS[k] ? `${ITEMS[k].icon}${ITEMS[k].name} ${sign}${o[k]}` : '').filter(Boolean);
  function itemUses(id) {
    const out = [];
    const bl = Object.keys(D.BUILDS || {}).filter(k => D.BUILDS[k].cost[id] && (!D.BUILDS[k].only || D.BUILDS[k].only.indexOf(engine.s.shelter.id) >= 0)).map(k => D.BUILDS[k].name);
    if (bl.length) out.push(`🏗️ Build: ${bl.slice(0, 6).join(', ')}${bl.length > 6 ? ` and ${bl.length} more` : ''}`);
    const rc = (D.RECIPES || []).filter(r => r.cost[id]).map(r => r.name); if (rc.length) out.push(`🛠️ Workshop: ${rc.join(', ')}`);
    const mk = (D.MARKET || []).filter(m => m.give[id]).map(m => Object.keys(m.get).map(k => (ITEMS[k] ? ITEMS[k].name : k === 'food' ? 'Food' : k === 'water' ? 'Water' : 'Cores')).join('+')); if (mk.length) out.push(`⚖️ Market trades for: ${[...new Set(mk)].join(', ')}`);
    return out;
  }
  function openItem(id) {
    const s = engine.s; const I = ITEMS[id]; if (!I) { closeModal(); return; } const have = s.inv[id] || 0;
    const surv = s.phase === 'survival';
    const dur = D.DURABLE && D.DURABLE[id] ? engine.durArr(id) : null;
    const keep = (s.keep && s.keep[id]) || 0; const lock = !!(s.lock && s.lock[id]);
    const stashOn = engine.stashCap && engine.stashCap();
    const why = engine.repairWhy ? engine.repairWhy() : '';
    const uses = itemUses(id);
    const html = `<div class="sheet-h"><span class="sh-ic" style="--cc:${CAT_COLOR[I.cat]}">${itemIc(id)}</span><div><b>${esc(I.name)} ×${have}</b><small>${D.SUPPLY_OF && D.SUPPLY_OF[id] ? esc(D.SUPPLY.find(c => c.id === D.SUPPLY_OF[id]).name) : CAT_NAMES[I.cat]} · each ${I.unit} takes ${I.space} ${(I.space) == 1 ? 'slot' : 'slots'} ${(D.MATERIALS || []).indexOf(id) >= 0 ? ' · kept in the materials yard' : ` · total ${have * I.space} ${(have * I.space) == 1 ? 'slot' : 'slots'}`}</small></div></div>\n <div class="sheet-ds">${esc(I.desc)}</div>\n ${dur ? `<div class="sheet-sec">Durability</div><div class="dur-list">${dur.map((d, i) => `<div class="dur-row"><span>#${i + 1}</span><span class="dur big ${durCls(d)}"><i style="width:${Math.max(3, d)}%"></i></span><b>${Math.round(d)}%</b></div>`).join('')}</div>\n <div class="sheet-tip">Below 50% it loses efficiency, below 20% it can break any time, at 0 it's completely broken.</div>\n ${surv ? (dur[dur.length - 1] >= 100 ? '<div class="sheet-tip">✅ Everything is at full durability.</div>' : `<button class="btn btn-sys sheet-btn" data-it="repair" ${why ? 'disabled' : ''}>🔧 Repair the most worn one (parts -1, stamina -10, +${engine.repairAmt()}%) ${why ? ` · ${why}` : ''}</button>`) : ''}` : ''}\n ${engine.whereToGet ? (w => w.length ? `<div class="sheet-sec">Where to find it</div><div class="sheet-uses">${w.map(u => `<div>${esc(u)}</div>`).join('')}</div>` : '')(engine.whereToGet(id)) : ''}\n ${id === 'scrap' && have ? `<div class="sheet-sec">Process ${s.builds && s.builds.workshop ? ' (with a workshop, cheaper)' : ' (cheaper once you build a workshop)'}</div><div class="keep-row">${Object.keys(D.SCRAP_RECIPES).map(k => `<button class="btn btn-sm btn-sys" data-it="mk:${k}" ${engine.spare('scrap') < engine.scrapRate(k) ? 'disabled' : ''}>${engine.scrapRate(k)} piles → → ${ITEMS[k].icon}${esc(ITEMS[k].name)}</button>`).join('')}</div>` : ''}\n ${surv && have && engine.canRecycle && engine.canRecycle(id) ? `<button class="btn sheet-btn" data-it="recycle">♻️ Break down 1 ${I.unit}: ${esc(engine.goodsText(engine.recycleGet(id)))}</button>` : ''}\n ${uses.length ? `<div class="sheet-sec">Uses</div><div class="sheet-uses">${uses.map(u => `<div>${esc(u)}</div>`).join('')}</div>` : ''}\n ${surv && have ? `<div class="sheet-sec">Reserve and lock</div>\n <div class="keep-row"><span>Keep</span><button class="btn btn-sm" data-it="keep-" ${keep <= 0 ? 'disabled' : ''}>－</button><b>${keep}</b><button class="btn btn-sm" data-it="keep+">＋</button><button class="btn btn-sm ${lock ? 'btn-danger' : ''}" data-it="lock">${lock ? '🔒 Locked' : '🔓 Lock'}</button></div>\n <div class="sheet-tip">Anything below its reserve, or locked, won't be touched by building, the workshop or the market (meals and treatment still use it).</div>` : ''}\n ${stashOn && have ? `<div class="sheet-sec">Stash (${engine.stashUsed()}/${stashOn} ${(stashOn) == 1 ? 'slot' : 'slots'})</div><div class="keep-row"><button class="btn btn-sm" data-it="st1">Hide 1 ${I.unit}</button><button class="btn btn-sm" data-it="stall">Hide all of it</button></div>` : ''}\n <div class="shop-btns"><button class="btn" data-it="close">Close</button></div>`;
    const b = openModal(html, 'sheet');
    b.onclick = e => {
      const t = e.target.closest('[data-it]'); if (!t || t.disabled) return; A.play('click');
      const k = t.dataset.it;
      if (k === 'close') return closeModal();
      if (k === 'repair') engine.repair(id);
      if (k.indexOf('mk:') === 0) engine.processScrap(k.slice(3), 1);
      if (k === 'recycle') engine.recycle(id);
      if (k === 'keep+') engine.setKeep(id, keep + 1);
      if (k === 'keep-') engine.setKeep(id, keep - 1);
      if (k === 'lock') engine.toggleLock(id);
      if (k === 'st1') engine.stashMove(id, 1, true);
      if (k === 'stall') engine.stashMove(id, s.inv[id] || 0, true);
      render(); openItem(id);
    };
  }
  function openLedger() {
    const s = engine.s; const L = s.ledger || {};
    const days = Object.keys(L).map(Number).sort((a, b) => b - a).slice(0, 4);
    const rows = days.map(d => {
      const x = L[d]; const inn = goods(x.in, '+'), out = goods(x.out, '-'), lost = goods(x.lost, '-');
      return `<div class="lg-day"><div class="lg-h">Day ${d} ${d === s.sDay ? ' (today)' : ''}</div>\n ${inn.length ? `<div class="lg-in">📥 ${inn.map(esc).join(' ')}</div>` : ''}${out.length ? `<div class="lg-out">📤 ${out.map(esc).join(' ')}</div>` : ''}\n ${lost.length ? `<div class="lg-lost">💥 Lost: ${lost.map(esc).join(' ')}</div>` : ''}${x.theft ? '<div class="lg-lost">⚠️ The books don\'t balance: things went missing with no explanation. There may be a thief in the house.</div>' : ''}</div>`;
    }).join('') || '<div class="modal-text">No records yet.</div>';
    const b = openModal(`<div class="modal-title">📒 Supply ledger</div><div class="modal-text">What came in, what got used and what was lost over the last few days.</div>${rows}<div class="shop-btns"><button class="btn" id="lg-close">Close</button></div>`, 'sheet');
    b.querySelector('#lg-close').onclick = closeModal;
  }
  // 伙食标准：五档吃饭、三档用水，每一档都直接显示还能撑几天
  function openMeals() {
    const s = engine.s; const ppl = 1 + s.team.filter(m => !m.away).length; const f = engine.foodTotal(), w = engine.waterTotal();
    const cur = s.ration || 'normal', wcur = s.waterRule || 'normal';
    const rows = D.RATION_ORDER.map(k => { const R = D.RATIONS[k]; const per = ppl * R.rate; return `<button class="meal-opt ${cur === k ? 'on' : ''}" data-ration="${k}"><b>${R.icon} ${esc(R.name)}</b><span class="meal-days"> ${Math.round(per * 10) / 10} /day · lasts ${Math.floor(f / Math.max(0.1, per))} ${(Math.floor(f / Math.max(0.1, per))) == 1 ? 'day' : 'days'}</span><small>${esc(R.desc)}</small></button>`; }).join('');
    const wrows = Object.keys(D.WATER_RULES).map(k => { const W = D.WATER_RULES[k]; const per = Math.max(1, Math.round(ppl * W.rate)); return `<button class="meal-opt ${wcur === k ? 'on' : ''}" data-water="${k}"><b>${W.icon} ${esc(W.name)}</b><span class="meal-days"> ${per} /day · lasts ${Math.floor(w / per)} ${(Math.floor(w / per)) == 1 ? 'day' : 'days'}</span><small>${esc(W.desc)}</small></button>`; }).join('');
    const R0 = engine.rules();
    const b = openModal(`<div class="modal-title">🍽️ Meal standard</div><div class="modal-text">You have ${f} food ( ${engine.freshTotal ? engine.freshTotal() : 0} fresh), ${w} water, ${ppl} ${(ppl) == 1 ? 'person' : 'people'} eating at home.</div>\n <div class="sheet-sec">Food</div><div class="meal-list">${rows}</div>\n <div class="sheet-sec">Water</div><div class="meal-list">${wrows}</div>\n <div class="sheet-sec">Eat first</div><div class="rule-row"><button class="btn btn-sm ${R0.freshFirst !== false ? 'btn-sys' : ''}" data-ff="1">Fresh food first (spoils soon)</button><button class="btn btn-sm ${R0.freshFirst === false ? 'btn-sys' : ''}" data-ff="0">Stored food first</button></div>\n <div class="sheet-tip">If at least half of what you eat in a day is fresh: whole team health +1, morale +1. Ten days in a row of only instant food and staples and morale slowly drops (unless you have vitamins).</div>\n <div class="shop-btns"><button class="btn" id="ml-close">Close</button></div>`, 'sheet');
    b.onclick = e => {
      if (e.target.id === 'ml-close') return closeModal();
      const r = e.target.closest('[data-ration]'), wt = e.target.closest('[data-water]'), ff = e.target.closest('[data-ff]');
      if (r) engine.setRation(r.dataset.ration); else if (wt) engine.setWaterRule(wt.dataset.water); else if (ff) engine.setRule('freshFirst', ff.dataset.ff === '1'); else return;
      A.play('click'); render(); openMeals();
    };
  }
  function openRules() {
    const s = engine.s; const R = engine.rules();
    const opt = (k, v, label) => `<button class="btn btn-sm ${R[k] === v ? 'btn-sys' : ''}" data-rule="${k}" data-v="${v}">${label}</button>`;
    const ration = s.ration || 'normal';
    const b = openModal(`<div class="modal-title">⚙️ Consumption rules</div>\n <div class="sheet-sec">Eating order</div><div class="rule-row">${opt('order', 'cheap', 'Cheapest first')}${opt('order', 'morale', 'Tastiest first')}${opt('order', 'space', 'Bulkiest first')}</div>\n <div class="sheet-tip">"Bulkiest first" frees up warehouse space; "Tastiest first" keeps morale higher, but your cans and hotpots run out first.</div>\n <div class="sheet-sec">Fresh food</div><div class="rule-row">${opt('freshFirst', true, 'Fresh food first')}${opt('freshFirst', false, 'Stored food first')}</div>\n <div class="sheet-sec">Hand out treats automatically when morale is low (chocolate, coffee, liquor & cigarettes...)</div><div class="rule-row">${opt('autoMorale', false, 'Off')}${[50, 70, 90].map(v => `<button class="btn btn-sm ${R.autoMorale && R.moraleAt === v ? 'btn-sys' : ''}" data-rule="moraleAt" data-v="${v}">Morale &lt; ${v}</button>`).join('')}</div>\n <div class="sheet-sec">Meals and water</div><div class="rule-row"><button class="btn btn-sm btn-sys" data-meals="1">${engine.rationOf().icon} ${esc(engine.rationOf().name)} · ${engine.waterRuleOf().icon} ${esc(engine.waterRuleOf().name)}: adjust</button></div>\n <div class="shop-btns"><button class="btn" id="ru-close">Close</button></div>`, 'sheet');
    b.onclick = e => {
      if (e.target.id === 'ru-close') return closeModal();
      const r = e.target.closest('[data-rule]'); const ra = e.target.closest('[data-ration]');
      if (r) { A.play('click'); let v = r.dataset.v; v = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v; if (r.dataset.rule === 'moraleAt') engine.setRule('autoMorale', true); engine.setRule(r.dataset.rule, v); }
      else if (ra) { A.play('click'); s.ration = ra.dataset.ration; engine.save(); }
      else if (e.target.closest('[data-meals]')) { A.play('click'); closeModal(); openMeals(); return; }
      else return;
      render(); openRules();
    };
  }
  function openStash() {
    const s = engine.s; const st = s.stash || {}; const cap = engine.stashCap();
    const rows = Object.keys(st).map(k => `<div class="st-row"><span>${ITEMS[k].icon} ${esc(ITEMS[k].name)} ×${st[k]}</span><button class="btn btn-sm" data-out="${k}" data-n="1">Take 1</button><button class="btn btn-sm" data-out="${k}" data-n="${st[k]}">Take all</button></div>`).join('') || '<div class="modal-text">The stash is empty. Tap an item in the warehouse to hide it here.</div>';
    const b = openModal(`<div class="modal-title">🗝️ Stash <small>${engine.stashUsed()}/${cap} ${(cap) == 1 ? 'slot' : 'slots'}</small></div><div class="modal-text">Things hidden here can't be stolen, robbed or wrecked by zombies — but they also won't be eaten or used.</div>${rows}<div class="shop-btns"><button class="btn" id="st-close">Close</button></div>`, 'sheet');
    b.onclick = e => {
      if (e.target.id === 'st-close') return closeModal();
      const t = e.target.closest('[data-out]'); if (!t) return; A.play('click');
      engine.stashMove(t.dataset.out, +t.dataset.n, false); render(); openStash();
    };
  }
  function openBroken() {
    const s = engine.s; const br = s.broken || {};
    const rows = Object.keys(br).map(k => `<div class="st-row"><span>${ITEMS[k].icon} ${esc(ITEMS[k].name)} ×${br[k]}</span><button class="btn btn-sm btn-sys" data-fix="${k}" ${engine.count('parts') < 2 ? 'disabled' : ''}>Repair (parts ×2)</button><button class="btn btn-sm" data-scrap="${k}">Strip for parts</button></div>`).join('') || '<div class="modal-text">Nothing is broken.</div>';
    const b = openModal(`<div class="modal-title">🔧 Broken gear</div><div class="modal-text">Parts: ${engine.count('parts')} ${(engine.count('parts')) == 1 ? 'box' : 'boxes'}. Repaired items come back at 50% durability.</div>${rows}<div class="shop-btns"><button class="btn" id="br-close">Close</button></div>`, 'sheet');
    b.onclick = e => {
      if (e.target.id === 'br-close') return closeModal();
      const f = e.target.closest('[data-fix]'), sc = e.target.closest('[data-scrap]');
      if (f && !f.disabled) { A.play('click'); engine.fixBroken(f.dataset.fix); }
      else if (sc) { A.play('click'); engine.scrap(sc.dataset.scrap); }
      else return;
      render(); if (Object.keys(engine.s.broken || {}).length) openBroken(); else closeModal();
    };
  }

  // ---------------- 据点页 ----------------
  let hubTab = 'fac', facCat = 'all', facAvail = false;
  function meter(label, val, cls) { return `<div class="hm ${cls || ''}"><small>${label}</small><b>${val}</b></div>`; }
  function costHTML(cost) { return Object.keys(cost).map(k => `<span class="cc ${engine.count(k) >= cost[k] ? '' : 'miss'}" data-ci="${k}" title=" Where to find it ">${ITEMS[k].icon}${esc(ITEMS[k].name)}×${cost[k]}</span>`).join(''); }
  function facCard(k) {
    const s = engine.s; const F = D.BUILDS[k]; const done = !!(s.builds && s.builds[k]); const why = done ? null : engine.facWhy(k);
    const fd = D.FAC_DUR && D.FAC_DUR[k] && done ? Math.round((s.fdur && s.fdur[k] != null ? s.fdur[k] : 100)) : null;
    const catName = (D.FAC_CATS.find(c => c[0] === F.cat) || [, ''])[1];
    const pj = !done && engine.projOf ? engine.projOf(k) : null;
    const aw = done || !engine.assignWhy ? 'x' : engine.assignWhy(k);
    const sk = F.skill && !done ? `<span class="fac-cat sk ${engine.crewWhy(k) ? 'miss' : ''}" title=" Needs someone who knows the trade ">${F.skill.map(x => D.SKILL_ICONS[x] + esc(D.SKILL_NAMES[x])).join(' / ')}</span>` : '';
    let foot = '';
    if (pj) { const ws = engine.projWorkers(k); foot = `<div class="fac-proj">🚧 Under construction ${pj.done}/${pj.need} worker-days · ${ws.length ? '👷 ' + esc(ws.map(m => m.name).join(', ')) : 'nobody working, stalled'}<div class="hub-bar"><i style="width:${Math.min(100, Math.round(pj.done / pj.need * 100))}%"></i></div></div>`; }
    else if (!done) foot = `<div class="fac-cost">${costHTML(F.cost)}</div>`;
    let act;
    const dw = done && engine.dismWhy && !F.only && engine.s.phase === 'survival' ? `<button class="btn btn-sm" data-dism="${k}" ${engine.dismWhy(k) ? 'disabled' : ''} title=" Dismantle it and get some materials back ">🔨 Dismantle</button>` : '';
    if (done) act = (fd != null ? `<span class="dur big ${durCls(fd)}"><i style="width:${Math.max(3, fd)}%"></i></span><small>${fd}%</small>${fd < 100 ? `<button class="btn btn-sm" data-frepair="${k}" ${engine.repairWhy() ? 'disabled' : ''}>Fix</button>` : ''}` : '<span class="fac-ok">✓ Built</span>') + dw;
    else if (pj) act = `<button class="btn btn-sm btn-sys" data-passign="${k}" ${aw ? 'disabled' : ''}>👷 Add worker</button><button class="btn btn-sm" data-build="${k}" ${why ? 'disabled' : ''} title="${esc(why || '')}">${why ? esc(why) : `Finish ◆${F.ap || 1}`}</button>`;
    else if (!why) act = `<button class="btn btn-sm btn-sys" data-build="${k}">Build ◆${F.ap || 1}</button>${aw ? '' : `<button class="btn btn-sm" data-passign="${k}">👷 Assign</button>`}`;
    else if (!aw) act = `<button class="btn btn-sm btn-sys" data-passign="${k}">👷 Assign</button><small>${esc(why)}</small>`;
    else act = `<button class="btn btn-sm" disabled>${esc(why)}</button>`;
    return `<div class="fac ${done ? 'built' : pj ? 'proj' : (why && aw) ? 'lock' : 'can'}" data-fk="${k}"><div class="fac-ic">${GX.icon('build', k) || F.icon}</div><div class="fac-main"><div class="fac-nm">${esc(F.name)}<span class="fac-cat">${catName}</span>${(F.ap || 1) > 1 ? '<span class="fac-cat">Full day</span>' : ''}${F.lv ? `<span class="fac-cat">${D.BASE_LEVELS[F.lv - 1][1]}</span>` : ''}${sk}</div><div class="fac-ds">${esc(F.desc)}</div>${foot}</div>
      <div class="fac-act">${act}</div></div>`;
  }
  // 势力列表
  function openFactions() {
    const s = engine.s; if (!s || s.phase !== 'survival') return;
    const ids = engine.facKnown();
    const rows = ids.map(id => { const F = D.FACTIONS[id], f = engine.fac(id); const RL = engine.repLabel(f.rep); const dead = f.dead;
      return `<div class="fx-row ${dead ? 'dead' : ''}" data-fx="${id}"><div class="fx-ic">${PORT.faction && PORT.faction(id) ? FACE(PORT.faction(id), F.icon, 'face-s') : F.icon}</div><div class="fx-main"><b>${esc(F.name)}</b>${dead ? '<span class="fac-cat">Destroyed</span>' : `<span class="fx-rep" style="color:${RL.color}">${esc(RL.name)} ${f.rep}</span>`}${f.q && !dead ? '<span class="fac-cat q">📜 Quest</span>' : ''}<small>${esc(F.desc)}${F.leader ? ` · leader ${esc(F.leader)}` : ''}</small>${dead ? '' : `<div class="fx-bars"><span>Relations</span><div class="fx-bar"><i style="left:50%;width:${Math.abs(f.rep) / 2}%;${f.rep < 0 ? `transform:translateX(-100%);` : ''}background:${RL.color}"></i></div><span>Strength ${Math.round(f.power)}</span></div>`}</div></div>`; }).join('') || '<div class="modal-text">You haven\'t met any factions yet. In a few days, people will start to surface around the city.</div>';
    const b = openModal(`<div class="modal-title">🤝 Factions in the city</div><div class="modal-text">Nine factions exist side by side and fight over territory. "Friendly" gets you better quests, "Allied" gets you half as much again in trades; get on their bad side and they'll steal from you at night. Tap a faction to deal with them.</div><div class="fx-list">${rows}</div><div class="shop-btns"><button class="btn" id="fx-close">Close</button></div>`, 'wide');
    b.querySelectorAll('[data-fx]').forEach(r => r.addEventListener('click', async () => { if (r.classList.contains('dead')) return; A.play('click'); closeModal(); await engine.factionMenu(r.dataset.fx); render(); openFactions(); }));
    $('fx-close').onclick = closeModal;
  }
  // 避难所等级 & 系统空间
  function shelterHub() {
    const s = engine.s; const lv = engine.shLv(); const C = engine.shCaps(); const R = D.SH_ROUTES[s.shelter.id] || {}; const EN = D.EFF_NAMES;
    const effT = e => Object.keys(e).map(k => `${EN[k]} +${e[k]}`).join(', ');
    let h = `<div class="hub-tip">The System can expand your shelter level by level. Each level raises facility slots, the defense cap, storage, beds and the materials yard, and adds a System space slot. ${esc(D.SHELTERS[s.shelter.id].name)}'s direction: ${esc(R.dir || '')}.</div>`;
    h += `<div class="sh-lvs">${[1, 2, 3, 4, 5, 6].map(l => { const x = R[l]; const cur = l === lv; const done = l <= lv;
      const nm = l === 1 ? 'Start' : Array.isArray(x) ? (done && s.shPick ? x[s.shPick[l] || 0].name : x.map(o => o.name).join(' / ')) : x ? x.name : '';
      const ef = l === 1 ? '' : Array.isArray(x) ? (done ? effT(x[(s.shPick && s.shPick[l]) || 0].eff) : 'Choose one') : x ? effT(x.eff) : '';
      const cp = D.SH_CAPS[l];
      return `<div class="sh-lv ${done ? 'done' : ''} ${cur ? 'cur' : ''}"><b>Level ${l}</b><span>${esc(nm)}</span><small>${esc(ef)}</small><small>Slots ${cp.slots} · defense cap +${cp.fort} · storage +${cp.cap} · beds +${cp.beds}</small></div>`; }).join('')}</div>`;
    if (s.shBuild) h += `<div class="hub-sec">🏗️ Expanding → Level ${s.shBuild.to}</div><div class="hub-bar"><i style="width:${Math.round(s.shBuild.done / s.shBuild.need * 100)}%"></i></div><div class="hub-tip">Progress ${Math.round(s.shBuild.done * 10) / 10}/${s.shBuild.need} ${(s.shBuild.need) == 1 ? 'day' : 'days'}. Teammates on "Help expand" speed it up. Defense is 20% lower during construction.</div>`;
    else if (lv < 6) {
      const N = D.SH_COST[lv + 1]; const why = engine.shUpWhy();
      h += `<div class="hub-sec">⬆️ Expand to Level ${lv + 1}</div><div class="hub-tip">Cost: ${costHTML(N.mat)} <span class="cc ${engine.coreCount(N.core[0]) >= N.core[1] ? '' : 'miss'}">${D.CORE_TIERS[N.core[0]].icon}${esc(D.CORE_TIERS[N.core[0]].name)}×${N.core[1]}</span> <span class="cc ${s.points >= N.pts ? '' : 'miss'}">✨points×${N.pts}</span><br>Construction: ${N.days} ${(N.days) == 1 ? 'day' : 'days'} ${N.pre ? ` · requires: ${esc(D.SH_PRE[N.pre])}` : ''}${lv >= 2 ? ` · upkeep: ${Math.floor(lv / 2)} piles of scrap` : ''}</div>\n <div class="hub-btns"><button class="btn btn-sys" data-shup="1" ${why ? 'disabled' : ''}>${why ? esc(why) : `🏗️ Expand to Level ${lv + 1}`}</button></div>`;
    }
    h += `<div class="hub-sec">✨ System spaces<small>${engine.spaceUsed()}/${engine.spaceSlots()} space slots · only you can enter</small></div><div class="sp-grid">${Object.keys(D.SPACES).map(k => { const X = D.SPACES[k]; const l = engine.spaceLv(k); const why = engine.spaceWhy(k); const N = D.SPACE_COST[l + 1];
      return `<div class="sp ${l ? 'on' : ''}"><div class="sp-h">${X.icon} <b>${esc(X.name)}</b>${l ? `<span class="fac-cat">Lv${l}</span>` : ''}</div><div class="sp-d">${esc(X.desc[Math.max(0, l - 1)])}</div>${l < 3 ? `<button class="btn btn-sm ${why ? '' : 'btn-sys'}" data-space="${k}" ${why ? 'disabled' : ''}>${why ? esc(why) : `${l ? 'Upgrade' : 'Open'}: ${N.pts} ${(N.pts) == 1 ? 'point' : 'points'} + ${N.core[1]}${D.CORE_TIERS[N.core[0]].icon}`}</button>` : '<span class="fac-ok">✓ Maxed</span>'}</div>`; }).join('')}</div>`;
    return h;
  }
  // 分工页
  function workHub() {
    const s = engine.s; const team = s.team;
    let h = '<div class="hub-tip">Teammates\' work is settled before nightfall and costs none of your action points. At fatigue 60 they slow down; at 90 they collapse for a day — rotate them. Some facilities need someone who knows the trade.</div>';
    if (!team.length) return h + '<div class="hub-note">No teammates yet. Once you rescue survivors or win over friends and family, you can put them to work.</div>';
    const busy = team.filter(m => m.work || m.away).length;
    const ovWhy = s.today && s.today.oversee ? 'Already supervising today' : !team.some(m => m.work && m.work !== 'trip' && !m.away) ? 'Give someone a job first' : s.ap < 1 ? 'No action points left' : s.stamina < 15 ? 'Not enough stamina' : null;
    h += `<div class="hub-btns"><button class="btn btn-sm ${ovWhy ? '' : 'btn-sys'}" data-hact="oversee" ${ovWhy ? 'disabled' : ''}>📋 Supervise ◆1${ovWhy ? ' · ' + esc(ovWhy) : ': everyone works ×1.5'}</button></div>`;
    h += `<div class="hub-sec">👷 Jobs<small>${busy}/${team.length} have a job</small></div>`;
    h += team.map(m => {
      const t = engine.tired(m); const tc = t >= 90 ? 'bad' : t >= 60 ? 'warn' : '';
      const st = `${m.skill ? D.SKILL_ICONS[m.skill] + esc(D.SKILL_NAMES[m.skill]) + ' · ' : ''} Combat ${m.combat || 0} · Health ${Math.max(0, Math.round(m.hp))}/${m.hpMax}${m.infected ? ' · 🩸infected' : ''}${m.iso ? ' · 🚪in isolation' : ''}${m.ill && D.ILLS ? ` · ${D.ILLS[m.ill.k].icon}${D.ILLS[m.ill.k].name}` : ''}`;
      return `<div class="wk-row ${m.away ? 'away' : ''}"><div class="wk-ic">${m.icon}</div><div class="wk-main"><b>${esc(m.name)}</b><small>${st}</small><div class="wk-tired ${tc}"><span>Fatigue ${t}</span><i style="width:${Math.max(2, t)}%"></i></div>${(m.stress || 0) >= 1 ? `<div class="wk-tired stress ${(m.stress || 0) >= 85 ? 'bad' : (m.stress || 0) >= 60 ? 'warn' : ''}"><span>Stress ${Math.round(m.stress || 0)}</span><i style="width:${Math.max(2, m.stress || 0)}%"></i></div>` : ''}</div><button class="btn btn-sm wk-job ${m.work ? 'on' : ''}" data-wjob="${m.uid}" ${m.away || m.iso ? 'disabled' : ''}>${esc(engine.jobLabel(m))}</button></div>`;
    }).join('');
    const pk = Object.keys(s.projects || {});
    h += `<div class="hub-sec">🚧 Construction<small>${pk.length ? '' : 'Tap "Assign" in "🏗️ Facilities" to start one'}</small></div>`;
    h += pk.map(k => {
      const F = D.BUILDS[k], p = s.projects[k], ws = engine.projWorkers(k), ok = engine.projCrewOK(k), fw = engine.facWhy(k), aw = engine.assignWhy(k);
      return `<div class="hub-pr"><div>${F.icon} <b>${esc(F.name)}</b><small>${p.done}/${p.need} worker-days · ${ws.length ? '👷 ' + esc(ws.map(m => m.name).join(', ')) : 'Stalled: nobody working'}${ok ? '' : ` · ⚠ needs ${esc(engine.skillNames(F.skill))}`}</small><div class="hub-bar"><i style="width:${Math.min(100, Math.round(p.done / p.need * 100))}%"></i></div></div>\n <div class="pr-acts"><button class="btn btn-sm btn-sys" data-passign="${k}" ${aw ? 'disabled' : ''}>👷 Add workers</button><button class="btn btn-sm" data-build="${k}" ${fw ? 'disabled' : ''}>${fw ? esc(fw) : `Finish ◆${F.ap || 1}`}</button><button class="btn btn-sm btn-danger" data-pcancel="${k}">Stop & refund</button></div></div>`;
    }).join('');
    const away = {}; team.filter(m => m.away).forEach(m => { (away[m.trip] = away[m.trip] || []).push(m); });
    const ak = Object.keys(away);
    if (ak.length) h += '<div class="hub-sec">🚶 Out on expeditions</div>' + ak.map(k => { const v = D.SCAV[k] || { icon: '🚶', name: '' }; const L = away[k]; return `<div class="hub-row"><span>${v.icon} ${esc(v.name)}<small>${esc(L.map(m => m.name).join(', '))} · back on the morning of day ${L[0].away} </small></span></div>`; }).join('');
    return h;
  }
  function renderBaseHub() {
    const el = $('basehub'); const s = engine.s; if (!el || !s || centerTab !== 'room') return;
    if (s.phase !== 'survival' || !engine.baseLevel) { el.innerHTML = `<div class="hub-note">🏗️ After doomsday you can build these facilities here.<br>For now, stock up on materials: planks, steel, parts (the hardware store sells them). Tap a red material to see where to find it.</div><div class="fac-list">${engine.facList ? engine.facList().map(facCard).join('') : ''}</div>`; return; }
    const L = engine.baseLevel(); const slots = engine.facSlots ? engine.facSlots() : 99; const pct = Math.min(100, Math.round(L.n / slots * 100));
    const beds = engine.bedsTotal(), used = engine.bedsUsed(), hyg = Math.round(s.hyg == null ? 80 : s.hyg), nz = engine.noise(), sm = engine.smell();
    let h = `<div class="hub-head"><div class="hub-lv"><b>🏰 ${esc(L.name)}</b><small>Facilities ${L.n}/${slots}${s.shBuild ? ` · 🏗️ expanding → Level ${s.shBuild.to}` : L.lv < 6 ? ' · apply to expand under "🏰 Shelter"' : ' · already the highest level'}</small><div class="hub-bar"><i style="width:${pct}%"></i></div></div>\n <div class="hub-meters">${meter('🛏️ Beds', `${used}/${beds}`, used > beds ? 'bad' : '')}${meter('🧼 Hygiene', hyg, hyg < 35 ? 'bad' : hyg < 60 ? 'warn' : '')}${meter('🔊 Noise', nz, nz >= 5 ? 'bad' : nz >= 3 ? 'warn' : '')}${meter('👃 Smell', sm, sm >= 5 ? 'bad' : sm >= 3 ? 'warn' : '')}</div></div>`;
    const tabs = [['shel', '🏰 Shelter'], ['fac', '🏗️ Facilities'], ['work', '👷 Jobs'], ['live', '🛏️ Living conditions'], ['care', '🚪 Isolation · Cells'], ['make', '🥓 Food · Power']];
    h += `<div class="hub-tabs">${tabs.map(([k, n]) => `<button data-htab="${k}" class="${hubTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (hubTab === 'fac') {
      h += `<div class="hub-filter">${D.FAC_CATS.map(([k, n]) => `<button data-fcat="${k}" class="${facCat === k ? 'on' : ''}">${n}</button>`).join('')}<label><input type="checkbox" id="fac-avail" ${facAvail ? 'checked' : ''}> Only show buildable</label></div>`;
      const rank = k => (s.builds[k] ? 1 : engine.facWhy(k) ? 2 : 0);
      const ids = engine.facList(facCat).filter(k => !facAvail || !engine.facWhy(k)).sort((a, b) => rank(a) - rank(b));
      h += `<div class="fac-list">${ids.map(facCard).join('') || '<div class="hub-note">Nothing you can build right now. Scavenge for the missing materials, or trade for them at the market.</div>'}</div>`;
      const ups = Object.keys(s.shelter.upgrades || {});
      if (ups.length && (facCat === 'all' || facCat === 'def') && !facAvail) h += `<div class="hub-sec">🔨 Home upgrades<small>dismantling them gets back a few materials</small></div>` + ups.map(k => { const U = D.UPGRADES[k]; const w = engine.dismWhy(k, true); return `<div class="hub-row"><span>${U.icon} ${esc(U.name)}<small>${esc(U.desc)} · dismantle for ${esc(engine.goodsText(engine.upReturn(k)))}</small></span><button class="btn btn-sm" data-dismu="${k}" ${w ? 'disabled' : ''}>${w ? esc(w) : '🔨 Dismantle'}</button></div>`; }).join('');
    } else if (hubTab === 'work') {
      h += workHub();
    } else if (hubTab === 'shel') {
      h += shelterHub();
    } else if (hubTab === 'live') {
      const tip = (t) => `<div class="hub-tip">${t}</div>`;
      h += `<div class="hub-sec">🛏️ Beds ${used}/${beds}</div>` + tip(used > beds ? `${used - beds} ${(used - beds) == 1 ? 'person' : 'people'} are sleeping on the floor: morale drops every day and hygiene falls faster.` : 'Everyone has a place to sleep. Add beds when more people join.')
        + `<div class="fac-list">${['bunks', 'tents', 'dorm', 'breakwall', 'cabin'].filter(k => D.BUILDS[k] && engine.facAllowed(k)).map(facCard).join('')}</div>`
        + `<div class="hub-sec">🧼 Hygiene ${hyg}</div>` + tip('Drops every day, faster with more people. Below 35, people get sick easily. Baths (bathroom), a shower and an outhouse keep it in check.')
        + `<div class="fac-list">${['shower', 'latrine'].map(facCard).join('')}</div>`
        + `<div class="hub-sec">🔊 Noise ${nz} · 👃 Smell ${sm}</div>` + tip('At noise 3+, more zombies come at night (generators, crowds and signal lights are all loud). At smell 4+, rats come more easily (crowds, smoking meat and poor hygiene all stink).')
        + `<div class="fac-list">${['soundproof', 'garbagepit', 'camo'].map(facCard).join('')}</div>`;
    } else if (hubTab === 'care') {
      const isoCap = engine.isoCap(), iso = engine.isoList();
      const sick = s.team.filter(m => m.infected && !m.iso);
      h += `<div class="hub-sec">🚪 Isolation room ${isoCap ? `${iso.length}/${isoCap}` : ' (not built)'}</div>`;
      if (!isoCap) h += `<div class="fac-list">${facCard('isolation')}</div>`;
      else {
        h += iso.map(m => `<div class="hub-row"><span>${m.icon} ${esc(m.name)}<small>Isolation day ${s.sDay - (m.isoStart || s.sDay) + 1} · ${m.infected ? '🩸 still infected' : 'Fine now'}</small></span><button class="btn btn-sm" data-uniso="${m.uid}">Let out</button></div>`).join('');
        h += sick.map(m => `<div class="hub-row bad"><span>${m.icon} ${esc(m.name)}<small>🩸 Infected and not isolated: may turn at night</small></span><button class="btn btn-sm btn-danger" data-iso="${m.uid}" ${iso.length >= isoCap ? 'disabled' : ''}>Send to isolation</button></div>`).join('');
        if (!iso.length && !sick.length) h += '<div class="hub-tip">Nobody is infected right now. Bitten teammates will show up here.</div>';
      }
      const pc = engine.prisonCap(), prs = s.prisoners || [];
      h += `<div class="hub-sec">⛓️ Prison cell ${pc ? `${prs.length}/${pc}` : ' (not built)'}</div>`;
      if (!pc) h += `<div class="fac-list">${facCard('prison')}</div>`;
      else {
        h += prs.map(pr => `<div class="hub-pr"><div>${pr.icon || '🧍'} <b>${esc(pr.name)}</b><small>Held for ${s.sDay - pr.day} ${(s.sDay - pr.day) == 1 ? 'day' : 'days'} · eats 1 food a day</small></div><div class="pr-acts">${engine.prisonOpts(pr).map(o => `<button class="btn btn-sm ${o.danger ? 'btn-danger' : ''}" data-pr="${pr.pid}:${o.id}" ${o.disabled ? 'disabled' : ''} title="${esc(o.desc)}">${esc(o.label)}</button>`).join('')}</div></div>`).join('')
          || '<div class="hub-tip">The cell is empty. People you beat when they come for protection money, and thieves or moles you catch (from a teammate\'s profile), can be locked up here.</div>';
      }
    } else {
      const fresh = engine.freshTotal(); const first = (s.fresh || []).slice().sort((a, b) => a[1] - b[1])[0];
      h += `<div class="hub-sec">🥬 Fresh food ${fresh} ${(fresh) == 1 ? 'portion' : 'portions'} ${first ? `<small>The oldest batch must be eaten before day ${first[1]} </small>` : ''}</div><div class="hub-tip">Food from the vegetable plot, greenhouse, fish pond and livestock is fresh and spoils in a few days. Smoked into cured meat or pickled, it keeps; an ice cellar makes it last a few days longer ${s.builds.icecellar ? ` (ice: ${s.ice || 0})` : ''}.</div>`;
      h += `<div class="hub-btns">${s.builds.smokehouse ? `<button class="btn btn-sm btn-sys" data-proc="smoke" ${s.today.proc_smoke || fresh < 5 ? 'disabled' : ''}>🥓 Smoke cured meat (5 food → 1 string) ${s.today.proc_smoke ? '· done today' : ''}</button>` : ''}${s.builds.pickle ? `<button class="btn btn-sm btn-sys" data-proc="pickle" ${s.today.proc_pickle || fresh < 4 ? 'disabled' : ''}>🫙 Pickle vegetables (4 food → 1 jar) ${s.today.proc_pickle ? '· done today' : ''}</button>` : ''}</div>`;
      h += `<div class="fac-list">${['smokehouse', 'pickle', 'icecellar', 'mushroom', 'rabbit', 'fishpond', 'beehive', 'barn', 'nets'].filter(k => D.BUILDS[k] && engine.facAllowed(k) && !s.builds[k]).map(facCard).join('')}</div>`;
      const fp = (s.today && s.today.facPower) || 0;
      h += `<div class="hub-sec">⚡ Power</div><div class="hub-tip">Facilities made ${fp} ${(fp) == 1 ? 'day' : 'days'} of power today ${s.bikePower ? ` · pedal-stored: ${s.bikePower} ${(s.bikePower) == 1 ? 'day' : 'days'}` : ''}. Generator durability ${engine.count('generator') ? Math.round(engine.durArr('generator')[0]) + '%' : '—'}, solar panels ${engine.count('solar') ? engine.durArr('solar').map(d => Math.round(d) + '%').join('/') : '—'}.</div>`;
      h += `<div class="hub-btns">${s.builds.bikegen ? `<button class="btn btn-sm btn-sys" data-pedal="1" ${s.today.pedal || s.stamina < 20 ? 'disabled' : ''}>🚲 Pedal for power (stamina -20) ${s.today.pedal ? '· pedaled today' : ''}</button>` : ''}${s.builds.workshop ? `<button class="btn btn-sm" data-hact="craft">🛠️ To the workshop (◆1)</button>` : ''}</div>`;
      h += `<div class="fac-list">${['bikegen', 'windmill', 'biogas', 'nuke'].filter(k => D.BUILDS[k] && engine.facAllowed(k)).map(facCard).join('')}</div>`;
    }
    el.innerHTML = h;
  }
  $('basehub').addEventListener('click', async e => {
    const ci = e.target.closest('[data-ci]'); if (ci) { A.play('click'); openItem(ci.dataset.ci); return; }
    const t = e.target.closest('button, input'); if (!t || t.disabled) return;
    const d = t.dataset; const s = engine.s;
    if (t.id === 'fac-avail') { facAvail = t.checked; renderBaseHub(); return; }
    A.play('click');
    if (d.htab) { hubTab = d.htab; renderBaseHub(); return; }
    if (d.fcat) { facCat = d.fcat; renderBaseHub(); return; }
    fast = false;
    if (d.shup) await engine.shUpgrade();
    else if (d.space) await engine.spaceUp(d.space);
    else if (d.dism) await engine.dismantle(d.dism, false);
    else if (d.dismu) await engine.dismantle(d.dismu, true);
    else if (d.passign) await engine.assignBuild(d.passign);
    else if (d.pcancel) { const i = await showChoice({ title: 'Stop & refund', icon: '🚧', text: 'The materials go back to the warehouse. The work done so far is wasted.', options: [{ label: 'Stop work' }, { label: 'Never mind' }] }); if (i === 0) engine.cancelProject(d.pcancel); }
    else if (d.wjob) await engine.pickJob(+d.wjob);
    else if (d.build) { const F = D.BUILDS[d.build]; const n0 = engine.buildCount(); await engine.buildFac(d.build); if (engine.buildCount() > n0) toast(`${F.icon} ${F.name} is built`); }
    else if (d.frepair) engine.repair(d.frepair);
    else if (d.iso) engine.isolate(+d.iso);
    else if (d.uniso) engine.release(+d.uniso);
    else if (d.pr) { const [pid, act] = d.pr.split(':'); if (act === 'kill') { const i = await showChoice({ title: 'Execute', text: 'Are you sure about this?', options: [{ label: 'Do it' }, { label: 'Never mind' }] }); if (i !== 0) return; } await engine.prisonerAct(+pid, act); }
    else if (d.proc) await engine.processFood(d.proc);
    else if (d.pedal) await engine.pedal();
    else if (d.hact) { if (d.hact !== 'oversee' || s.ap <= 1) { if (isMobile()) switchTab('story'); else setCenterTab('story'); } engine.act(d.hact).then(render); }
    render();
  });

  function renderShelter() {
    const s = engine.s; const sh = s.shelter; const S = SHELTERS[sh.id];
    const ups = Object.keys(sh.upgrades).map(k => `<span class="chip">${UPGRADES[k].icon}${UPGRADES[k].name.replace(/^(安装|加装|Install (an? )?|Add )/, '')}</span>`); // i18n-ok：中英两种前缀都去掉
    if (sh.fort) ups.push(`<span class="chip">🪵Fortified +${sh.fort}</span>`);
    if (engine.count('wire')) ups.push(`<span class="chip">➰Barbed wire ×${Math.min(5, engine.count('wire'))}</span>`);
    if (s.farm) ups.push(`<span class="chip">🌱Plot level ${s.farm} </span>`);
    const wear = Math.min(sh.wear, engine.structTotal());
    const def = engine.defense();
    const lv = def >= 140 ? 5 : def >= 100 ? 4 : def >= 70 ? 3 : def >= 40 ? 2 : 1;
    const chipsH = ups.map(chipPic).join('');
    $('shelter').innerHTML = `<div class="shelter-card">${GX.banner('shelter-' + sh.id, 'card')}<div class="sh-name">${GX.pic('shelter-' + sh.id) ? '' : S.icon + ' '}${esc(S.name)} <span style="color:var(--amber)">${'★'.repeat(lv)}${'☆'.repeat(5 - lv)}</span></div><div>Defense <span class="sh-def">${def}</span>${wear ? ` <span style="color:#e07a7a">(damage -${wear})</span>` : ''} · warehouse ${engine.cap()} ${(engine.cap()) == 1 ? 'slot' : 'slots'}</div><div class="chips">${chipsH || '<span class="chip">Not upgraded</span>'}</div></div>`;
  }

  function hpbar(hp, max) { const r = Math.max(0, hp) / max; return `<div class="hpbar"><div class="${r < 0.35 ? 'low' : r < 0.65 ? 'mid' : ''}" style="width:${Math.max(0, Math.min(100, r * 100))}%"></div></div>`; }
  function renderTeam() {
    const s = engine.s;
    const sk = s.skills;
    const skills = [sk.fitness && `Fitness ${sk.fitness}`, sk.firstaid && `First aid ${sk.firstaid}`, sk.combat && `Fighting ${sk.combat}`, sk.driving && `Driving ${sk.driving}`].filter(Boolean).join(' · ');
    const ab = s.ability ? D.ABILITIES[s.ability.id] : null;
    let html = `<div class="member click" data-uid="0"><div class="m-icon">${FACE('player', '🧑', 'face-s')}</div><div class="m-main"><div>${esc(s.name)} (you) ${s.pInfected ? ' 🩸Infected' : ''}${ab ? ` <span class="m-ab" style="color:${ab.color}">${ab.icon}${ab.name} Lv${s.ability.lv}</span>` : ''}</div><div class="m-sub">${skills || (engine.jobCard() ? engine.jobCard().name : 'Ordinary office worker')} · power ${engine.playerBase()}</div>${hpbar(s.hp, s.hpMax)}</div></div>`;
    html += s.team.map(m => {
      const N = m.knownAs ? D.NATURES[m.knownAs] : null;
      const lc = m.loyal >= 70 ? 'hi' : m.loyal >= 40 ? 'mid' : 'lo';
      return `<div class="member click" data-uid="${m.uid}"><div class="m-icon">${FACE(m, m.icon, 'face-s')}</div><div class="m-main"><div>${esc(m.name)}${m.infected ? ' 🩸Infected' : ''} <span class="m-nat" title="${N ? esc(N.name + ':' + N.desc) : 'Nature unknown'}" style="${N ? `color:${N.color}` : ''}">${N ? N.icon + N.name : '?'}</span> <span style="color:var(--dim);font-size:12px">${Math.max(0, m.hp)}/${m.hpMax}</span></div><div class="m-sub">Combat ${m.combat}${m.skill ? ' · ' + esc(SKILLS[m.skill]) : ''}${m.quest === 'done' ? ' · 💞' : ''}${m.ill && D.ILLS ? ` · ${D.ILLS[m.ill.k].icon}${esc(D.ILLS[m.ill.k].name)}` : ''}</div>${s.phase === 'survival' && engine.jobLabel ? `<div class="m-job">${esc(engine.jobLabel(m))}${engine.tired(m) >= 60 ? ` · 😩fatigue ${engine.tired(m)}` : ''}</div>` : ''}${hpbar(m.hp, m.hpMax)}<div class="m-loyal ${lc}" title=" Loyalty ${m.loyal}"><i style="width:${m.loyal}%"></i></div></div></div>`;
    }).join('');
    if (s.phase === 'prep') {
      html += Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker && !(s.flags.noFamily && (k === 'mom' || k === 'dad'))).map(k => `<div class="member pending click" data-npc="${k}"><div class="m-icon">${FACE(k, NPCS[k].icon, 'face-s')}</div><div class="m-main"><div>${NPCS[k].name}</div><div class="m-sub">Believes you · coming to meet you the night before the end</div></div></div>`).join('');
    }
    $('team').innerHTML = html;
    $('team-count').textContent = `${1 + s.team.length} ${(1 + s.team.length) == 1 ? 'person' : 'people'}`;
  }
  $('team').addEventListener('click', e => {
    const m = e.target.closest('[data-uid]'); if (m) { A.play('click'); openProfile(+m.dataset.uid); return; }
    const n = e.target.closest('[data-npc]'); if (n) { A.play('click'); openNpcBio(n.dataset.npc); }
  });
  // 小标签开头的表情符号换成图标
  const chipPic = h => h.replace(/>(\p{Extended_Pictographic}\uFE0F?)/u, (m, e) => { const g = GX.emo(e, 'xs'); return g === e ? m : `>${g} `; });
  function renderPerks() {
    const s = engine.s;
    const chips = engine.originCards().map(c => `<span class="chip" style="border:1px solid ${D.ORIGINS.RARITY[c.rarity].color}" title="${esc(c.desc)}">${GX.emo(c.icon, 'xs')} ${esc(c.name)}</span>`);
    SHOP.filter(i => s.perks[i.id] || (i.id === 'body' && s.shopBought.body)).forEach(i => chips.push(`<span class="chip sys">${GX.icon('sys', i.id, 'xs') || i.icon} ${i.name}</span>`));
    if (s.fragments) chips.push(`<span class="chip sys">🧩Access Shard ${s.fragments}/3</span>`);
    if (s.ability) { const X = D.ABILITIES[s.ability.id]; chips.push(`<span class="chip sys" style="border-color:${X.color}">${X.icon}${X.name} Lv${s.ability.lv}</span>`); }
    if (engine.coreAny ? engine.coreAny() : s.cores) chips.push(`<span class="chip sys">💎Cores ${engine.coreText ? engine.coreText() : s.cores}</span>`);
    if (s.phase === 'survival') {
      const nb = engine.buildCount ? engine.buildCount() : 0;
      if (nb) chips.push(`<span class="chip" title="${esc(Object.keys(s.builds).filter(k => s.builds[k]).map(k => D.BUILDS[k].name).join(', '))}">🏗️Buildings ${nb}</span>`);
      const al = engine.allyList ? engine.allyList() : [];
      if (al.length) chips.push(`<span class="chip" title="${esc(al.map(a => a.name).join(', '))}">🤝Allies ${al.length}</span>`);
      if (s.flags.cureLab) chips.push(`<span class="chip sys">🧪Vaccine ${s.cure || 0}%</span>`);
      if (s.flags.boatFound) chips.push(`<span class="chip">⛵Boat ${s.flags.boatReady ? 'ready to sail' : (s.boatRepair || 0) + '/3'}</span>`);
      if (s.karma) chips.push(`<span class="chip" title=" Karma affects your ending ">${s.karma > 0 ? '☯️' : '🩸'}${engine.karmaName()} ${s.karma > 0 ? '+' : ''}${s.karma}</span>`);
    }
    if (s.appraiseCards) chips.push(`<span class="chip sys">🔍Appraisal cards ×${s.appraiseCards}</span>`);
    const dis = engine.disaster(); if (dis) chips.push(`<span class="chip warn">${D.DISASTERS[dis].icon}${D.DISASTERS[dis].name}</span>`);
    if (s.flags.protector) chips.push('<span class="chip">🔥Fire-awakened bodyguard</span>');
    if (s.truck) chips.push('<span class="chip">🚛Truck</span>');
    if (s.hasCar && s.carName) chips.push(`<span class="chip">🚗${esc(s.carName)}</span>`);
    else if (s.ebike) chips.push('<span class="chip">🛵E-bike</span>');
    if (s.pickup && !(engine.finance().car || {}).pickup) chips.push('<span class="chip">🛻Pickup</span>');
    if (s.phase === 'prep') { const h = engine.finance().home; chips.push(`<span class="chip">${h.type === 'rent' ? '🔑Renting' : h.type === 'estate' ? '🏞️Ancestral home' : '🏠' + (h.type === 'mortgage' ? 'Mortgaged' : 'Owns home')}${s.flags.soldHouse ? ' (sold)' : s.flags.mortgaged ? ' (mortgaged)' : ''}</span>`); }
    if (s.flags.cat) chips.push('<span class="chip">🐱Tuntun</span>');
    if (s.flags.dog) chips.push('<span class="chip">🐕Momo</span>');
    $('perks').innerHTML = `<div class="chips">${chips.map(chipPic).join('') || '<span class="chip">None yet (check the System Shop)</span>'}</div>`;
  }

  // ---------------- 剧情 / 房间 ----------------
  let centerTab = 'story';
  function setCenterTab(t) {
    centerTab = t;
    document.querySelectorAll('.center-tabs button').forEach(b => b.classList.toggle('active', b.dataset.ct === t));
    $('room').hidden = t !== 'room'; $('basehub').hidden = t !== 'room'; $('radar').hidden = t !== 'radar'; $('story').hidden = t !== 'story'; $('story-skip').hidden = t !== 'story';
    if (t !== 'radar') window.GameRadar.stop();
    if ($('scene')) $('scene').hidden = t !== 'story' || !$('scene').dataset.id;
    if (t === 'room') { $('tasks').hidden = true; window.GameRoom.render($('room'), engine); renderBaseHub(); renderFeed(); }
    else if (t === 'radar') { $('tasks').hidden = true; window.GameRadar.render($('radar'), engine, radarAct); renderFeed(); }
    else { render(); scrollStory(); }
  }
  document.querySelectorAll('.center-tabs button').forEach(b => b.addEventListener('click', () => { A.play('click'); setCenterTab(b.dataset.ct); syncNav(); }));
  function openRoomFull() {
    let f = $('room-full');
    if (!f) { f = document.createElement('div'); f.id = 'room-full'; f.innerHTML = '<button class="btn rf-close">✕ Close</button><div class="rf-box" id="room-full-box"></div>'; document.body.appendChild(f);
      f.querySelector('.rf-close').onclick = () => { f.hidden = true; };
      f.addEventListener('click', roomClick);
    }
    f.hidden = false; window.GameRoom.render($('room-full-box'), engine);
    const z = f.querySelector('.rzoom'); if (z) z.remove();
  }
  $('room').addEventListener('click', roomClick);

  // ---------------- 手机标签页 ----------------
  // 底部四个标签：行动 / 剧情 / 据点 / 仓库（剧情和据点都在中间面板）
  let curPanel = 'center';
  function syncNav() {
    const key = curPanel === 'center' ? (centerTab === 'room' ? 'base' : 'story') : curPanel;
    document.querySelectorAll('#mobile-tabs button').forEach(b => { b.classList.toggle('active', b.dataset.tab === key); if (b.dataset.tab === key) b.classList.remove('badge'); });
  }
  function switchTab(tab) {
    let panel = tab;
    if (tab === 'story') { panel = 'center'; if (centerTab === 'room') setCenterTab('story'); }
    else if (tab === 'base') { panel = 'center'; if (centerTab !== 'room') setCenterTab('room'); }
    curPanel = panel;
    ['left', 'center', 'right'].forEach(t => $('panel-' + t).classList.toggle('show', t === panel));
    syncNav();
    if (panel === 'center' && centerTab === 'story') scrollStory();
    if (panel === 'center' && centerTab === 'radar' && engine.s) window.GameRadar.render($('radar'), engine, radarAct);   // 切回来时重新开动雷达
  }
  document.querySelectorAll('#mobile-tabs button').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  switchTab('center');

  // ---------------- 结局图鉴 ----------------
  function openGallery(back) {
    const g = window.GameGallery ? window.GameGallery.read() : {};
    const ids = D.ENDING_ORDER || Object.keys(D.ENDINGS);
    const got = ids.filter(k => g[k]).length;
    const KIND = { win: 'Win', exit: 'Leave', lose: 'Death' };
    const cards = ids.map(k => {
      const E = D.ENDINGS[k]; const r = g[k];
      return `<div class="gal-card ${r ? 'got' : ''} k-${E.kind}">${r && GX.pic('end-' + k) ? `<div class="gal-pic" style="background-image:url(${GX.pic('end-' + k)})"></div>` : `<div class="gal-ic">${r ? E.icon : '❔'}</div>`}<div class="gal-main"><div class="gal-nm">${r ? esc(E.name) : '???'}<span class="gal-kind">${KIND[E.kind] || ''}</span>${r ? `<span class="gal-best g-${r.best}">${r.best}</span>` : ''}</div><div class="gal-hint">${esc(E.hint || '')}${r && r.n > 1 ? ` · achieved ${r.n} ${(r.n) == 1 ? 'time' : 'times'}` : ''}</div></div></div>`;
    }).join('');
    const b = openModal(`<div class="modal-title">📖 Ending Gallery <small>${got}/${ids.length}</small></div><div class="modal-text">Every ending you reach is recorded here (only in this device's browser).</div><div class="gal-grid">${cards}</div><div class="shop-btns"><button class="btn" id="gal-close">${back ? 'Back' : 'Close'}</button></div>`, 'wide');
    b.querySelector('#gal-close').onclick = () => { closeModal(); if (back) back(); };
  }

  // ---------------- 标题 / 菜单 ----------------
  const HELP = `[Start]\nA new game begins with the "Draw of Fate": one card each for job, background and talent, in four rarities (N/R/SR/SSR), with 3 rerolls.\n\n[Goal]\nZombies break out in five days. In the prep phase, use what only you know to raise money, hoard supplies, upgrade your safehouse and win over friends and family; in the survival phase, survive 100 days.\n\n[Prep phase]\n· Each day has 12 hours, 08:00–20:00; every action takes time\n· Warehouse space, carrying capacity and money are all limited, and prices climb as the end gets closer\n· Daily System quests earn points; trade them for abilities in the "System Shop"\n· Tell friends and family the truth: if they believe you they join your team, if not they think you're crazy\n\n[Survival phase]\n· Every night, each person uses food and water, and the base uses power\n· 2 action points a day: scavenge, fortify, heal, rest...\n· Night attacks: you hold if defense ≥ zombie strength; a horde every 7 days\n· Defense = base + fortifications + barbed wire + people and weapons + lighting\n· Night attacks are tower defense: zombies pour in from the street and your team fires automatically; you can tap zombies for precise shots, throw Molotovs (uses liquor & cigarettes), make emergency repairs (uses boards) or use a flashbang (flashlight). Or auto-resolve\n· The base tab shows your safehouse: shelves fill up slot by slot, and upgrades, devices and teammates all appear in the rooms\n\n[Where the money comes from]\nYour job decides your savings, credit limit, how much the bank will lend and what you drive; your background decides whether you rent, carry a mortgage, or own property you can sell or mortgage. Office workers have a boss and can quit; contractors, riders, web novelists and rich kids each make money their own way.\n\n[People]\nTeammates have their own profiles, wishes and loyalty. Their nature is hidden by default — they might be reliable, or a thief, a coward, a saint, even a Black Tiger Gang mole. Talking, watching, family meetings and the System's appraisal cards help you see through them.\n\n[Radar & room]\n"Radar" tab: tap a blip to head to a store, scavenge site, rescue or airdrop.\nThe room: the bed, kitchen, bathtub, sofa, desk, windows, door, storage, devices and people can all be tapped.\n\n[Disasters & abilities]\nThe apocalypse brings acid rain, deep freezes and heatwaves. Kill brutes and mutants to dig out cores, then absorb them in the System Shop to awaken abilities.\n\n[Four acts · 100 days]\nAct 1 "Collapse", days 1–25: the power goes, the water stops, the first horde.\nAct 2 "Order", days 26–50: the black market opens, the Black Tiger Gang collects protection money, the first evacuation is on day 30 (you can choose to leave early). +1 action point a day with 4+ teammates.\nAct 3 "Winter", days 51–75: heavy snow and deep freezes; charcoal and sleeping bags are life.\nAct 4 "Evolution", days 76–100: zombies evolve, the Zombie King appears, the last evacuation is on day 100, and the Zombie King attacks in force on the final night.\n\n[Base · the long game]\n· Base building: watchtower, greenhouse, infirmary, workshop, cistern, rec room, cellar, radio mast, trap belt, concrete wall\n· Workshop crafting: turn boards, steel and diesel into bolts, barricades, traps, charcoal and ammo\n· Black market: barter, with rare finds like a sea chart, the barracks' location or the Original Strain\n· Allies: the neighbors' squad, a caravan, fishermen, a farm, a church, the safe zone... ask them for supplies or people to keep watch\n· Vaccine: research it after visiting the bio research institute; needs the "Original Strain"\n· Boat: there's a boat at the riverside docks; repair it, get a sea chart and diesel, and you can set sail\n· Karma: your choices are remembered\n\n[Base page (the "🏰 Base" tab in the middle, also at the bottom on phones)]\n· 40+ facilities across defense, production, living, medical, rooftop and unique upgrades for each base; the more you build, the more your base grows from "Hideout" to "Citadel", unlocking better facilities\n· Beds: more people than beds means sleeping on the floor and losing morale\n· Hygiene, noise, smell: too dirty and people get sick, too loud and hordes come, too smelly and rats come\n· Isolation room: bitten people go in for observation; otherwise they may turn at night\n· Prison cell: hold thieves, moles and gang members; interrogate, ransom, win them over or execute them\n· Food processing: fresh vegetables and meat spoil in days; smoke or pickle them to keep them\n\n[Warehouse management]\n· The top shows how many days each supply will last and how much comes in and goes out each day\n· Tap any item: see durability, repair, set a reserve, lock it, hide it in the stash\n· Generators, solar panels, purifiers and weapons wear out; repair them with "parts"; broken ones can be fixed or stripped for parts\n· The ledger records each day's ins and outs; if the books don't balance, someone's stealing\n· Rules let you set the eating order, automatic treats and rationing\n\n[Jobs]\n· Base page "👷 Jobs": every teammate takes a job — construction, farming, foraging nearby, expeditions, fortifying, repairs, cleaning, lookout or rest\n· Tap "Assign" on a facility: materials are paid up front and teammates finish it in a few days; you can also finish it yourself for ◆1\n· Some facilities need someone who knows the trade: the infirmary needs a Medic, the workshop a Handyman or Mechanic, the sniper nest a Veteran... your own job counts too\n· Work is tiring: at fatigue 60 people slow down, at 90 they collapse, so rotate them; workers also eat more\n· An expedition takes two days and brings back a lot, but the house is short of defenders for those two nights\n· Action "Supervise": spend 1 action point and everyone works ×1.5 today ×1.5\n\n[Threats & clearing]\n· Not every night brings a raid: quiet nights, a few stragglers, raids, and a horde tide every 7 days. The task bar shows what tonight will be\n· Threats on the radar (wandering hordes, zombie dens, mutant lairs, the Zombie King's outpost) can be attacked with a squad; leave them alone and hordes will walk right up to your door\n· Cores come in four tiers, and stronger enemies drop higher tiers; advancing an ability needs high-tier cores\n· Scrap: from scavenging, salvaging ruins and clearing threats; tap it to turn it into planks, steel or parts\n· Facilities, home upgrades and things you don't need can be dismantled for some materials back\n\n[Shelter levels · System spaces]\n· Base page "🏰 Shelter": spend materials, cores and points to have the System expand your shelter from Level 1 to Level 6\n· Each level raises facility slots, the defense cap, storage, beds and the materials yard; each kind of shelter expands in its own direction, with a choice at Level 3 and Level 5\n· Each level adds a System space slot: dimensional vault, spirit spring, spirit field, time hut, training ground, observatory, sanctuary barrier, system workshop — you can only open some of them\n· Defense drops during construction, and a bigger shelter needs upkeep (scrap every day)\n· The sawmill, furnace and cement kiln turn scrap into planks, steel and cement every day\n\n[Factions]\n· Action "Factions" or the faction markers on the radar: nine factions exist side by side, fight each other, and some get wiped out\n· Take quests, trade, give gifts, pay tribute, or raid their bases; help one side and its rivals will resent you\n· Factions on bad terms will steal from you at night; get close enough and their people become your allies\n\n[Bonds · Romance]\n· Action "Spend time": spend 1 action point with one person. Bonds go from Rank 1 to Rank 10, each rank with a short scene; good answers move things along faster\n· Every two ranks unlock an ability; there are 14 bonds in all, and Shen Ye, Tang Tang, Nightingale, Bai Lu, Wen Lan and Gu Yan can become your partner at Rank 8 (seeing several people at once will be found out)\n· On quiet nights you may get an invitation note; going doesn't cost an action point\n· You have five social stats — Courage, Empathy, Knowledge, Charm, Craft — that grow with what you do; some bonds need them high enough to go further (tap your own portrait to see)\n· Every teammate has stress: sleeping on the floor, hunger, exhaustion and deaths raise it; talking and spending time together lower it. At the limit, they break down\n\n[Storylines · Human raids]\n· The Black Tiger Gang, the Iron Guard, the New Era Cult and the safe zone each have a storyline that unfolds over the days; your choices change the factions' fates and the final night\n· Hostile factions raid at night: they look for weak spots, rob the warehouse and take people. You can hold the line, set an ambush (needs someone on lookout), negotiate (depends on Charm) or hand over supplies\n· If someone is taken: storm in and rescue them within 5 days, or pay a ransom\n· The team holds at most 10 people; anyone extra waits at the refuge\n· While scavenging, clearing, salvaging or on expeditions you'll find diaries and recordings, 20 in all (tap your own portrait to read them)\n\n[Difficulty · Illness · Chapter goals]\n· Choose a difficulty when you start: Story, Normal, Hard or Nightmare. Higher difficulty gives a bigger score multiplier\n· Zombies evolve every act: climbers in Act 2, spitters in Act 3, screamers in Act 4, each with its own counters\n· Teammates get sick and hurt: flu spreads, poor hygiene brings diarrhea, winter without charcoal brings frostbite, dirty wounds get infected, and a bad clearing fight can break bones. The right medicine is used automatically, and a medic speeds recovery\n· Stressed people get into fights; you can step in\n· Each act has 3 chapter goals (in the task bar); completing them earns points and cores\n· The ending tells the story of your choices; survive to the end with your partner and you may unlock the new ending "The Rest of Our Lives"\n\n[Daily Routine]\nAt the top of the actions panel: check in, talk with everyone, do the room chores and work on prisoners, all in one tap, with no action points spent.\n\n[Endings]\nThere are 18 endings in all; the "Ending gallery" on the title screen shows which you've unlocked, with hints. On day 100, if you meet several conditions, you can choose your ending. Each ending gets an S–D grade based on how you played.`;

  function showTitle() {
    closeModal();
    $('game-screen').hidden = true; $('gacha-screen').hidden = true; $('title-screen').hidden = false;
    const sv = Save.read();
    const ok = sv && sv.phase && sv.phase !== 'ending' && sv.phase !== 'intro';
    $('btn-continue').hidden = !ok;
    $('continue-info').textContent = ok ? `Save: ${sv.name} · ${sv.phase === 'prep' ? `Prep day ${sv.day} ` : `Day ${sv.sDay} `}` : '';
    // 第一次玩（没存档、一个结局都没打出来过）：难度默认选「新手」
    const played = !!sv || !!(window.GameGallery && window.GameGallery.any());
    if (!played && $('player-diff')) $('player-diff').value = 'story';
  }
  function enterGame() {
    $('title-screen').hidden = true; $('game-screen').hidden = false;
    story.innerHTML = ''; prevStats = {};
  }

  if ($('btn-gallery')) $('btn-gallery').onclick = () => { A.play('click'); openGallery(); };
  $('btn-new').onclick = () => {
    const sv = Save.read();
    const go = () => {
      A.play('click');
      const name = ($('player-name').value || '').trim().slice(0, window.GAME_LANG === 'en' ? 14 : 6) || 'Chen Mo';
      openGacha(name);
    };
    if (sv && sv.phase !== 'ending' && sv.phase !== 'intro') {
      showChoice({ title: 'Start a new game?', text: 'Your current save will be overwritten.', options: [{ label: 'Start a new game' }, { label: 'Cancel' }] }).then(i => { if (i === 0) go(); });
    } else go();
  };
  // ---------------- 命运抽签 ----------------
  const O = D.ORIGINS;
  let gacha = null;
  function cardHTML(cat, id) {
    const c = O.find(cat.key, id); const R = O.RARITY[c.rarity];
    return `<div class="gcard-face gcard-back"><div class="q">?</div>${cat.name}</div>
      <div class="gcard-face gcard-front" style="--rc:${R.color}"><span class="cat">${cat.name}</span><span class="rar">${c.rarity}</span><div class="ic">${GX.icon('card', id) || c.icon}</div><div class="nm">${esc(c.name)}</div><div class="ds">${esc(c.desc)}</div>${O.finLine(cat.key, id) ? `<div class="fin">💰 ${esc(O.finLine(cat.key, id))}</div>` : ''}</div>`;
  }
  function renderGacha() {
    $('gacha-cards').innerHTML = O.CATS.map(cat => `<div class="gslot"><div class="gcard" id="gc-${cat.key}"><div class="gcard-inner"><div class="gcard-face gcard-back"><div class="q">?</div>${cat.name}</div></div></div>\n <button class="btn btn-sys" data-re="${cat.key}" hidden>Reroll (${gacha.rerolls})</button></div>`).join('');
    $('gacha-cards').querySelectorAll('[data-re]').forEach(b => b.addEventListener('click', () => reroll(b.dataset.re)));
    $('gacha-info').textContent = 'Every card shapes your road through the apocalypse. You get 3 rerolls after drawing.';
  }
  function flipIn(key) {
    const cat = O.CATS.find(c => c.key === key); const id = gacha.picks[key]; const c = O.find(key, id);
    const el = $('gc-' + key);
    el.classList.remove('flipped'); el.dataset.rar = c.rarity;
    el.querySelector('.gcard-inner').innerHTML = cardHTML(cat, id);
    return new Promise(res => setTimeout(() => {
      el.classList.add('flipped');
      if (c.rarity === 'SSR') { A.play('ssr'); const g = $('gacha-screen'); g.classList.remove('ssr-flash'); void g.offsetWidth; g.classList.add('ssr-flash'); }
      else A.play(c.rarity === 'SR' ? 'win' : 'ding');
      setTimeout(res, INSTANT ? 0 : 650);
    }, INSTANT ? 0 : 120));
  }
  function updateGachaButtons() {
    $('gacha-cards').querySelectorAll('[data-re]').forEach(b => { b.hidden = !gacha.drawn; b.disabled = gacha.rerolls <= 0 || gacha.busy; b.textContent = `Reroll · ${gacha.rerolls}left`; });
    $('gacha-draw').hidden = gacha.drawn; $('gacha-ok').hidden = !gacha.drawn; $('gacha-ok').disabled = !!gacha.busy;
  }
  async function reroll(key) {
    if (!gacha || gacha.busy || gacha.rerolls <= 0) return;
    gacha.busy = true; gacha.rerolls--; updateGachaButtons();
    $('gc-' + key).classList.remove('flipped');
    await new Promise(r => setTimeout(r, INSTANT ? 0 : 450));
    gacha.picks[key] = O.draw(key);
    await flipIn(key);
    gacha.busy = false; updateGachaButtons();
  }
  function openGacha(name) {
    gacha = { name, picks: {}, rerolls: 3, drawn: false, busy: false };
    $('title-screen').hidden = true; $('gacha-screen').hidden = false;
    renderGacha(); updateGachaButtons();
  }
  $('gacha-draw').onclick = async () => {
    if (!gacha || gacha.busy) return;
    gacha.busy = true; $('gacha-draw').disabled = true;
    for (const cat of O.CATS) { gacha.picks[cat.key] = O.draw(cat.key); await flipIn(cat.key); }
    gacha.drawn = true; gacha.busy = false; $('gacha-draw').disabled = false;
    const best = O.CATS.map(c => O.find(c.key, gacha.picks[c.key]).rarity);
    $('gacha-info').textContent = best.includes('SSR') ? 'System: ...the Host\'s luck is almost ridiculous.' : best.includes('SR') ? 'System: A decent start.' : 'System: An ordinary life can survive too.';
    updateGachaButtons();
  };
  $('gacha-ok').onclick = () => {
    if (!gacha || gacha.busy || !gacha.drawn) return;
    A.play('click');
    engine.newGame(gacha.name, Object.assign({}, gacha.picks)); engine.s.gender = ($('player-gender') || {}).value || 'x'; engine.s.diff = ($('player-diff') || {}).value || 'normal'; Save.clear();
    $('gacha-screen').hidden = true;
    enterGame(); render();
    engine.busy = true;
    engine.intro().then(() => { engine.busy = false; render(); });
    gacha = null;
  };

  $('btn-continue').onclick = () => {
    const sv = Save.read(); if (!sv) return;
    A.play('click');
    engine.load(sv);
    enterGame();
    (sv.log || []).slice(-80).forEach(([t, c]) => addLineInstant(t, c));
    addLineInstant('—— Save loaded ——', 'dim');
    scrollStory(); render();
    if (engine.s.phase === 'outbreak') {
      engine.busy = true;
      engine.outbreak().finally(() => { engine.busy = false; render(); });
    }
  };
  $('btn-help').onclick = () => showChoice({ title: 'How to Play', icon: '📖', text: HELP, options: [{ label: 'Got it' }] });
  $('btn-shop').onclick = () => { A.play('click'); openSysShop(); };
  $('btn-sound').onclick = () => { const on = A.toggle(); $('btn-sound').innerHTML = ic(on ? 'sound-on' : 'sound-off'); };
  $('btn-sound').innerHTML = ic(A.enabled ? 'sound-on' : 'sound-off');
  $('btn-menu').innerHTML = ic('hamburger-menu');
  $('btn-shop').innerHTML = `${ic('sparkles')} <span class="bs-lg">System Shop</span><span class="bs-sm">Shop</span>`;
  // 标题画面：街上游荡的丧尸
  (function titleStreet() {
    const el = $('title-street'); if (!el) return;
    if (GX.pic('title')) { $('title-screen').classList.add('art'); $('title-screen').style.setProperty('--cover', `url(${GX.pic('title')})`); $('gacha-screen').style.setProperty('--cover', `url(${GX.pic('system') || GX.pic('title')})`); return; }
    el.innerHTML = Array.from({ length: 9 }, (_, i) => `<img src="assets/chars/zombie_hold.png" style="top:${8 + (i * 37) % 84}%;animation-duration:${26 + (i * 13) % 20}s;animation-delay:-${(i * 7) % 26}s;width:${34 + (i % 3) * 8}px" alt="">`).join('')
      + '<img class="hero" src="assets/chars/survivor1_machine.png" alt="">';
  })();
  $('btn-menu').onclick = () => {
    if (engine.busy) return;
    const auto = window.GameTD.getAuto();
    showChoice({ title: 'Menu', icon: '☰', text: 'The game saves automatically after every action.', options: [{ label: 'Continue' }, { label: 'How to Play' }, { label: `Night attacks: ${auto ? 'Auto-resolve' : 'Command it myself'}`, desc: 'tap to switch' }, { label: '🌐 ' + window.GameLang.otherLabel, desc: window.GameLang.menuDesc }, { label: 'Back to title screen' }] }).then(i => {
      if (i === 1) $('btn-help').onclick();
      if (i === 2) { window.GameTD.setAuto(!auto); toast(`Night attacks set to: ${auto ? 'Command it myself' : 'Auto-resolve'}`); }
      if (i === 3) { engine.save(); window.GameLang.toggle(); }
      if (i === 4) { engine.save(); showTitle(); A.ambient(null); A.rain(false); }
    });
  };
  document.addEventListener('pointerdown', () => A.unlock(), { capture: true });
  window.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') { if (!$('sysbox').hidden) { e.preventDefault(); $('sys-ok').click(); } else fast = true; }
  });

  showTitle();
})();
