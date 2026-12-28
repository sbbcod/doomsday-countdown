// 自动对局：用和网页同一套引擎跑很多局，检查会不会卡死、数值是否平衡。
// 用法：node doomsday/tools/sim.js [局数] [bot: plan|random|lazy]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console, Math, JSON, Promise, setTimeout };
ctx.globalThis = ctx;
if (/en/.test(process.env.JSDIR || '')) ctx.GAME_LANG = 'en';
vm.createContext(ctx);
for (const f of ['data.js', 'origins.js', 'events.js', 'people.js', 'battle.js', 'engine.js', 'social.js', 'longgame.js', 'base.js', 'work.js', 'threat.js', 'shelter.js', 'faction.js', 'bond.js', 'story.js', 'bond2.js', 'final.js', 'bond3.js', 'talk.js'].filter(f => !(process.env.NOBASE && ['base.js', 'work.js', 'threat.js', 'shelter.js', 'faction.js', 'bond.js', 'story.js', 'bond2.js', 'final.js', 'bond3.js'].indexOf(f) >= 0))) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', process.env.JSDIR || 'js', f), 'utf8'), ctx, { filename: f });
}
// 存档跨语言测试：SAVEAT=天数 SAVEOUT=文件 存下中途的存档；LOADFROM=文件 读档接着玩（会先按当前语言转换）
if (process.env.LOADFROM) {
  ctx.window = ctx;
  const dictF = path.join(__dirname, '..', 'js-en', 'i18n-dict.js');
  if (fs.existsSync(dictF)) vm.runInContext(fs.readFileSync(dictF, 'utf8'), ctx, { filename: 'i18n-dict.js' });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', process.env.JSDIR || 'js', 'lang.js'), 'utf8'), ctx, { filename: 'lang.js' });
}
const D = ctx.GameData;
if (process.env.SD) D.CONFIG.surviveDays = +process.env.SD;
const CURVE = {};
const N = +process.argv[2] || 200;
const BOT = process.argv[3] || 'plan';

// 采购愿望单：[物品, 目标数量]
const WISH = {
  outdoor: [['bolts', 4], ['generator', 1], ['purifier', 2], ['radio', 1], ['crossbow', 1], ['seeds', 3], ['diesel', 6], ['solar', 1], ['biscuit', 10], ['tablet', 6], ['flashlight', 1], ['firewood', 3], ['raincoat', 2], ['sleepbag', 3]],
  hardware: [['board', 6], ['steel', 2], ['wire', 5], ['barricade', 2], ['firetrap', 2], ['axe', 3], ['machete', 2], ['flashlight', 1]],
  pharmacy: [['antibiotic', 4], ['firstaid', 6], ['coldmed', 4]],
  market: [['can', 10], ['water', 12], ['bucket', 15], ['rice', 4], ['hotpot', 4], ['candy', 3], ['tissue', 3], ['cigarette', 2], ['battery', 3]],
  wholesale: [['rice', 8], ['bucket', 25], ['can', 10], ['water', 10], ['biscuit', 6], ['tissue', 3], ['seeds', 2]],
  online: [['biscuit', 8], ['bucket', 8], ['wire', 2]],
};

