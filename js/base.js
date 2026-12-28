/* 据点与物资：设施（分类 / 等级 / 专属）、床位、隔离室、密室、囚室、噪音气味卫生、
 * 新鲜食物与加工、设备耐久与修理、仓库账本 / 保底 / 消耗规则、一键日常。
 * 在 longgame.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const EV = root.GameEvents;
  const P = root.GameEngine.prototype;
  const { ITEMS, SHELTERS } = D;
  const A3 = D.ACTS[2].from, A4 = D.ACTS[3].from;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const has = (s, id, n = 1) => (s.inv[id] || 0) >= n;
  const B = D.BUILDS;
  const built = (s, k) => !!(s.builds && s.builds[k]);

  // ======================= 设施 =======================
  D.FAC_CATS = [['all', '全部'], ['def', '防御'], ['prod', '生产'], ['life', '生活'], ['med', '医疗'], ['roof', '屋顶'], ['special', '专属']];
  const CATS = { watchtower: 'def', killzone: 'def', wall: 'def', greenhouse: 'prod', workshop: 'prod', cistern: 'prod', infirmary: 'med', lounge: 'life', cellar: 'life', antenna: 'roof' };
  Object.keys(CATS).forEach(k => { B[k].cat = CATS[k]; });
  B.wall.lv = 2;
  const yard = s => !!SHELTERS[s.shelter.id].yard;
  Object.assign(B, {
    isolation:  { cat: 'med', name: '隔离室', icon: '🚪', cost: { board: 2, steel: 1 }, desc: '被咬的队员关进来观察：不再受感染伤害，每天有机会自愈。没隔离的感染者，夜里可能在屋里尸变' },
    stash:      { cat: 'life', name: '密室', icon: '🗝️', cost: { board: 2 }, desc: '藏 20 格物资：小偷偷不到，黑虎帮抢不走，丧尸冲进来也毁不掉' },
    prison:     { cat: 'def', name: '囚室', icon: '⛓️', cost: { steel: 2, board: 1 }, lv: 2, desc: '关押抓到的黑虎帮、小偷和内鬼（最多 3 人）：审问、换赎金、感化、放走或处决' },
    bunks:      { cat: 'life', name: '上下铺', icon: '🛏️', cost: { board: 2 }, desc: '床位 +2' },
    tents:      { cat: 'life', name: '院子帐篷', icon: '⛺', cost: { board: 1, sleepbag: 1 }, need: s => (yard(s) ? null : '需要院子'), desc: '床位 +3' },
    dorm:       { cat: 'life', name: '集体宿舍', icon: '🏘️', cost: { board: 4, steel: 1 }, lv: 3, desc: '床位 +4' },
    soundproof: { cat: 'life', name: '隔音房', icon: '🔇', cost: { board: 3 }, desc: '把发电机关进去：噪音 -4' },
    garbagepit: { cat: 'life', name: '垃圾坑', icon: '🗑️', cost: { board: 1 }, desc: '垃圾埋起来：气味 -3' },
    shower:     { cat: 'life', name: '淋浴间', icon: '🚿', cost: { board: 1, steel: 1 }, desc: '每天卫生 +6（用掉 1 份水）' },
    latrine:    { cat: 'life', name: '旱厕', icon: '🚽', cost: { board: 1 }, desc: '卫生下降慢 40%' },
    smokehouse: { cat: 'prod', name: '熏肉房', icon: '🥓', cost: { board: 2, steel: 1 }, desc: '把新鲜食物熏成腊肉，放多久都不坏（每天一次，烧 1 箱木炭或 1 套木板）；气味 +2' },
    pickle:     { cat: 'prod', name: '腌菜缸', icon: '🫙', cost: { board: 1 }, desc: '把新鲜的菜腌成咸菜，放多久都不坏（每天一次）' },
    icecellar:  { cat: 'prod', name: '冰窖', icon: '🧊', cost: { board: 3 }, lv: 2, desc: '冬天存冰：新鲜食物多放 3 天；酷暑时拿冰降温，不用多喝水' },
    mushroom:   { cat: 'prod', name: '蘑菇房', icon: '🍄', cost: { board: 2, seeds: 1 }, desc: '每天 +2 份新鲜蘑菇，冬天照长' },
    rabbit:     { cat: 'prod', name: '兔笼', icon: '🐇', cost: { board: 2, wire: 1 }, desc: '每天 +1 份兔肉；有温室喂草再 +1' },
    fishpond:   { cat: 'prod', name: '鱼池', icon: '🐟', cost: { board: 2, steel: 1 }, need: s => (built(s, 'greenhouse') ? null : '需要先建温室'), desc: '和温室做鱼菜共生：每天 +2 份鱼' },
    beehive:    { cat: 'prod', name: '蜂箱', icon: '🐝', cost: { board: 1, candy: 1 }, need: s => (yard(s) || built(s, 'greenhouse') ? null : '需要院子或温室'), desc: '每 5 天产 1 罐蜂蜜；每天士气 +1' },
    bikegen:    { cat: 'prod', name: '自行车发电机', icon: '🚲', cost: { steel: 1, parts: 1 }, desc: '每天可以蹬车发 1 天的电（体力 -20）。会磨损' },
    windmill:   { cat: 'prod', name: '风力发电机', icon: '🌀', cost: { steel: 2, parts: 2, battery: 1 }, lv: 2, desc: '刮风天自动发 1 天的电（大约一半的日子）。会磨损' },
    logs:       { cat: 'def', name: '滚木礌石', icon: '🪵', cost: { board: 3 }, desc: '夜战：墙边丧尸扎堆时砸下去，每晚 2 次' },
    flamer:     { cat: 'def', name: '火焰喷射口', icon: '🔥', cost: { steel: 2, parts: 1 }, lv: 2, desc: '夜战：持续烧贴墙的丧尸；每晚消耗 1 桶柴油（没柴油不工作）' },
    lure:       { cat: 'def', name: '声光诱饵', icon: '📢', cost: { battery: 1, parts: 1 }, desc: '有电的夜里，把一成多的尸群引去别的街（夜袭 -12%）' },
    camo:       { cat: 'def', name: '伪装网', icon: '🎋', cost: { wire: 1, tissue: 1 }, desc: '夜袭 -5%；噪音 -2；黑虎帮更难盯上你' },
    tunnel:     { cat: 'def', name: '逃生地道', icon: '⛏️', cost: { board: 3, steel: 1 }, ap: 2, lv: 2, desc: '一整天的工程：防线被突破时，受伤和物资损失减半' },
    sniper:     { cat: 'roof', name: '屋顶狙击位', icon: '🎯', cost: { board: 2, steel: 1 }, desc: '居高临下：弩和枪的夜战伤害 +25%' },
    helipad:    { cat: 'roof', name: '停机坪', icon: '🚁', cost: { board: 4, steel: 2 }, lv: 3, desc: '最后撤离时直升机能直接降落：通关结局 +60 分' },
    beacon:     { cat: 'roof', name: '信号灯', icon: '🔦', cost: { battery: 1, steel: 1 }, desc: '更容易遇到幸存者（+8%），更容易结盟；噪音 +1' },
    // ---- 每种据点的专属改造 ----
    breakwall:  { cat: 'special', only: ['apartment'], name: '打通隔壁', icon: '🔨', cost: { steel: 1, board: 2 }, desc: '把隔壁空房打通：仓库 +30 格，床位 +2' },
    sealstairs: { cat: 'special', only: ['apartment'], name: '封锁楼道', icon: '🚧', cost: { board: 3, steel: 2 }, desc: '整层楼变成堡垒：防御 +18' },
    pool:       { cat: 'special', only: ['villa'], name: '泳池蓄水', icon: '🏊', cost: { tablet: 1, board: 1 }, desc: '每天 +3 份水（酸雨天除外）' },
    warcar:     { cat: 'special', only: ['villa'], name: '车库战车', icon: '🚙', cost: { steel: 3, parts: 2 }, desc: '把车焊成战车：搜刮战力 +10' },
    airfilter:  { cat: 'special', only: ['bunker'], name: '空气过滤', icon: '🌬️', cost: { parts: 2, steel: 1 }, desc: '尸雾天夜袭不加强；卫生下降慢 20%' },
    nuke:       { cat: 'special', only: ['bunker'], name: '核电池', icon: '☢️', cost: { parts: 3, battery: 2 }, lv: 3, desc: '人防工程留下的老电池组：每天 +2 天的电' },
    biogas:     { cat: 'special', only: ['farmhouse'], name: '沼气池', icon: '♨️', cost: { board: 2, steel: 1 }, desc: '每天 +1 天的电；气味 -2' },
    barn:       { cat: 'special', only: ['farmhouse'], name: '牲畜棚', icon: '🐄', cost: { board: 3 }, desc: '每天 +2 份新鲜的肉蛋奶' },
    line:       { cat: 'special', only: ['factory'], name: '生产线', icon: '🏭', cost: { steel: 2, parts: 2 }, desc: '工坊一次最多做 6 样' },
    forklift:   { cat: 'special', only: ['factory'], name: '叉车堵门', icon: '🚜', cost: { diesel: 1, parts: 1 }, desc: '防御 +15' },
    nets:       { cat: 'special', only: ['boat'], name: '渔网升级', icon: '🎣', cost: { wire: 1, board: 1 }, desc: '每天 +3 份鱼' },
    cabin:      { cat: 'special', only: ['boat'], name: '船舱扩建', icon: '🛶', cost: { board: 3, steel: 1 }, desc: '床位 +3，仓库 +20 格' },
    shafttrap:  { cat: 'special', only: ['tower'], name: '电梯井陷阱', icon: '🕳️', cost: { board: 2, nailtrap: 2 }, desc: '防御 +15' },
    rooftower:  { cat: 'special', only: ['tower'], name: '天台信号塔', icon: '📶', cost: { steel: 2, battery: 1 }, desc: '电台进度 +1；更容易联系上别的势力' },
  });
  D.BASE_LEVELS = [[0, '藏身处'], [3, '营地'], [7, '据点'], [12, '堡垒'], [18, '城寨']];

  // ======================= 耐久 =======================
  // wear：每天 / 每次使用掉多少；breakdown：低于 20% 时每天出故障的概率
  D.DURABLE = {
    generator: { name: '发电机' }, solar: { name: '太阳能板' }, purifier: { name: '净水器' }, raincollector: { name: '雨水桶' },
    radio: { name: '电台' }, drone: { name: '无人机' }, walkie: { name: '对讲机' }, flashlight: { name: '强光手电' },
    bat: {}, axe: {}, crossbow: {}, spear: {}, machete: {}, pistol: {}, shotgun: {}, armor: {}, gasmask: {},
  };
  D.FAC_DUR = { windmill: 1, bikegen: 1 };
  const effOf = d => (d >= 50 ? 1 : d >= 20 ? 0.75 : d > 0 ? 0.5 : 0);

  Object.assign(P, {
    // ---------------- 设施 ----------------
    facAllowed(k) { const F = B[k]; return !F.only || F.only.indexOf(this.s.shelter.id) >= 0; },
    facWhy(k) {
      const s = this.s; const F = B[k];
      if (built(s, k)) return '已建成';
      if (!this.facAllowed(k)) return '这个据点盖不了';
      const proj = s.projects && s.projects[k];   // 已经派人开工的：材料付过了
      if (!proj) {
        if (F.lv && this.baseLevel().lv < F.lv) return `据点要升到「${D.BASE_LEVELS[F.lv - 1][1]}」`;
        const n = F.need && F.need(s, this); if (n) return n;
      }
      const c = this.crewWhy && this.crewWhy(k); if (c) return c;
      if (!proj) { const p = this.payWhy(F.cost); if (p) return p; }
      if (s.phase !== 'survival') return '末日后才能建';
      if ((F.ap || 1) > s.ap) return `需要 ${F.ap || 1} 个行动点`;
      if (s.stamina < 25) return '体力不足';
      return null;
    },
    facList(cat) { return Object.keys(B).filter(k => this.facAllowed(k) && (!cat || cat === 'all' || B[k].cat === cat)); },
    buildWhy() { return this.facList().every(k => built(this.s, k)) ? '能盖的都盖好了' : null; },
    baseLevel() {
      const n = this.buildCount(); let lv = 1;
      D.BASE_LEVELS.forEach((x, i) => { if (n >= x[0]) lv = i + 1; });
      const next = D.BASE_LEVELS[lv];
      return { lv, name: D.BASE_LEVELS[lv - 1][1], n, next: next ? next[0] : null, nextName: next ? next[1] : null };
    },
    async buildFac(k) {
      const F = B[k]; if (!F) return;
      const why = this.facWhy(k); if (why) { this.io.toast(why); return; }
      await this.runCustom({ ap: F.ap || 1, stamina: 25 }, async () => { this.finishBuild(k); return { ap: F.ap || 1 }; });
    },
    finishBuild(k) {
      const s = this.s; const F = B[k]; const lv0 = this.baseLevel().lv;
      if (s.projects && s.projects[k]) {             // 派人盖的：材料开工时付过了，干活的人回来休息
        delete s.projects[k];
        s.team.forEach(m => { if (m.work === 'build' && m.proj === k) { m.work = null; m.proj = null; } });
      } else this.pay(F.cost);
      s.builds[k] = s.sDay; s.stats.builds = (s.stats.builds || 0) + 1;
      if (D.FAC_DUR[k]) { s.fdur = s.fdur || {}; s.fdur[k] = 100; }
      if (k === 'warcar') s.flags.warCar = true;
      this.io.sfx('coin');
      this.log(`${F.icon} ${F.name}建好了！${F.desc}`, 'good');
      this.points(15, '据点建设');
      const L = this.baseLevel();
      if (L.lv > lv0) { this.log(`🏰 据点升级：「${L.name}」（${L.n} 座设施）。解锁了新的设施。`, 'big'); this.points(30, '据点升级'); this.morale(5); }
      if (this.buildCount() === 3) this.log('[sys]📜 据点已经有 3 座设施了。「末世领主」的条件又近了一步。');
    },
    // 原来的「据点建设」行动：按分类列出能建的
    async doBuild() {
      const s = this.s; this.ensureLong();
      const ids = this.facList().filter(k => !built(s, k)).sort((a, b) => (this.facWhy(a) ? 1 : 0) - (this.facWhy(b) ? 1 : 0));
      const opts = ids.map(k => { const F = B[k]; const why = this.facWhy(k); const pj = s.projects && s.projects[k]; return { label: `${F.icon} ${F.name}${(F.ap || 1) > 1 ? '（一整天）' : ''}${pj ? '（已开工）' : ''}`, desc: `${pj ? `材料已付，进度 ${pj.done}/${pj.need}，亲自完工` : this.goodsText(F.cost)} · ${F.desc}`, disabled: !!why, reason: why }; });
      opts.push({ label: '算了', desc: '不消耗行动' });
      const i = await this.choose('据点建设', `据点：${this.baseLevel().name}（${this.buildCount()} 座设施）`, opts, '🏗️');
      if (i < 0 || i >= ids.length || opts[i].disabled) return false;
      this.finishBuild(ids[i]);
      return { ap: B[ids[i]].ap || 1 };
    },
    goodsText(o) { return Object.keys(o).map(k => `${ITEMS[k].icon}${ITEMS[k].name}×${o[k]}`).join(' + '); },
    craftLimit() { return built(this.s, 'line') ? 6 : 3; },

    // ---------------- 床位 ----------------
    bedsTotal() {
      const s = this.s; const b = s.builds || {};
      return (SHELTERS[s.shelter.id].beds || 4) + (b.bunks ? 2 : 0) + (b.tents ? 3 : 0) + (b.dorm ? 4 : 0) + (b.breakwall ? 2 : 0) + (b.cabin ? 3 : 0);
    },
    bedsUsed() { return 1 + this.s.team.filter(m => !m.iso).length; },

    // ---------------- 隔离室 ----------------
    isoCap() { return built(this.s, 'isolation') ? 2 : 0; },
    isoList() { return this.s.team.filter(m => m.iso); },
    isolate(uid) {
      const s = this.s; const m = this.memUid(uid); if (!m) return;
      if (!this.isoCap()) { this.io.toast('还没有隔离室'); return; }
      if (this.isoList().length >= this.isoCap()) { this.io.toast('隔离室满了'); return; }
      m.iso = 1; m.isoStart = s.sDay; m.hide = s.sDay;
      this.log(`🚪 ${m.name}搬进了隔离室。门从外面插上了。`, 'event'); this.refresh(); this.save();
    },
    release(uid) {
      const m = this.memUid(uid); if (!m || !m.iso) return;
      m.iso = 0; m.hide = 0;
      this.log(`🚪 ${m.name}从隔离室出来了。${m.infected ? '伤口还没好，大家离 TA 远远的。' : ''}`, m.infected ? 'bad' : 'good'); this.refresh(); this.save();
    },

    // ---------------- 密室 ----------------
    stashCap() { return built(this.s, 'stash') ? 20 : 0; },
    stashUsed() { const st = this.s.stash || {}; let u = 0; for (const k in st) u += st[k] * ITEMS[k].space; return u; },
    stashMove(id, n, into) {
      const s = this.s; s.stash = s.stash || {};
      if (into) {
        const room = Math.floor((this.stashCap() - this.stashUsed()) / ITEMS[id].space);
        n = Math.min(n, this.count(id), room); if (n <= 0) { this.io.toast(room <= 0 ? '密室放满了' : '没有了'); return 0; }
        // 有耐久的东西：把被拿走的那几件的耐久一起记进密室，拿出来时还原（以前进出一趟就变回 100%）
        if (D.DURABLE && D.DURABLE[id]) { const a = this.durArr(id).slice(); s.stashDur = s.stashDur || {}; s.stashDur[id] = (s.stashDur[id] || []).concat(a.slice(a.length - n)); }
        this._noLg = true; try { this.take(id, n); } finally { this._noLg = false; }
        s.stash[id] = (s.stash[id] || 0) + n;
      } else {
        n = Math.min(n, s.stash[id] || 0, Math.floor(this.free() / ITEMS[id].space)); if (n <= 0) { this.io.toast('仓库放不下'); return 0; }
        s.stash[id] -= n; if (!s.stash[id]) delete s.stash[id];
        const durable = D.DURABLE && D.DURABLE[id]; const before = durable ? this.durArr(id).slice() : null;
        this._noLg = true; try { this.add(id, n); } finally { this._noLg = false; }
        if (durable) { const pool = (s.stashDur && s.stashDur[id]) || []; const vals = pool.splice(Math.max(0, pool.length - n), n); while (vals.length < n) vals.push(100); s.dur = s.dur || {}; s.dur[id] = before.concat(vals).sort((x, y) => y - x).slice(0, this.count(id)); if (s.stashDur && !pool.length) delete s.stashDur[id]; }
      }
      this.refresh(); this.save(); return n;
    },

    // ---------------- 囚室 ----------------
    prisonCap() { return built(this.s, 'prison') ? 3 : 0; },
    capture(p) {
      const s = this.s; s.prisoners = s.prisoners || [];
      if (!this.prisonCap() || s.prisoners.length >= this.prisonCap()) return false;
      s.pid = (s.pid || 0) + 1;
      s.prisoners.push(Object.assign({ pid: s.pid, day: s.sDay, loyal: 0, asked: false }, p));
      this.log(`⛓️ ${p.icon || '🧍'}${p.name}被关进了囚室。`, 'event');
      return true;
    },
    prisonOpts(pr) {
      const s = this.s; const done = pr.done === s.sDay;
      return [
        { id: 'ask', label: '审问', desc: pr.asked ? '能问的都问出来了' : '逼问情报；善恶 -1', disabled: pr.asked || done },
        { id: 'ransom', label: '换赎金', desc: '黑虎帮会拿粮和子弹来换人', disabled: pr.kind !== 'gang' || !!s.flags.gangDone || done },
        { id: 'convert', label: `感化（${pr.loyal}/100）`, desc: '每天聊一聊、多给口饭：到 100 就收编', disabled: done },
        { id: 'free', label: '放走', desc: '善恶 +3' },
        { id: 'kill', label: '处决', desc: '善恶 -8，士气 -3', danger: true },
      ];
    },
    async prisonerAct(pid, act) {
      const s = this.s; const L = s.prisoners || []; const pr = L.find(x => x.pid === pid); if (!pr || this.busy) return;
      const drop = () => { s.prisoners = L.filter(x => x !== pr); };
      if (act === 'ask' && !pr.asked) {
        pr.asked = true; pr.done = s.sDay; this.karma(-1);
        const spy = s.team.find(m => m.nature === 'spy' && m.knownAs !== 'spy');
        if (pr.kind === 'gang' && !s.flags.gangKnown) { s.flags.gangKnown = true; this.log(`⛓️ ${pr.name}熬不住了：「城南旧冷库……老大就在那儿。」🏴 黑虎帮据点已标记。`, 'good'); }
        else if (spy && Math.random() < 0.6) { spy.knownAs = 'spy'; this.log(`⛓️ ${pr.name}冷笑了一声：「你们屋里那个${spy.name}，早就是我们的人了。」`, 'bad'); }
        else if (!s.flags.barracksKnown && s.sDay >= 25) { s.flags.barracksKnown = true; this.log(`⛓️ ${pr.name}说出了城北军营的后门。解锁搜刮地点：🎖️ 城北军营`, 'good'); }
        else { this.add('parts', 1); this.addFood(4); this.log(`⛓️ ${pr.name}供出了一个藏东西的地方。你们挖出了一盒零件和几包吃的。`, 'good'); }
      } else if (act === 'ransom') {
        drop(); this.addFood(10); this.add('ammo', 1); this.points(15, '赎金');
        this.log(`⛓️ 黑虎帮派人送来了 10 份粮和一盒子弹，把${pr.name}领了回去。`, 'good');
      } else if (act === 'convert') {
        pr.done = s.sDay; pr.loyal = Math.min(100, pr.loyal + rint(10, 18) + (built(s, 'lounge') ? 4 : 0) + ((s.karma || 0) >= 20 ? 4 : 0));
        if (this.foodTotal() > 0) this.useFood(1);
        if (pr.loyal >= 100) {
          drop(); this.karma(4, '感化');
          this.recruit({ key: 'convert' + pr.pid, name: pr.name, anon: pr.anon, icon: pr.icon || '🧍', hp: 90, combat: pr.kind === 'gang' ? 3 : 2, desc: '从囚室里走出来的人', nature: { good: 60, selfish: 30, thief: 10 } }, { noCount: true });
        } else this.log(`⛓️ 你给${pr.name}多打了一碗饭，聊了很久。（${pr.loyal}/100）`, 'dim');
      } else if (act === 'free') {
        drop(); this.karma(3); this.log(`⛓️ ${pr.name}走的时候回头看了一眼，什么也没说。`, 'dim');
      } else if (act === 'kill') {
        drop(); this.karma(-8, '处决'); this.morale(-3); this.log(`⛓️ 院子里多了一个土堆。那天晚上，谁也没怎么吃饭。`, 'bad');
      }
      this.refresh(); this.save();
    },

    // ---------------- 环境：噪音 / 气味 / 卫生 ----------------
    noise() {
      const s = this.s; const b = s.builds || {};
      const gen = this.count('generator') && !this.count('solar') ? 3 : this.count('generator') ? 1 : 0;
      return Math.max(0, gen + Math.floor((1 + s.team.length) / 4) + (s.today && s.today.noise || 0) + (b.beacon ? 1 : 0) - (b.soundproof ? 4 : 0) - (b.camo ? 2 : 0));
    },
    smell() {
      const s = this.s; const b = s.builds || {};
      return Math.max(0, Math.floor((1 + s.team.length) / 3) + (b.smokehouse ? 2 : 0) + ((s.hyg == null ? 80 : s.hyg) < 40 ? 2 : 0) + (s.today && s.today.smell || 0) + (this.freshTotal() > 20 ? 1 : 0) - (b.garbagepit ? 3 : 0) - (b.biogas ? 2 : 0));
    },

    // ---------------- 新鲜食物 ----------------
    shelfLife() {
      const s = this.s; const dis = this.disaster ? this.disaster() : null;
      return 4 + (built(s, 'icecellar') && (s.ice || 0) > 0 ? 3 : 0) + (s.sDay >= A3 && s.sDay < A4 ? 3 : 0) + (dis === 'cold' ? 2 : 0) - (dis === 'heat' ? 1 : 0);
    },
    addFresh(n) {
      const s = this.s; n = Math.round(n || 0); if (n <= 0) return;
      // 准备期买的新鲜食物放冰箱：第 5 天买的撑到末日第 4 天，越早买坏得越早
      if (s.phase !== 'survival') { s.fresh = s.fresh || []; s.fresh.push([n, Math.max(0, (s.day || 1) - 1)]); return; }
      s.fresh = s.fresh || []; s.fresh.push([n, s.sDay + this.shelfLife()]);
      this._lg('in', 'food', n);
    },
    freshTotal() { return (this.s.fresh || []).reduce((a, f) => a + f[0], 0); },
    eatFresh(n) {
      const s = this.s; let got = 0; const F = (s.fresh || []).sort((a, b) => a[1] - b[1]);
      while (got < n && F.length) { const t = Math.min(n - got, F[0][0]); F[0][0] -= t; got += t; if (!F[0][0]) F.shift(); }
      if (s.today) s.today.freshAte = (s.today.freshAte || 0) + got;
      return got;
    },
    iceCool() { const s = this.s; if (built(s, 'icecellar') && (s.ice || 0) > 0) { s.ice--; this.log('🧊 从冰窖里拿冰镇水，酷暑里也不用多喝水。', 'dim'); return true; } return false; },
    async processFood(kind) {
      const s = this.s; s.today = s.today || {};
      if (s.today['proc_' + kind]) { this.io.toast('今天已经做过了'); return; }
      const fresh = this.freshTotal();
      if (kind === 'smoke') {
        if (fresh < 5) { this.io.toast('新鲜食物不到 5 份'); return; }
        const fuel = this.count('firewood') ? 'firewood' : this.count('board') ? 'board' : null;
        if (!fuel) { this.io.toast('需要 1 箱木炭或 1 套木板'); return; }
        const n = Math.floor(Math.min(fresh, 10) / 5);
        this.take(fuel, 1); this.eatFresh(n * 5); this._lg('out', 'food', n * 5); this.add('meat', n); s.today.proc_smoke = 1; s.today.smell = (s.today.smell || 0) + 1;
        this.log(`🥓 熏肉房里烟熏火燎了一天：${n * 5} 份新鲜食物熏成了 ${n} 串腊肉。`, 'good');
      } else {
        if (fresh < 4) { this.io.toast('新鲜食物不到 4 份'); return; }
        const n = Math.floor(Math.min(fresh, 8) / 4);
        this.eatFresh(n * 4); this._lg('out', 'food', n * 4); this.add('pickle', n); s.today.proc_pickle = 1;
        this.log(`🫙 ${n * 4} 份菜腌进了缸里，变成 ${n} 坛咸菜。`, 'good');
      }
      this.refresh(); this.save();
    },
    async pedal() {
      const s = this.s; s.today = s.today || {};
      if (!built(s, 'bikegen')) return;
      if (s.today.pedal) { this.io.toast('今天已经蹬过了'); return; }
      if ((s.fdur && s.fdur.bikegen) <= 0) { this.io.toast('自行车发电机坏了，先修'); return; }
      if (s.stamina < 20) { this.io.toast('体力不足'); return; }
      s.today.pedal = 1; this.stam(-20); s.bikePower = Math.min(3, (s.bikePower || 0) + 1); this.wearFac('bikegen', 4);
      this.log('🚲 你在自行车上蹬了一个小时，腿都软了。存下 1 天的电。', 'good'); this.refresh(); this.save();
    },

    // ---------------- 耐久 ----------------
    durArr(id) {
      const s = this.s; s.dur = s.dur || {};
      const n = this.count(id); let a = s.dur[id] || [];
      if (a.length !== n) {
        a = a.slice().sort((x, y) => y - x);
        while (a.length > n) a.pop();
        while (a.length < n) { const nd = s._nextDur && s._nextDur[id]; if (nd) delete s._nextDur[id]; a.push(nd || 100); }
        a.sort((x, y) => y - x); s.dur[id] = a;
      }
      return a;
    },
    durEff(id) { const a = this.durArr(id); return a.length ? effOf(a[0]) : 0; },
    effN(id, n) { return this.durArr(id).slice(0, n).reduce((t, d) => t + effOf(d), 0); },
    wearItem(id, amt, n) {
      const s = this.s; if (s.phase !== 'survival' || !this.count(id)) return;
      const a = this.durArr(id); amt *= s.perks.toolkit ? 0.75 : 1;
      for (let i = 0; i < Math.min(n || 1, a.length); i++) a[i] = Math.max(0, Math.round((a[i] - amt) * 10) / 10);
      const broke = a.filter(d => d <= 0).length;
      if (broke) {
        s.dur[id] = a.filter(d => d > 0).sort((x, y) => y - x);
        this._noLg = true; try { this.take(id, broke); } finally { this._noLg = false; }
        s.broken = s.broken || {}; s.broken[id] = (s.broken[id] || 0) + broke;
        this.log(`💥 ${ITEMS[id].icon}${ITEMS[id].name}彻底坏了！（仓库里能用零件修，或者拆成零件）`, 'bad');
      } else a.sort((x, y) => y - x);
    },
    wearFac(k, amt) {
      const s = this.s; s.fdur = s.fdur || {}; if (s.fdur[k] == null) s.fdur[k] = 100;
      const was = s.fdur[k]; s.fdur[k] = Math.max(0, was - amt * (s.perks.toolkit ? 0.75 : 1));
      if (was > 0 && s.fdur[k] <= 0) this.log(`💥 ${B[k].icon}${B[k].name}坏了，修好之前不能用。`, 'bad');
    },
    repairAmt() { return 40 + (this.hasSkill('mechanic') ? 20 : 0) + (this.hasSkill('handy') ? 10 : 0) + (this.s.perks.toolkit ? 20 : 0); },
    repairWhy() { if (!this.count('parts')) return '没有零件'; if (this.s.stamina < 10) return '体力不足'; return null; },
    repair(id) {
      const s = this.s; const why = this.repairWhy(); if (why) { this.io.toast(why); return; }
      if (D.FAC_DUR[id]) {
        if ((s.fdur[id] || 0) >= 100) return;
        this.take('parts', 1); this.stam(-10); s.fdur[id] = Math.min(100, (s.fdur[id] || 0) + this.repairAmt());
        this.log(`🔧 修好了${B[id].name}（${Math.round(s.fdur[id])}%）。`, 'good');
      } else {
        const a = this.durArr(id); if (!a.length) return;
        const i = a.length - 1; if (a[i] >= 100) { this.io.toast('已经是满耐久'); return; }
        this.take('parts', 1); this.stam(-10); a[i] = Math.min(100, a[i] + this.repairAmt()); a.sort((x, y) => y - x);
        this.log(`🔧 修好了${ITEMS[id].name}（${Math.round(a.find(d => d) || 0)}%）。`, 'good');
      }
      this.refresh(); this.save();
    },
    fixBroken(id) {
      const s = this.s; if (!(s.broken && s.broken[id])) return;
      if (this.count('parts') < 2) { this.io.toast('需要 2 盒零件'); return; }
      if (this.free() < ITEMS[id].space) { this.io.toast('仓库放不下'); return; }
      this.take('parts', 2); this.stam(-10); s.broken[id]--; if (!s.broken[id]) delete s.broken[id];
      s._nextDur = s._nextDur || {}; s._nextDur[id] = 50;
      this._noLg = true; try { this.add(id, 1); } finally { this._noLg = false; }
      this.durArr(id); this.log(`🔧 你把坏掉的${ITEMS[id].name}修好了（50%）。`, 'good'); this.refresh(); this.save();
    },
    scrap(id) {
      const s = this.s; if (!(s.broken && s.broken[id])) return;
      s.broken[id]--; if (!s.broken[id]) delete s.broken[id];
      const n = ['generator', 'solar', 'drone', 'shotgun', 'pistol'].indexOf(id) >= 0 ? 2 : 1;
      this.add('parts', n); this.log(`🪛 把坏掉的${ITEMS[id].name}拆了，拆出 ${n} 盒零件。`, 'dim'); this.refresh(); this.save();
    },
    durWarnings() {
      const out = [];
      Object.keys(D.DURABLE).forEach(id => { if (this.count(id)) { const a = this.durArr(id); if (a[a.length - 1] < 20) out.push(`${ITEMS[id].name} ${Math.round(a[a.length - 1])}%`); } });
      Object.keys(D.FAC_DUR).forEach(k => { if (built(this.s, k) && this.s.fdur && this.s.fdur[k] < 20) out.push(`${B[k].name} ${Math.round(this.s.fdur[k])}%`); });
      return out;
    },

    // ---------------- 账本 ----------------
    _lg(kind, id, n) {
      const s = this.s; if (!s || s.phase !== 'survival' || !n) return;
      s.ledger = s.ledger || {};
      const L = s.ledger[s.sDay] = s.ledger[s.sDay] || { in: {}, out: {}, lost: {} };
      const k = this._lgKind === 'lost' && kind === 'out' ? 'lost' : kind;
      L[k][id] = (L[k][id] || 0) + n;
      if (this._lgTheft) L.theft = 1;
      Object.keys(s.ledger).forEach(d => { if (+d < s.sDay - 6) delete s.ledger[d]; });
    },
    flowAvg(id, kind, days) {
      const s = this.s; const L = s.ledger || {}; let t = 0, c = 0;
      for (let d = s.sDay - (days || 3); d < s.sDay; d++) { if (d < 1) continue; c++; const x = L[d]; if (x) t += (x[kind][id] || 0); }
      return c ? t / c : 0;
    },
    // ---------------- 保底 / 锁定 / 规则 ----------------
    spare(id) { const s = this.s; if (s.lock && s.lock[id]) return 0; return Math.max(0, this.count(id) - ((s.keep && s.keep[id]) || 0)); },
    setKeep(id, n) { const s = this.s; s.keep = s.keep || {}; if (n > 0) s.keep[id] = n; else delete s.keep[id]; this.refresh(); this.save(); },
    toggleLock(id) { const s = this.s; s.lock = s.lock || {}; if (s.lock[id]) delete s.lock[id]; else s.lock[id] = true; this.refresh(); this.save(); },
    rules() { const s = this.s; s.rules = Object.assign({ order: 'cheap', freshFirst: true, autoMorale: true, moraleAt: 70 }, s.rules || {}); return s.rules; },
    setRule(k, v) { this.rules()[k] = v; this.refresh(); this.save(); },
    foodOrder() {
      const base = ['noodle', 'rice', 'meat', 'instant_rice', 'hotpot', 'can', 'biscuit', 'honey', 'pickle'];
      const o = this.s && this.s.rules && this.s.rules.order;
      if (o === 'morale') return ['hotpot', 'meat', 'can'].concat(base.filter(k => ['hotpot', 'meat', 'can'].indexOf(k) < 0));
      if (o === 'space') return ['rice', 'noodle', 'instant_rice', 'pickle', 'meat', 'hotpot', 'can', 'honey', 'biscuit'];
      return base;
    },
    supplyOverview() {
      const s = this.s; const ppl = 1 + s.team.length; const r = this.rationOf().rate;
      const dis = this.disaster ? this.disaster() : null;
      const foodNeed = Math.round(ppl * r * 10) / 10 + (s.prisoners || []).length;
      const waterNeed = dis === 'heat' ? ppl + Math.ceil(ppl / 2) : ppl;
      const fin = this.flowAvg('food', 'in'), win = this.flowAvg('water', 'in');
      const food = this.foodTotal(), water = this.waterTotal();
      const days = (stock, need, inc) => (need - inc <= 0.05 ? Infinity : Math.floor(stock / Math.max(0.1, need - inc)));
      const solar = this.effN('solar', 2) * (1 + (SHELTERS[s.shelter.id].solarBonus || 0));
      const pneed = 1 + (SHELTERS[s.shelter.id].powerExtra || 0);
      const facP = (built(s, 'nuke') ? 2 : 0) + (built(s, 'biogas') ? 1 : 0) + (built(s, 'windmill') && s.fdur && s.fdur.windmill > 0 ? 0.5 : 0);
      const powerSelf = solar + facP >= pneed;
      const meds = this.count('firstaid') + this.count('antibiotic') + this.count('coldmed') + this.count('painkiller');
      return {
        ppl, food, water, fresh: this.freshTotal(), foodNeed, waterNeed, foodIn: fin, waterIn: win,
        foodDays: days(food, foodNeed, fin), waterDays: days(water, waterNeed, win),
        powerDays: powerSelf ? Infinity : this.powerDays() + (s.bikePower || 0), powerSelf,
        wood: this.count('firewood'), winter: s.sDay >= A3 - 3 && s.sDay < A4, meds, parts: this.count('parts'),
        warn: this.durWarnings(),
      };
    },

    // ---------------- 一键日常 ----------------
    async dailyRoutine() {
      const s = this.s; if (!s || this.busy) return [];
      const done = [];
      if (this.signinState && this.signinState().can) { const r = await this.signIn(); if (r) done.push('签到'); }
      if (s.phase === 'survival') {
        let talked = 0;
        this._quietTalk = true;   // 批量谈心不弹对话框
        try { for (const m of s.team.slice()) if (!m.iso && !m.away && !s.today['talk_' + m.uid]) { await this.memberAct(m.uid, 'talk'); talked++; } } finally { this._quietTalk = false; }
        if (talked) done.push(`谈心 ${talked} 人`);
        const R = [['sofa', 'chat'], ['table', 'meeting'], ['desk', 'diary'], ['desk', 'photo'], ['plant', 'water'], ['bath', 'mirror'], ['pet', 'pet'], ['weapons', 'oil'], ['farm', 'water'], ['well', 'draw'], ['net', 'haul']];
        let chores = 0;
        for (const [h, k] of R) {
          let op = null; try { op = this.roomOpts(h).find(x => x.key === k); } catch (e) { op = null; }
          if (op && !op.disabled && !op.used && !op.why && !op.cost && !op.act) { await this.roomDo(h, k); chores++; }
        }
        if (chores) done.push(`房间杂事 ${chores} 件`);
        for (const pr of (s.prisoners || []).slice()) if (pr.done !== s.sDay && pr.loyal < 100) { await this.prisonerAct(pr.pid, 'convert'); }
      }
      this.refresh(); this.save();
      return done;
    },

    // ---------------- 每天早上（同步：在 longMorning 之后） ----------------
    baseMorning() {
      const s = this.s; const b = s.builds || {}; const dis = this.disaster ? this.disaster() : null;
      s.hyg = s.hyg == null ? 80 : s.hyg;
      // 新鲜食物变质
      if (s.fresh && s.fresh.length) {
        const bad = s.fresh.filter(f => f[1] < s.sDay).reduce((a, f) => a + f[0], 0);
        s.fresh = s.fresh.filter(f => f[1] >= s.sDay);
        if (bad) { this._lg('lost', 'food', bad); this.log(`🤢 ${bad} 份新鲜食物放坏了。（熏肉房、腌菜缸、冰窖能保存）`, 'bad'); }
      }
      // 免疫血清要冷藏：断电 3 天就失效
      if (this.count('serum') && s.phase === 'survival') {
        if (s.dark) { s.serumWarm = (s.serumWarm || 0) + 1; if (s.serumWarm >= 3) { const n = this.count('serum'); this.take('serum', n); s.serumWarm = 0; this.log(`🧪 断电太久，${n} 支免疫血清变质了。`, 'bad'); } else this.log(`🧪 没电了，免疫血清在回温（再断 ${3 - s.serumWarm} 天就会失效）。`, 'bad'); }
        else s.serumWarm = 0;
      }
      // 用水标准影响卫生
      if (this.waterRuleOf) { const WR = this.waterRuleOf(); if (WR.hyg) s.hyg = Math.max(0, Math.min(100, s.hyg + WR.hyg)); }
      // 冰窖：冬天存冰
      if (b.icecellar && ((s.sDay >= A3 && s.sDay < A4) || dis === 'cold')) s.ice = Math.min(15, (s.ice || 0) + 2);
      // 生产
      let fr = 0;
      if (b.mushroom) fr += 2;
      if (b.rabbit) fr += 1 + (b.greenhouse ? 1 : 0);
      if (b.fishpond) fr += 2;
      if (b.barn) fr += 2;
      if (b.nets) fr += 3;
      if (fr) { this.addFresh(fr); this.log(`🧺 蘑菇房、兔笼、鱼池这些地方今天产出 ${fr} 份新鲜食物。`, 'dim'); }
      if (b.beehive) { this.morale(1); if ((s.sDay - b.beehive) % 5 === 4) { this.add('honey', 1); this.log('🐝 蜂箱里割下了一罐蜂蜜。', 'good'); } }
      if (b.pool && dis !== 'acid') { this.addWater(3); }
      // 电力设施
      let fp = (b.nuke ? 2 : 0) + (b.biogas ? 1 : 0);
      if (b.windmill && (s.fdur ? s.fdur.windmill : 100) > 0 && Math.random() < 0.5) { fp += 1; this.wearFac('windmill', 1.5); s.today.windy = 1; this.log('🌀 起风了，风车转了一整天。', 'dim'); }
      s.today.facPower = fp;
      // 设备日常磨损 & 故障
      this.wearItem('purifier', 1.2, 2); this.wearItem('raincollector', dis === 'acid' ? 2 : 0.4, 2);
      this.wearItem('drone', 0.8); this.wearItem('walkie', 0.3);
      const g = this.count('generator') ? this.durArr('generator')[0] : 100;
      if (g < 20 && Math.random() < 0.15) { s.today.genDown = 1; this.log('⚙️ 发电机咳了几声，熄火了。今天修不好了——耐久太低，赶紧换零件。', 'bad'); }
      const w = this.durWarnings(); if (w.length && s.sDay % 2 === 0) this.log(`⚠️ 快坏了：${w.join('、')}。仓库里可以用零件修。`, 'bad');
      // 床位
      const over = this.bedsUsed() - this.bedsTotal();
      const bedPen = over > 0 ? Math.min(3, Math.ceil(over / 2)) : 0;
      if (bedPen) { this.morale(-bedPen); if (s.sDay % 3 === 0) this.log(`🛏️ 床位不够，${over} 个人打地铺（士气 -${bedPen}）。可以加建上下铺、帐篷或宿舍。`, 'dim'); }
      // 卫生
      const ppl = this.bedsUsed();
      let dec = 1 + ppl * 0.25 + Math.max(0, over) * 0.3;
      if (b.latrine) dec *= 0.6; if (b.airfilter) dec *= 0.8;
      s.hyg = Math.max(0, s.hyg - dec);
      if (b.shower && this.waterTotal() > 0) { this.useWater(1); s.hyg = Math.min(100, s.hyg + 6); }
      if (s.hyg < 35 && Math.random() < (s.hyg < 15 ? 0.2 : 0.08)) {
        const p = pickOne(this.people()); this.hurt(p.isPlayer ? 'player' : p.ref.uid, 8, 'sick'); this.morale(-1);
        this.log(`🦠 太久没好好洗漱了，${p.name}拉肚子发烧（健康 -8）。卫生 ${Math.round(s.hyg)}。`, 'bad');
      }
      // 士气预警：快崩溃之前提醒一次（每 4 天最多一次）
      if (s.morale < 25 && s.sDay - (s.flags.moraleWarn || -9) >= 4) {
        s.flags.moraleWarn = s.sDay;
        this.log(`[sys]⚠️ 士气只剩 ${s.morale}：连续 3 晚降到 0，队伍就会散。办法：做顿热饭、开家庭会议、洗个澡、发巧克力或咖啡、建活动室、减少打地铺、别让人挨饿。`);
      }
      // 气味
      const sm = this.smell();
      if (sm >= 4 && Math.random() < sm * 0.03) { const f = this.useFood(rint(3, 6)); this.log(`🐀 气味招来了一窝老鼠，啃掉了 ${f} 份食物。（垃圾坑能降气味）`, 'bad'); }
      // 隔离中的人
      this.isoList().forEach(m => { m.hide = s.sDay; });
      // 尸雾 + 空气过滤
      if (dis === 'fog' && b.airfilter) s.tonight = Math.round(s.tonight / 1.2);
    },
    // ---------------- 每天早上（异步：剧情事件之后） ----------------
    async baseAfterMorning() {
      const s = this.s;
      // 隔离室：观察满 3 天还没好，可能尸变
      for (const m of this.isoList()) {
        if (!m.infected) { if (s.sDay - (m.isoStart || s.sDay) >= 1) { m.iso = 0; m.hide = 0; this.log(`🚪 ${m.name}的伤口好了，从隔离室出来了。`, 'good'); } continue; }
        if (s.sDay - (m.isoStart || s.sDay) >= 3 && Math.random() < 0.45) {
          this.io.sfx('hit');
          const i = await this.choose('隔离室', `隔离室的门在半夜被撞得砰砰响。\n\n透过门上的小窗，你看见${m.name}的眼睛变成了灰白色，指甲把门板抓出了一道道白痕。\n\nTA 已经不是 TA 了。`, [
            { label: '亲手结束这一切', desc: '士气 -8' },
            { label: '锁死门，等它自己安静下来', desc: '赌一把：也许还有救，也许它会破门而出' },
          ], '🚪', '_iso');
          if (i === 1 && Math.random() < 0.35) { m.infected = 0; m.hp = Math.max(10, Math.round(m.hpMax * 0.3)); this.log(`🚪 第三天早上，撞门声停了。${m.name}虚弱地敲了敲门：「……是我。」奇迹发生了。`, 'good'); this.morale(8); }
          else if (i === 1) { s.team = s.team.filter(x => x !== m); s.stats.deaths++; this.hurt('all', 10, 'zombie'); this.morale(-12); this.log(`🧟 ${m.name}撞开了门！你们费了好大劲才把它拖出去……`, 'bad'); }
          else { s.team = s.team.filter(x => x !== m); s.stats.deaths++; this.morale(-8); this.log(`🕯️ 你送走了${m.name}。院子里又多了一块木牌。`, 'bad'); }
        }
      }
      // 囚犯逃跑
      for (const pr of (s.prisoners || []).slice()) {
        if (Math.random() < 0.05) {
          s.prisoners = s.prisoners.filter(x => x !== pr);
          this.log(`⛓️ ${pr.name}撬开了囚室的锁，跑了！${pr.kind === 'gang' && !s.flags.gangDone ? '黑虎帮很快就会知道你们在哪。' : ''}`, 'bad');
          if (pr.kind === 'gang' && !s.flags.gangDone) s.flags.exposed = true;
        }
      }
      await this.checkDeath();
    },
  });

  // ======================= 包装原有方法 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };

  wrap('ensureLong', function (o, a) {
    o.apply(this, a); const s = this.s; if (!s) return;
    s.stash = s.stash || {}; s.prisoners = s.prisoners || []; s.fresh = s.fresh || []; s.dur = s.dur || {}; s.broken = s.broken || {};
    if (s.hyg == null) s.hyg = 80; this.rules();
  });
  wrap('longMorning', function (o, a) { o.apply(this, a); this.baseMorning(); });
  const _ssd = P.startSurvivalDay;
  P.startSurvivalDay = async function () { await _ssd.apply(this, arguments); if (this.s && this.s.phase === 'survival') await this.baseAfterMorning(); };

  // 仓库容量 / 防御 / 搜刮战力 / 电台
  wrap('cap', function (o, a) { const b = this.s.builds || {}; return o.apply(this, a) + (b.breakwall ? 30 : 0) + (b.cabin ? 20 : 0); });
  wrap('defenseParts', function (o, a) { const p = o.apply(this, a); const b = this.s.builds || {}; p.extra += (b.sealstairs ? 18 : 0) + (b.forklift ? 15 : 0) + (b.shafttrap ? 15 : 0); return p; });
  wrap('scavPower', function (o, a) { return o.apply(this, a) + (built(this.s, 'warcar') ? 10 : 0); });
  wrap('doRadio', function (o, a) { if (built(this.s, 'rooftower')) this.s.radio += 1; this.wearItem('radio', 2); return o.apply(this, a); });
  // 夜战：狙击位
  wrap('fightersList', function (o, a) {
    const L = o.apply(this, a);
    if (built(this.s, 'sniper')) L.forEach(f => { if (f.ranged) f.power = Math.round(f.power * 1.25); });
    return L;
  });
  // 武器耐久：低于 30% 威力打八五折
  P.weaponObjs = function () {
    const w = [];
    ['shotgun', 'pistol', 'crossbow', 'machete', 'axe', 'spear', 'bat'].forEach(k => {
      const I = ITEMS[k]; const dry = I.ranged && this.ammoPool(I.ranged) <= 0; const a = this.durArr(k);
      for (let i = 0; i < this.count(k); i++) {
        const f = a[i] != null && a[i] < 30 ? 0.85 : 1;
        w.push({ key: k, v: Math.max(1, Math.round((dry ? 2 : I.weapon) * f)), ranged: dry ? null : I.ranged || null, spread: !!I.spread, reach: I.reach || 6, dur: a[i] });
      }
    });
    w.sort((x, y) => y.v - x.v);
    return w;
  };
  // 电力：设施先发电，再用太阳能 / 发电机 / 电池；用到的设备会磨损
  wrap('usePower', function (o, a) {
    const s = this.s; const need = a[0]; const dis = this.disaster ? this.disaster() : null;
    let free = (s.today && s.today.facPower) || 0;
    // 蹬车攒的电排在太阳能后面：太阳能够用就不动它
    const sun = (this.effN ? this.effN('solar', 2) : Math.min(2, this.count('solar'))) * (1 + (D.SHELTERS[s.shelter.id].solarBonus || 0));
    if (built(s, 'bikegen') && s.bikePower && need > free + sun) { const t = Math.min(s.bikePower, need - free - sun); s.bikePower -= t; free += t; }
    const d0 = this.count('diesel'), p0 = s.opened.power;
    const solarN = Math.min(2, this.count('solar'));
    const ok = need - free <= 0 ? true : o.call(this, need - free);
    if (solarN) this.wearItem('solar', 0.4 + (dis === 'acid' ? 2.5 : 0) + (dis === 'cold' || (s.today && s.today.weather === '大雪') ? 0.8 : 0), 2);
    if (this.count('generator') && (this.count('diesel') < d0 || s.opened.power < p0)) this.wearItem('generator', 1.5 + (need >= 3 ? 1 : 0));
    return ok;
  });
  // 新鲜食物算进总数，先吃
  wrap('foodTotal', function (o, a) { return o.apply(this, a) + (this.s.fresh ? this.freshTotal() : 0); });
  wrap('useFood', function (o, a) {
    const s = this.s; const n = a[0]; const ff = !s.rules || s.rules.freshFirst !== false;
    let got = 0;
    this._noLg = true;
    try {
      if (ff) got += this.eatFresh(n);
      if (got < n) got += o.call(this, n - got, a[1]);
      if (!ff && got < n) got += this.eatFresh(n - got);
    } finally { this._noLg = false; }
    this._lg('out', 'food', got);
    return got;
  });
  wrap('useWater', function (o, a) { this._noLg = true; let g; try { g = o.apply(this, a); } finally { this._noLg = false; } this._lg('out', 'water', g); return g; });
  wrap('addFood', function (o, a) { o.apply(this, a); if (!this._noLg) this._lg('in', 'food', Math.round(a[0] || 0)); });
  wrap('addWater', function (o, a) { o.apply(this, a); if (!this._noLg) this._lg('in', 'water', Math.round(a[0] || 0)); });
  wrap('add', function (o, a) { const k = o.apply(this, a); if (k && !this._noLg) this._lg('in', a[0], k); return k; });
  wrap('take', function (o, a) { const k = o.apply(this, a); if (k && !this._noLg) this._lg('out', a[0], k); return k; });
  wrap('loseSupplies', function (o, a) {
    const s = this.s; this._lgKind = 'lost';
    try { if (s.fresh) s.fresh.forEach(f => { f[0] = Math.round(f[0] * (1 - a[0])); }); return o.apply(this, a); } finally { this._lgKind = null; }
  });
  wrap('steal', function (o, a) { this._lgKind = 'lost'; this._lgTheft = true; try { return o.apply(this, a); } finally { this._lgKind = null; this._lgTheft = false; } });
  // 保底 / 锁定：建设、工坊、集市、研究都不会动
  P.payWhy = function (cost) {
    const miss = Object.keys(cost).filter(k => this.spare(k) < cost[k]);
    return miss.length ? '缺 ' + miss.map(k => (this.count(k) >= cost[k] ? `${ITEMS[k].name}（被保底/锁定）` : `${ITEMS[k].name}×${cost[k] - this.count(k)}`)).join('、') : null;
  };
  wrap('mkCan', function (o, a) {
    const g = a[0]; if (!o.apply(this, a)) return false;
    return Object.keys(g).every(k => ['food', 'water', 'cores'].indexOf(k) >= 0 || this.spare(k) >= g[k]);
  });
  wrap('researchWhy', function (o, a) { const r = o.apply(this, a); if (r) return r; if (!this.spare('antibiotic') && !(this.s.cores > 0)) return '抗生素被保底/锁定了，晶核也没有'; return null; });

  // 消耗：隔离室里的人不受感染伤害、每天有机会自愈；没隔离的感染者可能半夜尸变；囚犯要吃饭；洗澡加卫生
  wrap('consume', function (o, a) {
    const s = this.s; const iso = this.isoList().filter(m => m.infected); const saved = iso.map(m => m.infected);
    iso.forEach(m => { m.infected = 0; });
    s.today = s.today || {}; s.today.freshAte = 0;
    let r;
    try { r = o.apply(this, a); } finally { iso.forEach((m, i) => { m.infected = saved[i]; }); }
    // 新鲜食物：吃到一半以上，全队健康 +1、士气 +1；连着十天只吃速食和干粮，大家吃到想吐
    if (s.phase === 'survival') {
      const ppl = 1 + s.team.filter(m => !m.away).length;
      if ((s.today.freshAte || 0) >= ppl * 0.5) { s.noFresh = 0; this.healAll(1); this.morale(1); }
      else {
        s.noFresh = (s.noFresh || 0) + 1;
        if (s.noFresh >= 10 && !this.count('vitamin') && s.noFresh % 2 === 0) { this.morale(-1); if (s.noFresh % 6 === 0) this.log(`🍜 连着 ${s.noFresh} 天没吃上新鲜东西了，大家看见泡面就想吐（士气 -1）。种菜、养鸡、吃维生素都能缓解。`, 'dim'); }
      }
    }
    iso.forEach(m => {
      if (m.infected && this.spare('antibiotic') > 0) { this.take('antibiotic', 1); m.infected = 0; this.log(`💊 给隔离室里的${m.name}用了一盒抗生素，烧退了。`, 'good'); return; }
      const p = 0.25 + (built(s, 'infirmary') ? 0.2 : 0) + Math.min(0.3, (s.cure || 0) / 250);
      if (Math.random() < p) { m.infected = 0; this.log(`🚪 隔离室里的${m.name}退烧了，伤口不再发黑。`, 'good'); }
    });
    s.team.filter(m => m.infected >= 3 && !m.iso && m.hp > 0).forEach(m => {
      if (Math.random() < 0.05) {
        m.hp = 0; this.hurt('all', 8, 'zombie'); this.morale(-10);
        this.log(`🧟 半夜，${m.name}突然从地铺上坐了起来——眼睛是灰白色的！大家抄起家伙才把它制住。（感染者应该关进隔离室）`, 'bad');
      }
    });
    const pn = (s.prisoners || []).length; if (pn) this.useFood(pn);
    return r;
  });
  wrap('roomDo', async function (o, a) {
    const before = this.s && this.s.flags && this.s.flags.lastBath;
    const r = await o.apply(this, a);
    if (a[0] === 'bath' && a[1] === 'wash' && this.s.flags.lastBath !== before) { this.s.hyg = Math.min(100, (this.s.hyg || 0) + 25); }
    return r;
  });
  // 夜袭：噪音、诱饵、伪装网改尸群；滚木、喷火口进塔防；武器磨损
  wrap('nightAttack', async function (o, a) {
    const s = this.s; const b = s.builds || {};
    const nz = this.noise(); let m = 1;
    if (nz >= 3) m *= 1 + 0.02 * (nz - 2);
    if (b.lure && !s.dark) m *= 0.88;
    if (b.camo) m *= 0.95;
    if (m !== 1) {
      const before = s.tonight; s.tonight = Math.round(s.tonight * m);
      if (nz >= 3) this.log(`🔊 据点太吵了（噪音 ${nz}），尸群被引了过来。`, 'dim');
      if (b.lure && !s.dark) this.log('📢 声光诱饵在两条街外响了起来，一部分尸群拐了弯。', 'dim');
      if (Math.abs(before - s.tonight) >= 1 && s.perks.radar) this.log(`📡 今晚尸群：${before} → ${s.tonight}`, 'dim');
    }
    s.today.flamer = b.flamer && this.count('diesel') > 0 ? 1 : 0;
    const r = await o.apply(this, a);
    if (s.today.flamer && s.phase === 'survival') { this.take('diesel', 1); this.log('🔥 火焰喷射口烧掉了 1 桶柴油。', 'dim'); }
    if (s.phase === 'survival') {
      const used = {}; this.fightersList().forEach(f => { if (f.wkey) used[f.wkey] = (used[f.wkey] || 0) + 1; });
      Object.keys(used).forEach(k => this.wearItem(k, 0.4 + Math.random() * 0.5, used[k]));
    }
    return r;
  });
  wrap('battleParams', function (o, a) {
    const p = o.apply(this, a); const b = this.s.builds || {};
    p.logs = b.logs ? 2 : 0; p.flamer = !!(this.s.today && this.s.today.flamer);
    return p;
  });
  // 搜刮：武器、手电、防毒面具磨损
  wrap('doScavenge', async function (o, a) {
    const r = await o.apply(this, a);
    if (r !== false && this.s.phase === 'survival') {
      const w = this.weaponObjs()[0]; if (w) this.wearItem(w.key, 1.5);
      this.wearItem('flashlight', 1.5);
      if (this.count('gasmask') && Math.random() < 0.4) this.wearItem('gasmask', 5);
    }
    return r;
  });
  wrap('hurt', function (o, a) {
    const [who, n, cause] = a; const s = this.s;
    const r = o.apply(this, a);
    if ((who === 'player' || who === 0) && n >= 5 && (cause === 'zombie' || cause === 'fight') && this.count('armor') && s.phase === 'survival') this.wearItem('armor', 4);
    return r;
  });
  // 二手货：二手发电机只有 60%
  EV.forEach(e => {
    if (e.id !== 'cheap_gen') return;
    e.options.forEach(op => { const run = op.run; op.run = (s, G) => { const n0 = G.count('generator'); s._nextDur = Object.assign(s._nextDur || {}, { generator: 60 }); const undo = () => { if (G.count('generator') <= n0 && s._nextDur) delete s._nextDur.generator; }; const r = run(s, G); if (r && r.then) return r.then(x => { undo(); return x; }); undo(); return r; }; });
  });
  // 囚室：将计就计抓到的内鬼、打赢收保护费的人、解救人贩子时抓到的人
  wrap('spyNight', async function (o, a) {
    const spy = this.spy ? this.spy() : null;
    const r = await o.apply(this, a);
    if (r === 'ambush' && spy && this.capture({ name: spy.name, icon: spy.icon, kind: 'spy' })) this.log(`⛓️ 这次没有把${spy.name}扔出去——关进囚室，慢慢问。`, 'event');
    return r;
  });
  [['gang_tax', 1, { name: '黑虎帮小弟', icon: '🐯', kind: 'gang' }], ['slaver', 1, { name: '人贩子', icon: '🧔', kind: 'bandit' }]].forEach(([id, i, who]) => {
    const e = EV.find(x => x.id === id); if (!e) return;
    const op = e.options[i]; const run = op.run;
    op.run = async (s, G) => { const p0 = s.stats.pointsTotal; await run(s, G); if (s.stats.pointsTotal > p0 && G.prisonCap() && Math.random() < 0.6) G.capture(Object.assign({}, who)); };
  });
  // 档案里：送进 / 放出隔离室，关进囚室
  wrap('profile', function (o, a) {
    const P2 = o.apply(this, a); if (!P2) return P2;
    const s = this.s; const m = P2.m; const surv = s.phase === 'survival';
    const extra = [];
    if (m.iso) extra.push({ id: 'uniso', label: '放出隔离室', gi: 'exit-door', desc: m.infected ? '伤口还没好' : '已经没事了' });
    else if (surv && this.isoCap()) extra.push({ id: 'iso', label: '送进隔离室', gi: 'padlock', desc: m.infected ? '感染者关进去观察，不会在屋里尸变' : '没有感染，不用隔离', disabled: !m.infected || this.isoList().length >= this.isoCap(), reason: !m.infected ? '没有感染' : '隔离室满了' });
    if (surv && this.prisonCap() && m.knownAs && ['thief', 'spy'].indexOf(m.knownAs) >= 0) extra.push({ id: 'jail', label: '关进囚室', gi: 'padlock', desc: '小偷、内鬼关起来，审问或者感化', disabled: (s.prisoners || []).length >= this.prisonCap(), reason: '囚室满了' });
    const i = P2.acts.findIndex(x => x.id === 'expel');
    P2.acts.splice(i < 0 ? P2.acts.length : i, 0, ...extra);
    return P2;
  });
  wrap('memberAct', async function (o, a) {
    const [uid, id] = a;
    if (id === 'iso') return this.isolate(uid);
    if (id === 'uniso') return this.release(uid);
    if (id === 'jail') {
      const m = this.memUid(uid); if (!m) return;
      if (this.capture({ name: m.name, icon: m.icon, kind: m.knownAs === 'spy' ? 'spy' : 'thief' })) { this.dropMember(m); this.morale(2); this.refresh(); this.save(); }
      return;
    }
    return o.apply(this, a);
  });
  // 停机坪：通关结局加分
  wrap('score', function (o, a) {
    const r = o.apply(this, a); const E = D.ENDINGS[a[0]];
    if (built(this.s, 'helipad') && E.kind === 'win') { r.parts.splice(r.parts.length - 1, 0, ['停机坪', '直升机直接降落', 60]); r.total += 60; }
    return r;
  });

  // ======================= 新事件 =======================
  const S = (id, o) => EV.push(Object.assign({ id, phase: 'survival', weight: 2 }, o));
  S('night_intruder', { days: [8, D.CONFIG.surviveDays - 1], repeat: true, icon: '🔦', title: '半夜摸进来的人', cond: s => s.sDay - (s.flags.intruderDay || 0) >= 9,
    text: '半夜，你被一阵窸窸窣窣的声音弄醒。手电一照——一个瘦得脱了相的人正蹲在仓库里，往怀里塞罐头。',
    options: [
      { label: '关进囚室', desc: '审问、感化，或者以后放走', req: (s, G) => (!G.prisonCap() ? '没有囚室' : s.prisoners.length >= G.prisonCap() ? '囚室满了' : null), run: (s, G) => { s.flags.intruderDay = s.sDay; G.capture({ name: '偷东西的人', icon: '🥷', kind: 'thief', anon: true }); } },
      { label: '打一顿，赶出去', desc: '善恶 -2', run: (s, G) => { s.flags.intruderDay = s.sDay; G.karma(-2); G.log('他连滚带爬地跑了，罐头掉了一地。', 'dim'); } },
      { label: '让他把罐头带走', desc: '食物 -3，善恶 +3', run: (s, G) => { s.flags.intruderDay = s.sDay; G.useFood(3); G.karma(3); G.log('他愣了很久，抱着罐头消失在黑暗里。', 'event'); } },
    ] });
  S('gen_noise', { days: [6, D.CONFIG.surviveDays - 1], repeat: true, icon: '🔊', title: '发电机的轰鸣', cond: (s, G) => G.count('generator') && !(s.builds && s.builds.soundproof) && s.sDay - (s.flags.genNoiseDay || 0) >= 12,
    text: '发电机突突突地响了一整夜。早上，你在楼下看见了一圈新的脚印——丧尸的，也有人的。',
    options: [
      { label: '晚上不开发电机', desc: '今晚只靠太阳能和电池；噪音 -3', run: (s, G) => { s.flags.genNoiseDay = s.sDay; s.today.noise = -3; s.today.genDown = 1; G.log('今晚尽量黑着灯过。', 'dim'); } },
      { label: '照开不误', desc: '今晚噪音 +2', run: (s, G) => { s.flags.genNoiseDay = s.sDay; s.today.noise = (s.today.noise || 0) + 2; } },
    ] });
  S('repair_tutorial', { days: [3, D.CONFIG.surviveDays - 1], weight: 8, icon: '🔧', title: '吱呀作响', cond: (s, G) => G.durWarnings().length > 0 || Object.keys(s.broken || {}).length > 0,
    text: (s, G) => `${G.durWarnings()[0] || '有件设备'}的声音越来越不对劲了。\n\n设备和武器用久了会磨损：耐久低于 50% 效率下降，低于 20% 随时会坏。\n\n零件能修理它们——五金店、加油站、码头、军营都能搜到，坏掉的东西也能拆成零件。`,
    options: [{ label: '记住了', run: (s, G) => G.log('[sys]📦 仓库里点物品就能查看耐久、修理。') }] });
})(typeof window !== 'undefined' ? window : globalThis);
