/* 避难所等级（Level 1–6）：每级统一规定上限（防御、仓库、床位、设施位、建材堆放区），
 * 每种避难所走自己的升级路线（Level 3、Level 5 二选一），由「系统」施工扩建；
 * 系统空间（次元仓库、灵泉、灵田……）；生产设施（木工坊、熔炉、水泥窑）和水泥。
 * 在 threat.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const { ITEMS, CONFIG } = D;
  const B = D.BUILDS;
  const built = (s, k) => !!(s.builds && s.builds[k]);
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // ======================= 等级 =======================
  // 每级：设施位、防御上限加成、仓库、床位、建材堆放区
  D.SH_CAPS = [null,
    { slots: 6, fort: 0, cap: 0, beds: 0, yard: 0 },
    { slots: 10, fort: 15, cap: 20, beds: 2, yard: 15 },
    { slots: 15, fort: 30, cap: 40, beds: 4, yard: 30 },
    { slots: 21, fort: 50, cap: 70, beds: 6, yard: 50 },
    { slots: 28, fort: 75, cap: 100, beds: 8, yard: 75 },
    { slots: 36, fort: 100, cap: 140, beds: 12, yard: 100 }];
  // 升到第 L 级要什么
  D.SH_COST = [null, null,
    { mat: { board: 6, steel: 2, scrap: 6 }, core: [1, 2], pts: 100, days: 2, pre: null },
    { mat: { board: 10, steel: 5, parts: 3, scrap: 10 }, core: [1, 4], pts: 200, days: 3, pre: 'clear2' },
    { mat: { board: 12, steel: 8, cement: 4, parts: 4 }, core: [2, 2], pts: 350, days: 3, pre: 'friend' },
    { mat: { board: 15, steel: 12, cement: 8, parts: 6 }, core: [3, 2], pts: 550, days: 4, pre: 'ally' },
    { mat: { board: 20, steel: 16, cement: 14, parts: 10 }, core: [4, 1], pts: 800, days: 5, pre: 'day70' }];
  D.SH_PRE = { clear2: 'Cleared 2 threats on the map', friend: '"Friendly" with at least one faction', ally: '"Allied" with at least one faction', day70: 'Survive to day 70' };
  D.BASE_LEVELS = [1, 2, 3, 4, 5, 6].map(n => [0, 'Level ' + n]);
  // 各种避难所的路线：2、4、6 级固定，3、5 级二选一。效果：def 防御 cap 仓库 beds 床位 food/water/power/scrap 每天产出 scav 搜刮战力 morale 每天士气
  D.SH_ROUTES = {
    apartment: { dir: 'Expand up and down; room for people',
      2: { name: 'Break into next door', eff: { cap: 15, beds: 2 } },
      3: [{ name: 'Seal the stairwell', eff: { def: 15 } }, { name: 'Open up to the residents', eff: { beds: 4, morale: 1 } }],
      4: { name: 'Take the whole floor', eff: { cap: 20, def: 8 } },
      5: [{ name: 'Rooftop sniper post', eff: { def: 20 } }, { name: 'Sky bridge', eff: { scav: 15, cap: 20 } }],
      6: { name: 'Take the whole building', eff: { beds: 8, def: 20, cap: 30 } } },
    villa: { dir: 'Expand outward; production and comfort',
      2: { name: 'Raise the walls', eff: { def: 10 } },
      3: [{ name: 'High walls and iron gates', eff: { def: 15 } }, { name: 'Open farmstead', eff: { food: 2 } }],
      4: { name: 'Greenhouse courtyard', eff: { food: 2, morale: 1 } },
      5: [{ name: 'Private power station', eff: { power: 1 } }, { name: 'Guesthouse', eff: { beds: 6, morale: 1 } }],
      6: { name: 'Manor', eff: { food: 3, def: 20, cap: 30 } } },
    bunker: { dir: 'Dig down; defense and secrecy',
      2: { name: 'Dig a second level', eff: { cap: 25 } },
      3: [{ name: 'Thicker concrete', eff: { def: 20 } }, { name: 'Secret passage', eff: { scav: 12 } }],
      4: { name: 'Dig a third level', eff: { cap: 30, beds: 4 } },
      5: [{ name: 'Underground armory', eff: { def: 15, scav: 10 } }, { name: 'Underground farm', eff: { food: 3 } }],
      6: { name: 'Underground city', eff: { beds: 10, cap: 40, def: 20 } } },
    farmhouse: { dir: 'Food self-sufficiency',
      2: { name: 'More fields', eff: { food: 2 } },
      3: [{ name: 'Fences and traps', eff: { def: 15 } }, { name: 'Polytunnels', eff: { food: 3 } }],
      4: { name: 'Granary', eff: { cap: 25, food: 1 } },
      5: [{ name: 'Brewery', eff: { morale: 2 } }, { name: 'Dam and waterwheel', eff: { water: 3, power: 1 } }],
      6: { name: 'Village', eff: { beds: 8, food: 3, def: 15 } } },
    factory: { dir: 'Heavy industry; make your own materials',
      2: { name: 'Clear the workshops', eff: { cap: 20 } },
      3: [{ name: 'Steel-plate walls', eff: { def: 18 } }, { name: 'Production line', eff: { scrap: 2 } }],
      4: { name: 'Generator room', eff: { power: 1, cap: 20 } },
      5: [{ name: 'Armor shop', eff: { scav: 15, def: 10 } }, { name: 'Recycling plant', eff: { scrap: 4 } }],
      6: { name: 'Industrial fortress', eff: { def: 25, beds: 8, cap: 30 } } },
    boat: { dir: 'Mobility and escape',
      2: { name: 'Fix the main engine', eff: { scav: 10 } },
      3: [{ name: 'Armed boat', eff: { def: 15 } }, { name: 'Fishing boat', eff: { food: 3 } }],
      4: { name: 'Extra cabins', eff: { beds: 4, cap: 20 } },
      5: [{ name: 'Ocean refit', eff: { scav: 15 } }, { name: 'Floating market', eff: { morale: 1, food: 1, water: 2 } }],
      6: { name: 'Fleet', eff: { def: 20, beds: 6, cap: 30 } } },
    tower: { dir: 'Recon and long range',
      2: { name: 'Seal the elevators', eff: { def: 12 } },
      3: [{ name: 'Sniper nest', eff: { def: 18 } }, { name: 'Signal center', eff: { scav: 12 } }],
      4: { name: 'Take more floors', eff: { cap: 25, beds: 4 } },
      5: [{ name: 'Sky lookout', eff: { def: 10, scav: 10 } }, { name: 'Helipad', eff: { beds: 4, morale: 1 } }],
      6: { name: 'High ground', eff: { def: 25, cap: 30 } } },
  };
  const EFF_NAMES = { def: 'Defense', cap: 'Warehouse', beds: 'Beds', food: 'Food/day', water: 'Water/day', power: 'Power/day', scrap: 'Scrap/day', scav: 'Scavenging power', morale: 'Morale/day' };
  D.EFF_NAMES = EFF_NAMES;

  // ======================= 系统空间 =======================
  D.SPACES = {
    vault:       { name: 'Dimensional vault', icon: '📦', desc: ['Hidden stash +15 slots: nothing spoils, gets stolen or gets looted', 'Hidden stash +30 slots', 'Hidden stash +45 slots'] },
    spring:      { name: 'Spirit spring', icon: '⛲', desc: ['Water +2 a day, whole team health +2', 'Water +4 a day, whole team health +4', 'Water +6 a day, whole team health +6'] },
    field:       { name: 'Spirit field', icon: '🌱', desc: ['Fresh vegetables +2 a day, even in winter', 'Fresh vegetables a day +4', 'Fresh vegetables a day +6'] },
    timehut:     { name: 'Time hut', icon: '⏳', desc: ['Stamina every morning +20', 'Plus: the team\'s fatigue a day -10', 'Plus: 1 extra action point every other day'] },
    training:    { name: 'Training ground', icon: '🏋️', desc: ['Night battles +1 strength per person; squads +3', 'Night battles +2 per person; squads +6', 'Night battles +3 per person; squads +9'] },
    observatory: { name: 'Observatory', icon: '🔮', desc: ['Radar level +1', 'Radar +2; raids and horde tides weaker by 5%', 'Radar maxed; raids and horde tides weaker by 10%'] },
    barrier:     { name: 'Sanctuary barrier', icon: '🛡️', desc: ['Opens by itself when your defense isn\'t enough: tonight\'s horde is weakened by 40% (12-day cooldown)', '9-day cooldown', '6-day cooldown'] },
    forge:       { name: 'System workshop', icon: '🔬', desc: ['Your own strength +2; repairs +10%', 'Strength +4; repairs +20%', 'Strength +6; repairs +30%'] },
  };
  D.SPACE_COST = [null, { pts: 120, core: [1, 2] }, { pts: 150, core: [2, 2] }, { pts: 250, core: [3, 1] }];

  // ======================= 生产设施 & 水泥 =======================
  Object.assign(B, {
    sawmill: { cat: 'prod', name: 'Sawmill', icon: '🪚', cost: { board: 2, steel: 1, parts: 1 }, skill: ['handy', 'mechanic'], desc: 'Turns 2 piles of scrap into 1 set of planks every day' },
    furnace: { cat: 'prod', name: 'Furnace', icon: '🔥', cost: { board: 2, steel: 1, parts: 2 }, lv: 2, skill: ['mechanic', 'handy'], desc: 'Melts 3 piles of scrap into 1 steel plate every day (burns 1 charcoal or 1 pile of scrap)' },
    kiln:    { cat: 'prod', name: 'Cement kiln', icon: '🧱', cost: { board: 3, steel: 1, scrap: 4 }, lv: 3, skill: ['handy'], desc: 'Makes 1 bag of cement every day from 2 piles of scrap and 2 portions of water (needed for Level 4 and up)' },
  });
  if (D.MATERIALS.indexOf('cement') < 0) D.MATERIALS.push('cement');

  Object.assign(P, {
    shLv() { const s = this.s; return (s && s.shLv) || 1; },
    shCaps() { return D.SH_CAPS[this.shLv()]; },
    // 已经走过的路线（每级一项）
    shRoute() {
      const s = this.s; const R = D.SH_ROUTES[s.shelter.id]; const out = [];
      if (!R) return out;
      for (let l = 2; l <= this.shLv(); l++) { const x = R[l]; if (!x) continue; out.push(Array.isArray(x) ? x[(s.shPick && s.shPick[l]) || 0] : x); }
      return out;
    },
    shEff(k) { return this.shRoute().reduce((a, x) => a + (x.eff[k] || 0), 0); },
    facSlots() { return this.shCaps().slots; },
    shUpWhy() {
      const s = this.s; const L = this.shLv() + 1; const C = D.SH_COST[L];
      if (!C) return 'Already at the top level';
      if (s.phase !== 'survival') return 'Can only expand after doomsday';
      if (s.shBuild) return 'Under construction';
      if (C.pre === 'clear2' && (s.stats.cleared || 0) < 2) return `Requires: ${D.SH_PRE.clear2}`;
      if (C.pre === 'friend' && (!this.facRepMax || this.facRepMax() < 20)) return `Requires: ${D.SH_PRE.friend}`;
      if (C.pre === 'ally' && (!this.facRepMax || this.facRepMax() < 60)) return `Requires: ${D.SH_PRE.ally}`;
      if (C.pre === 'day70' && s.sDay < 70) return `Requires: ${D.SH_PRE.day70}`;
      const p = this.payWhy(C.mat); if (p) return p;
      if (this.coreCount(C.core[0]) < C.core[1]) return `Missing ${C.core[1] - this.coreCount(C.core[0])} ${D.CORE_TIERS[C.core[0]].name}`;
      if (s.points < C.pts) return `Not enough points (need ${C.pts})`;
      return null;
    },
    async shUpgrade() {
      const s = this.s; if (this.busy) return; const why = this.shUpWhy(); if (why) { this.io.toast(why); return; }
      const L = this.shLv() + 1; const C = D.SH_COST[L]; const R = D.SH_ROUTES[s.shelter.id] || {};
      const x = R[L]; let pick = 0;
      this.busy = true;
      try {
        if (Array.isArray(x)) {
          const effT = e => Object.keys(e).map(k => `${EFF_NAMES[k]} +${e[k]}`).join(', ');
          const i = await this.choose(`Level ${L} · choose one`, `The System: "Which way do you want to expand at this level? You can't change it once chosen."`, x.map(o => ({ label: o.name, desc: effT(o.eff) })).concat([{ label: 'Never mind', desc: '' }]), '🏗️');
          if (i < 0 || i >= x.length) return;
          pick = i;
        }
        const nm = Array.isArray(x) ? x[pick].name : x ? x.name : '';
        const i2 = await this.choose(`Expand to Level ${L}`, `${nm ? `Project: ${nm}\n` : ''} Cost: ${this.goodsText(C.mat)} + ${C.core[1]} ${D.CORE_TIERS[C.core[0]].name} + ${C.pts} ${(C.pts) == 1 ? 'point' : 'points'}\nConstruction: ${C.days} ${(C.days) == 1 ? 'day' : 'days'} (teammates on "Help expand" speed it up).\n\n⚠ The walls are open during construction: defense -20%, noise +1.`, [{ label: 'Start', desc: '' }, { label: 'Never mind', desc: '' }], '🏗️');
        if (i2 !== 0) return;
        this.pay(C.mat); this.addCoreN(C.core[0], -C.core[1]); s.points -= C.pts;
        s.shBuild = { to: L, done: 0, need: C.days, pick };
        this.io.sfx('glitch');
        await this.io.system(`[System · Shelter expansion]\n\nRequest accepted. Target: Level ${L}${nm ? `"${nm}"` : ''}.\nExpected to finish in ${C.days} ${(C.days) == 1 ? 'day' : 'days'}.\n\nWatch your defenses while it's under construction. ${this.shLore(L)}`);
        this.log(`🏗️ The System started expanding the shelter → Level ${L}${nm ? `"${nm}"` : ''} (${C.days} ${(C.days) == 1 ? 'day' : 'days'}).`, 'event');
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    shLore(L) {
      return ['', '', '', '\n\n(The System\'s voice pauses: "...the host has now survived longer than the previous sample.")', '\n\n("Sample #0427 record updated. Observation continues.")', '\n\n("You ask why I help you? ...Because you haven\'t given up yet.")', '\n\n("The last level. There is nowhere safer than this in the whole city now.")'][L] || '';
    },
    shDaily() {
      const s = this.s; if (!s.shBuild) return;
      const helpers = s.team.filter(m => m.work === 'shup' && this.canWork && this.canWork(m)).length;
      s.shBuild.done += 1 + helpers * 0.5;
      if (s.shBuild.done >= s.shBuild.need) {
        const L = s.shBuild.to; s.shPick = s.shPick || {}; s.shPick[L] = s.shBuild.pick || 0; s.shLv = L; s.shBuild = null;
        s.team.forEach(m => { if (m.work === 'shup') m.work = null; });
        const R = D.SH_ROUTES[s.shelter.id]; const x = R && R[L]; const nm = x ? (Array.isArray(x) ? x[s.shPick[L]].name : x.name) : '';
        this.log(`🏰 The shelter is now Level ${L}${nm ? `"${nm}"` : ''}! Facility slots ${this.facSlots()}; defense cap, storage and beds all went up, plus one more System space slot.`, 'big');
        this.points(40, 'Shelter upgraded'); this.morale(6);
      } else this.log(`🏗️ Expansion progress ${Math.round(s.shBuild.done * 10) / 10}/${s.shBuild.need} ${(s.shBuild.need) == 1 ? 'day' : 'days'} ${helpers ? ` (${helpers} teammate(s) helping)` : ''}.`, 'dim');
    },

    // ---------------- 系统空间 ----------------
    spaceLv(k) { const s = this.s; return (s && s.spaces && s.spaces[k]) || 0; },
    spaceSlots() { return this.shLv(); },
    spaceUsed() { const sp = this.s.spaces || {}; return Object.keys(sp).filter(k => sp[k]).length; },
    spaceWhy(k) {
      const s = this.s; const lv = this.spaceLv(k); const C = D.SPACE_COST[lv + 1];
      if (!C) return 'Max level';
      if (s.phase !== 'survival') return 'Can only open spaces after doomsday';
      if (!lv && this.spaceUsed() >= this.spaceSlots()) return 'No free space slot (upgrade the shelter for another)';
      if (this.coreCount(C.core[0]) < C.core[1]) return `Missing ${C.core[1] - this.coreCount(C.core[0])} ${D.CORE_TIERS[C.core[0]].name}`;
      if (s.points < C.pts) return `Not enough points (need ${C.pts})`;
      return null;
    },
    async spaceUp(k) {
      const s = this.s; if (this.busy) return; const why = this.spaceWhy(k); if (why) { this.io.toast(why); return; }
      const lv = this.spaceLv(k); const C = D.SPACE_COST[lv + 1]; const X = D.SPACES[k];
      this.busy = true;
      try {
        this.addCoreN(C.core[0], -C.core[1]); s.points -= C.pts; s.spaces = s.spaces || {}; s.spaces[k] = lv + 1;
        this.io.sfx('glitch');
        await this.io.system(lv ? `[System space · ${X.name} Lv${lv + 1}]\n\n${X.desc[lv]}` : `[System space opened: ${X.name}]\n\nThe air rippled like water, and a door only you can see appeared in the wall.\n\n${X.desc[0]}`);
        this.log(`${X.icon} System space "${X.name}" ${lv ? `reached Lv${lv + 1}` : 'is open'}: ${X.desc[lv]}`, 'sys');
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    spaceMorning() {
      const s = this.s; const L = k => this.spaceLv(k);
      if (L('spring')) { this.addWater(2 * L('spring')); this.healAll(2 * L('spring')); }
      if (L('field')) this.addFresh(2 * L('field'));
      if (L('timehut')) { this.stam(20); if (L('timehut') >= 2) s.team.forEach(m => { m.tired = Math.max(0, (m.tired || 0) - 10); }); if (L('timehut') >= 3 && s.sDay % 2 === 0) s.ap += 1; }
    },

    // ---------------- 每天早上：路线产出、生产设施、维护 ----------------
    shMorning() {
      const s = this.s; const f = this.shEff('food'), w = this.shEff('water'), sc = this.shEff('scrap'), mo = this.shEff('morale');
      if (f) this.addFresh(f); if (w) this.addWater(w); if (sc) this.add('scrap', sc); if (mo) this.morale(mo);
      const pw = this.shEff('power'); if (pw) s.today.facPower = (s.today.facPower || 0) + pw;
      // 生产设施
      const made = [];
      if (built(s, 'sawmill') && this.spare('scrap') >= 2) { this.take('scrap', 2); if (this.add('board', 1)) made.push('🪵Planks×1'); }
      if (built(s, 'furnace') && this.spare('scrap') >= 3 && (this.spare('firewood') || this.spare('scrap') >= 4)) { this.take('scrap', 3); if (this.spare('firewood')) this.take('firewood', 1); else this.take('scrap', 1); if (this.add('steel', 1)) made.push('🔩Steel×1'); }
      if (built(s, 'kiln') && this.spare('scrap') >= 2 && this.waterTotal() >= 4) { this.take('scrap', 2); this.useWater(2); if (this.add('cement', 1)) made.push('🪨Cement×1'); }
      if (made.length) this.log(`🏭 Production: ${made.join(', ')}.`, 'dim');
      // 维护：Level 3 起每天要一点材料，缺了就慢慢损坏
      const up = Math.floor((this.shLv() - 1) / 2);
      if (up > 0) {
        if (this.spare('scrap') >= up) this.take('scrap', up);
        else { s.shelter.wear += this.shLv(); if (s.sDay % 3 === 0) this.log(`🏚️ The shelter is too big to maintain on this much scrap (needs ${up} a day); the walls are slowly falling apart.`, 'bad'); }
      }
      this.shDaily();
      this.spaceMorning();
    },
  });

  // ======================= 包装原有方法 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  const OLD_LV = [0, 3, 7, 12, 18];
  wrap('ensureLong', function (o, a) {
    o.apply(this, a); const s = this.s; if (!s) return;
    if (s.shLv == null) { const n = this.buildCount ? this.buildCount() : 0; let lv = 1; OLD_LV.forEach((x, i) => { if (n >= x) lv = i + 1; }); s.shLv = Math.min(4, lv); }
    s.spaces = s.spaces || {}; s.shPick = s.shPick || {};
  });
  P.baseLevel = function () { const n = this.buildCount(); const lv = this.shLv(); return { lv, name: `Level ${lv}`, n, next: null, nextName: null }; };
  wrap('facWhy', function (o, a) {
    const r = o.apply(this, a); if (r) return r;
    const s = this.s; const k = a[0];
    if (!built(s, k) && !(s.projects && s.projects[k]) && this.buildCount() + Object.keys(s.projects || {}).length >= this.facSlots()) return `Facility slots full (${this.facSlots()})`;
    return null;
  });
  wrap('assignWhy', function (o, a) {
    const r = o.apply(this, a); if (r) return r;
    const s = this.s; const k = a[0];
    if (!this.projOf(k) && this.buildCount() + Object.keys(s.projects || {}).length >= this.facSlots()) return `Facility slots full (${this.facSlots()})`;
    return null;
  });
  wrap('fortCap', function (o, a) { return o.apply(this, a) + this.shCaps().fort; });
  wrap('cap', function (o, a) { return o.apply(this, a) + (this.s && this.s.shelter ? this.shCaps().cap + this.shEff('cap') : 0); });
  wrap('bedsTotal', function (o, a) { return o.apply(this, a) + this.shCaps().beds + this.shEff('beds'); });
  wrap('yardCap', function (o, a) { return o.apply(this, a) + this.shCaps().yard; });
  wrap('defenseParts', function (o, a) {
    const p = o.apply(this, a); const s = this.s; if (!s || !s.shelter) return p;
    p.extra += this.shEff('def');
    if (s.phase === 'survival' && s.shBuild) p.build = Math.round(p.build * 0.8);
    return p;
  });
  wrap('noise', function (o, a) { return o.apply(this, a) + (this.s.shBuild ? 1 : 0); });
  wrap('scavPower', function (o, a) { return o.apply(this, a) + this.shEff('scav') + 2 * this.spaceLv('forge'); });
  wrap('stashCap', function (o, a) { return o.apply(this, a) + 15 * this.spaceLv('vault'); });
  wrap('repairAmt', function (o, a) { return Math.round(o.apply(this, a) * (1 + 0.1 * this.spaceLv('forge'))); });
  wrap('radarLevel', function (o, a) { return Math.min(3, o.apply(this, a) + this.spaceLv('observatory')); });
  wrap('fightersList', function (o, a) { const L = o.apply(this, a); const t = this.spaceLv('training'); if (t && L) L.forEach(f => { f.power += t; }); return L; });
  wrap('squadPower', function (o, a) { return o.apply(this, a) + 3 * this.spaceLv('training') * ((a[0] || []).length + 1); });
  wrap('planNight', function (o, a) {
    o.apply(this, a); const s = this.s; const t = s.today.night;
    const ob = this.spaceLv('observatory');
    if (ob >= 2 && (t === 'raid' || t === 'tide')) s.tonight = Math.round(s.tonight * (1 - 0.05 * (ob - 1)));
  });
  wrap('nightAttack', async function (o, a) {
    const s = this.s; const t = s.today && s.today.night; const b = this.spaceLv('barrier');
    if (b && (t === 'raid' || t === 'tide' || !t) && (s.barrierCd || 0) <= s.sDay && this.defense() < s.tonight) {
      s.tonight = Math.round(s.tonight * 0.6); s.barrierCd = s.sDay + [0, 12, 9, 6][b];
      this.log('🛡️ The sanctuary barrier opened: an invisible membrane closed over the whole base, and the horde hit it like wading into mud. (Tonight\'s horde is 40% weaker)', 'sys');
    }
    return o.apply(this, a);
  });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); if (this.s.phase === 'survival') this.shMorning(); return r; });
})(typeof window !== 'undefined' ? window : globalThis);