function makeIO(g) {
  return {
    battle(p) {
      const r = ctx.GameBattle.auto(p);
      if (process.env.TRACEB && (p.tide || process.env.TRACEB === 'all')) console.log(`N${p.sDay} str ${p.str} def ${p.def} wall ${p.wall} people ${Math.round(p.defenders.reduce((a, d) => a + d.power, 0))} n=${p.defenders.length} -> ${r.win ? 'WIN' : 'LOSE'} wall ${r.wallFrac.toFixed(2)}`);
      return Promise.resolve(r);
    },
    choose(o) {
      const en = o.options.map((x, i) => (x.disabled ? -1 : i)).filter(i => i >= 0);
      if (o.title === '外出搜刮') {
        const p = g.scavPower();
        let best = -1, bestD = -1;
        o.options.forEach((x, i) => { const m = /危险度 (\d+)/.exec(x.desc || ''); const st = /(\d+)%/.exec(x.desc || ''); if (m && !x.disabled) { const d = +m[1]; const v = d * (st ? +st[1] / 100 : 1); if (d <= p * 0.95 && v > bestD) { best = i; bestD = v; } } });
        if (best < 0) best = o.options.findIndex(x => /便利店/.test(x.label));
        return Promise.resolve(best);
      }
      if (/ · 二选一$/.test(o.title) || /^申请扩建/.test(o.title)) return Promise.resolve(BOT === 'random' ? Math.floor(Math.random() * o.options.length) : 0);
      if (/ · 交易$/.test(o.title)) { const ok = o.options.map((x, i) => (x.disabled || i === o.options.length - 1 ? -1 : i)).filter(i => i >= 0); return Promise.resolve(ok.length ? ok[Math.floor(Math.random() * ok.length)] : o.options.length - 1); }
      if (/^🔫 /.test(o.title)) { const ok = o.options.map((x, i) => (x.disabled ? -1 : i)).filter(i => i >= 0); return Promise.resolve(BOT === 'random' ? ok[Math.floor(Math.random() * ok.length)] : (ok.indexOf(1) >= 0 ? 1 : 0)); }
      if (/^营救/.test(o.title)) { const ok = o.options.map((x, i) => (x.disabled ? -1 : i)).filter(i => i >= 0); return Promise.resolve(BOT === 'random' ? ok[Math.floor(Math.random() * ok.length)] : (ok.indexOf(1) >= 0 ? 1 : ok[0])); }
      if (o.title === '吵起来了') return Promise.resolve(BOT === 'random' ? Math.floor(Math.random() * 3) : 0);
      if (o.title === '共度时光') { const ok = o.options.map((x, i) => (x.disabled || i === o.options.length - 1 ? -1 : i)).filter(i => i >= 0); return Promise.resolve(ok.length ? (BOT === 'random' ? ok[Math.floor(Math.random() * ok.length)] : ok[0]) : o.options.length - 1); }
      if (/ · Rank \d+$/.test(o.title) || o.title === '今晚的约定' || o.title === '修罗场' || o.title === '崩溃') { const ok = o.options.map((x, i) => (x.disabled ? -1 : i)).filter(i => i >= 0); return Promise.resolve(BOT === 'random' ? ok[Math.floor(Math.random() * ok.length)] : ok[0]); }
      if (/^清剿 · /.test(o.title)) { const i = o.options.findIndex(x => /（(稳赢|有把握)）/.test(x.desc || '')); return Promise.resolve(i >= 0 ? i : o.options.length - 1); }
      if (/^拆除 · /.test(o.title)) return Promise.resolve(BOT === 'random' ? Math.floor(Math.random() * 2) : 1);
      if (o.title === '加固防御') return Promise.resolve(!o.options[0].disabled ? 0 : !o.options[1].disabled ? 1 : 2);
      if (o.title === '据点建设' || o.title === '工坊制作' || o.title === '联络盟友') {
        if (o.title === '工坊制作' && /已做 [1-9]/.test(o.text) && Math.random() < 0.5) return Promise.resolve(o.options.length - 1);
        const ok = o.options.map((x, i) => (x.disabled || i === o.options.length - 1 ? -1 : i)).filter(i => i >= 0);
        return Promise.resolve(ok.length ? ok[Math.floor(Math.random() * ok.length)] : o.options.length - 1);
      }
      if (o.title === '黑市集市') {
        const ok = o.options.map((x, i) => (x.disabled || i === o.options.length - 1 ? -1 : i)).filter(i => i >= 0);
        return Promise.resolve(ok.length && Math.random() < 0.6 ? ok[0] : o.options.length - 1);
      }
      if (o.title === '第一批撤离' || o.title === '安全区的邀请') { const i = o.options.findIndex(x => /留下|保持联络/.test(x.label)); if (i >= 0 && !process.env.EXITS) return Promise.resolve(i); }
      if (o.title === '扬帆出海') return Promise.resolve(process.env.EXITS ? 0 : 1);
      if (BOT === 'plan') {
        const pickL = (...res) => { for (const re of res) { const i = o.options.findIndex(x => !x.disabled && re.test(x.label)); if (i >= 0) return i; } return -1; };
        const strong = g.teamPower() >= 45 + (g.s.sDay || 0) * 2;
        const PREF = {
          '业主们的「道德绑架」': () => (g.teamPower() >= 28 + g.s.sDay ? pickL(/亮出武器/) : pickL(/装穷/)),
          '黑虎帮找上门': () => (strong ? pickL(/死战/) : pickL(/金条/, /交出/)),
          '幸存者团伙': () => (g.teamPower() >= 35 + g.s.sDay * 2 ? pickL(/迎战/) : pickL(/烟酒/, /交出/)),
          '二舅要管粮': () => pickL(/轮流/),
          '被跟踪了': () => (g.scavPower() > 40 ? pickL(/埋伏/) : pickL(/擦掉/)),
          '觉醒者': () => pickL(/不需要/, /怎么才能/),
          '安全区': () => pickL(/在一起/),
          '「温暖之家」': () => pickL(/免费的午餐/),
          '晶核贩子': () => (g.foodTotal() > 60 ? pickL(/8 份食物/) : pickL(/不感兴趣/)),
          '前任': () => pickL(/一顿饭/),
          '被看见了': () => pickL(/坦白/),
          '捡回来的人': () => pickL(/检查/),
          '讨工程款': () => pickL(/软磨硬泡/),
        };
        if (PREF[o.title]) { const i = PREF[o.title](); if (i >= 0) return Promise.resolve(i); }
        if (o.title === '定量配给') return Promise.resolve(g.foodTotal() / (1 + g.s.team.length) < 4 ? 1 : 0);
      }
      if (g._contact) return Promise.resolve(0);
      if (o.title === '辞职') return Promise.resolve(0);
      if (BOT === 'random') return Promise.resolve(en[Math.floor(Math.random() * en.length)]);
      return Promise.resolve(en[0]);
    },
    shop(o) {
      if (BOT !== 'plan') {
        const cart = {}; let sp = 0, m = 0; const lim = o.online ? o.carry : Math.min(o.carry, o.free);
        for (let t = 0; t < 20; t++) { const it = o.items[Math.floor(Math.random() * o.items.length)]; const I = D.ITEMS[it.id]; if (sp + I.space <= lim && m + it.price <= o.money && (cart[it.id] || 0) < it.max) { cart[it.id] = (cart[it.id] || 0) + 1; sp += I.space; m += it.price; } }
        return Promise.resolve(cart);
      }
      const cart = {}; let sp = 0, money = 0;
      const lim = o.online ? Math.min(o.carry, o.free) : Math.min(o.carry, o.free);
      const reserve = 0;
      for (const [id, want] of WISH[o.storeId] || []) {
        const it = o.items.find(x => x.id === id); if (!it) continue;
        const I = D.ITEMS[id];
        let need = want - g.count(id);
        while (need > 0 && (cart[id] || 0) < it.max && sp + I.space <= lim && money + it.price <= o.money - reserve) { cart[id] = (cart[id] || 0) + 1; sp += I.space; money += it.price; need--; }
      }
      return Promise.resolve(Object.keys(cart).length ? cart : null);
    },
  };
}

