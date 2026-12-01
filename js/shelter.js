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
  D.SH_PRE = { clear2: '清剿过 2 个地图威胁', friend: '和至少一个势力关系「友好」', ally: '和至少一个势力结成「同盟」', day70: '撑到第 70 天' };
  D.BASE_LEVELS = [1, 2, 3, 4, 5, 6].map(n => [0, 'Level ' + n]);
  // 各种避难所的路线：2、4、6 级固定，3、5 级二选一。效果：def 防御 cap 仓库 beds 床位 food/water/power/scrap 每天产出 scav 搜刮战力 morale 每天士气
  D.SH_ROUTES = {
    apartment: { dir: '往上下扩张，人多',
      2: { name: '打通隔壁', eff: { cap: 15, beds: 2 } },
      3: [{ name: '封锁楼梯间', eff: { def: 15 } }, { name: '开放给住户', eff: { beds: 4, morale: 1 } }],
      4: { name: '占下整层', eff: { cap: 20, def: 8 } },
      5: [{ name: '楼顶狙击阵地', eff: { def: 20 } }, { name: '空中连廊', eff: { scav: 15, cap: 20 } }],
      6: { name: '占下整栋楼', eff: { beds: 8, def: 20, cap: 30 } } },
    villa: { dir: '往外扩张，生产和舒适',
      2: { name: '加高围墙', eff: { def: 10 } },
      3: [{ name: '高墙铁门', eff: { def: 15 } }, { name: '开放式农庄', eff: { food: 2 } }],
      4: { name: '温室庭院', eff: { food: 2, morale: 1 } },
      5: [{ name: '私人发电站', eff: { power: 1 } }, { name: '招待所', eff: { beds: 6, morale: 1 } }],
      6: { name: '庄园', eff: { food: 3, def: 20, cap: 30 } } },
    bunker: { dir: '往下挖，防御和隐蔽',
      2: { name: '挖出第二层', eff: { cap: 25 } },
      3: [{ name: '加厚混凝土', eff: { def: 20 } }, { name: '秘密通道', eff: { scav: 12 } }],
      4: { name: '挖出第三层', eff: { cap: 30, beds: 4 } },
      5: [{ name: '地下军械库', eff: { def: 15, scav: 10 } }, { name: '地下农场', eff: { food: 3 } }],
      6: { name: '地下城', eff: { beds: 10, cap: 40, def: 20 } } },
    farmhouse: { dir: '粮食自给',
      2: { name: '扩田', eff: { food: 2 } },
      3: [{ name: '围栏和陷阱', eff: { def: 15 } }, { name: '大棚', eff: { food: 3 } }],
      4: { name: '粮仓', eff: { cap: 25, food: 1 } },
      5: [{ name: '酿酒坊', eff: { morale: 2 } }, { name: '水坝和水车', eff: { water: 3, power: 1 } }],
      6: { name: '村落', eff: { beds: 8, food: 3, def: 15 } } },
    factory: { dir: '重工业，材料自给',
      2: { name: '清理车间', eff: { cap: 20 } },
      3: [{ name: '钢板围墙', eff: { def: 18 } }, { name: '车间流水线', eff: { scrap: 2 } }],
      4: { name: '发电机房', eff: { power: 1, cap: 20 } },
      5: [{ name: '装甲车间', eff: { scav: 15, def: 10 } }, { name: '回收厂', eff: { scrap: 4 } }],
      6: { name: '工业堡垒', eff: { def: 25, beds: 8, cap: 30 } } },
    boat: { dir: '机动和撤离',
      2: { name: '修好主机', eff: { scav: 10 } },
      3: [{ name: '武装船', eff: { def: 15 } }, { name: '捕鱼船', eff: { food: 3 } }],
      4: { name: '加装舱室', eff: { beds: 4, cap: 20 } },
      5: [{ name: '远洋改造', eff: { scav: 15 } }, { name: '水上集市', eff: { morale: 1, food: 1, water: 2 } }],
      6: { name: '船队', eff: { def: 20, beds: 6, cap: 30 } } },
    tower: { dir: '侦察和远程',
      2: { name: '封锁电梯', eff: { def: 12 } },
      3: [{ name: '狙击巢', eff: { def: 18 } }, { name: '信号中心', eff: { scav: 12 } }],
      4: { name: '占据楼层', eff: { cap: 25, beds: 4 } },
      5: [{ name: '空中观察站', eff: { def: 10, scav: 10 } }, { name: '停机坪', eff: { beds: 4, morale: 1 } }],
      6: { name: '制高点', eff: { def: 25, cap: 30 } } },
  };
  const EFF_NAMES = { def: '防御', cap: '仓库', beds: '床位', food: '每天食物', water: '每天饮水', power: '每天电力', scrap: '每天废料', scav: '搜刮战力', morale: '每天士气' };
  D.EFF_NAMES = EFF_NAMES;

  // ======================= 系统空间 =======================
  D.SPACES = {
    vault:       { name: '次元仓库', icon: '📦', desc: ['密室容量 +15 格：不坏、不被偷、不被抢', '密室容量 +30 格', '密室容量 +45 格'] },
    spring:      { name: '灵泉', icon: '⛲', desc: ['每天饮水 +2，全队健康 +2', '每天饮水 +4，全队健康 +4', '每天饮水 +6，全队健康 +6'] },
    field:       { name: '灵田', icon: '🌱', desc: ['每天新鲜蔬菜 +2，冬天照长', '每天新鲜蔬菜 +4', '每天新鲜蔬菜 +6'] },
    timehut:     { name: '时间小屋', icon: '⏳', desc: ['每天早上体力 +20', '再加：全队疲劳每天 -10', '再加：每两天多 1 个行动点'] },
    training:    { name: '训练场', icon: '🏋️', desc: ['夜战每人战力 +1，清剿小队每人 +3', '夜战每人 +2，清剿每人 +6', '夜战每人 +3，清剿每人 +9'] },
    observatory: { name: '观测台', icon: '🔮', desc: ['雷达等级 +1', '雷达 +2；夜袭和尸潮弱 5%', '雷达满级；夜袭和尸潮弱 10%'] },
    barrier:     { name: '避难结界', icon: '🛡️', desc: ['防御不够时自动张开：今晚的尸群削弱四成（冷却 12 天）', '冷却 9 天', '冷却 6 天'] },
    forge:       { name: '系统工坊', icon: '🔬', desc: ['你自己战力 +2；修理效果 +10%', '战力 +4；修理 +20%', '战力 +6；修理 +30%'] },
  };
  D.SPACE_COST = [null, { pts: 120, core: [1, 2] }, { pts: 150, core: [2, 2] }, { pts: 250, core: [3, 1] }];

  // ======================= 生产设施 & 水泥 =======================
  Object.assign(B, {
    sawmill: { cat: 'prod', name: '木工坊', icon: '🪚', cost: { board: 2, steel: 1, parts: 1 }, skill: ['handy', 'mechanic'], desc: '每天自动把 2 堆废料做成 1 套木板' },
    furnace: { cat: 'prod', name: '熔炉', icon: '🔥', cost: { board: 2, steel: 1, parts: 2 }, lv: 2, skill: ['mechanic', 'handy'], desc: '每天自动把 3 堆废料熔成 1 块钢板（烧 1 份木炭或 1 堆废料）' },
    kiln:    { cat: 'prod', name: '水泥窑', icon: '🧱', cost: { board: 3, steel: 1, scrap: 4 }, lv: 3, skill: ['handy'], desc: '每天自动用 2 堆废料 + 2 份水烧出 1 袋水泥（Level 4 以上的升级要用）' },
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
      if (!C) return '已经是最高级';
      if (s.phase !== 'survival') return '末日后才能扩建';
      if (s.shBuild) return '正在施工';
      if (C.pre === 'clear2' && (s.stats.cleared || 0) < 2) return `需要：${D.SH_PRE.clear2}`;
      if (C.pre === 'friend' && (!this.facRepMax || this.facRepMax() < 20)) return `需要：${D.SH_PRE.friend}`;
      if (C.pre === 'ally' && (!this.facRepMax || this.facRepMax() < 60)) return `需要：${D.SH_PRE.ally}`;
      if (C.pre === 'day70' && s.sDay < 70) return `需要：${D.SH_PRE.day70}`;
      const p = this.payWhy(C.mat); if (p) return p;
      if (this.coreCount(C.core[0]) < C.core[1]) return `缺 ${C.core[1] - this.coreCount(C.core[0])} 颗${D.CORE_TIERS[C.core[0]].name}`;
      if (s.points < C.pts) return `积分不够（要 ${C.pts}）`;
      return null;
    },
    async shUpgrade() {
      const s = this.s; if (this.busy) return; const why = this.shUpWhy(); if (why) { this.io.toast(why); return; }
      const L = this.shLv() + 1; const C = D.SH_COST[L]; const R = D.SH_ROUTES[s.shelter.id] || {};
      const x = R[L]; let pick = 0;
      this.busy = true;
      try {
        if (Array.isArray(x)) {
          const effT = e => Object.keys(e).map(k => `${EFF_NAMES[k]} +${e[k]}`).join('，');
          const i = await this.choose(`Level ${L} · 二选一`, `系统：「这一级，你想往哪个方向扩建？选了就不能改。」`, x.map(o => ({ label: o.name, desc: effT(o.eff) })).concat([{ label: '算了', desc: '' }]), '🏗️');
          if (i < 0 || i >= x.length) return;
          pick = i;
        }
        const nm = Array.isArray(x) ? x[pick].name : x ? x.name : '';
        const i2 = await this.choose(`申请扩建到 Level ${L}`, `${nm ? `扩建项目：${nm}\n` : ''}消耗：${this.goodsText(C.mat)} + ${C.core[1]} 颗${D.CORE_TIERS[C.core[0]].name} + ${C.pts} 积分\n施工 ${C.days} 天（派队员「协助扩建」能更快）。\n\n⚠ 施工期间墙是拆开的：防御下降两成，噪音 +1。`, [{ label: '开工', desc: '' }, { label: '算了', desc: '' }], '🏗️');
        if (i2 !== 0) return;
        this.pay(C.mat); this.addCoreN(C.core[0], -C.core[1]); s.points -= C.pts;
        s.shBuild = { to: L, done: 0, need: C.days, pick };
        this.io.sfx('glitch');
        await this.io.system(`【系统 · 避难所扩建】\n\n申请已受理。目标：Level ${L}${nm ? `「${nm}」` : ''}。\n预计 ${C.days} 天完工。\n\n施工期间请注意防守。${this.shLore(L)}`);
        this.log(`🏗️ 系统开始扩建避难所 → Level ${L}${nm ? `「${nm}」` : ''}（${C.days} 天）。`, 'event');
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    shLore(L) {
      return ['', '', '', '\n\n（系统的声音停顿了一下：「……宿主的生存时间，已超过上一位样本。」）', '\n\n（「#0427 号样本记录更新。观测继续。」）', '\n\n（「你问我为什么帮你？……因为你还没有放弃。」）', '\n\n（「最后一级。这座城里，已经没有比这里更安全的地方了。」）'][L] || '';
    },
    shDaily() {
      const s = this.s; if (!s.shBuild) return;
      const helpers = s.team.filter(m => m.work === 'shup' && this.canWork && this.canWork(m)).length;
      s.shBuild.done += 1 + helpers * 0.5;
      if (s.shBuild.done >= s.shBuild.need) {
        const L = s.shBuild.to; s.shPick = s.shPick || {}; s.shPick[L] = s.shBuild.pick || 0; s.shLv = L; s.shBuild = null;
        s.team.forEach(m => { if (m.work === 'shup') m.work = null; });
        const R = D.SH_ROUTES[s.shelter.id]; const x = R && R[L]; const nm = x ? (Array.isArray(x) ? x[s.shPick[L]].name : x.name) : '';
        this.log(`🏰 避难所升到 Level ${L}${nm ? `「${nm}」` : ''}！设施位 ${this.facSlots()}，防御上限、仓库、床位都提高了，还多了一个系统空间位。`, 'big');
        this.points(40, '避难所升级'); this.morale(6);
      } else this.log(`🏗️ 扩建进度 ${Math.round(s.shBuild.done * 10) / 10}/${s.shBuild.need} 天${helpers ? `（${helpers} 个队员在帮忙）` : ''}。`, 'dim');
    },

    // ---------------- 系统空间 ----------------
    spaceLv(k) { const s = this.s; return (s && s.spaces && s.spaces[k]) || 0; },
    spaceSlots() { return this.shLv(); },
    spaceUsed() { const sp = this.s.spaces || {}; return Object.keys(sp).filter(k => sp[k]).length; },
    spaceWhy(k) {
      const s = this.s; const lv = this.spaceLv(k); const C = D.SPACE_COST[lv + 1];
      if (!C) return '已满级';
      if (s.phase !== 'survival') return '末日后才能开辟';
      if (!lv && this.spaceUsed() >= this.spaceSlots()) return '空间位满了（升级避难所多一个）';
      if (this.coreCount(C.core[0]) < C.core[1]) return `缺 ${C.core[1] - this.coreCount(C.core[0])} 颗${D.CORE_TIERS[C.core[0]].name}`;
      if (s.points < C.pts) return `积分不够（要 ${C.pts}）`;
      return null;
    },
    async spaceUp(k) {
      const s = this.s; if (this.busy) return; const why = this.spaceWhy(k); if (why) { this.io.toast(why); return; }
      const lv = this.spaceLv(k); const C = D.SPACE_COST[lv + 1]; const X = D.SPACES[k];
      this.busy = true;
      try {
        this.addCoreN(C.core[0], -C.core[1]); s.points -= C.pts; s.spaces = s.spaces || {}; s.spaces[k] = lv + 1;
        this.io.sfx('glitch');
        await this.io.system(lv ? `【系统空间 · ${X.name} Lv${lv + 1}】\n\n${X.desc[lv]}` : `【系统空间开辟：${X.name}】\n\n空气像水面一样晃了一下，墙上多出了一扇只有你看得见的门。\n\n${X.desc[0]}`);
        this.log(`${X.icon} 系统空间「${X.name}」${lv ? `升到 Lv${lv + 1}` : '开辟完成'}：${X.desc[lv]}`, 'sys');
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
      if (built(s, 'sawmill') && this.spare('scrap') >= 2) { this.take('scrap', 2); if (this.add('board', 1)) made.push('🪵木板×1'); }
      if (built(s, 'furnace') && this.spare('scrap') >= 3 && (this.spare('firewood') || this.spare('scrap') >= 4)) { this.take('scrap', 3); if (this.spare('firewood')) this.take('firewood', 1); else this.take('scrap', 1); if (this.add('steel', 1)) made.push('🔩钢板×1'); }
      if (built(s, 'kiln') && this.spare('scrap') >= 2 && this.waterTotal() >= 4) { this.take('scrap', 2); this.useWater(2); if (this.add('cement', 1)) made.push('🪨水泥×1'); }
      if (made.length) this.log(`🏭 生产设施：${made.join('、')}。`, 'dim');
      // 维护：Level 3 起每天要一点材料，缺了就慢慢损坏
      const up = Math.floor((this.shLv() - 1) / 2);
      if (up > 0) {
        if (this.spare('scrap') >= up) this.take('scrap', up);
        else { s.shelter.wear += this.shLv(); if (s.sDay % 3 === 0) this.log(`🏚️ 避难所太大，维护的废料不够（每天要 ${up} 堆），墙在慢慢损坏。`, 'bad'); }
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
    if (!built(s, k) && !(s.projects && s.projects[k]) && this.buildCount() + Object.keys(s.projects || {}).length >= this.facSlots()) return `设施位满了（${this.facSlots()} 个）`;
    return null;
  });
  wrap('assignWhy', function (o, a) {
    const r = o.apply(this, a); if (r) return r;
    const s = this.s; const k = a[0];
    if (!this.projOf(k) && this.buildCount() + Object.keys(s.projects || {}).length >= this.facSlots()) return `设施位满了（${this.facSlots()} 个）`;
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
      this.log('🛡️ 避难结界张开了：一层看不见的膜罩住了整个据点，尸群撞上去，像撞进了泥里。（今晚的尸群削弱四成）', 'sys');
    }
    return o.apply(this, a);
  });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); if (this.s.phase === 'survival') this.shMorning(); return r; });
})(typeof window !== 'undefined' ? window : globalThis);
