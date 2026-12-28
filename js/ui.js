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
  const FOLD_NAME = { work: '白天各人的活', night: '夜里的小事', morning: '早上的小事' };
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
    foldEl.querySelector('b').textContent = `${FOLD_NAME[seg]} · ${foldEl._n} 件`;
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
    x.type = 'button'; x.className = 'modal-x'; x.textContent = '✕'; x.setAttribute('aria-label', '关闭');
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
      const btns = o.options.map((op, i) => `<button class="choice ${op.pic && GX.pic(op.pic) ? 'has-th' : ''}" data-i="${i}" ${op.disabled ? 'disabled' : ''}>${op.pic ? GX.thumb(op.pic, 'ch-th') : ''}${esc(op.label)}${op.desc || op.reason ? `<small>${op.desc ? esc(op.desc) : ''}${op.disabled && op.reason ? ` <span class="why">（${esc(op.reason)}）</span>` : ''}</small>` : ''}</button>`).join('');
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
        return `<div class="shop-row" data-id="${it.id}"><div class="ic" style="color:${CAT_COLOR[I.cat]}">${itemIc(it.id)}</div><div class="info"><div class="nm">${esc(I.name)} <span class="pr">${fmt(it.price)}/${I.unit}</span> <span class="ds">· ${I.fresh ? '不占仓库' : `${I.space} 格`}${it.max < 99 ? ` · 限购 ${it.max}` : ''}${engine.count(it.id) ? ` · 已有 ${engine.count(it.id)}` : ''}</span></div><div class="ds">${esc(I.desc)}</div></div><div class="stepper"><button data-d="-1">−</button><span>0</span><button data-d="1">＋</button></div></div>`;
      };
      // 这家店卖的大类
      const classes = (D.SUPPLY || []).map(c => Object.assign({}, c, { have: c.items.map(itemOf).filter(Boolean) })).filter(c => c.have.length);
      const inClass = {}; classes.forEach(c => c.have.forEach(it => { inClass[it.id] = c.id; }));
      const others = o.items.filter(it => !inClass[it.id]);
      const unitCost = c => { // 这一类最便宜的「每份」价格
        const v = c.have.map(it => { const I = ITEMS[it.id]; const n = c.per ? (I[c.per] || 0) : 1; return n ? it.price / n : Infinity; });
        return Math.min.apply(null, v);
      };
      const clsHTML = c => `<div class="sup-row" data-cls="${c.id}"><div class="sup-ic">${itemIc(c.have[0].id)}</div><div class="info"><div class="nm">${esc(c.name)} <span class="pr">约 ${fmt(Math.round(unitCost(c)))}/${c.per === 'food' ? '份口粮' : c.per === 'water' ? '份水' : '件'}</span></div><div class="ds">${esc(c.tip)}</div><div class="sup-got" data-got="${c.id}"></div></div><div class="sup-btns"><button class="btn btn-sm" data-cd="-10">−10 格</button><button class="btn btn-sm" data-cd="10">＋10 格</button><button class="btn btn-sm" data-cd="max">买满</button><button class="btn btn-sm sup-more" data-more="${c.id}">明细 ▾</button></div></div><div class="sup-detail" data-detail="${c.id}" hidden>${c.have.map(rowHTML).join('')}</div>`;
      const head = o.online
        ? `送达：第 ${o.eta} 天${o.eta > 5 ? '（末日之后！）' : ''}${o.day >= 3 ? ' · 物流紧张，可能延误' : ''} · 仓库可下单 ${o.carry} 格${o.reserved ? `（已有 ${o.reserved} 格在路上）` : ''}`
        : `本次最多搬运 ${o.carry} 格 · 仓库剩余 ${o.free} 格${o.reserved ? `（路上的快递还要占 ${o.reserved} 格，记得留位置，不然到货时放不下）` : ''}`;
      const full = o.free <= 0
        ? `<div class="modal-text bad">⚠️ 仓库已经满了，买了也没地方放。可以做「储物架改造」「扩建储藏室」，或者搬去更大的住处（工厂、地下室仓库最大）。</div>`
        : o.online && o.carry <= 0
          ? `<div class="modal-text bad">⚠️ 现在下不了单：之前网购的货还在路上，要占 ${o.reserved} 格，仓库得给它们留着位置（空位 ${o.free} 格，已经全被占了）。等快递送到，或者先扩大仓库再来。</div>` : '';
      const body = (classes.length ? `<div class="shop-sec">按类囤货</div>${classes.map(clsHTML).join('')}` : '') + (others.length ? `${classes.length ? '<div class="shop-sec">其他商品</div>' : ''}${others.map(rowHTML).join('')}` : '');
      const b = openModal(`${GX.banner('store:' + o.storeId, 'top') || GX.banner('store:online', 'top')}<div class="modal-title">${esc(st.name)}</div><div class="modal-text">${esc(head)}</div>${full}<div class="shop-list">${body}</div><div class="shop-foot"><div class="shop-sum" id="shop-sum"></div><div class="shop-btns"><button class="btn" id="shop-cancel">不买了</button><button class="btn btn-primary" id="shop-ok">结账（耗时 ${st.slots} 小时）</button></div></div>`, 'wide');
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
        $('shop-sum').innerHTML = `<span class="${bad1 ? 'bad' : ''}">合计 ${fmt(total)} / 余额 ${fmt(o.money)}</span><span class="${bad2 ? 'bad' : ''}">搬运 ${space} / ${carryCap} 格${storeCap !== carryCap ? ` · 进仓库 ${stored} / ${storeCap} 格` : ''}</span>`;
        $('shop-ok').disabled = !space || bad1 || bad2;
        b.querySelectorAll('.shop-row').forEach(r => {
          const id = r.dataset.id; const it = itemOf(id); const q = cart[id] || 0;
          r.querySelector('.stepper span').textContent = q;
          r.querySelector('[data-d="-1"]').disabled = q <= 0;
          r.querySelector('[data-d="1"]').disabled = !canAdd(id);
        });
        classes.forEach(c => {
          let slots = 0, portions = 0; c.have.forEach(it => { const q = cart[it.id] || 0; slots += q * ITEMS[it.id].space; portions += q * (c.per ? ITEMS[it.id][c.per] || 0 : 1); });
          const g = b.querySelector(`[data-got="${c.id}"]`); if (g) g.textContent = slots ? `已选 ${slots} 格 · ${portions} ${c.per === 'food' ? '份口粮' : c.per === 'water' ? '份水' : '件'}` : '';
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
        if (more) { const d = b.querySelector(`[data-detail="${more.dataset.more}"]`); d.hidden = !d.hidden; more.textContent = d.hidden ? '明细 ▾' : '收起 ▴'; A.play('click'); }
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
      const rows = sc.parts.map(p => `<tr><td>${esc(p[0])}：${esc(p[1])}</td><td>+${p[2]}</td></tr>`).join('');
      const b = openModal(`<div class="ending">${GX.banner('end-' + r.id, 'top tall') || `<div class="e-icon">${r.ending.icon}</div>`}<div class="e-name">结局 · ${esc(r.ending.name)}</div><div class="e-text">${esc(r.text)}</div>${r.ending.kind === 'lose' && engine.review ? (L => L.length ? `<div class="e-review"><b>📋 这一局是怎么输的</b>${L.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '')(engine.review(r.id)) : ''}${engine.epilogue ? `<div class="e-epi"><b>尾声</b>${engine.epilogue().map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''}
        <div class="grade ${sc.grade}">${sc.grade}</div><div style="color:var(--dim)">总评分 ${sc.total}</div>
        <table class="stats-table">${rows}
          <tr><td>击杀丧尸</td><td>${st.kills}</td></tr><tr><td>外出搜刮</td><td>${st.scavs} 次</td></tr>
          <tr><td>完成系统任务</td><td>${st.tasksDone} 个</td></tr><tr><td>失去的同伴</td><td>${st.deaths} 人</td></tr>
          <tr><td>末日前筹到的钱</td><td>${fmt(st.raised)}</td></tr></table>
        ${r.gallery ? `<div class="e-gal">${r.gallery.isNew ? '<b>✨ 新结局解锁！</b>　' : ''}结局图鉴 ${r.gallery.got}/${r.gallery.total}</div>` : ''}
        <div class="shop-btns"><button class="btn" id="btn-gal">📖 结局图鉴</button><button class="btn btn-danger" id="btn-again">再来一局</button></div></div>`);
      b.querySelector('#btn-again').onclick = () => { closeModal(); showTitle(); };
      b.querySelector('#btn-gal').onclick = () => openGallery(() => showEnding(r));
      res(); // 结局画面留在屏幕上，但不阻塞后续队列
    });
  }

  // ---------------- 系统商城 ----------------
  let shopTab = 'all';
  function shopRow(it, deal) {
    const s = engine.s; const why = engine.shopState(it); const n = s.shopBought[it.id] || 0; const pr = engine.shopPrice(it);
    const cnt = it.limit >= 99 ? (n ? ` <span class="ds">· 已兑换 ${n} 次</span>` : '') : it.limit > 1 ? ` <span class="ds">· ${n}/${it.limit}</span>` : '';
    return `<div class="shop-row ${deal ? 'deal' : ''}"><div class="ic sysic">${GX.icon('sys', it.id) || ic(SHOP_GI[it.id] || 'sparkles')}</div><div class="info"><div class="nm">${esc(it.name)} <span class="pr">${pr} 积分</span>${deal ? ` <s class="ds">${it.price}</s> <span class="tag-deal">今日 7 折</span>` : ''}${cnt}</div><div class="ds">${esc(it.desc)}</div></div><button class="btn btn-sys btn-sm" data-id="${it.id}" ${why ? 'disabled' : ''}>${why ? esc(why) : '兑换'}</button></div>`;
  }
  function coreTab() {
    const s = engine.s; const cur = s.ability; const AB = D.ABILITIES; const CT = D.CORE_TIERS;
    const need = lv => `${D.ABILITY_COST[lv]} 颗${CT[D.ABILITY_TIER[lv]].icon}${CT[D.ABILITY_TIER[lv]].name}`;
    let h = `<div class="core-intro">${ic('crystal-growth')}<div>晶核分四阶：⚪一阶（巨尸、普通变异体）、🔵二阶（大尸群的首领、尸窝）、🟣三阶（变异巢穴）、🟡四阶（尸王）。<b>越高阶越要主动去猎杀</b>——雷达上的威胁点「出击清剿」就行。<br>觉醒要 ${need(0)}，进阶 Lv2 要 ${need(1)}，Lv3 要 ${need(2)}。一个人只能觉醒一种。</div></div>`;
    h += `<div class="core-tiers">${[1, 2, 3, 4].map(k => `<span>${CT[k].icon}${esc(CT[k].name)} <b>${engine.coreCount(k)}</b></span>`).join('')}</div>`;
    h += Object.keys(AB).map(id => {
      const X = AB[id]; const mine = cur && cur.id === id; const lv = mine ? cur.lv : 0;
      const why = cur && !mine ? '已觉醒其他异能' : lv >= 3 ? '已满级' : engine.coreCount(D.ABILITY_TIER[lv]) < D.ABILITY_COST[lv] ? `需要 ${need(lv)}` : null;
      return `<div class="ab-card ${mine ? 'mine' : ''}" style="--ac:${X.color}"><div class="ab-ic">${ic(X.gi)}</div><div class="ab-main"><div class="nm">${X.name}${mine ? ` <span class="lv">Lv${lv}</span>` : ''}</div>${X.desc.map((d, i) => `<div class="ab-lv ${i < lv ? 'got' : ''}">Lv${i + 1}：${esc(d)}</div>`).join('')}</div><button class="btn btn-sys btn-sm" data-awaken="${id}" ${why ? 'disabled' : ''}>${why ? esc(why) : lv ? `进阶（${need(lv)}）` : `觉醒（${need(0)}）`}</button></div>`;
    }).join('');
    h += [1, 2, 3, 4].map(k => {
      const cn = engine.coreCount(k); if (!cn && k > 1) return '';
      return `<div class="shop-row core2"><div class="ic sysic">${ic('crystal-shine')}</div><div class="info"><div class="nm">${CT[k].icon}${esc(CT[k].name)}兑换积分 <span class="pr">1 颗 → ${CT[k].pts} 积分</span></div><div class="ds">现有 ${cn} 颗。${k > 1 ? `也可以敲碎成 3 颗${esc(CT[k - 1].name)}。` : '用不上的晶核，系统照单全收。'}</div></div><div class="c2-btns">${k > 1 ? `<button class="btn btn-sm" data-cbreak="${k}" ${cn < 1 ? 'disabled' : ''}>敲碎 ×1</button>` : ''}${[1, 5].map(n => `<button class="btn btn-sys btn-sm" data-c2p="${n}" data-tier="${k}" ${cn < n ? 'disabled' : ''}>×${n}</button>`).join('')}<button class="btn btn-sys btn-sm" data-c2p="${cn}" data-tier="${k}" ${cn < 1 ? 'disabled' : ''}>全部${cn > 1 ? `（+${cn * CT[k].pts}）` : ''}</button></div></div>`;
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
    const rwText = [`积分 +${r.points}`, r.food ? `食物 +${r.food}` : '', r.water ? `饮水 +${r.water}` : '', r.cores ? `晶核 +${r.cores}` : ''].filter(Boolean).join(' · ');
    const signin = `<div class="signin"><div class="sg-l"><b>${ic('calendar')} 每日签到</b><small>${si.can ? `今天是连续第 ${si.next} 天：${rwText}` : `今天已签到 · 连续 ${si.streak} 天，明天再来`}</small><div class="sg-days">${boxes}</div></div><button class="btn btn-sys" id="sys-signin" ${si.can ? '' : 'disabled'}>${si.can ? '签到' : '已签到'}</button></div>`;
    const tabs = `<div class="shop-tabs">${D.SHOP_CATS.map(([k, n]) => `<button data-tab="${k}" class="${shopTab === k ? 'on' : ''}">${n}${k === 'core' && s.cores ? ` <b>${s.cores}</b>` : ''}</button>`).join('')}</div>`;
    let body;
    if (shopTab === 'core') body = coreTab();
    else {
      const list = SHOP.filter(it => shopTab === 'all' || it.cat === shopTab);
      const dealRows = shopTab === 'all' ? SHOP.filter(it => deals.indexOf(it.id) >= 0) : [];
      body = (dealRows.length ? `<div class="shop-sec">⚡ 今日特惠（每天刷新）</div>${dealRows.map(it => shopRow(it, true)).join('')}<div class="shop-sec">全部商品</div>` : '') + list.map(it => shopRow(it, deals.indexOf(it.id) >= 0)).join('');
    }
    const b = openModal(`<div class="modal-title">✨ 系统商城</div><div class="modal-text">积分 <b class="pts">${s.points}</b>　·　晶核 <b class="cores">${s.cores || 0}</b>　（系统任务、签到、打脸剧情都能拿积分）</div>${signin}${tabs}<div class="shop-list">${body}</div><div class="shop-btns"><button class="btn" id="sys-close">关闭</button></div>`, 'wide sysm');
    if (keepY) b.scrollTop = keepY;
    b.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('click', () => { A.play('click'); openSysShop(t.dataset.tab); }));
    b.querySelectorAll('[data-id]').forEach(btn => btn.addEventListener('click', async () => { const y = shopY(); closeModal(); await engine.buyShop(btn.dataset.id); render(); openSysShop(null, y); }));
    b.querySelectorAll('[data-awaken]').forEach(btn => btn.addEventListener('click', async () => { const y = shopY(); closeModal(); await engine.awaken(btn.dataset.awaken); render(); openSysShop('core', y); }));
    b.querySelectorAll('[data-c2p]').forEach(btn => btn.addEventListener('click', async () => { const y = shopY(); const n = +btn.dataset.c2p, k = +btn.dataset.tier || 1; await engine.coresToPoints(n, k); A.play('coin'); toast(`兑换 ${n} 颗${D.CORE_TIERS[k].name}，积分 +${n * D.CORE_TIERS[k].pts}`); render(); openSysShop('core', y); }));
    b.querySelectorAll('[data-cbreak]').forEach(btn => btn.addEventListener('click', () => { const y = shopY(); A.play('click'); engine.breakCore(+btn.dataset.cbreak); render(); openSysShop('core', y); }));
    const sg = b.querySelector('#sys-signin'); if (sg) sg.onclick = async () => { const y = shopY(); const rr = await engine.signIn(); if (rr) { A.play('coin'); toast('签到成功！'); } render(); openSysShop(null, y); };
    $('sys-close').onclick = closeModal;
  }

  // ---------------- 人物档案 ----------------
  function openProfile(uid) {
    const s = engine.s; if (!s) return;
    if (!uid) return openSelf();
    const P = engine.profile(uid); if (!P) return;
    const m = P.m;
    const nat = P.nature ? `<span class="pf-nat" style="color:${P.nature.color}">${P.nature.icon} ${P.nature.name}</span><small>${esc(P.nature.desc)}</small>` : `<span class="pf-nat unk">？？？</span><small>${esc(P.hint)}</small>`;
    const lc = m.loyal >= 70 ? 'hi' : m.loyal >= 40 ? 'mid' : 'lo';
    const b = openModal(`<div class="pf">
      <div class="pf-head"><div class="pf-ic ${PORT.has(m) ? 'has-face' : ''}">${FACE(m, m.icon, 'face-m')}</div><div class="pf-hd"><div class="pf-name">${esc(m.name)}<span class="pf-tag">${esc(P.bio.tag || '')}</span></div><div class="pf-sub">战斗 ${m.combat}${m.skill ? ' · ' + esc(SKILLS[m.skill]) : ''} · 健康 ${Math.max(0, m.hp)}/${m.hpMax}${m.infected ? ' · 🩸感染' : ''} · 相处 ${Math.max(0, engine.joinedDays(m))} 天${s.phase === 'survival' ? ` · 压力 ${Math.round(m.stress || 0)}` : ''}${engine.bondRank && D.BONDS && Object.keys(D.BONDS).some(id => engine.bondMember(id) === m) ? ` · 💞 Rank ${engine.bondRank(Object.keys(D.BONDS).find(id => engine.bondMember(id) === m))}` : ''}</div></div></div>
      <div class="pf-row"><span class="k">忠诚</span><div class="loyal ${lc}"><i style="width:${m.loyal}%"></i></div><b>${m.loyal}</b></div>
      <div class="pf-row nat"><span class="k">性格</span><div>${nat}</div></div>
      <div class="pf-bio">${P.pages.map(t => `<p>${esc(t)}</p>`).join('')}${P.locked ? `<p class="locked">🔒 还有 ${P.locked} 页档案（多谈心、提高忠诚${P.wish ? '、帮 TA 完成心愿' : ''}）</p>` : ''}</div>
      ${P.wish ? `<div class="pf-wish ${P.quest ? 'done' : ''}">${P.quest ? '✅' : '💭'} 心愿：${esc(P.wish)}</div>` : ''}
      <div class="pf-acts">${P.acts.map(a => `<button class="btn btn-sm ${a.danger ? 'btn-danger' : 'btn-sys'}" data-pa="${a.id}" ${a.disabled ? 'disabled' : ''}>${ic(a.gi)} ${esc(a.label)}<small>${esc(a.disabled && a.reason ? a.reason : a.desc)}</small></button>`).join('')}</div>
      <div class="shop-btns"><button class="btn" id="pf-close">关闭</button></div></div>`, 'wide');
    b.querySelectorAll('[data-pa]').forEach(btn => btn.addEventListener('click', async () => { A.play('click'); closeModal(); await engine.memberAct(uid, btn.dataset.pa); render(); if (engine.memUid(uid) && btn.dataset.pa !== 'expel') openProfile(uid); }));
    $('pf-close').onclick = closeModal;
  }
  function openSelf() {
    const s = engine.s; const cards = engine.originCards(); const ab = s.ability ? D.ABILITIES[s.ability.id] : null;
    openModal(`<div class="pf"><div class="pf-head"><div class="pf-ic ${PORT.has('player') ? 'has-face' : ''}">${FACE('player', '🧑', 'face-m')}</div><div class="pf-hd"><div class="pf-name">${esc(s.name)}<span class="pf-tag">宿主</span></div><div class="pf-sub">战力 ${engine.playerBase()} · 健康 ${Math.max(0, s.hp)}/${s.hpMax} · 体力 ${s.stamina}/${s.staminaMax}</div></div></div>
      <div class="pf-bio">${cards.map(c => `<p>${GX.emo(c.icon, 'xs')} <b>${esc(c.name)}</b>（${c.rarity}）：${esc(c.desc)}</p>`).join('')}
      <p>${ab ? `${ab.icon} 异能：<b>${ab.name} Lv${s.ability.lv}</b>——${esc(ab.desc[s.ability.lv - 1])}` : '💎 还没有觉醒异能。'}　晶核 ${s.cores || 0} 颗。</p>
      ${s.phase === 'survival' && engine.karmaName ? `<p>${(s.karma || 0) >= 0 ? '☯️' : '🩸'} 善恶值 <b>${s.karma || 0}</b>（${engine.karmaName()}）。救人、分粮会涨；抢劫、买卖人口、见死不救会掉。跌破 -30，你会走上「末世暴君」的路。</p>` : ''}
      <p class="locked">五天前，你还是一个普通的打工人。然后系统找上了你。</p></div>
      ${engine.socLv ? `<div class="pf-sec">社交属性</div><div class="soc-list">${Object.keys(D.SOC).map(k => { const X = D.SOC[k]; const lv = engine.socLv(k); return `<div class="soc"><span>${X.icon} ${esc(X.name)}</span><span class="soc-dots">${'●'.repeat(lv)}${'○'.repeat(5 - lv)}</span><small>${esc(X.lv[lv - 1])}</small></div>`; }).join('')}</div>
      ${D.DOCS ? `<div class="pf-sec">📜 收集品 ${(s.docs || []).length}/${D.DOCS.length}<small>搜刮、清剿、拆解、远征时偶尔能捡到</small></div><div class="doc-list">${D.DOCS.map((d, i) => (s.docs || []).indexOf(i) >= 0 ? `<button class="doc" data-doc="${i}">${d.icon} ${esc(d.title)}</button>` : '<span class="doc off">？？？</span>').join('')}</div>` : ''}
      <div class="pf-sec">羁绊</div><div class="bond-list">${Object.keys(D.BONDS).map(id => { const B = D.BONDS[id]; const b = engine.bond(id); const r = b ? b.rank : 0; const open = engine.bondOpen(id);
        return `<div class="bond ${open ? '' : 'off'}"><div class="bond-h">${B.icon} <b>${esc(open ? engine.bondName(id) : '？？？')}</b> <span class="fac-cat">Rank ${r}</span>${b && b.lover ? ' 💕' : ''}${B.romance ? '<span class="fac-cat">可恋爱</span>' : ''}</div><div class="bond-bar"><i style="width:${r * 10}%"></i></div><small>${esc(open ? B.desc : engine.bondWhy(id) || '')}</small>${[2, 4, 6, 8, 10].map(k => `<div class="bond-ab ${r >= k ? 'got' : ''}">R${k}：${esc(B.abil[k])}</div>`).join('')}</div>`; }).join('')}</div>` : ''}
      <div class="shop-btns"><button class="btn" id="pf-close">关闭</button></div></div>`, 'wide');
    document.querySelectorAll('#modal-box [data-doc]').forEach(b => b.addEventListener('click', async () => { A.play('click'); const d = D.DOCS[+b.dataset.doc]; await showChoice({ title: d.title, icon: d.icon, text: d.text, options: [{ label: '放回去' }] }); openSelf(); }));
    $('pf-close').onclick = closeModal;
  }
  function openNpcBio(k) {
    const N = NPCS[k]; const B = D.BIOS[k]; if (!N || !B) return;
    openModal(`<div class="pf"><div class="pf-head"><div class="pf-ic ${PORT.has(k) ? 'has-face' : ''}">${FACE(k, N.icon, 'face-m')}</div><div class="pf-hd"><div class="pf-name">${esc(N.name)}<span class="pf-tag">${esc(B.tag)}</span></div><div class="pf-sub">${esc(N.rel)} · 末日前夜会来汇合</div></div></div><div class="pf-bio"><p>${esc(B.pages[0])}</p></div>${B.wish ? `<div class="pf-wish">💭 心愿：${esc(B.wish)}</div>` : ''}<div class="shop-btns"><button class="btn" id="pf-close">关闭</button></div></div>`, 'wide');
    $('pf-close').onclick = closeModal;
  }
  // ---------------- 盘点 / 日程 ----------------
  function openStock() {
    const d = engine.stockData(); const by = {};
    d.rows.forEach(r => { (by[r.I.cat] = by[r.I.cat] || []).push(r); });
    const days = v => Math.floor(v / Math.max(1, d.ppl));
    openModal(`<div class="modal-title">📦 盘点仓库</div><div class="modal-text">${d.ppl} 个人 · 仓库 ${d.used}/${d.cap} 格${d.ration !== 'normal' ? ` · 伙食：${engine.rationOf().name}` : ''}</div>
      <div class="stk-sum"><div>🍞 食物 <b>${d.food}</b><small>够 ${days(d.food)} 天</small></div><div>💧 饮水 <b>${d.water}</b><small>够 ${days(d.water)} 天</small></div><div>⚡ 电力 <b>${d.solar ? '☀️' : ''}${d.power}</b><small>${d.solar ? '太阳能 + ' : ''}${d.power} 天</small></div><div>🏹 弩箭 <b>${d.bolts}</b><small>🔫 子弹 ${d.ammo} · 💎 ${d.cores}</small></div></div>
      ${CAT_ORDER.filter(c => by[c]).map(c => `<div class="stk-cat"><div class="stk-h" style="color:${CAT_COLOR[c]}">${CAT_NAMES[c]}</div><div class="stk-items">${by[c].map(r => `<span class="stk-i" title="${esc(r.I.desc)}">${ic(r.I.gi)}${esc(r.I.name)} ×${r.n}<small>${r.n * r.I.space} 格</small></span>`).join('')}</div></div>`).join('') || '<div class="modal-text">仓库空空如也。</div>'}
      <div class="shop-btns"><button class="btn" id="stk-close">关闭</button></div>`, 'wide');
    $('stk-close').onclick = closeModal;
  }
  function openCalendar() {
    const list = engine.calendarData();
    openModal(`<div class="modal-title">📅 日程</div><div class="cal-list">${list.map(x => `<div class="cal-row ${x.kind || ''}"><b>${esc(x.day)}</b><span>${esc(x.text)}</span></div>`).join('')}</div><div class="shop-btns"><button class="btn" id="cal-close">关闭</button></div>`, 'wide');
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
    if (p) { const say = p.dataset.say; if (say) toast(`${p.querySelector('.rpn') ? p.querySelector('.rpn').textContent : ''}：「${say}」`); openProfile(+p.dataset.uid); return; }
    const fk = e.target.closest('[data-fac]');
    if (fk) { const F = D.BUILDS[fk.dataset.fac]; toast(`${F.icon} ${F.name}：${F.desc}`); return; }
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
      $('tb-day').textContent = `第 ${Math.min(s.day, 5)} 天`;
      $('tb-clock').textContent = `${String(hour).padStart(2, '0')}:00 · 剩 ${engine.slotsLeft()} 小时${s.today.weather ? ' · ' + s.today.weather : ''}`;
      const left = Math.max(0, (6 - s.day) * 24 - s.slot);
      $('tb-countdown').textContent = `距离末日：${Math.floor(left / 24)} 天 ${left % 24} 小时`;
      $('tb-countdown').classList.remove('calm');
    } else {
      const act = D.actOf ? D.actOf(Math.min(s.sDay, CONFIG.surviveDays)) : null;
      $('tb-day').textContent = `末日第 ${Math.min(s.sDay, CONFIG.surviveDays)} 天${act ? ` · ${act.name}` : ''}`;
      $('tb-day').title = act ? `第${'一二三四'[act.n - 1]}幕「${act.name}」` : '';
      $('tb-clock').textContent = `白天 · 行动 ${s.ap}/${Math.max(s.ap, s.apMax || (CONFIG.survivalAP + (engine.abilityLv('spd') >= 3 ? 1 : 0)))}${s.today.weather ? ' · ' + s.today.weather : ''}${s.ration && s.ration !== 'normal' ? ` · ${engine.rationOf().name}` : ''}`;
      const left = Math.max(0, CONFIG.surviveDays - s.sDay);
      $('tb-countdown').textContent = left ? (s.sDay < CONFIG.evacDay ? `第一批撤离还有 ${CONFIG.evacDay - s.sDay} 天` : `距离最后一班撤离：${left} 天`) : '今夜是最后一夜';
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
    $('action-hint').textContent = engine.s.phase === 'survival' ? `行动点 ${engine.s.ap}` : '';
    const s0 = engine.s; const canRoutine = s0.phase === 'survival' || (engine.signinState && engine.signinState().can);
    $('actions').innerHTML = (canRoutine && engine.dailyRoutine ? `<button class="routine" id="btn-routine" ${busy ? 'disabled' : ''}>☀️ 一键日常<small>${s0.phase === 'survival' ? '签到、和每个人谈心、房间里的日常小事、感化囚犯' : '每日签到'}——不花行动点</small></button>` : '') + groups.map(g => `<div class="act-group ${collapsed[g.id] ? 'collapsed' : ''}" data-g="${g.id}"><div class="act-group-head"><span>${GX.lead(g.name)}</span><em>${g.actions.length}</em></div><div class="act-list">${g.actions.map(a =>
      `<button class="act" data-id="${a.id}" ${a.enabled && !busy ? '' : 'disabled'}><div class="act-name"><span class="act-ic">${GX.act(a.id) || (ACT_GI[a.id] ? ic(ACT_GI[a.id]) : GX.emo(a.icon))}</span><span class="act-title">${esc(a.name)}</span><span class="act-cost">${esc(a.cost)}</span></div><div class="act-desc">${esc(a.desc || '')}</div>${a.reason && a.reason !== 'hidden' ? `<div class="act-reason">${esc(a.reason)}</div>` : ''}</button>`).join('')}</div></div>`).join('');
  }
  $('actions').addEventListener('click', e => {
    const head = e.target.closest('.act-group-head');
    if (head) { const g = head.parentElement.dataset.g; collapsed[g] = !collapsed[g]; head.parentElement.classList.toggle('collapsed'); return; }
    if (e.target.closest('#btn-routine')) {
      A.play('click'); fast = false;
      engine.dailyRoutine().then(done => { toast(done.length ? `☀️ ${done.join(' · ')}` : '今天的日常都做完了'); render(); });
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
    const cap = s.phase === 'prep' ? `末日前 ${Math.max(0, CONFIG.prepDays - s.day + 1)} 天` : s.phase === 'survival' ? `末日第 ${s.sDay} 天${act ? ` · ${act.name}` : ''}${dis ? ` · ${D.DISASTERS[dis].name}` : ''}` : '';
    el.innerHTML = `<span class="sc-cap">${esc(cap)}</span><span class="sc-sub">${esc(SHELTERS[s.shelter.id].name)}</span>`;
  }
  function renderTasks() {
    const s = engine.s;
    let html = '';
    if (s.phase === 'prep' && s.tasks.length) {
      html = `<div class="tasks-title">【系统任务 · 第 ${s.day} 天】</div>` + s.tasks.map(t => `<div class="task ${t.done ? 'done' : ''}"><span>◆ ${esc(t.text)}</span><span class="rw">${t.reward} 分</span></div>`).join('');
    } else if (s.phase === 'survival' && s.sTask) {
      html = `<div class="tk-col"><div class="tasks-title">【系统任务】</div><div class="task"><span>◆ ${esc(s.sTask.text)}（截止第 ${s.sTask.deadline} 天）</span><span class="rw">${s.sTask.reward} 分</span></div></div>`;
    }
    const DG = engine.dangers ? engine.dangers() : [];
    if (DG.length) html = `<div class="danger-box">${DG.map(d => `<div class="danger"><b>⚠️ ${esc(d.t)}</b><small>${esc(d.fix)}</small></div>`).join('')}</div>` + html;
    if (s.phase === 'survival' && engine.goalState) {
      const G = engine.goalState(); if (G.length) html += `<div class="tk-col"><div class="tasks-title">【第 ${engine.actNum()} 幕目标】</div>` + G.map(g => `<div class="task ${g.done ? 'done' : ''}"><span>${g.done ? '✓' : '◆'} ${esc(g.t)}</span></div>`).join('') + '</div>';
    }
    if (s.phase === 'survival') {
      const p = engine.defenseParts();
      html += `<div class="task" style="color:#f1d6a8"><span>🛡️ 防御 ${engine.defense()}（建筑 ${p.base + p.build} · 铁丝网 ${p.wire} · 人员 ${p.people} · 照明 ${p.light}${p.extra ? ` · 其他 ${p.extra}` : ''}）</span><span class="rw">今晚 ${engine.nightLabel ? engine.nightLabel() : ''}${s.perks.radar ? ` 🧟${s.tonight}` : ''}</span></div>`;
    }
    // 手机上折叠成一行摘要，点开看全部
    if (html) {
      const sum = [];
      if (DG.length) sum.push(`⚠️ ${DG[0].t}${DG.length > 1 ? ` 等 ${DG.length} 项` : ''}`);
      if (s.phase === 'prep' && s.tasks.length) sum.push(`任务 ${s.tasks.filter(x => x.done).length}/${s.tasks.length}`);
      if (s.phase === 'survival' && s.sTask) sum.push('系统任务 1 项');
      if (s.phase === 'survival' && engine.goalState) { const G = engine.goalState(); if (G.length) sum.push(`目标 ${G.filter(g => g.done).length}/${G.length}`); }
      if (s.phase === 'survival') sum.push(`🛡️${engine.defense()}`, `今晚 ${engine.nightLabel ? engine.nightLabel() : ''}`);
      html = `<button class="tasks-bar" type="button" data-tasks-toggle="1"><span>📋 ${esc(sum.join(' · '))}</span><b>${tasksOpen ? '收起 ▴' : '展开 ▾'}</b></button><div class="tasks-body">${html}</div>`;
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
  const SORT_NAME = { cat: '按分类', count: '按数量', space: '按占地', dur: '按耐久' };
  const lastDays = d => (d === Infinity ? '自给自足' : `够 ${d} 天`);
  function minDur(k) { if (!D.DURABLE || !D.DURABLE[k] || !engine.durArr) return null; const a = engine.durArr(k); return a.length ? a[a.length - 1] : null; }
  function durCls(d) { return d >= 50 ? 'ok' : d >= 20 ? 'mid' : 'low'; }
  function renderInventory() {
    const s = engine.s; const cap = engine.cap(); const used = engine.used();
    const onWay = engine.orderSpace ? engine.orderSpace() : 0;
    $('cap-text').textContent = `${used} / ${cap} 格${onWay ? ` · 快递在路上 ${onWay} 格` : ''}${engine.yardCap && engine.yardUsed() ? ` · 建材堆 ${engine.yardUsed()}/${engine.yardCap()}` : ''}`;
    const fill = $('cap-fill'); fill.style.width = Math.min(100, used / cap * 100) + '%'; fill.classList.toggle('full', used / cap > 0.9);
    const surv = s.phase === 'survival' && engine.supplyOverview;
    if (surv) {
      const o = engine.supplyOverview();
      const flow = (inc, need) => `<small class="flow">+${Math.round(inc * 10) / 10} / -${Math.round(need * 10) / 10}</small>`;
      $('supply-summary').innerHTML = `<div class="sup ${o.foodDays < 4 ? 'warn' : ''}">${GX.icon('item', 'can', 'xs') || '🍞'} 食物<b>${o.food}</b>${lastDays(o.foodDays)}${flow(o.foodIn, o.foodNeed)}${o.fresh ? `<small class="flow">其中新鲜 ${o.fresh}</small>` : ''}</div>`
        + `<div class="sup ${o.waterDays < 4 ? 'warn' : ''}">${GX.icon('item', 'water', 'xs') || '💧'} 饮水<b>${o.water}</b>${lastDays(o.waterDays)}${flow(o.waterIn, o.waterNeed)}</div>`
        + `<div class="sup ${!o.powerSelf && o.powerDays < 3 ? 'warn' : ''}">${GX.icon('item', 'battery', 'xs') || '⚡'} 电力<b>${o.powerSelf ? '自给' : o.powerDays}</b>${o.powerSelf ? '每天够用' : `够 ${o.powerDays} 天`}</div>`
        + `<div class="sup sm ${o.winter && o.wood < 3 ? 'warn' : ''}">${GX.icon('item', 'firewood', 'xs') || '🪵'} 木炭 <b>${o.wood}</b></div><div class="sup sm ${o.meds < 3 ? 'warn' : ''}">${GX.icon('item', 'coldmed', 'xs') || '💊'} 药品 <b>${o.meds}</b></div><div class="sup sm">${GX.icon('item', 'parts', 'xs') || '⚙️'} 零件 <b>${o.parts}</b></div>`
        + (o.warn.length ? `<div class="sup-warn">⚠️ 快坏了：${esc(o.warn.join('、'))}</div>` : '');
    } else {
      const people = 1 + s.team.length + (s.phase === 'prep' ? Object.keys(s.npcs).filter(k => s.npcs[k].believed && !NPCS[k].mocker).length : 0);
      const food = engine.foodTotal(), water = engine.waterTotal();
      const pw = engine.powerDays(); const solar = Math.min(2, engine.count('solar'));
      $('supply-summary').innerHTML = `<div class="sup ${food < people * 3 ? 'warn' : ''}">${GX.icon('item', 'can', 'xs') || '🍞'} 食物<b>${food}</b>${people} 人够 ${Math.floor(food / people)} 天</div><div class="sup ${water < people * 3 ? 'warn' : ''}">${GX.icon('item', 'water', 'xs') || '💧'} 饮水<b>${water}</b>够 ${Math.floor(water / people)} 天</div><div class="sup ${!solar && pw < 3 ? 'warn' : ''}">${GX.icon('item', 'battery', 'xs') || '⚡'} 电力<b>${solar ? '☀️' + (pw ? '+' + pw : '') : pw}</b>${solar ? '太阳能' : `够 ${pw} 天`}</div>`;
    }
    const broken = Object.values(s.broken || {}).reduce((x, y) => x + y, 0);
    const stashOn = engine.stashCap && engine.stashCap();
    const cats = [['all', '全部']].concat(CAT_ORDER.filter(c => Object.keys(s.inv).some(k => ITEMS[k].cat === c)).map(c => [c, CAT_NAMES[c]]));
    if (!cats.some(c => c[0] === invCat)) invCat = 'all';
    $('inv-tools').innerHTML = `<div class="inv-btns">${s.phase === 'survival' ? `<button data-inv="meals" class="inv-meal">${engine.rationOf().icon} 伙食：${esc(engine.rationOf().name)}${(s.waterRule || 'normal') !== 'normal' ? ` · ${esc(engine.waterRuleOf().name)}` : ''}</button><button data-inv="ledger">📒 账本</button><button data-inv="rules">⚙️ 规则</button>` : ''}${stashOn ? `<button data-inv="stash">🗝️ 密室 ${engine.stashUsed()}/${stashOn}</button>` : ''}${broken ? `<button data-inv="broken" class="hot">🔧 坏了 ${broken}</button>` : ''}<button data-inv="sort">↕ ${SORT_NAME[invSort]}</button></div>
      <div class="inv-cats">${cats.map(([k, n]) => `<button data-icat="${k}" class="${invCat === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    let keys = Object.keys(s.inv).filter(k => invCat === 'all' || ITEMS[k].cat === invCat);
    const cmp = { cat: (a, b) => CAT_ORDER.indexOf(ITEMS[a].cat) - CAT_ORDER.indexOf(ITEMS[b].cat), count: (a, b) => s.inv[b] - s.inv[a], space: (a, b) => s.inv[b] * ITEMS[b].space - s.inv[a] * ITEMS[a].space, dur: (a, b) => (minDur(a) == null ? 999 : minDur(a)) - (minDur(b) == null ? 999 : minDur(b)) };
    keys.sort(cmp[invSort]);
    $('inventory').innerHTML = keys.length ? keys.map(k => {
      const I = ITEMS[k]; const d = minDur(k); const keep = s.keep && s.keep[k]; const lock = s.lock && s.lock[k];
      return `<div class="inv-cell ${pendingPops[k] ? 'pop' : ''}" data-item="${k}" style="--cc:${CAT_COLOR[I.cat]}" title="${esc(`${I.name}（${CAT_NAMES[I.cat]}）×${s.inv[k]}，每${I.unit}占 ${I.space} 格\n${I.desc}`)}">${itemIc(k)}<span class="q">${s.inv[k]}</span>${lock ? '<span class="lk">🔒</span>' : keep ? `<span class="lk kp">保${keep}</span>` : ''}${d != null ? `<span class="dur ${durCls(d)}"><i style="width:${Math.max(4, d)}%"></i></span>` : ''}</div>`;
    }).join('') : `<div class="inv-empty">${Object.keys(s.inv).length ? '这一类没有东西。' : '仓库空空如也。<br>五天后，这里的每一格都关乎生死。'}</div>`;
  }
  $('inv-tools').addEventListener('click', e => {
    const c = e.target.closest('[data-icat]'); if (c) { invCat = c.dataset.icat; A.play('click'); renderInventory(); return; }
    const b = e.target.closest('[data-inv]'); if (!b) return; A.play('click');
    const k = b.dataset.inv;
    if (k === 'sort') { const order = Object.keys(SORT_NAME); invSort = order[(order.indexOf(invSort) + 1) % order.length]; renderInventory(); }
    else if (k === 'ledger') openLedger(); else if (k === 'rules') openRules(); else if (k === 'meals') openMeals(); else if (k === 'stash') openStash(); else if (k === 'broken') openBroken();
  });
  $('inventory').addEventListener('click', e => { const c = e.target.closest('[data-item]'); if (c) { A.play('click'); openItem(c.dataset.item); } });
  const goods = (o, sign) => Object.keys(o).map(k => k === 'food' ? `🍚食物 ${sign}${o[k]}` : k === 'water' ? `💧饮水 ${sign}${o[k]}` : ITEMS[k] ? `${ITEMS[k].icon}${ITEMS[k].name} ${sign}${o[k]}` : '').filter(Boolean);
  function itemUses(id) {
    const out = [];
    const bl = Object.keys(D.BUILDS || {}).filter(k => D.BUILDS[k].cost[id] && (!D.BUILDS[k].only || D.BUILDS[k].only.indexOf(engine.s.shelter.id) >= 0)).map(k => D.BUILDS[k].name);
    if (bl.length) out.push(`🏗️ 建造：${bl.slice(0, 6).join('、')}${bl.length > 6 ? ` 等 ${bl.length} 种` : ''}`);
    const rc = (D.RECIPES || []).filter(r => r.cost[id]).map(r => r.name); if (rc.length) out.push(`🛠️ 工坊：${rc.join('、')}`);
    const mk = (D.MARKET || []).filter(m => m.give[id]).map(m => Object.keys(m.get).map(k => (ITEMS[k] ? ITEMS[k].name : k === 'food' ? '食物' : k === 'water' ? '饮水' : '晶核')).join('+')); if (mk.length) out.push(`⚖️ 集市能换：${[...new Set(mk)].join('、')}`);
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
    const html = `<div class="sheet-h"><span class="sh-ic" style="--cc:${CAT_COLOR[I.cat]}">${itemIc(id)}</span><div><b>${esc(I.name)} ×${have}</b><small>${D.SUPPLY_OF && D.SUPPLY_OF[id] ? esc(D.SUPPLY.find(c => c.id === D.SUPPLY_OF[id]).name) : CAT_NAMES[I.cat]} · 每${I.unit}占 ${I.space} 格${(D.MATERIALS || []).indexOf(id) >= 0 ? ' · 放建材堆放区' : ` · 共 ${have * I.space} 格`}</small></div></div>
      <div class="sheet-ds">${esc(I.desc)}</div>
      ${dur ? `<div class="sheet-sec">耐久</div><div class="dur-list">${dur.map((d, i) => `<div class="dur-row"><span>#${i + 1}</span><span class="dur big ${durCls(d)}"><i style="width:${Math.max(3, d)}%"></i></span><b>${Math.round(d)}%</b></div>`).join('')}</div>
        <div class="sheet-tip">低于 50% 效率下降，低于 20% 随时会坏，到 0 就彻底坏了。</div>
        ${surv ? (dur[dur.length - 1] >= 100 ? '<div class="sheet-tip">✅ 全都是满耐久。</div>' : `<button class="btn btn-sys sheet-btn" data-it="repair" ${why ? 'disabled' : ''}>🔧 修最破的那件（零件 -1，体力 -10，+${engine.repairAmt()}%）${why ? ` · ${why}` : ''}</button>`) : ''}` : ''}
      ${engine.whereToGet ? (w => w.length ? `<div class="sheet-sec">去哪找</div><div class="sheet-uses">${w.map(u => `<div>${esc(u)}</div>`).join('')}</div>` : '')(engine.whereToGet(id)) : ''}
      ${id === 'scrap' && have ? `<div class="sheet-sec">加工${s.builds && s.builds.workshop ? '（有工坊，更省）' : '（建了工坊会更省）'}</div><div class="keep-row">${Object.keys(D.SCRAP_RECIPES).map(k => `<button class="btn btn-sm btn-sys" data-it="mk:${k}" ${engine.spare('scrap') < engine.scrapRate(k) ? 'disabled' : ''}>${engine.scrapRate(k)} 堆 → ${ITEMS[k].icon}${esc(ITEMS[k].name)}</button>`).join('')}</div>` : ''}
      ${surv && have && engine.canRecycle && engine.canRecycle(id) ? `<button class="btn sheet-btn" data-it="recycle">♻️ 拆掉 1 ${I.unit}：${esc(engine.goodsText(engine.recycleGet(id)))}</button>` : ''}
      ${uses.length ? `<div class="sheet-sec">用途</div><div class="sheet-uses">${uses.map(u => `<div>${esc(u)}</div>`).join('')}</div>` : ''}
      ${surv && have ? `<div class="sheet-sec">保底和锁定</div>
      <div class="keep-row"><span>保底</span><button class="btn btn-sm" data-it="keep-" ${keep <= 0 ? 'disabled' : ''}>－</button><b>${keep}</b><button class="btn btn-sm" data-it="keep+">＋</button><button class="btn btn-sm ${lock ? 'btn-danger' : ''}" data-it="lock">${lock ? '🔒 已锁定' : '🔓 锁定'}</button></div>
      <div class="sheet-tip">低于保底、或者锁定的东西，建设、工坊、集市都不会动用（吃饭、治疗照常用）。</div>` : ''}
      ${stashOn && have ? `<div class="sheet-sec">密室（${engine.stashUsed()}/${stashOn} 格）</div><div class="keep-row"><button class="btn btn-sm" data-it="st1">藏 1 ${I.unit}</button><button class="btn btn-sm" data-it="stall">全部藏起来</button></div>` : ''}
      <div class="shop-btns"><button class="btn" data-it="close">关闭</button></div>`;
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
      return `<div class="lg-day"><div class="lg-h">末日第 ${d} 天${d === s.sDay ? '（今天）' : ''}</div>
        ${inn.length ? `<div class="lg-in">📥 ${inn.map(esc).join('　')}</div>` : ''}${out.length ? `<div class="lg-out">📤 ${out.map(esc).join('　')}</div>` : ''}
        ${lost.length ? `<div class="lg-lost">💥 损失：${lost.map(esc).join('　')}</div>` : ''}${x.theft ? '<div class="lg-lost">⚠️ 账对不上：有东西不明不白地少了。屋里可能有小偷。</div>' : ''}</div>`;
    }).join('') || '<div class="modal-text">还没有记录。</div>';
    const b = openModal(`<div class="modal-title">📒 出入库账本</div><div class="modal-text">最近几天收到什么、用掉什么、丢了什么。</div>${rows}<div class="shop-btns"><button class="btn" id="lg-close">关闭</button></div>`, 'sheet');
    b.querySelector('#lg-close').onclick = closeModal;
  }
  // 伙食标准：五档吃饭、三档用水，每一档都直接显示还能撑几天
  function openMeals() {
    const s = engine.s; const ppl = 1 + s.team.filter(m => !m.away).length; const f = engine.foodTotal(), w = engine.waterTotal();
    const cur = s.ration || 'normal', wcur = s.waterRule || 'normal';
    const rows = D.RATION_ORDER.map(k => { const R = D.RATIONS[k]; const per = ppl * R.rate; return `<button class="meal-opt ${cur === k ? 'on' : ''}" data-ration="${k}"><b>${R.icon} ${esc(R.name)}</b><span class="meal-days">每天 ${Math.round(per * 10) / 10} 份 · 够 ${Math.floor(f / Math.max(0.1, per))} 天</span><small>${esc(R.desc)}</small></button>`; }).join('');
    const wrows = Object.keys(D.WATER_RULES).map(k => { const W = D.WATER_RULES[k]; const per = Math.max(1, Math.round(ppl * W.rate)); return `<button class="meal-opt ${wcur === k ? 'on' : ''}" data-water="${k}"><b>${W.icon} ${esc(W.name)}</b><span class="meal-days">每天 ${per} 份 · 够 ${Math.floor(w / per)} 天</span><small>${esc(W.desc)}</small></button>`; }).join('');
    const R0 = engine.rules();
    const b = openModal(`<div class="modal-title">🍽️ 伙食标准</div><div class="modal-text">现在有 ${f} 份食物（其中新鲜 ${engine.freshTotal ? engine.freshTotal() : 0} 份）、${w} 份水，${ppl} 个人在家吃饭。</div>
      <div class="sheet-sec">吃饭</div><div class="meal-list">${rows}</div>
      <div class="sheet-sec">用水</div><div class="meal-list">${wrows}</div>
      <div class="sheet-sec">先吃什么</div><div class="rule-row"><button class="btn btn-sm ${R0.freshFirst !== false ? 'btn-sys' : ''}" data-ff="1">先吃新鲜的（快坏了）</button><button class="btn btn-sm ${R0.freshFirst === false ? 'btn-sys' : ''}" data-ff="0">先吃库存</button></div>
      <div class="sheet-tip">每天吃到一半以上的新鲜食物：全队健康 +1、士气 +1。连着十天只吃速食和干粮，士气会慢慢往下掉（有维生素就不会）。</div>
      <div class="shop-btns"><button class="btn" id="ml-close">关闭</button></div>`, 'sheet');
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
    const b = openModal(`<div class="modal-title">⚙️ 消耗规则</div>
      <div class="sheet-sec">吃饭顺序</div><div class="rule-row">${opt('order', 'cheap', '便宜的先吃')}${opt('order', 'morale', '好吃的先吃')}${opt('order', 'space', '占地方的先吃')}</div>
      <div class="sheet-tip">「占地方的先吃」能腾出仓库；「好吃的先吃」士气更高，但罐头、火锅会先没。</div>
      <div class="sheet-sec">新鲜食物</div><div class="rule-row">${opt('freshFirst', true, '先吃新鲜的')}${opt('freshFirst', false, '先吃库存')}</div>
      <div class="sheet-sec">士气低时自动发零食（巧克力、咖啡、烟酒……）</div><div class="rule-row">${opt('autoMorale', false, '关')}${[50, 70, 90].map(v => `<button class="btn btn-sm ${R.autoMorale && R.moraleAt === v ? 'btn-sys' : ''}" data-rule="moraleAt" data-v="${v}">士气 &lt; ${v}</button>`).join('')}</div>
      <div class="sheet-sec">伙食和用水</div><div class="rule-row"><button class="btn btn-sm btn-sys" data-meals="1">${engine.rationOf().icon} ${esc(engine.rationOf().name)} · ${engine.waterRuleOf().icon} ${esc(engine.waterRuleOf().name)}：去调整</button></div>
      <div class="shop-btns"><button class="btn" id="ru-close">关闭</button></div>`, 'sheet');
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
    const rows = Object.keys(st).map(k => `<div class="st-row"><span>${ITEMS[k].icon} ${esc(ITEMS[k].name)} ×${st[k]}</span><button class="btn btn-sm" data-out="${k}" data-n="1">取 1</button><button class="btn btn-sm" data-out="${k}" data-n="${st[k]}">全取</button></div>`).join('') || '<div class="modal-text">密室是空的。在仓库里点一样东西，就能把它藏进来。</div>';
    const b = openModal(`<div class="modal-title">🗝️ 密室 <small>${engine.stashUsed()}/${cap} 格</small></div><div class="modal-text">藏在这里的东西不会被偷、被抢、被丧尸毁掉——但也不会被拿来吃、拿来用。</div>${rows}<div class="shop-btns"><button class="btn" id="st-close">关闭</button></div>`, 'sheet');
    b.onclick = e => {
      if (e.target.id === 'st-close') return closeModal();
      const t = e.target.closest('[data-out]'); if (!t) return; A.play('click');
      engine.stashMove(t.dataset.out, +t.dataset.n, false); render(); openStash();
    };
  }
  function openBroken() {
    const s = engine.s; const br = s.broken || {};
    const rows = Object.keys(br).map(k => `<div class="st-row"><span>${ITEMS[k].icon} ${esc(ITEMS[k].name)} ×${br[k]}</span><button class="btn btn-sm btn-sys" data-fix="${k}" ${engine.count('parts') < 2 ? 'disabled' : ''}>修好（零件×2）</button><button class="btn btn-sm" data-scrap="${k}">拆成零件</button></div>`).join('') || '<div class="modal-text">没有坏掉的东西。</div>';
    const b = openModal(`<div class="modal-title">🔧 坏掉的装备</div><div class="modal-text">零件 ${engine.count('parts')} 盒。修好的东西耐久 50%。</div>${rows}<div class="shop-btns"><button class="btn" id="br-close">关闭</button></div>`, 'sheet');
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
  function costHTML(cost) { return Object.keys(cost).map(k => `<span class="cc ${engine.count(k) >= cost[k] ? '' : 'miss'}" data-ci="${k}" title="去哪找">${ITEMS[k].icon}${esc(ITEMS[k].name)}×${cost[k]}</span>`).join(''); }
  function facCard(k) {
    const s = engine.s; const F = D.BUILDS[k]; const done = !!(s.builds && s.builds[k]); const why = done ? null : engine.facWhy(k);
    const fd = D.FAC_DUR && D.FAC_DUR[k] && done ? Math.round((s.fdur && s.fdur[k] != null ? s.fdur[k] : 100)) : null;
    const catName = (D.FAC_CATS.find(c => c[0] === F.cat) || [, ''])[1];
    const pj = !done && engine.projOf ? engine.projOf(k) : null;
    const aw = done || !engine.assignWhy ? 'x' : engine.assignWhy(k);
    const sk = F.skill && !done ? `<span class="fac-cat sk ${engine.crewWhy(k) ? 'miss' : ''}" title="要有懂行的人才盖得了">${F.skill.map(x => D.SKILL_ICONS[x] + esc(D.SKILL_NAMES[x])).join(' / ')}</span>` : '';
    let foot = '';
    if (pj) { const ws = engine.projWorkers(k); foot = `<div class="fac-proj">🚧 施工中 ${pj.done}/${pj.need} 人·天 · ${ws.length ? '👷 ' + esc(ws.map(m => m.name).join('、')) : '没人干，停工中'}<div class="hub-bar"><i style="width:${Math.min(100, Math.round(pj.done / pj.need * 100))}%"></i></div></div>`; }
    else if (!done) foot = `<div class="fac-cost">${costHTML(F.cost)}</div>`;
    let act;
    const dw = done && engine.dismWhy && !F.only && engine.s.phase === 'survival' ? `<button class="btn btn-sm" data-dism="${k}" ${engine.dismWhy(k) ? 'disabled' : ''} title="拆掉，返还一部分材料">🔨 拆</button>` : '';
    if (done) act = (fd != null ? `<span class="dur big ${durCls(fd)}"><i style="width:${Math.max(3, fd)}%"></i></span><small>${fd}%</small>${fd < 100 ? `<button class="btn btn-sm" data-frepair="${k}" ${engine.repairWhy() ? 'disabled' : ''}>修</button>` : ''}` : '<span class="fac-ok">✓ 已建</span>') + dw;
    else if (pj) act = `<button class="btn btn-sm btn-sys" data-passign="${k}" ${aw ? 'disabled' : ''}>👷 加人</button><button class="btn btn-sm" data-build="${k}" ${why ? 'disabled' : ''} title="${esc(why || '')}">${why ? esc(why) : `亲自完工 ◆${F.ap || 1}`}</button>`;
    else if (!why) act = `<button class="btn btn-sm btn-sys" data-build="${k}">建造 ◆${F.ap || 1}</button>${aw ? '' : `<button class="btn btn-sm" data-passign="${k}">👷 派人建</button>`}`;
    else if (!aw) act = `<button class="btn btn-sm btn-sys" data-passign="${k}">👷 派人建</button><small>${esc(why)}</small>`;
    else act = `<button class="btn btn-sm" disabled>${esc(why)}</button>`;
    return `<div class="fac ${done ? 'built' : pj ? 'proj' : (why && aw) ? 'lock' : 'can'}" data-fk="${k}"><div class="fac-ic">${GX.icon('build', k) || F.icon}</div><div class="fac-main"><div class="fac-nm">${esc(F.name)}<span class="fac-cat">${catName}</span>${(F.ap || 1) > 1 ? '<span class="fac-cat">一整天</span>' : ''}${F.lv ? `<span class="fac-cat">${D.BASE_LEVELS[F.lv - 1][1]}</span>` : ''}${sk}</div><div class="fac-ds">${esc(F.desc)}</div>${foot}</div>
      <div class="fac-act">${act}</div></div>`;
  }
  // 势力列表
  function openFactions() {
    const s = engine.s; if (!s || s.phase !== 'survival') return;
    const ids = engine.facKnown();
    const rows = ids.map(id => { const F = D.FACTIONS[id], f = engine.fac(id); const RL = engine.repLabel(f.rep); const dead = f.dead;
      return `<div class="fx-row ${dead ? 'dead' : ''}" data-fx="${id}"><div class="fx-ic">${PORT.faction && PORT.faction(id) ? FACE(PORT.faction(id), F.icon, 'face-s') : F.icon}</div><div class="fx-main"><b>${esc(F.name)}</b>${dead ? '<span class="fac-cat">已覆灭</span>' : `<span class="fx-rep" style="color:${RL.color}">${esc(RL.name)} ${f.rep}</span>`}${f.q && !dead ? '<span class="fac-cat q">📜 委托</span>' : ''}<small>${esc(F.desc)}${F.leader ? ` · 首领 ${esc(F.leader)}` : ''}</small>${dead ? '' : `<div class="fx-bars"><span>关系</span><div class="fx-bar"><i style="left:50%;width:${Math.abs(f.rep) / 2}%;${f.rep < 0 ? `transform:translateX(-100%);` : ''}background:${RL.color}"></i></div><span>实力 ${Math.round(f.power)}</span></div>`}</div></div>`; }).join('') || '<div class="modal-text">还没有接触到任何势力。过几天，城里的人会慢慢冒出来。</div>';
    const b = openModal(`<div class="modal-title">🤝 城里的势力</div><div class="modal-text">九股势力同时存在，互相争地盘。关系到「友好」可以接更好的委托，到「同盟」交易多给一半；太差了他们会半夜来偷。点一股势力和他们打交道。</div><div class="fx-list">${rows}</div><div class="shop-btns"><button class="btn" id="fx-close">关闭</button></div>`, 'wide');
    b.querySelectorAll('[data-fx]').forEach(r => r.addEventListener('click', async () => { if (r.classList.contains('dead')) return; A.play('click'); closeModal(); await engine.factionMenu(r.dataset.fx); render(); openFactions(); }));
    $('fx-close').onclick = closeModal;
  }
  // 避难所等级 & 系统空间
  function shelterHub() {
    const s = engine.s; const lv = engine.shLv(); const C = engine.shCaps(); const R = D.SH_ROUTES[s.shelter.id] || {}; const EN = D.EFF_NAMES;
    const effT = e => Object.keys(e).map(k => `${EN[k]} +${e[k]}`).join('，');
    let h = `<div class="hub-tip">系统可以帮你把避难所一级一级扩建上去。每一级提高设施位、防御上限、仓库、床位和建材堆放区，还多一个系统空间位。${esc(D.SHELTERS[s.shelter.id].name)}的方向：${esc(R.dir || '')}。</div>`;
    h += `<div class="sh-lvs">${[1, 2, 3, 4, 5, 6].map(l => { const x = R[l]; const cur = l === lv; const done = l <= lv;
      const nm = l === 1 ? '起点' : Array.isArray(x) ? (done && s.shPick ? x[s.shPick[l] || 0].name : x.map(o => o.name).join(' / ')) : x ? x.name : '';
      const ef = l === 1 ? '' : Array.isArray(x) ? (done ? effT(x[(s.shPick && s.shPick[l]) || 0].eff) : '二选一') : x ? effT(x.eff) : '';
      const cp = D.SH_CAPS[l];
      return `<div class="sh-lv ${done ? 'done' : ''} ${cur ? 'cur' : ''}"><b>Level ${l}</b><span>${esc(nm)}</span><small>${esc(ef)}</small><small>设施位 ${cp.slots} · 防御上限 +${cp.fort} · 仓库 +${cp.cap} · 床位 +${cp.beds}</small></div>`; }).join('')}</div>`;
    if (s.shBuild) h += `<div class="hub-sec">🏗️ 正在扩建 → Level ${s.shBuild.to}</div><div class="hub-bar"><i style="width:${Math.round(s.shBuild.done / s.shBuild.need * 100)}%"></i></div><div class="hub-tip">进度 ${Math.round(s.shBuild.done * 10) / 10}/${s.shBuild.need} 天。派队员「协助扩建」能更快。施工期间防御下降两成。</div>`;
    else if (lv < 6) {
      const N = D.SH_COST[lv + 1]; const why = engine.shUpWhy();
      h += `<div class="hub-sec">⬆️ 扩建到 Level ${lv + 1}</div><div class="hub-tip">消耗：${costHTML(N.mat)} <span class="cc ${engine.coreCount(N.core[0]) >= N.core[1] ? '' : 'miss'}">${D.CORE_TIERS[N.core[0]].icon}${esc(D.CORE_TIERS[N.core[0]].name)}×${N.core[1]}</span> <span class="cc ${s.points >= N.pts ? '' : 'miss'}">✨积分×${N.pts}</span><br>施工 ${N.days} 天${N.pre ? ` · 条件：${esc(D.SH_PRE[N.pre])}` : ''}${lv >= 2 ? ` · 维护：每天 ${Math.floor(lv / 2)} 堆废料` : ''}</div>
        <div class="hub-btns"><button class="btn btn-sys" data-shup="1" ${why ? 'disabled' : ''}>${why ? esc(why) : `🏗️ 申请扩建到 Level ${lv + 1}`}</button></div>`;
    }
    h += `<div class="hub-sec">✨ 系统空间<small>${engine.spaceUsed()}/${engine.spaceSlots()} 个空间位 · 只有你进得去</small></div><div class="sp-grid">${Object.keys(D.SPACES).map(k => { const X = D.SPACES[k]; const l = engine.spaceLv(k); const why = engine.spaceWhy(k); const N = D.SPACE_COST[l + 1];
      return `<div class="sp ${l ? 'on' : ''}"><div class="sp-h">${X.icon} <b>${esc(X.name)}</b>${l ? `<span class="fac-cat">Lv${l}</span>` : ''}</div><div class="sp-d">${esc(X.desc[Math.max(0, l - 1)])}</div>${l < 3 ? `<button class="btn btn-sm ${why ? '' : 'btn-sys'}" data-space="${k}" ${why ? 'disabled' : ''}>${why ? esc(why) : `${l ? '升级' : '开辟'}：${N.pts} 积分 + ${N.core[1]}${D.CORE_TIERS[N.core[0]].icon}`}</button>` : '<span class="fac-ok">✓ 满级</span>'}</div>`; }).join('')}</div>`;
    return h;
  }
  // 分工页
  function workHub() {
    const s = engine.s; const team = s.team;
    let h = '<div class="hub-tip">队员的活在天黑前结算，不占你的行动点。疲劳到 60 干活变慢，到 90 会累垮躺一天——记得轮休。有些设施要懂行的人才盖得了。</div>';
    if (!team.length) return h + '<div class="hub-note">还没有队员。救下幸存者、拉拢亲友之后，就能给他们派活了。</div>';
    const busy = team.filter(m => m.work || m.away).length;
    const ovWhy = s.today && s.today.oversee ? '今天已经在督工了' : !team.some(m => m.work && m.work !== 'trip' && !m.away) ? '先给人派活' : s.ap < 1 ? '没有行动点了' : s.stamina < 15 ? '体力不足' : null;
    h += `<div class="hub-btns"><button class="btn btn-sm ${ovWhy ? '' : 'btn-sys'}" data-hact="oversee" ${ovWhy ? 'disabled' : ''}>📋 督工 ◆1${ovWhy ? ' · ' + esc(ovWhy) : '：今天所有人效率 ×1.5'}</button></div>`;
    h += `<div class="hub-sec">👷 队员分工<small>${busy}/${team.length} 人有活</small></div>`;
    h += team.map(m => {
      const t = engine.tired(m); const tc = t >= 90 ? 'bad' : t >= 60 ? 'warn' : '';
      const st = `${m.skill ? D.SKILL_ICONS[m.skill] + esc(D.SKILL_NAMES[m.skill]) + ' · ' : ''}战斗 ${m.combat || 0} · 健康 ${Math.max(0, Math.round(m.hp))}/${m.hpMax}${m.infected ? ' · 🩸感染' : ''}${m.iso ? ' · 🚪隔离中' : ''}${m.ill && D.ILLS ? ` · ${D.ILLS[m.ill.k].icon}${D.ILLS[m.ill.k].name}` : ''}`;
      return `<div class="wk-row ${m.away ? 'away' : ''}"><div class="wk-ic">${m.icon}</div><div class="wk-main"><b>${esc(m.name)}</b><small>${st}</small><div class="wk-tired ${tc}"><span>疲劳 ${t}</span><i style="width:${Math.max(2, t)}%"></i></div>${(m.stress || 0) >= 1 ? `<div class="wk-tired stress ${(m.stress || 0) >= 85 ? 'bad' : (m.stress || 0) >= 60 ? 'warn' : ''}"><span>压力 ${Math.round(m.stress || 0)}</span><i style="width:${Math.max(2, m.stress || 0)}%"></i></div>` : ''}</div><button class="btn btn-sm wk-job ${m.work ? 'on' : ''}" data-wjob="${m.uid}" ${m.away || m.iso ? 'disabled' : ''}>${esc(engine.jobLabel(m))}</button></div>`;
    }).join('');
    const pk = Object.keys(s.projects || {});
    h += `<div class="hub-sec">🚧 在建工程<small>${pk.length ? '' : '在「🏗️ 设施」里点「派人建」开工'}</small></div>`;
    h += pk.map(k => {
      const F = D.BUILDS[k], p = s.projects[k], ws = engine.projWorkers(k), ok = engine.projCrewOK(k), fw = engine.facWhy(k), aw = engine.assignWhy(k);
      return `<div class="hub-pr"><div>${F.icon} <b>${esc(F.name)}</b><small>${p.done}/${p.need} 人·天 · ${ws.length ? '👷 ' + esc(ws.map(m => m.name).join('、')) : '停工中：没人干'}${ok ? '' : ` · ⚠ 缺${esc(engine.skillNames(F.skill))}`}</small><div class="hub-bar"><i style="width:${Math.min(100, Math.round(p.done / p.need * 100))}%"></i></div></div>
        <div class="pr-acts"><button class="btn btn-sm btn-sys" data-passign="${k}" ${aw ? 'disabled' : ''}>👷 加派人手</button><button class="btn btn-sm" data-build="${k}" ${fw ? 'disabled' : ''}>${fw ? esc(fw) : `亲自完工 ◆${F.ap || 1}`}</button><button class="btn btn-sm btn-danger" data-pcancel="${k}">停工退料</button></div></div>`;
    }).join('');
    const away = {}; team.filter(m => m.away).forEach(m => { (away[m.trip] = away[m.trip] || []).push(m); });
    const ak = Object.keys(away);
    if (ak.length) h += '<div class="hub-sec">🚶 远征在外</div>' + ak.map(k => { const v = D.SCAV[k] || { icon: '🚶', name: '' }; const L = away[k]; return `<div class="hub-row"><span>${v.icon} ${esc(v.name)}<small>${esc(L.map(m => m.name).join('、'))} · 第 ${L[0].away} 天早上回来</small></span></div>`; }).join('');
    return h;
  }
  function renderBaseHub() {
    const el = $('basehub'); const s = engine.s; if (!el || !s || centerTab !== 'room') return;
    if (s.phase !== 'survival' || !engine.baseLevel) { el.innerHTML = `<div class="hub-note">🏗️ 末日之后，这里能盖下面这些设施。<br>现在先把建材囤够：木板、钢板、零件（五金建材城有卖）。点红色的材料能看到去哪找。</div><div class="fac-list">${engine.facList ? engine.facList().map(facCard).join('') : ''}</div>`; return; }
    const L = engine.baseLevel(); const slots = engine.facSlots ? engine.facSlots() : 99; const pct = Math.min(100, Math.round(L.n / slots * 100));
    const beds = engine.bedsTotal(), used = engine.bedsUsed(), hyg = Math.round(s.hyg == null ? 80 : s.hyg), nz = engine.noise(), sm = engine.smell();
    let h = `<div class="hub-head"><div class="hub-lv"><b>🏰 ${esc(L.name)}</b><small>设施 ${L.n}/${slots}${s.shBuild ? ` · 🏗️ 扩建中 → Level ${s.shBuild.to}` : L.lv < 6 ? ' · 「🏰 避难所」里申请扩建' : ' · 已经是最高级'}</small><div class="hub-bar"><i style="width:${pct}%"></i></div></div>
      <div class="hub-meters">${meter('🛏️ 床位', `${used}/${beds}`, used > beds ? 'bad' : '')}${meter('🧼 卫生', hyg, hyg < 35 ? 'bad' : hyg < 60 ? 'warn' : '')}${meter('🔊 噪音', nz, nz >= 5 ? 'bad' : nz >= 3 ? 'warn' : '')}${meter('👃 气味', sm, sm >= 5 ? 'bad' : sm >= 3 ? 'warn' : '')}</div></div>`;
    const tabs = [['shel', '🏰 避难所'], ['fac', '🏗️ 设施'], ['work', '👷 分工'], ['live', '🛏️ 住宿环境'], ['care', '🚪 隔离 · 囚室'], ['make', '🥓 加工 · 发电']];
    h += `<div class="hub-tabs">${tabs.map(([k, n]) => `<button data-htab="${k}" class="${hubTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (hubTab === 'fac') {
      h += `<div class="hub-filter">${D.FAC_CATS.map(([k, n]) => `<button data-fcat="${k}" class="${facCat === k ? 'on' : ''}">${n}</button>`).join('')}<label><input type="checkbox" id="fac-avail" ${facAvail ? 'checked' : ''}> 只看能建的</label></div>`;
      const rank = k => (s.builds[k] ? 1 : engine.facWhy(k) ? 2 : 0);
      const ids = engine.facList(facCat).filter(k => !facAvail || !engine.facWhy(k)).sort((a, b) => rank(a) - rank(b));
      h += `<div class="fac-list">${ids.map(facCard).join('') || '<div class="hub-note">现在没有能建的。缺的建材去搜刮，或者在集市换。</div>'}</div>`;
      const ups = Object.keys(s.shelter.upgrades || {});
      if (ups.length && (facCat === 'all' || facCat === 'def') && !facAvail) h += `<div class="hub-sec">🔨 房屋改造<small>拆掉能回收一点材料</small></div>` + ups.map(k => { const U = D.UPGRADES[k]; const w = engine.dismWhy(k, true); return `<div class="hub-row"><span>${U.icon} ${esc(U.name)}<small>${esc(U.desc)} · 拆了回收 ${esc(engine.goodsText(engine.upReturn(k)))}</small></span><button class="btn btn-sm" data-dismu="${k}" ${w ? 'disabled' : ''}>${w ? esc(w) : '🔨 拆'}</button></div>`; }).join('');
    } else if (hubTab === 'work') {
      h += workHub();
    } else if (hubTab === 'shel') {
      h += shelterHub();
    } else if (hubTab === 'live') {
      const tip = (t) => `<div class="hub-tip">${t}</div>`;
      h += `<div class="hub-sec">🛏️ 床位 ${used}/${beds}</div>` + tip(used > beds ? `${used - beds} 个人在打地铺：每天士气下降，卫生也降得更快。` : '大家都有地方睡。人多了记得加床。')
        + `<div class="fac-list">${['bunks', 'tents', 'dorm', 'breakwall', 'cabin'].filter(k => D.BUILDS[k] && engine.facAllowed(k)).map(facCard).join('')}</div>`
        + `<div class="hub-sec">🧼 卫生 ${hyg}</div>` + tip('每天都会下降，人越多降得越快。低于 35 容易生病。洗澡（卫生间）、淋浴间、旱厕能管住它。')
        + `<div class="fac-list">${['shower', 'latrine'].map(facCard).join('')}</div>`
        + `<div class="hub-sec">🔊 噪音 ${nz} · 👃 气味 ${sm}</div>` + tip('噪音 ≥ 3 时，夜里会引来更多丧尸（发电机、人多、信号灯都会吵）。气味 ≥ 4 容易招老鼠（人多、熏肉、卫生差都会臭）。')
        + `<div class="fac-list">${['soundproof', 'garbagepit', 'camo'].map(facCard).join('')}</div>`;
    } else if (hubTab === 'care') {
      const isoCap = engine.isoCap(), iso = engine.isoList();
      const sick = s.team.filter(m => m.infected && !m.iso);
      h += `<div class="hub-sec">🚪 隔离室 ${isoCap ? `${iso.length}/${isoCap}` : '（未建）'}</div>`;
      if (!isoCap) h += `<div class="fac-list">${facCard('isolation')}</div>`;
      else {
        h += iso.map(m => `<div class="hub-row"><span>${m.icon} ${esc(m.name)}<small>隔离第 ${s.sDay - (m.isoStart || s.sDay) + 1} 天 · ${m.infected ? '🩸 还在感染' : '已经没事了'}</small></span><button class="btn btn-sm" data-uniso="${m.uid}">放出来</button></div>`).join('');
        h += sick.map(m => `<div class="hub-row bad"><span>${m.icon} ${esc(m.name)}<small>🩸 感染中，没有隔离：夜里可能尸变</small></span><button class="btn btn-sm btn-danger" data-iso="${m.uid}" ${iso.length >= isoCap ? 'disabled' : ''}>送进隔离室</button></div>`).join('');
        if (!iso.length && !sick.length) h += '<div class="hub-tip">现在没有人感染。被咬伤的队员会出现在这里。</div>';
      }
      const pc = engine.prisonCap(), prs = s.prisoners || [];
      h += `<div class="hub-sec">⛓️ 囚室 ${pc ? `${prs.length}/${pc}` : '（未建）'}</div>`;
      if (!pc) h += `<div class="fac-list">${facCard('prison')}</div>`;
      else {
        h += prs.map(pr => `<div class="hub-pr"><div>${pr.icon || '🧍'} <b>${esc(pr.name)}</b><small>关了 ${s.sDay - pr.day} 天 · 每天吃 1 份粮</small></div><div class="pr-acts">${engine.prisonOpts(pr).map(o => `<button class="btn btn-sm ${o.danger ? 'btn-danger' : ''}" data-pr="${pr.pid}:${o.id}" ${o.disabled ? 'disabled' : ''} title="${esc(o.desc)}">${esc(o.label)}</button>`).join('')}</div></div>`).join('')
          || '<div class="hub-tip">囚室空着。打赢收保护费的人、抓到小偷或内鬼（在队员档案里），都能关进来。</div>';
      }
    } else {
      const fresh = engine.freshTotal(); const first = (s.fresh || []).slice().sort((a, b) => a[1] - b[1])[0];
      h += `<div class="hub-sec">🥬 新鲜食物 ${fresh} 份${first ? `<small>最早一批第 ${first[1]} 天前要吃掉</small>` : ''}</div><div class="hub-tip">菜地、温室、鱼池、养殖产出的都是新鲜食物，几天就会坏。熏成腊肉、腌成咸菜就不会坏；冰窖能让它们多放几天${s.builds.icecellar ? `（冰 ${s.ice || 0} 块）` : ''}。</div>`;
      h += `<div class="hub-btns">${s.builds.smokehouse ? `<button class="btn btn-sm btn-sys" data-proc="smoke" ${s.today.proc_smoke || fresh < 5 ? 'disabled' : ''}>🥓 熏腊肉（5 份 → 1 串）${s.today.proc_smoke ? '·今天做过了' : ''}</button>` : ''}${s.builds.pickle ? `<button class="btn btn-sm btn-sys" data-proc="pickle" ${s.today.proc_pickle || fresh < 4 ? 'disabled' : ''}>🫙 腌咸菜（4 份 → 1 坛）${s.today.proc_pickle ? '·今天做过了' : ''}</button>` : ''}</div>`;
      h += `<div class="fac-list">${['smokehouse', 'pickle', 'icecellar', 'mushroom', 'rabbit', 'fishpond', 'beehive', 'barn', 'nets'].filter(k => D.BUILDS[k] && engine.facAllowed(k) && !s.builds[k]).map(facCard).join('')}</div>`;
      const fp = (s.today && s.today.facPower) || 0;
      h += `<div class="hub-sec">⚡ 发电</div><div class="hub-tip">今天设施发电 ${fp} 天${s.bikePower ? ` · 蹬车存了 ${s.bikePower} 天` : ''}。发电机耐久 ${engine.count('generator') ? Math.round(engine.durArr('generator')[0]) + '%' : '—'}，太阳能板 ${engine.count('solar') ? engine.durArr('solar').map(d => Math.round(d) + '%').join('/') : '—'}。</div>`;
      h += `<div class="hub-btns">${s.builds.bikegen ? `<button class="btn btn-sm btn-sys" data-pedal="1" ${s.today.pedal || s.stamina < 20 ? 'disabled' : ''}>🚲 蹬车发电（体力 -20）${s.today.pedal ? '·今天蹬过了' : ''}</button>` : ''}${s.builds.workshop ? `<button class="btn btn-sm" data-hact="craft">🛠️ 去工坊（◆1）</button>` : ''}</div>`;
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
    else if (d.pcancel) { const i = await showChoice({ title: '停工退料', icon: '🚧', text: '材料会退回仓库，已经干的活就白干了。', options: [{ label: '停工' }, { label: '算了' }] }); if (i === 0) engine.cancelProject(d.pcancel); }
    else if (d.wjob) await engine.pickJob(+d.wjob);
    else if (d.build) { const F = D.BUILDS[d.build]; const n0 = engine.buildCount(); await engine.buildFac(d.build); if (engine.buildCount() > n0) toast(`${F.icon} ${F.name}建好了`); }
    else if (d.frepair) engine.repair(d.frepair);
    else if (d.iso) engine.isolate(+d.iso);
    else if (d.uniso) engine.release(+d.uniso);
    else if (d.pr) { const [pid, act] = d.pr.split(':'); if (act === 'kill') { const i = await showChoice({ title: '处决', text: '真的要这样做吗？', options: [{ label: '动手' }, { label: '算了' }] }); if (i !== 0) return; } await engine.prisonerAct(+pid, act); }
    else if (d.proc) await engine.processFood(d.proc);
    else if (d.pedal) await engine.pedal();
    else if (d.hact) { if (d.hact !== 'oversee' || s.ap <= 1) { if (isMobile()) switchTab('story'); else setCenterTab('story'); } engine.act(d.hact).then(render); }
    render();
  });

  function renderShelter() {
    const s = engine.s; const sh = s.shelter; const S = SHELTERS[sh.id];
    const ups = Object.keys(sh.upgrades).map(k => `<span class="chip">${UPGRADES[k].icon}${UPGRADES[k].name.replace(/^(安装|加装|Install (an? )?|Add )/, '')}</span>`); // i18n-ok：中英两种前缀都去掉
    if (sh.fort) ups.push(`<span class="chip">🪵加固 +${sh.fort}</span>`);
    if (engine.count('wire')) ups.push(`<span class="chip">➰铁丝网 ×${Math.min(5, engine.count('wire'))}</span>`);
    if (s.farm) ups.push(`<span class="chip">🌱菜地 ${s.farm} 级</span>`);
    const wear = Math.min(sh.wear, engine.structTotal());
    const def = engine.defense();
    const lv = def >= 140 ? 5 : def >= 100 ? 4 : def >= 70 ? 3 : def >= 40 ? 2 : 1;
    const chipsH = ups.map(chipPic).join('');
    $('shelter').innerHTML = `<div class="shelter-card">${GX.banner('shelter-' + sh.id, 'card')}<div class="sh-name">${GX.pic('shelter-' + sh.id) ? '' : S.icon + ' '}${esc(S.name)} <span style="color:var(--amber)">${'★'.repeat(lv)}${'☆'.repeat(5 - lv)}</span></div><div>防御 <span class="sh-def">${def}</span>${wear ? ` <span style="color:#e07a7a">（破损 -${wear}）</span>` : ''} · 仓库 ${engine.cap()} 格</div><div class="chips">${chipsH || '<span class="chip">尚未改造</span>'}</div></div>`;
  }

  function hpbar(hp, max) { const r = Math.max(0, hp) / max; return `<div class="hpbar"><div class="${r < 0.35 ? 'low' : r < 0.65 ? 'mid' : ''}" style="width:${Math.max(0, Math.min(100, r * 100))}%"></div></div>`; }
  function renderTeam() {
    const s = engine.s;
    const sk = s.skills;
    const skills = [sk.fitness && `体能${sk.fitness}`, sk.firstaid && `急救${sk.firstaid}`, sk.combat && `格斗${sk.combat}`, sk.driving && `驾驶${sk.driving}`].filter(Boolean).join(' · ');
    const ab = s.ability ? D.ABILITIES[s.ability.id] : null;
    let html = `<div class="member click" data-uid="0"><div class="m-icon">${FACE('player', '🧑', 'face-s')}</div><div class="m-main"><div>${esc(s.name)}（你）${s.pInfected ? ' 🩸感染' : ''}${ab ? ` <span class="m-ab" style="color:${ab.color}">${ab.icon}${ab.name} Lv${s.ability.lv}</span>` : ''}</div><div class="m-sub">${skills || (engine.jobCard() ? engine.jobCard().name : '普通打工人')} · 战力 ${engine.playerBase()}</div>${hpbar(s.hp, s.hpMax)}</div></div>`;
    html += s.team.map(m => {
      const N = m.knownAs ? D.NATURES[m.knownAs] : null;
      const lc = m.loyal >= 70 ? 'hi' : m.loyal >= 40 ? 'mid' : 'lo';
      return `<div class="member click" data-uid="${m.uid}"><div class="m-icon">${FACE(m, m.icon, 'face-s')}</div><div class="m-main"><div>${esc(m.name)}${m.infected ? ' 🩸感染' : ''} <span class="m-nat" title="${N ? esc(N.name + '：' + N.desc) : '性格未知'}" style="${N ? `color:${N.color}` : ''}">${N ? N.icon + N.name : '？'}</span> <span style="color:var(--dim);font-size:12px">${Math.max(0, m.hp)}/${m.hpMax}</span></div><div class="m-sub">战斗 ${m.combat}${m.skill ? ' · ' + esc(SKILLS[m.skill]) : ''}${m.quest === 'done' ? ' · 💞' : ''}${m.ill && D.ILLS ? ` · ${D.ILLS[m.ill.k].icon}${esc(D.ILLS[m.ill.k].name)}` : ''}</div>${s.phase === 'survival' && engine.jobLabel ? `<div class="m-job">${esc(engine.jobLabel(m))}${engine.tired(m) >= 60 ? ` · 😩疲劳 ${engine.tired(m)}` : ''}</div>` : ''}${hpbar(m.hp, m.hpMax)}<div class="m-loyal ${lc}" title="忠诚 ${m.loyal}"><i style="width:${m.loyal}%"></i></div></div></div>`;
    }).join('');
    if (s.phase === 'prep') {
      html += Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker && !(s.flags.noFamily && (k === 'mom' || k === 'dad'))).map(k => `<div class="member pending click" data-npc="${k}"><div class="m-icon">${FACE(k, NPCS[k].icon, 'face-s')}</div><div class="m-main"><div>${NPCS[k].name}</div><div class="m-sub">已相信你 · 末日前夜会来汇合</div></div></div>`).join('');
    }
    $('team').innerHTML = html;
    $('team-count').textContent = `${1 + s.team.length} 人`;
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
    if (s.fragments) chips.push(`<span class="chip sys">🧩权限碎片 ${s.fragments}/3</span>`);
    if (s.ability) { const X = D.ABILITIES[s.ability.id]; chips.push(`<span class="chip sys" style="border-color:${X.color}">${X.icon}${X.name} Lv${s.ability.lv}</span>`); }
    if (engine.coreAny ? engine.coreAny() : s.cores) chips.push(`<span class="chip sys">💎晶核 ${engine.coreText ? engine.coreText() : s.cores}</span>`);
    if (s.phase === 'survival') {
      const nb = engine.buildCount ? engine.buildCount() : 0;
      if (nb) chips.push(`<span class="chip" title="${esc(Object.keys(s.builds).filter(k => s.builds[k]).map(k => D.BUILDS[k].name).join('、'))}">🏗️建筑 ${nb}</span>`);
      const al = engine.allyList ? engine.allyList() : [];
      if (al.length) chips.push(`<span class="chip" title="${esc(al.map(a => a.name).join('、'))}">🤝盟友 ${al.length}</span>`);
      if (s.flags.cureLab) chips.push(`<span class="chip sys">🧪疫苗 ${s.cure || 0}%</span>`);
      if (s.flags.boatFound) chips.push(`<span class="chip">⛵渔船 ${s.flags.boatReady ? '可出海' : (s.boatRepair || 0) + '/3'}</span>`);
      if (s.karma) chips.push(`<span class="chip" title="善恶值会影响结局">${s.karma > 0 ? '☯️' : '🩸'}${engine.karmaName()} ${s.karma > 0 ? '+' : ''}${s.karma}</span>`);
    }
    if (s.appraiseCards) chips.push(`<span class="chip sys">🔍鉴定卡 ×${s.appraiseCards}</span>`);
    const dis = engine.disaster(); if (dis) chips.push(`<span class="chip warn">${D.DISASTERS[dis].icon}${D.DISASTERS[dis].name}</span>`);
    if (s.flags.protector) chips.push('<span class="chip">🔥火系觉醒者护卫</span>');
    if (s.truck) chips.push('<span class="chip">🚛货车</span>');
    if (s.hasCar && s.carName) chips.push(`<span class="chip">🚗${esc(s.carName)}</span>`);
    else if (s.ebike) chips.push('<span class="chip">🛵电动车</span>');
    if (s.pickup && !(engine.finance().car || {}).pickup) chips.push('<span class="chip">🛻皮卡</span>');
    if (s.phase === 'prep') { const h = engine.finance().home; chips.push(`<span class="chip">${h.type === 'rent' ? '🔑租房' : h.type === 'estate' ? '🏞️祖宅' : '🏠' + (h.type === 'mortgage' ? '有房贷' : '自有住房')}${s.flags.soldHouse ? '（已卖）' : s.flags.mortgaged ? '（已抵押）' : ''}</span>`); }
    if (s.flags.cat) chips.push('<span class="chip">🐱囤囤</span>');
    if (s.flags.dog) chips.push('<span class="chip">🐕末末</span>');
    $('perks').innerHTML = `<div class="chips">${chips.map(chipPic).join('') || '<span class="chip">暂无（去系统商城看看）</span>'}</div>`;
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
    if (!f) { f = document.createElement('div'); f.id = 'room-full'; f.innerHTML = '<button class="btn rf-close">✕ 关闭</button><div class="rf-box" id="room-full-box"></div>'; document.body.appendChild(f);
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
    const KIND = { win: '通关', exit: '离开', lose: '死亡' };
    const cards = ids.map(k => {
      const E = D.ENDINGS[k]; const r = g[k];
      return `<div class="gal-card ${r ? 'got' : ''} k-${E.kind}">${r && GX.pic('end-' + k) ? `<div class="gal-pic" style="background-image:url(${GX.pic('end-' + k)})"></div>` : `<div class="gal-ic">${r ? E.icon : '❔'}</div>`}<div class="gal-main"><div class="gal-nm">${r ? esc(E.name) : '？？？'}<span class="gal-kind">${KIND[E.kind] || ''}</span>${r ? `<span class="gal-best g-${r.best}">${r.best}</span>` : ''}</div><div class="gal-hint">${esc(E.hint || '')}${r && r.n > 1 ? ` · 达成 ${r.n} 次` : ''}</div></div></div>`;
    }).join('');
    const b = openModal(`<div class="modal-title">📖 结局图鉴 <small>${got}/${ids.length}</small></div><div class="modal-text">每一局的结局都会记在这里（只存在这台设备的浏览器里）。</div><div class="gal-grid">${cards}</div><div class="shop-btns"><button class="btn" id="gal-close">${back ? '返回' : '关闭'}</button></div>`, 'wide');
    b.querySelector('#gal-close').onclick = () => { closeModal(); if (back) back(); };
  }

  // ---------------- 标题 / 菜单 ----------------
  const HELP = `【开局】\n新游戏先「命运抽签」：职业、家境、天赋各一张卡，N/R/SR/SSR 四种稀有度，有 3 次重抽机会。\n\n【目标】\n五天后丧尸爆发。准备期利用信息差搞钱、囤货、改造安全屋、拉拢亲友；生存期要活过 100 天。\n\n【准备期】\n· 每天 08:00–20:00 共 12 小时，每个行动花费时间\n· 仓库容量、搬运量、金钱都有限，越接近末日物价越高\n· 每天有系统任务，完成得积分，去「系统商城」换能力\n· 告诉亲友真相：信了就是队友，不信就当你是神经病\n\n【生存期】\n· 每晚按人数消耗食物和饮水，并消耗电力\n· 每天 2 个行动点：搜刮、加固、治疗、休整……\n· 夜晚丧尸袭击：防御 ≥ 丧尸强度就能守住，每 7 天一次尸潮\n· 防御 = 据点 + 改造加固 + 铁丝网 + 人员与武器 + 照明\n· 夜袭是塔防战：丧尸从街上涌来，队友自动开火；你可以点丧尸精准射击、扔燃烧瓶（消耗烟酒）、紧急加固（消耗木板）、强光致盲（手电）。也可以选自动结算\n· 「我的房间」能看到你的安全屋：货架一格格填满，加固、设备、队友都会出现在房间里\n\n【钱从哪来】\n职业决定存款、信用卡额度、银行肯借多少、开什么车；家境决定你是租房、背着房贷，还是有房可卖可抵押。上班族有上司、能辞职；包工头、骑手、网文作者、富二代各有各的搞钱方式。\n\n【人心】\n队友有自己的档案、心愿和忠诚度。性格默认看不见——可能是可靠的人，也可能是小偷、胆小鬼、圣母，甚至黑虎帮的内鬼。谈心、观察、开会、系统的鉴定卡都能帮你看穿。\n\n【雷达 & 房间】\n「雷达」标签：点光点就能出发去商店、搜刮点、救人、抢空投。\n「我的房间」：床、厨房、浴缸、沙发、书桌、窗户、大门、储物区、设备和人都能点。\n\n【天灾 & 异能】\n末日里会有酸雨、极寒、酷暑。击杀巨尸、变异体能挖到晶核，在系统商城里吸收后觉醒异能。\n\n【四幕 · 100 天】\n第一幕「崩塌」1–25 天：断电、停水、第一波尸潮。\n第二幕「秩序」26–50 天：黑市集市开张，黑虎帮收保护费，第 30 天有第一批撤离（可以选择提前离开）。队员 ≥ 4 人每天多 1 个行动点。\n第三幕「寒冬」51–75 天：大雪、极寒，木炭和睡袋是命。\n第四幕「进化」76–100 天：丧尸进化，尸王现身，第 100 天最后一班撤离，尸王在最后一夜总攻。\n\n【据点 · 长线玩法】\n· 据点建设：瞭望塔、温室、医务室、工坊、蓄水池、活动室、地窖、广播塔、陷阱带、混凝土墙\n· 工坊制作：把木板、钢板、柴油做成弩箭、拒马、陷阱、木炭、子弹\n· 黑市集市：以物易物，偶尔有海图、军营位置、原始毒株这样的稀罕货\n· 盟友：邻楼小队、商队、渔民、农场、教堂、安全区……可以请他们送物资、派人守夜\n· 疫苗：去过生物研究所后可以研究，需要「原始毒株」\n· 渔船：江边码头能找到一条船，修好、备齐海图和柴油就能出海\n· 善恶值：你的选择会被记住\n\n【据点页（中间的「🏰 据点」标签，手机底部也有）】\n· 40 多种设施，分防御、生产、生活、医疗、屋顶和每种据点的专属改造；盖得越多，据点从「藏身处」升到「城寨」，解锁更高级的设施\n· 床位：人比床多就得打地铺，掉士气\n· 卫生、噪音、气味：太脏会生病，太吵会引来尸群，太臭会招老鼠\n· 隔离室：被咬的人关进去观察，不关的话夜里可能尸变\n· 囚室：关押小偷、内鬼、黑虎帮，审问、赎金、感化或者处决\n· 加工：新鲜的菜和肉几天就坏，熏成腊肉、腌成咸菜就能久放\n\n【仓库管理】\n· 顶上能看到每样物资还能撑几天、每天进多少出多少\n· 点任意物品：看耐久、修理、设保底、锁定、藏进密室\n· 发电机、太阳能板、净水器、武器都会磨损，用「零件」修；坏了能修好或拆成零件\n· 账本记着每天的出入库，账对不上说明有人偷东西\n· 规则里能设吃饭顺序、自动发零食、配给\n\n【分工】\n· 据点页「👷 分工」：每个队员领一份活——盖房子、种地、附近拾荒、远征、加固、维修、打扫、放哨、休息\n· 设施上点「派人建」：材料先付，队员几天后盖完；你也可以 ◆1 亲自完工\n· 有些设施要懂行的人：医务室要医生，工坊要工匠或机修工，狙击位要老兵……你自己的职业也算\n· 干活会累：疲劳 60 变慢、90 累垮，要轮休；干活的人饭量也大\n· 远征一去两天，收获多，但这两晚家里少人守夜\n· 行动「督工」：花 1 个行动点，今天所有人效率 ×1.5\n\n【威胁与清剿】\n· 不是每晚都有夜袭：平静夜、零星骚扰、夜袭、每 7 天一次尸潮。今晚是哪种，任务栏上能看到\n· 雷达上的威胁点（游荡尸群、尸窝、变异巢穴、尸王前哨）可以带小队「出击清剿」；不管它们，尸群会一路走到你家门口\n· 晶核分四阶，越强的敌人掉越高阶的；异能进阶要高阶晶核\n· 废料：搜刮、拆解废墟、清剿都能拿到，点开能加工成木板、钢板、零件\n· 设施、房屋改造、用不上的东西都能拆，返还一部分材料\n\n【避难所等级 · 系统空间】\n· 据点页「🏰 避难所」：花材料、晶核和积分，让系统把避难所从 Level 1 扩建到 Level 6\n· 每升一级：设施位、防御上限、仓库、床位、建材堆放区都提高；每种避难所的扩建方向不一样，Level 3 和 Level 5 二选一\n· 每级多一个系统空间位：次元仓库、灵泉、灵田、时间小屋、训练场、观测台、避难结界、系统工坊，只能挑几个开\n· 施工期间防御下降；越大越要维护（每天消耗废料）\n· 木工坊、熔炉、水泥窑能每天自动把废料变成木板、钢板、水泥\n\n【势力】\n· 行动「势力往来」或雷达上的势力标记：九股势力同时存在，互相争斗，有的会被打垮\n· 接委托、交易、送礼、进贡求和，或者袭击他们的据点；帮一方，它的对头就会记恨你\n· 关系太差的势力会半夜来偷东西；关系够好，他们的人会成为你的盟友\n\n【羁绊 · 恋爱】\n· 行动「共度时光」：花 1 个行动点陪一个人。羁绊从 Rank 1 升到 Rank 10，每级一段小剧情，回答得好进展更快\n· 每两级解锁一个能力；一共 14 条羁绊，其中沈夜、唐糖、夜莺、白鹭、温岚、顾言可以在 Rank 8 恋爱（同时和几个人在一起会被发现）\n· 平静夜可能收到纸条邀约，赴约不花行动点\n· 你有五项社交属性：胆量、同理心、学识、口才、手艺，做什么涨什么；有的羁绊要属性够高才能往下走（点自己的头像查看）\n· 每个队员都有压力：打地铺、挨饿、太累、有人死去都会让压力上升，谈心和共度时光能缓解；压力满了会崩溃\n\n【主线 · 人类突袭】\n· 黑虎帮、铁卫军、新纪元教团、安全区各有一条主线，按天数推进；你的选择会改变势力的命运和最后一夜\n· 敌对势力会在夜里突袭：他们会找薄弱处、抢仓库、抓人。可以正面防守、设伏（要有人放哨）、谈判（看口才）或者交出物资\n· 被抓走的人：5 天内强攻救回来或者付赎金\n· 队伍最多 10 人，多出来的人先住在庇护所\n· 搜刮、清剿、拆解、远征时会捡到日记和录音，一共 20 份（点自己的头像查看）\n\n【难度 · 伤病 · 章节目标】\n· 开局可以选难度：剧情、普通、困难、噩梦。难度越高评分倍率越高\n· 丧尸每一幕都会进化：第二幕爬墙者、第三幕吐酸者、第四幕尖啸者，各有对策\n· 队员会生病受伤：流感会传染，卫生差会腹泻，寒冬没木炭会冻伤，受伤不干净会化脓，清剿打得太惨可能骨折。有对应的药就会自动用上，有医生好得更快\n· 压力大的人会吵架，你可以去调解\n· 每一幕有 3 个章节目标（任务栏里），完成有积分和晶核\n· 结局里会写出你一路上的选择；和恋人一起活到最后，可能解锁新结局「末日余生」\n\n【一键日常】\n行动栏最上面：签到、和每个人谈心、房间里的日常小事、感化囚犯，一下全做完，不花行动点。\n\n【结局】\n一共 18 种结局，标题画面的「结局图鉴」能看到解锁情况和提示。第 100 天满足多个条件时，可以自己选结局。结局会根据表现给出 S–D 评级。`;

  function showTitle() {
    closeModal();
    $('game-screen').hidden = true; $('gacha-screen').hidden = true; $('title-screen').hidden = false;
    const sv = Save.read();
    const ok = sv && sv.phase && sv.phase !== 'ending' && sv.phase !== 'intro';
    $('btn-continue').hidden = !ok;
    $('continue-info').textContent = ok ? `存档：${sv.name} · ${sv.phase === 'prep' ? `准备期第 ${sv.day} 天` : `末日第 ${sv.sDay} 天`}` : '';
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
      const name = ($('player-name').value || '').trim().slice(0, window.GAME_LANG === 'en' ? 14 : 6) || '陈默';
      openGacha(name);
    };
    if (sv && sv.phase !== 'ending' && sv.phase !== 'intro') {
      showChoice({ title: '开始新游戏？', text: '当前存档将被覆盖。', options: [{ label: '开始新游戏' }, { label: '取消' }] }).then(i => { if (i === 0) go(); });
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
    $('gacha-cards').innerHTML = O.CATS.map(cat => `<div class="gslot"><div class="gcard" id="gc-${cat.key}"><div class="gcard-inner"><div class="gcard-face gcard-back"><div class="q">?</div>${cat.name}</div></div></div>
      <button class="btn btn-sys" data-re="${cat.key}" hidden>重抽（${gacha.rerolls}）</button></div>`).join('');
    $('gacha-cards').querySelectorAll('[data-re]').forEach(b => b.addEventListener('click', () => reroll(b.dataset.re)));
    $('gacha-info').textContent = '每张卡都会影响你的末日生存之路。抽完后还有 3 次重抽机会。';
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
    $('gacha-cards').querySelectorAll('[data-re]').forEach(b => { b.hidden = !gacha.drawn; b.disabled = gacha.rerolls <= 0 || gacha.busy; b.textContent = `重抽（剩 ${gacha.rerolls}）`; });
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
    $('gacha-info').textContent = best.includes('SSR') ? '系统：……宿主的运气，好得有点离谱。' : best.includes('SR') ? '系统：不错的开局。' : '系统：平凡的人生，也能活下去。';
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
    addLineInstant('—— 读取存档 ——', 'dim');
    scrollStory(); render();
    if (engine.s.phase === 'outbreak') {
      engine.busy = true;
      engine.outbreak().finally(() => { engine.busy = false; render(); });
    }
  };
  $('btn-help').onclick = () => showChoice({ title: '玩法说明', icon: '📖', text: HELP, options: [{ label: '知道了' }] });
  $('btn-shop').onclick = () => { A.play('click'); openSysShop(); };
  $('btn-sound').onclick = () => { const on = A.toggle(); $('btn-sound').innerHTML = ic(on ? 'sound-on' : 'sound-off'); };
  $('btn-sound').innerHTML = ic(A.enabled ? 'sound-on' : 'sound-off');
  $('btn-menu').innerHTML = ic('hamburger-menu');
  $('btn-shop').innerHTML = `${ic('sparkles')} <span class="bs-lg">系统商城</span><span class="bs-sm">商城</span>`;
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
    showChoice({ title: '菜单', icon: '☰', text: '游戏会在每次行动后自动存档。', options: [{ label: '继续游戏' }, { label: '玩法说明' }, { label: `夜袭：${auto ? '自动结算' : '亲自指挥'}`, desc: '点击切换' }, { label: '🌐 ' + window.GameLang.otherLabel, desc: window.GameLang.menuDesc }, { label: '返回标题画面' }] }).then(i => {
      if (i === 1) $('btn-help').onclick();
      if (i === 2) { window.GameTD.setAuto(!auto); toast(`夜袭改为：${auto ? '亲自指挥' : '自动结算'}`); }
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