function canDo(g, id) { const a = D.ACTIONS.find(x => x.id === id); return a && !g.reason(a); }

function prepPick(g) {
  const s = g.s;
  if (BOT === 'random') {
    const all = g.listActions().flatMap(x => x.actions).filter(a => a.enabled);
    if (!all.length) throw new Error("no actions: " + JSON.stringify({ph: s.phase, day: s.day, slot: s.slot, max: s.slotMax, busy: g.busy, acts: g.listActions().flatMap(x => x.actions).map(a => a.id + ":" + a.reason)}));
    return all[Math.floor(Math.random() * all.length)].id;
  }
  if (BOT === 'lazy') { // 只上班、去超市
    if (canDo(g, 'work') && Math.random() < 0.5) return 'work';
    if (canDo(g, 'shop_market') && g.free() > 3) return 'shop_market';
    return 'sleep';
  }
  const order = [];
  if (s.money >= 60000 && s.day <= 3) order.push('move_villa');
  order.push('credit', 'stock');
  if (s.day <= 2) order.push('bank');
  if (s.day === 1 && s.slot === 0) order.push('sellhouse');
  ['ajie', 'mom', 'zhou', 'linxiao', 'dad'].forEach(k => { if (!s.npcs[k].believed && s.npcs[k].told < (BOT === 'plan' ? 2 : 3) && (s.day >= 2 || k === 'ajie' || k === 'mom')) order.push('npc_' + k); });
  order.push('loan');
  if (s.money >= 60000) order.push('move_villa');
  if (s.shelter.id !== 'apartment') order.push('up_door', 'up_bars', 'up_shelves', 'up_tank', 'up_sandbag', 'up_holes');
  if (!s.truck && !s.pickup && s.day >= 2) order.push('truck');
  order.push('shop_outdoor', 'shop_hardware', 'shop_pharmacy');
  if (s.truck || s.pickup) order.push('shop_wholesale');
  order.push('shop_market', 'fort_steel', 'fort_board', 'up_camera', 'gym', 'fight');
  for (const id of order) {
    if (!canDo(g, id)) continue;
    if (id.indexOf('shop_') === 0) {
      const st = id.slice(5);
      const wl = WISH[st] || [];
      if (g.free() < 2 || !wl.some(([k, n]) => g.count(k) < n)) continue;
      const key = 'v_' + id + s.day; if ((s.flags[key] || 0) >= 2) continue; s.flags[key] = (s.flags[key] || 0) + 1;
    }
    if (id.indexOf('npc_') === 0) { const k = 'c_' + id + s.day; if (s.flags[k]) continue; s.flags[k] = 1; }
    return id;
  }
  return 'sleep';
}

function survPick(g) {
  const s = g.s;
  if (s.ap <= 0) return 'send';
  const n = 1 + s.team.length;
  const ppl = g.people();
  if (ppl.some(p => p.infected || p.hp < p.hpMax * 0.5) && canDo(g, 'heal') && (g.count('firstaid') + g.count('coldmed') + g.count('antibiotic'))) return 'heal';
  if (canDo(g, 'farm')) return 'farm';
  if (canDo(g, 'hangout') && s.ap >= 2 && Math.random() < 0.25) return 'hangout';
  if (g._wantMat && canDo(g, 'salvage') && Math.random() < 0.45) return 'salvage';
  if (canDo(g, 'oversee') && s.team.filter(m => m.work && m.work !== 'trip' && !m.away).length >= 3 && s.ap >= 2 && Math.random() < 0.3) return 'oversee';
  if (canDo(g, 'build') && Math.random() < 0.5 && g.s.sDay > 5) { const B = D.BUILDS; if (Object.keys(B).some(k => !g.s.builds[k] && !g.payWhy(B[k].cost) && (!B[k].need || !B[k].need(g.s)) && (B[k].ap || 1) <= g.s.ap)) return 'build'; }
  if (canDo(g, 'research') && Math.random() < 0.5) return 'research';
  if (canDo(g, 'repairboat') && Math.random() < 0.4) return 'repairboat';
  if (canDo(g, 'craft') && Math.random() < 0.2) return 'craft';
  if (canDo(g, 'market') && Math.random() < 0.12) return 'market';
  if (canDo(g, 'allies') && g.defense() < s.tonight + 10 && Math.random() < 0.5) return 'allies';
  if (canDo(g, 'radio') && s.radio < 4 && Math.random() < 0.5) return 'radio';
  const daysFood = Math.min(g.foodTotal(), g.waterTotal()) / n;
  if (daysFood < 6 && canDo(g, 'scav') && s.hp > 45) return 'scav';
  if (g.defense() < s.tonight + 5 && (g.count('board') || g.count('steel') || s.shelter.wear > 0) && canDo(g, 'sfort')) return 'sfort';
  if (g.defense() < s.tonight + 5 && canDo(g, 'guard')) return 'guard';
  if (s.hp > 60 && canDo(g, 'scav') && Math.random() < 0.6) return 'scav';
  if (canDo(g, 'drill') && Math.random() < 0.3) return 'drill';
  return 'srest';
}

// 分工（NOWORK=1 关掉）：plan 按规则派活，random 随机点「分工」「派人建」
function planJobs(g) {
  const s = g.s; const NO = (process.env.NOJOB || '').split(','); const _sj = g.setJob.bind(g); g = Object.create(g); g.setJob = (m, j, k) => { if (NO.indexOf(j) < 0) _sj(m, j, k); };
  let pool = s.team.filter(m => g.canWork(m) && !(m.work === 'build' && s.projects[m.proj]) && m.work !== 'trip');
  pool.forEach(m => { m.work = null; m.proj = null; m.trip = null; });
  pool = pool.filter(m => (m.tired || 0) < 65 && m.hp >= m.hpMax * 0.5);
  const take = (pred, n) => { const out = []; for (const m of pool.slice()) { if (out.length >= n) break; if (pred(m)) { out.push(m); pool = pool.filter(x => x !== m); } } return out; };
  if (!Object.keys(s.projects).length && Math.random() < 0.7) {
    const c = g.facList().filter(k => !g.assignWhy(k)).sort((a, b) => g.projNeed(a) - g.projNeed(b));
    if (c.length) g.startProject(c[0]);
  }
  for (const k of Object.keys(s.projects)) {
    const sk = D.BUILDS[k].skill;
    if (!g.projCrewOK(k)) take(m => sk.indexOf(m.skill) >= 0, 1).forEach(m => g.setJob(m, 'build', k));
    take(() => true, Math.max(0, 2 - g.projWorkers(k).length)).forEach(m => g.setJob(m, 'build', k));
  }
  pool.sort((a, b) => (b.combat || 0) - (a.combat || 0));
  if (g.defense() < s.tonight + 10) take(m => m.combat > 0, 2).forEach(m => g.setJob(m, 'guard'));
  if (s.farm) take(m => true, Math.min(2, s.farm * 2)).forEach(m => g.setJob(m, 'farm'));
  if (s.sDay % 5 === 0 && pool.length >= 3 && g.defense() > s.tonight + 25) {
    const L = take(m => m.combat >= 2 && !m.infected, 2);
    if (L.length === 2) {
      const pw = g.tripPower(L); const site = g.tripSites().filter(k => g.scavDanger(k) < pw * 0.9).sort((a, b) => g.siteStock(b) * (D.SCAV[b].food[1] + D.SCAV[b].water[1]) - g.siteStock(a) * (D.SCAV[a].food[1] + D.SCAV[a].water[1]))[0];
      if (site) L.forEach(m => g.setJob(m, 'trip', site)); else pool.push(...L);
    }
  }
  if (g.fixTarget() && g.spare('parts') > 0) take(() => true, 1).forEach(m => g.setJob(m, 'fix'));
  if ((s.hyg == null ? 80 : s.hyg) < 60) take(() => true, 1).forEach(m => g.setJob(m, 'clean'));
  pool.forEach(m => { if ((m.tired || 0) < 30 && m.combat > 0 && !m.infected) g.setJob(m, 'forage'); });
}
async function randomJobs(g) {
  const s = g.s; if (!s.team.length) return;
  for (let i = 0; i < 2; i++) { const m = s.team[Math.floor(Math.random() * s.team.length)]; await g.pickJob(m.uid); }
  if (Math.random() < 0.4) { const L = g.facList(); await g.assignBuild(L[Math.floor(Math.random() * L.length)]); }
  if (Math.random() < 0.05) { const k = Object.keys(s.projects || {})[0]; if (k) g.cancelProject(k); }
}

// 避难所、系统空间、势力（plan 按规则用，random 随便点）
async function planShelter(g) {
  const s = g.s; if (!g.shUpgrade) return;
  if (!g.shUpWhy()) await g.shUpgrade();
  const C = D.SH_COST[g.shLv() + 1];
  if (C) for (const k of ['parts', 'board', 'steel']) { const need = (C.mat[k] || 0) - g.count(k); if (need > 0 && g.spare('scrap') >= g.scrapRate(k) + (C.mat.scrap || 0)) { g.processScrap(k, 1); break; } }
  g._wantMat = /^缺 /.test(g.shUpWhy() || '');
  for (const k of ['spring', 'training', 'field', 'barrier', 'observatory', 'timehut', 'forge', 'vault']) if (!g.spaceWhy(k)) { await g.spaceUp(k); break; }
  if (s.shBuild) { const m = s.team.find(x => g.canWork(x) && !x.work); if (m) g.setJob(m, 'shup'); }
  for (const id of g.facKnown()) {
    if (!g.facAlive(id)) continue; const f = g.fac(id); const q = f.q;
    if (q && (q.type === 'deliver' && g.mkCan(q.need) && g.foodTotal() > 30 || q.type === 'clear' && (s.stats.cleared || 0) > q.base)) await g.doQuest(id);
    if (f.rep > -30 && f.gday !== s.sDay && g.foodTotal() > 60 && f.rep < 45 && Math.random() < 0.3) { g.useFood(5); f.gday = s.sDay; g.facRep(id, Math.min(5, 45 - f.rep)); }
    if (f.tday !== s.sDay && f.rep > -30 && D.FACTIONS[id].trade.length && Math.random() < 0.15) await g.facTrade(id);
  }
}
async function randomShelter(g) {
  const s = g.s; if (!g.shUpgrade) return;
  if (Math.random() < 0.3) await g.shUpgrade();
  if (Math.random() < 0.3) await g.spaceUp(Object.keys(D.SPACES)[Math.floor(Math.random() * 8)]);
  const L = g.facKnown(); if (L.length && Math.random() < 0.5) await g.factionMenu(L[Math.floor(Math.random() * L.length)]);
}

// CHECK=1：每一步核对数值和文字，RELOAD=0.03：随机存档再读档。问题按种类汇总打印
const BUGS = {};
const bug = (k, d) => { const b = BUGS[k] = BUGS[k] || { n: 0, ex: d }; b.n++; };
const BADTXT = /undefined|NaN|\[object|Infinity|\$\{|null/;
function checkText(t, where) { if (t == null) return; if (BADTXT.test(String(t))) bug('文字异常 ' + where, String(t).slice(0, 160)); }
function check(g, where) {
  const s = g.s; if (!s) return; const at = `${where} ${s.phase} D${s.day}/S${s.sDay}`;
  const num = (k, v, lo, hi) => { if (typeof v !== 'number' || !isFinite(v)) bug('不是数字 ' + k, at + ' = ' + v); else if (v < lo || v > hi) bug('超范围 ' + k, at + ' = ' + v); };
  num('money', s.money, -1e-6, 1e9); num('points', s.points, 0, 1e7); num('hp', s.hp, s.phase === 'ending' ? -999 : 0, s.hpMax + 1e-6); num('stamina', s.stamina, 0, s.staminaMax + 1e-6); num('morale', s.morale, 0, 100);
  if (s.phase === 'survival') { num('ap', s.ap, 0, 12); num('tonight', s.tonight, 0, 5000); num('defense', g.defense(), 0, 9999); num('hyg', s.hyg == null ? 80 : s.hyg, 0, 100); }
  Object.keys(s.inv).forEach(k => { num('inv.' + k, s.inv[k], 1, 99999); if (!D.ITEMS[k]) bug('未知物品', k); if (s.inv[k] % 1) bug('物品不是整数 ' + k, at + ' = ' + s.inv[k]); });
  if (s.phase === 'prep' && g.used() > g.cap() + 1e-6) bug('准备期仓库超容量', `${at} ${g.used()}/${g.cap()}`);
  const uid = {}; (s.team || []).concat(s.reserve || []).forEach(m => {
    if (uid[m.uid]) bug('队员编号重复', at + ' ' + m.name); uid[m.uid] = 1;
    num('m.hp', m.hp, s.phase === 'ending' ? -999 : 0, m.hpMax + 1e-6); num('m.loyal', m.loyal, 0, 100); num('m.tired', m.tired || 0, 0, 100); num('m.stress', m.stress || 0, 0, 100); if (!m.name) bug('队员没有名字', at);
    if (m.work === 'build' && !(s.projects || {})[m.proj]) bug('派去盖不存在的工程', at + ' ' + m.name + ' ' + m.proj);
  });
  const nm = (s.team || []).map(m => m.name).filter((n, i, a) => a.indexOf(n) !== i); if (nm.length) bug('队里有同名的人', at + ' ' + nm.join(','));
  Object.keys(s.builds || {}).forEach(k => { if (s.builds[k] && !D.BUILDS[k]) bug('未知建筑', k); });
  Object.keys(s.fac || {}).forEach(k => { const f = s.fac[k]; if (f && typeof f === 'object' && 'rep' in f) { num('fac.rep', f.rep, -100, 100); num('fac.power', f.power, 0, 9999); } });
  const L = g.listActions(); if (s.phase !== 'ending' && !L.flatMap(x => x.actions).some(a => a.enabled)) bug('没有能做的行动', at);
  L.forEach(x => x.actions.forEach(a => { checkText(a.name, '行动名'); checkText(a.desc, '行动说明 ' + a.id); checkText(a.reason === 'hidden' ? '' : a.reason || '', '行动原因 ' + a.id); checkText(a.cost, '行动花费 ' + a.id); }));
  if (g.dangers) g.dangers().forEach(d => { checkText(d.t, '预警'); checkText(d.fix, '预警'); });
}
async function playOne() {
  const g = new ctx.GameEngine({});
  g.io = Object.assign(g.io, makeIO(g));
  if (process.env.CHECK) {
    const ch = g.io.choose; g.io.choose = o => { checkText(o.title, '弹窗标题'); checkText(o.text, '弹窗 ' + o.title); o.options.forEach(x => { checkText(x.label, '选项 ' + o.title); checkText(x.desc, '选项说明 ' + o.title); }); if (!o.options.some(x => !x.disabled)) bug('弹窗没有能选的', o.title); return ch(o); };
    const lg = g.io.log; g.io.log = (t, c) => { checkText(t, '剧情'); return lg && lg(t, c); };
    const sy = g.io.system; g.io.system = t => { checkText(t, '系统提示'); return sy ? sy(t) : Promise.resolve(); };
    const act = g.act.bind(g); g.act = async id => { const r = await act(id); check(g, 'act ' + id); if (g.busy) bug('行动后还在忙', id); if (process.env.RELOAD && g.s.phase !== 'ending' && Math.random() < +process.env.RELOAD) { const j = JSON.stringify(g.s); g.load(JSON.parse(j)); if (JSON.stringify(g.s).length < j.length * 0.9) bug('读档后丢数据', id); check(g, '读档'); } return r; };
  }
  const O = D.ORIGINS;
  if (process.env.LOADFROM) {
    const st = JSON.parse(fs.readFileSync(process.env.LOADFROM, 'utf8'));
    ctx.GameLang.fixSave(st); g.load(st);
  } else {
    g.newGame('测试', process.env.NOORIGIN ? null : { job: O.draw('job'), bg: O.draw('bg'), trait: O.draw('trait') });
    if (process.env.DIFF) g.s.diff = process.env.DIFF;
    await g.intro();
  }
  let guard = 0;
  const prepSummary = {};
  // 商城策略
  const buyShop = async () => {
    if (BOT !== 'plan') return;
    for (const id of ['talk', 'space', 'radar', 'signin', 'leader', 'combat', 'heal', 'forecast', 'freeze', 'barrier', 'body']) {
      const it = D.SHOP.find(x => x.id === id);
      if (!g.shopState(it)) { await g.buyShop(id); }
    }
  };
  while (g.s.phase !== 'ending' && guard++ < 3000) {
    const s = g.s;
    await buyShop();
    if (BOT === 'plan' && g.signinState && g.signinState().can) await g.signIn();
    if (s.phase === 'prep') {
      const before = s.day * 100 + s.slot;
      let id = prepPick(g);
      if (g._stuck >= 2) id = 'sleep';
      g._contact = id.indexOf('npc_') === 0;
      if (process.env.TRACE) console.log('D' + s.day + ' ' + s.slot + 'h ' + id + ' ¥' + s.money + ' free' + g.free());
      await g.act(id);
      g._stuck = (g.s.day * 100 + g.s.slot === before && g.s.phase === 'prep') ? (g._stuck || 0) + 1 : 0;
      g._contact = false;
      if (g.s.phase === 'survival' && !prepSummary.done) {
        Object.assign(prepSummary, { pts: g.s.stats.pointsTotal, parts: JSON.stringify(g.defenseParts()), done: 1, hoard: g.s.stats.hoard, food: g.foodTotal(), water: g.waterTotal(), def: g.defense(), team: g.s.team.length, money: g.s.money, shelter: g.s.shelter.id, raised: g.s.stats.raised });
      }
    } else if (s.phase === 'survival') {
      if (process.env.SAVEAT && s.sDay >= +process.env.SAVEAT) { s.lang = ctx.GAME_LANG === 'en' ? 'en' : 'zh'; fs.writeFileSync(process.env.SAVEOUT, JSON.stringify(s)); console.log('存档已写出：第 ' + s.sDay + ' 天'); process.exit(0); }
      if (g._shDay !== s.sDay && g.s.phase === 'survival') { g._shDay = s.sDay; if (BOT === 'plan' && !process.env.NOSHELTER) await planShelter(g); else if (BOT === 'random') await randomShelter(g); if (g.s.phase !== 'survival') continue; }
      if (!process.env.NOWORK && g.workDay && g._jobDay !== s.sDay) { g._jobDay = s.sDay; if (BOT === 'plan') planJobs(g); else if (BOT === 'random') await randomJobs(g); }
      if (BOT === 'plan' && g._dayDone !== s.sDay) {
        g._dayDone = s.sDay;
        const days = Math.min(g.foodTotal(), g.waterTotal()) / (1 + s.team.length);
        const tries = [['sofa', 'chat'], ['table', 'meeting'], ['desk', 'diary'], ['pet', 'pet'], ['weapons', 'oil'], ['farm', 'water'], ['well', 'draw'], ['net', 'haul']];
        if (days > 5) tries.push(['kitchen', 'meal']);
        if (days > 8) tries.push(['bath', 'wash']);
        for (const [h, k] of tries) { const op = g.roomOpts(h).find(x => x.key === k); if (op && !op.disabled) await g.roomDo(h, k); }
        s.ration = days < 4 ? 'half' : 'normal';
        for (const m of s.team.slice()) {
          if (m.knownAs === 'spy' && m.nature === 'spy') { await g.memberAct(m.uid, 'interrogate'); continue; }
          if (m.knownAs === 'thief' && m.nature === 'thief' && m.loyal < 40) { s.team = s.team.filter(x => x !== m); continue; }
          if (!s.today['talk_' + m.uid]) await g.memberAct(m.uid, 'talk');
        }
        // 据点与物资：修理、隔离、加工、蹬车、感化
        if (D.DURABLE) {
        for (const id of Object.keys(D.DURABLE)) { if (g.count(id) && g.count('parts')) { const a = g.durArr(id); if (a[a.length - 1] < 40) g.repair(id); } }
        Object.keys(s.broken || {}).forEach(id => { if (g.count('parts') >= 2 && g.free() > 2) g.fixBroken(id); else g.scrap(id); });
        Object.keys(D.FAC_DUR).forEach(k => { if (s.builds[k] && s.fdur && s.fdur[k] < 40 && g.count('parts')) g.repair(k); });
        s.team.filter(m => m.infected && !m.iso).forEach(m => g.isolate(m.uid));
        if (s.builds.bikegen && s.stamina > 60) await g.pedal();
        if (s.builds.smokehouse) await g.processFood('smoke');
        if (s.builds.pickle) await g.processFood('pickle');
        for (const pr of (s.prisoners || []).slice()) await g.prisonerAct(pr.pid, pr.asked ? 'convert' : 'ask');
        }
        if ((s.cores || 0) >= D.ABILITY_COST[s.ability ? s.ability.lv : 0] && (!s.ability || s.ability.lv < 3)) await g.awaken(s.ability ? s.ability.id : 'heal');
      }
      if (g._curveDay !== s.sDay) { g._curveDay = s.sDay; const c = CURVE[s.sDay] = CURVE[s.sDay] || { n: 0, def: 0, str: 0, sup: 0, team: 0, mor: 0 }; c.n++; c.def += g.defense(); c.str += s.tonight; c.sup += Math.min(g.foodTotal(), g.waterTotal()) / (1 + s.team.length); c.team += s.team.length; c.mor += s.morale; }
      if (process.env.MTRACE && g._mt !== s.sDay) { g._mt = s.sDay; (g._mlog = g._mlog || []).push(`D${s.sDay} m${s.morale} f${g.foodTotal()} w${g.waterTotal()} t${s.team.length} hp${s.hp} dis${g.disaster() || ''}`); }
      if (!process.env.NOCLEAR && g.doClear && s.ap >= 1 && s.stamina >= 25 && (BOT === 'plan' || (BOT === 'random' && Math.random() < 0.2))) {
        const pw = g.squadPower(g.squadMembers().slice(0, 4));
        const tgt = (s.threats || []).filter(t => D.THREATS[t.kind].ap <= s.ap && (BOT === 'random' || g.threatDanger(t) <= pw * 0.95)).sort((a, b) => (a.kind === 'horde' ? a.eta : 9) - (b.kind === 'horde' ? b.eta : 9))[0];
        if (tgt && (BOT === 'random' || tgt.kind !== 'horde' || tgt.eta <= 2)) { await g.radarDo('clear:' + tgt.id); if (g.s.phase !== 'survival') continue; }
      }
      if (BOT === 'random' && Math.random() < 0.05 && g.s.phase === 'survival') { const b = Object.keys(g.s.builds || {}).filter(k => g.s.builds[k]); if (b.length) await g.dismantle(b[0], false); }
      if (g.s.phase === 'survival' && g.s.ap > 0) await g.act(survPick(g));
      else if (g.s.phase === 'survival') await g.act('send');
    } else break;
  }
  if (guard >= 3000) throw new Error('卡死：' + g.s.phase + ' day ' + g.s.day + ' sDay ' + g.s.sDay);
  if (process.env.MTRACE && g.s.ending === 'collapse') console.log((g._mlog || []).slice(-12).join('\n'), '\n---');
  if (process.env.DUMPSTR) { const seen = {}; const walk = (o, p) => { if (typeof o === 'string') { if ((process.env.DUMPSTR === 'en' ? /^[A-Z][a-z]/ : /[\u4e00-\u9fff]/).test(o)) { const k = p.replace(/\.\d+/g, '[]'); if (!seen[k]) { seen[k] = 1; console.log(k, '=', o.slice(0, 60)); } } } else if (o && typeof o === 'object') Object.keys(o).forEach(k => walk(o[k], p + '.' + k)); }; walk(g.s, 's'); }
  const sc = g.score(g.s.ending);
  return { broken: Object.values(g.s.broken || {}).reduce((a, b) => a + b, 0), hyg: g.s.hyg || 0, beds: g.bedsUsed ? g.bedsUsed() - g.bedsTotal() : 0, fresh: g.freshTotal ? g.freshTotal() : 0, lvl: g.baseLevel ? g.baseLevel().lv : 0, builds: g.buildCount(), allies: g.allyList().length, karma: g.s.karma, cure: g.s.cure, ending: g.s.ending, sDay: g.s.sDay, grade: sc.grade, score: sc.total, team: g.s.team.length, rescued: g.s.stats.rescued, points: g.s.stats.pointsTotal, prep: prepSummary, frags: g.s.fragments, lost: g.s.stats.nightsLost, events: Object.keys(g.s.seen).length };
}

(async () => {
  const res = [];
  for (let i = 0; i < N; i++) res.push(await playOne());
  const cnt = (f) => res.reduce((m, r) => { const k = f(r); m[k] = (m[k] || 0) + 1; return m; }, {});
  const avg = f => (res.reduce((a, r) => a + f(r), 0) / res.length).toFixed(1);
  if (process.env.CHECK) { const K = Object.keys(BUGS); console.log(K.length ? `⚠ 发现 ${K.length} 种问题` : '✓ 没有发现异常'); K.sort((a, b) => BUGS[b].n - BUGS[a].n).forEach(k => console.log(`  ${BUGS[k].n}× ${k}：${BUGS[k].ex}`)); }
  console.log(`bot=${BOT} 局数=${N}`);
  console.log('结局', cnt(r => r.ending));
  console.log('评级', cnt(r => r.grade));
  console.log('平均存活', avg(r => (r.ending === 'rescue' || r.ending === 'base' || r.ending === 'hidden' ? D.CONFIG.surviveDays : r.sDay - 1)), '平均分', avg(r => r.score), '队伍', avg(r => r.team), '救人', avg(r => r.rescued), '积分', avg(r => r.points), '碎片', avg(r => r.frags), '失守夜', avg(r => r.lost), '事件数', avg(r => r.events));
  console.log('准备期末：囤货格', avg(r => r.prep.hoard || 0), '食物', avg(r => r.prep.food || 0), '水', avg(r => r.prep.water || 0), '防御', avg(r => r.prep.def || 0), '队友', avg(r => r.prep.team || 0), '剩钱', avg(r => r.prep.money || 0), '筹钱', avg(r => r.prep.raised || 0), '准备期积分', avg(r => r.prep.pts || 0));
  console.log('据点', cnt(r => r.prep.shelter));
  console.log('坏掉的装备', avg(r => r.broken), '卫生', avg(r => r.hyg), '床位超员', avg(r => r.beds), '新鲜食物', avg(r => r.fresh), '据点等级', avg(r => r.lvl));
  console.log('建筑', avg(r => r.builds), '盟友', avg(r => r.allies), '善恶', avg(r => r.karma || 0), '疫苗', avg(r => r.cure || 0));
  console.log('防御构成样例', res.slice(0, 3).map(r => r.prep.parts).join('\n'));
  if (process.env.CURVE) Object.keys(CURVE).forEach(d => { const c = CURVE[d]; if (d % 3 === 0 || d == 1) console.log(`D${d} n${c.n} def ${(c.def / c.n).toFixed(0)} str ${(c.str / c.n).toFixed(0)} 存粮天 ${(c.sup / c.n).toFixed(1)} 队 ${(c.team / c.n).toFixed(1)} 士气 ${(c.mor / c.n).toFixed(0)}`); });
  const deaths = res.filter(r => r.ending === 'starve' || r.ending === 'overrun' || r.ending === 'collapse');
  if (deaths.length) console.log('死亡日分布', cnt(r => (deaths.indexOf(r) >= 0 ? Math.floor((r.sDay - 1) / 5) * 5 + '-' : 'alive')));
})().catch(e => { console.error(e); process.exit(1); });
