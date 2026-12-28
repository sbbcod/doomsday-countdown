/* 长线玩法：100 天四幕结构
 * 第一幕 崩塌（1-25）/ 第二幕 秩序（26-50）/ 第三幕 寒冬（51-75）/ 第四幕 进化（76-100）
 * 据点建设、工坊制作、黑市集市、疫苗研究、盟友、善恶值、更多天灾与结局、结局图鉴
 * 在 social.js 之后加载，用 Object.assign / 包装的方式扩展引擎。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const EV = root.GameEvents;
  const P = root.GameEngine.prototype;
  const { CONFIG, SCAV, SHELTERS, ITEMS } = D;
  const LAST = CONFIG.surviveDays;
  const A2 = 26, A3 = 51, A4 = 76;   // 各幕开始的那一天
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const has = (s, id, n = 1) => (s.inv[id] || 0) >= n;
  const add = e => EV.push(e);
  const pickOne = a => a[Math.floor(Math.random() * a.length)];

  // ======================= 三幕 =======================
  D.ACTS = [
    { n: 1, from: 1, name: '崩塌', icon: '🏚️' },
    { n: 2, from: A2, name: '秩序', icon: '⚖️' },
    { n: 3, from: A3, name: '寒冬', icon: '❄️' },
    { n: 4, from: A4, name: '进化', icon: '🧬' },
  ];
  D.actOf = d => D.ACTS.slice().reverse().find(a => d >= a.from) || D.ACTS[0];

  // 原有的生存期事件按 100 天重新铺开：可重复的一直到最后，一次性的往后延
  EV.forEach(e => {
    if (e.phase !== 'survival' || !e.days || e._stretched) return;
    e._stretched = true;
    const [a, b] = e.days;
    if (e.id === 'whisper') e.days = [18, LAST - 2];
    else if (['acid_cry', 'cold_frozen', 'cold_neighbor', 'heat_plague'].indexOf(e.id) >= 0) e.days = [a, LAST - 1];   // 天灾一直到第 90 多天都有
    else if (e.repeat && b >= 25) e.days = [a, LAST];
    else if (b >= 26) e.days = [a, Math.min(LAST - 3, Math.round(b * 3.2))];
    else if (b >= 18) e.days = [a, Math.round(b * 1.5)];
  });

  // ======================= 第四种天灾：尸雾 =======================
  D.DISASTERS.fog = { name: '尸雾', icon: '🌫️', gi: 'skull-crossed-bones', len: [2, 3], mult: 1.2,
    text: '城里起了一场灰白色的雾，带着腐肉的甜腥味。雾里能听见成百上千双脚拖在地上的声音。',
    effect: '◆ 外出搜刮危险度 +25%\n◆ 雾里看不清：夜袭强度 +20%\n◆ 雷达信号受干扰',
    omen: '傍晚，江面上飘来一层低低的白雾，一直没散。' };
  const _sched = P.scheduleDisasters;
  P.scheduleDisasters = function () {
    _sched.call(this);
    const s = this.s;
    if (!s.disasters || s.disasters.length > 3) return;
    // 后三幕再来六场：秩序期两场、寒冬两场极寒、进化期尸雾和酸雨/酷暑
    const ids = [Math.random() < 0.5 ? 'acid' : 'heat', 'fog', 'cold', 'cold', 'fog', Math.random() < 0.5 ? 'acid' : 'heat'];
    const starts = [rint(31, 34), rint(41, 44), rint(54, 57), rint(66, 69), rint(80, 83), rint(90, 93)];
    ids.forEach((id, i) => s.disasters.push({ id, start: starts[i], len: rint(D.DISASTERS[id].len[0], D.DISASTERS[id].len[1]) }));
  };

  // ======================= 数据：建筑 / 配方 / 盟友 / 集市 =======================
  D.BUILDS = {
    watchtower: { name: '瞭望塔', icon: '🗼', cost: { board: 3, steel: 1 }, desc: '防御 +12；搜刮危险 -10%；每天早上报出今晚的尸群规模' },
    greenhouse: { name: '温室大棚', icon: '🌿', cost: { board: 3, steel: 1, seeds: 1 }, desc: '每天 +2 份蔬菜，酸雨、极寒照收；楼顶也能开菜地，菜地上限 4 级，冬天不减产', need: s => (SHELTERS[s.shelter.id].noFarm ? '地下不见光，种不了菜' : null) },
    infirmary:  { name: '医务室', icon: '🏥', cost: { board: 2, firstaid: 2 }, desc: '每晚全队健康 +4；感染每晚有 25% 自愈；疫苗研究更快' },
    workshop:   { name: '工坊', icon: '🛠️', cost: { board: 2, steel: 2 }, desc: '解锁「工坊制作」：弩箭、拒马、钉板、燃烧陷阱、木炭、复装子弹' },
    cistern:    { name: '蓄水池', icon: '🛢️', cost: { board: 2, steel: 1 }, desc: '每天 +2 份饮水，下雨天 +4（酸雨除外，极寒减半）' },
    lounge:     { name: '活动室', icon: '🎲', cost: { board: 2, candy: 1 }, desc: '每晚士气 +2。麻将、扑克和一台老唱机' },
    cellar:     { name: '地窖', icon: '🕳️', cost: { board: 3 }, desc: '仓库容量 +25' },
    antenna:    { name: '广播塔', icon: '📡', cost: { steel: 1, battery: 2 }, need: s => (has(s, 'radio') ? null : '需要短波电台'), desc: '电台联络进度翻倍；更容易联系上别的幸存者势力' },
    killzone:   { name: '陷阱带', icon: '⛓️', cost: { wire: 2, nailtrap: 1 }, desc: '在门前铺一条铁丝网 + 钉板带：防御 +10' },
    wall:       { name: '钢筋混凝土墙', icon: '🧱', cost: { steel: 4, board: 2 }, ap: 2, need: s => (s.sDay < 15 ? '第 15 天后才有余力修（得先熟悉周围）' : null), desc: '一整天的大工程：防御 +28，加固上限 +15' },
  };
  D.RECIPES = [
    { id: 'bolts', name: '削弩箭', icon: '🏹', cost: { board: 1 }, get: { bolts: 2 } },
    { id: 'barricade', name: '钉拒马', icon: '🚧', cost: { board: 2 }, get: { barricade: 1 } },
    { id: 'nailtrap', name: '焊钉板', icon: '📌', cost: { board: 1, steel: 1 }, get: { nailtrap: 2 } },
    { id: 'firetrap', name: '灌燃烧陷阱', icon: '🔥', cost: { diesel: 1 }, get: { firetrap: 2 } },
    { id: 'firewood', name: '烧木炭', icon: '🪵', cost: { board: 1 }, get: { firewood: 2 } },
    { id: 'spear', name: '磨钢管长矛', icon: '🔱', cost: { steel: 1 }, get: { spear: 1 } },
    { id: 'ammo', name: '复装子弹', icon: '🔫', cost: { steel: 1, diesel: 1 }, get: { ammo: 1 } },
    { id: 'firstaid', name: '自制急救包', icon: '🩹', cost: { coldmed: 2, tissue: 1 }, get: { firstaid: 1 } },
    { id: 'raincollector', name: '改装雨水桶', icon: '🪣', cost: { board: 1, steel: 1 }, get: { raincollector: 1 } },
  ];
  D.ALLIES = {
    neighbor: { name: '邻楼小队', icon: '🏢', gift: [['water', 0, 0], ['board', 1, 1]] },
    school:   { name: '实验小学的老师们', icon: '🏫', gift: [['coldmed', 1, 1], ['candy', 1, 1]] },
    caravan:  { name: '老秦商队', icon: '🐫', gift: [['diesel', 1, 1], ['cigarette', 1, 1], ['battery', 1, 1]] },
    fisher:   { name: '码头渔民帮', icon: '🎣', gift: [['diesel', 1, 1]] },
    farmer:   { name: '老赵家农场', icon: '🌾', gift: [['seeds', 1, 1], ['rice', 1, 1]] },
    church:   { name: '圣心教堂', icon: '⛪', gift: [['firstaid', 1, 1], ['candy', 1, 1]] },
    awakened: { name: '觉醒者', icon: '🔥', gift: [] },
    safezone: { name: '城东安全区', icon: '🏟️', gift: [['antibiotic', 1, 1], ['biscuit', 1, 1]] },
  };
  // 集市：give / get 里的 food、water、cores 是份数，其余是物品
  D.MARKET = [
    { give: { cigarette: 2 }, get: { firstaid: 1 } },
    { give: { cigarette: 1 }, get: { water: 6 } },
    { give: { gold: 1 }, get: { food: 30 } },
    { give: { gold: 1 }, get: { shotgun: 1 } },
    { give: { food: 12 }, get: { steel: 2 } },
    { give: { food: 8 }, get: { board: 3 } },
    { give: { water: 6 }, get: { seeds: 2 } },
    { give: { cores: 2 }, get: { food: 14 } },
    { give: { cores: 3 }, get: { armor: 1 } },
    { give: { battery: 2 }, get: { diesel: 1 } },
    { give: { food: 10 }, get: { ammo: 2 } },
    { give: { firstaid: 1 }, get: { coldmed: 3 } },
    { give: { food: 6 }, get: { coffee: 2 } },
    { give: { tissue: 2 }, get: { firewood: 2 } },
    { give: { ammo: 1 }, get: { water: 8 } },
    { give: { food: 5 }, get: { wire: 1 } },
    { give: { bolts: 2 }, get: { antibiotic: 1 } },
    { give: { water: 8 }, get: { diesel: 1 } },
    { give: { food: 6 }, get: { sleepbag: 1 } },
    { give: { cigarette: 1 }, get: { cores: 1 } },
    { give: { diesel: 2 }, get: { steel: 2 } },
    { give: { food: 10 }, get: { water: 8 } },
    { give: { food: 6 }, get: { parts: 1 } },
    { give: { cigarette: 1 }, get: { parts: 1 } },
    { give: { food: 8 }, get: { tablet: 1 } },
    { give: { cores: 1 }, get: { water: 8 } },
  ];
  D.MARKET_RARE = [
    { id: 'chart', give: { cores: 4 }, label: '🗺️ 一张标着小岛的旧海图', cond: s => s.flags.boatFound && !s.flags.chart, run: (s, G) => { s.flags.chart = true; G.log('🗺️ 海图上，江口往东三百海里，有一座用红笔圈起来的小岛。', 'good'); } },
    { id: 'barracks', give: { gold: 1 }, label: '🎖️ 城北军营的位置和后门', cond: s => !s.flags.barracksKnown && s.sDay >= 30, run: (s, G) => { s.flags.barracksKnown = true; G.log('解锁搜刮地点：🎖️ 城北军营。', 'sys'); } },
    { id: 'merc', give: { food: 18 }, label: '🛡️ 雇一个退伍的保镖', cond: s => !s.flags.mercHired && s.team.length < 11, run: (s, G) => { s.flags.mercHired = true; G.recruit({ key: 'merc', name: '老韩', icon: '🥷', hp: 110, combat: 4, skill: 'soldier', desc: '集市上雇来的保镖', nature: { good: 50, selfish: 50 } }, { noCount: true }); } },
    { id: 'nest', give: { cores: 2 }, label: '🕸️ 尸巢的方位', cond: s => s.sDay >= A4 && !s.flags.nestKnown, run: (s, G) => { s.flags.nestKnown = true; G.log('解锁搜刮地点：🕸️ 尸巢。', 'sys'); } },
    { id: 'strain', give: { cores: 6 }, label: '🧫 一管「原始毒株」（研究所流出来的）', cond: s => s.flags.cureLab && !s.flags.strain && (s.cure || 0) >= 40, run: (s, G) => { s.flags.strain = true; G.log('🧫 拿到了原始毒株。疫苗研究可以继续了。', 'good'); } },
  ];
  const PSEUDO = { food: ['份食物', '🍚'], water: ['份饮水', '💧'], cores: ['颗晶核', '💎'] };
  const goodsText = o => Object.keys(o).map(k => (PSEUDO[k] ? `${PSEUDO[k][1]}${o[k]} ${PSEUDO[k][0]}` : `${ITEMS[k].icon}${ITEMS[k].name}×${o[k]}`)).join(' + ');

  // ======================= 善恶值 =======================
  // 一些原有事件的选项带上善恶：按选项顺序
  const KARMA = {
    dog: [2, -1], mother_daughter: [6, 3, -3], couple: [3, -1], child: [5, 3], aunt_beg: [3, -2], boss_beg: [-1, 2],
    doctor_survivor: [5, 2, -3], rooftop: [6, 1], school: [6, 3], saint_stranger: [1, 2, -1], owners_group: [4, -2, -1],
    cannibal_camp: [3, 0], ex_return: [3, 1, -1], station_arrival: [2, -1], acid_cry: [5, 3, -2], cold_neighbor: [-2, 1],
    trader: [0, 1, -1], robbers: [0, 2, 0],
  };
  const ALLY_OPT = { alliance: { 0: 'neighbor' }, school: { 1: 'school' }, ability_user: { 0: 'awakened' } };
  EV.forEach(e => {
    const k = KARMA[e.id], al = ALLY_OPT[e.id];
    if (!k && !al) return;
    e.options.forEach((o, i) => {
      const run = o.run, d = k ? k[i] || 0 : 0, ally = al && al[i];
      o.run = async (s, G) => { const r = await run(s, G); if (d) G.karma(d); if (ally) G.addAlly(ally); return r; };
    });
  });

  Object.assign(P, {
    karma(n, why) {
      const s = this.s; if (!n) return;
      s.karma = Math.max(-100, Math.min(100, (s.karma || 0) + n));
      this.log(`${n > 0 ? '☯️ 善' : '🩸 恶'} ${n > 0 ? '+' : ''}${n}${why ? `（${why}）` : ''} · 善恶值 ${s.karma}`, 'dim');
    },
    karmaName() { const k = this.s.karma || 0; return k >= 40 ? '活菩萨' : k >= 15 ? '好人' : k > -15 ? '普通人' : k > -40 ? '狠角色' : '恶霸'; },

    // ---------- 存档兼容 ----------
    ensureLong() {
      const s = this.s; if (!s) return;
      s.builds = s.builds || {}; s.allies = s.allies || {}; s.karma = s.karma || 0; s.cure = s.cure || 0;
      if (s.flags.ally && !s.allies.neighbor) s.allies.neighbor = { since: s.sDay || 0, cd: 0 };
      if (s.sDay >= A2) s.flags.marketKnown = true;
      if (s.sDay >= 31) s.flags.stadiumFell = true;
      if (s.shelter && s.shelter.id === 'boat' && !s.flags.boatReady) { s.flags.boatFound = true; s.flags.boatReady = true; s.boatRepair = 3; }
    },

    // ---------- 建筑 ----------
    buildCount() { const b = this.s.builds || {}; return Object.keys(b).filter(k => b[k]).length; },
    buildWhy() { return Object.keys(D.BUILDS).every(k => this.s.builds && this.s.builds[k]) ? '能盖的都盖好了' : null; },
    payWhy(cost) {
      const miss = Object.keys(cost).filter(k => this.count(k) < cost[k]);
      return miss.length ? '缺 ' + miss.map(k => `${ITEMS[k].name}×${cost[k] - this.count(k)}`).join('、') : null;
    },
    pay(cost) { Object.keys(cost).forEach(k => this.take(k, cost[k])); },
    async doBuild() {
      const s = this.s; this.ensureLong();
      const ids = Object.keys(D.BUILDS).filter(k => !s.builds[k]);
      const opts = ids.map(k => {
        const B = D.BUILDS[k]; const ap = B.ap || 1;
        const why = (B.need && B.need(s)) || this.payWhy(B.cost) || (ap > s.ap ? `需要 ${ap} 个行动点` : null);
        return { label: `${B.icon} ${B.name}${ap > 1 ? '（一整天）' : ''}`, desc: `${goodsText(B.cost)} · ${B.desc}`, disabled: !!why, reason: why };
      });
      opts.push({ label: '算了', desc: '不消耗行动' });
      const i = await this.choose('据点建设', `已建成：${this.buildCount() ? Object.keys(s.builds).filter(k => s.builds[k]).map(k => D.BUILDS[k].icon + D.BUILDS[k].name).join('、') : '无'}\n\n建材主要靠搜刮：五金建材城、烂尾楼工地、红星家具厂；集市上也能换。`, opts, '🏗️');
      if (i < 0 || i >= ids.length || opts[i].disabled) return false;
      const k = ids[i]; const B = D.BUILDS[k];
      this.pay(B.cost); s.builds[k] = s.sDay; s.stats.builds = (s.stats.builds || 0) + 1;
      this.io.sfx('coin');
      this.log(`${B.icon} ${B.name}建好了！${B.desc}`, 'good');
      this.points(15, '据点建设');
      if (this.buildCount() === 3) this.log('[sys]📜 据点已经有 3 座建筑了。「末世领主」的条件又近了一步。');
      return { ap: B.ap || 1 };
    },
    // 冬天露天菜地减半；农业手册多 25%
    farmMult() { const s = this.s; return (s.sDay >= A3 && s.sDay < A4 && !(s.builds && s.builds.greenhouse) ? 0.5 : 1) * (s.flags.farmBook ? 1.25 : 1); },
    fortCap() { return CONFIG.fortCap + (this.s.builds && this.s.builds.wall ? 15 : 0) + (this.s.flags.fortBook ? 8 : 0); },

    // ---------- 工坊 ----------
    async doCraft() {
      const s = this.s; let made = 0; const got = [];
      const lim = this.craftLimit ? this.craftLimit() : 3;
      while (made < lim) {
        const opts = D.RECIPES.map(r => { const why = this.payWhy(r.cost); return { label: `${r.icon} ${r.name}`, desc: `${goodsText(r.cost)} → ${goodsText(r.get)}`, disabled: !!why, reason: why }; });
        opts.push({ label: made ? '做完了' : '算了', desc: made ? `今天做了 ${made} 样` : '不消耗行动' });
        const i = await this.choose('工坊制作', `一次行动最多做 ${lim} 样（已做 ${made}/${lim}）。\n仓库剩余 ${this.free()} 格。`, opts, '🛠️');
        if (i < 0 || i >= D.RECIPES.length || opts[i].disabled) break;
        const r = D.RECIPES[i]; this.pay(r.cost);
        Object.keys(r.get).forEach(k => { const n = this.add(k, r.get[k]); got.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); });
        made++; s.stats.crafts = (s.stats.crafts || 0) + 1;
      }
      if (!made) return false;
      this.log(`🛠️ 工坊里叮叮当当忙了半天：${got.join('、')}`, 'good');
    },

    // ---------- 集市 ----------
    mkCan(o) {
      return Object.keys(o).every(k => (k === 'food' ? this.foodTotal() >= o[k] : k === 'water' ? this.waterTotal() >= o[k] : k === 'cores' ? (this.s.cores || 0) >= o[k] : this.count(k) >= o[k]));
    },
    mkGive(o) { Object.keys(o).forEach(k => { if (k === 'food') this.useFood(o[k]); else if (k === 'water') this.useWater(o[k]); else if (k === 'cores') this.s.cores -= o[k]; else this.take(k, o[k]); }); },
    mkGet(o) {
      return Object.keys(o).map(k => {
        if (k === 'food') { this.addFood(o[k]); return `🍚${o[k]} 份食物`; }
        if (k === 'water') { this.addWater(o[k]); return `💧${o[k]} 份饮水`; }
        if (k === 'cores') { this.s.cores = (this.s.cores || 0) + o[k]; this.s.stats.cores = (this.s.stats.cores || 0) + o[k]; return `💎${o[k]} 颗晶核`; }
        const n = this.add(k, o[k]); return `${ITEMS[k].icon}${ITEMS[k].name}×${n}`;
      }).join('、');
    },
    async doMarket() {
      const s = this.s;
      if (this.chance(0.1) && this.scavPower() < 30 + s.sDay) {
        const h = rint(8, 15); this.hurt('player', h, 'fight'); const f = this.useFood(rint(2, 5));
        this.log(`🔪 去集市的路上被几个流民截住了，你挨了几下（健康 -${h}），丢了 ${f} 份食物。`, 'bad');
      }
      // 同一天去两次看到的是同一批货
      if (!s.today.mk) {
        const pool = D.MARKET.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 6);
        s.today.mk = { pool, done: {} };
      }
      const mk = s.today.mk;
      const rare = D.MARKET_RARE.filter(r => r.cond(s) && !mk.done['r_' + r.id]);
      let n = 0;
      for (;;) {
        const rows = rare.filter(r => !mk.done['r_' + r.id]).map(r => ({ r, label: r.label, give: r.give }))
          .concat(mk.pool.filter(i => !mk.done[i]).map(i => ({ i, label: goodsText(D.MARKET[i].get), give: D.MARKET[i].give })));
        const opts = rows.map(x => ({ label: x.label, desc: `用 ${goodsText(x.give)} 换`, disabled: !this.mkCan(x.give), reason: '不够' }));
        opts.push({ label: '回去了', desc: n ? `今天成交 ${n} 笔` : '' });
        const i = await this.choose('黑市集市', `旧货运站的月台上摆满了地摊。没有人收钱——这里认的是烟酒、金条、子弹和晶核。\n\n你手里：🍚${this.foodTotal()} · 💧${this.waterTotal()} · 💎${s.cores || 0} · 🚬${this.count('cigarette')} · 🪙${this.count('gold')}`, opts, '⚖️', '_market');
        if (i < 0 || i >= rows.length || opts[i].disabled) break;
        const x = rows[i]; this.mkGive(x.give);
        if (x.r) { mk.done['r_' + x.r.id] = 1; x.r.run(s, this); }
        else { mk.done[x.i] = 1; this.log(`⚖️ 成交：${goodsText(x.give)} → ${this.mkGet(D.MARKET[x.i].get)}`, 'good'); }
        n++; s.stats.trades = (s.stats.trades || 0) + 1;
      }
      if (!n) this.log('你在集市里转了一圈，什么也没换。', 'dim');
      else if (this.chance(0.35)) this.log(pickOne(['🗣️ 摊主压低声音：「听说城北军营的后门没锁……」', '🗣️ 有人说码头那边有条渔船，修修还能开。', '🗣️ 「尸王」——集市上的人提起这个词的时候，都会四下看一眼。', '🗣️ 一个老太太在卖自己织的毛袜子，说今年冬天会特别冷。', '🗣️ 黑虎帮的人在集市里晃了一圈，谁也没敢跟他们做生意。']), 'dim');
    },

    // ---------- 疫苗 ----------
    researchWhy() {
      const s = this.s;
      if ((s.cure || 0) >= 60 && !s.flags.strain) return '缺「原始毒株」：尸巢、研究所深处，或者集市';
      if (!this.count('antibiotic') && !(s.cores > 0)) return '需要 1 盒抗生素或 1 颗晶核';
      return null;
    },
    async doResearch() {
      const s = this.s; const before = s.cure || 0;
      const useCore = !(this.spare ? this.spare('antibiotic') : this.count('antibiotic'));
      if (useCore) s.cores--; else this.take('antibiotic', 1);
      const medic = this.skillCount('medic'), tech = this.skillCount('tech');
      let g = 3 + Math.min(2, medic) * 4 + Math.min(1, tech) * 2 + (s.builds.infirmary ? 3 : 0) + (s.flags.medBook ? 2 : 0) + rint(0, 3);
      const cap = s.flags.strain ? 100 : 60;
      s.cure = Math.min(cap, before + g); g = s.cure - before;
      const who = s.team.find(m => m.skill === 'medic');
      s._cureBy = who ? who.name : '你';
      this.log(`🧪 ${who ? `${who.name}带着你` : '你'}用${useCore ? '一颗晶核' : '一盒抗生素'}做了一整天实验。疫苗进度 +${g}%（${s.cure}%）`, 'good');
      if (before < 30 && s.cure >= 30) await this.sys('【研究进展】\n\n抗体雏形完成。\n\n从今晚起，每晚能压住 1 个人的感染。');
      if (before < 60 && s.cure >= 60 && !s.flags.strain) await this.sys('【研究受阻】\n\n要让抗体真正起效，需要一份「原始毒株」做对照。\n\n◆ 尸巢（第四幕出现）\n◆ 再探生物研究所的地下层\n◆ 黑市集市偶尔有人卖');
      if (s.cure >= 100 && !s.flags.cure) {
        s.flags.cure = true; this.points(120, '研制出疫苗'); this.morale(20); this.io.sfx('win');
        this.people().forEach(p => { p.ref.infected = 0; }); s.pInfected = 0;
        await this.sys('【叮！重大突破】\n\n疫苗研制成功。\n\n◆ 全队感染已清除，以后被抓伤也不会再恶化\n◆ 解锁结局「人类曙光」：活到第 100 天，把它交给军方');
      }
    },

    // ---------- 盟友 ----------
    allyList() { const a = this.s.allies || {}; return Object.keys(a).filter(k => a[k] && D.ALLIES[k]).map(k => Object.assign({ id: k }, D.ALLIES[k], a[k])); },
    addAlly(id) {
      const s = this.s; this.ensureLong(); if (s.allies[id] || !D.ALLIES[id]) return;
      s.allies[id] = { since: s.sDay || 0, cd: 0 }; const A = D.ALLIES[id];
      this.log(`🤝 和「${A.icon}${A.name}」结成了同盟。（盟友 ${this.allyList().length} 支）`, 'good');
      this.points(15, '结盟');
      if (this.allyList().length === 3) this.log('[sys]📜 盟友已有 3 支。活到第 100 天，可以达成结局「星火同盟」。');
    },
    loseAlly(id, why) { const s = this.s; if (!s.allies || !s.allies[id]) return; const A = D.ALLIES[id]; s.allies[id] = null; if (id === 'neighbor') s.flags.ally = false; this.log(`💔 「${A.icon}${A.name}」${why || '和你们断了联系'}。`, 'bad'); },
    allyWhy() { const L = this.allyList(); return L.length && L.every(a => (a.cd || 0) > this.s.sDay) ? '盟友们最近都帮过忙了（每支 5 天一次）' : null; },
    async doAllies() {
      const s = this.s; const L = this.allyList().filter(a => (a.cd || 0) <= s.sDay);
      const opts = [];
      L.forEach(a => {
        opts.push({ label: `${a.icon} 请${a.name}送点物资`, desc: '食物 +6、饮水 +6，可能还有点别的', k: a.id, t: 'gift' });
        opts.push({ label: `${a.icon} 请${a.name}今晚派人来守夜`, desc: '今晚防御 +18', k: a.id, t: 'help', disabled: !!s.today.allyHelp, reason: '今晚已经有人来了' });
      });
      opts.push({ label: '算了', desc: '不消耗行动' });
      const i = await this.choose('联络盟友', '对讲机里沙沙响了一阵，有人回话了。', opts, '🤝', '_radio');
      const o = opts[i]; if (!o || !o.k || o.disabled) return false;
      const A = D.ALLIES[o.k]; s.allies[o.k].cd = s.sDay + 5;
      if (o.t === 'gift') {
        this.addFood(6); this.addWater(6); const extra = A.gift && A.gift.length ? pickOne(A.gift) : null;
        if (extra) this.add(extra[0], extra[1]);
        this.log(`${A.icon} ${A.name}派人送来了食物和水${extra ? `，还有${ITEMS[extra[0]].icon}${ITEMS[extra[0]].name}` : ''}。`, 'good');
      } else { s.today.allyHelp = 18; this.log(`${A.icon} 天黑前，${A.name}的几个人扛着家伙到了。今晚防御 +18。`, 'good'); }
    },

    // ---------- 渔船 ----------
    async doBoat() {
      const s = this.s; this.take('steel', 1); this.take('board', 1);
      s.boatRepair = (s.boatRepair || 0) + 1;
      this.log(`🔧 你们在码头敲敲打打了一整天。渔船修理进度 ${s.boatRepair}/3。`, 'good');
      if (s.boatRepair >= 3) {
        s.flags.boatReady = true;
        await this.sys(`渔船修好了。\n\n柴油机试了三次，终于突突地响了起来。\n\n出海需要：\n◆ ${s.flags.chart ? '✅' : '◻️'} 海图（码头、渔民、集市）\n◆ ${this.count('diesel') >= 8 ? '✅' : '◻️'} 8 桶柴油\n◆ ${s.sDay >= 60 ? '✅' : '◻️'} 第 60 天以后（等季风）\n\n解锁结局「远方的岛」。`);
      }
    },
    async doSail() {
      const s = this.s;
      const i = await this.choose('扬帆出海', `${s.team.length ? `带上 ${s.team.length} 位同伴，` : ''}离开这座城，去海图上那座小岛。\n\n这会直接进入结局。`, [{ label: '⛵ 出发', desc: '结局：远方的岛' }, { label: '再等等', desc: '' }], '⛵', '_sail');
      if (i !== 0) return false;
      this.take('diesel', 8);
      await this.finish('island');
    },

    // ---------- 搜刮特殊地点 ----------
    async scavHook(k, ok, part) {
      const s = this.s; if (!part) return;
      if (k === 'dock') {
        if (!s.flags.boatFound) {
          s.flags.boatFound = true;
          await this.sys('在码头最里面的泊位，你们发现了一条搁浅的渔船。\n\n船底破了个洞，发动机锈得厉害，但龙骨是好的。\n\n解锁行动：🔧 修理渔船（外出）');
        } else if (!s.flags.chart && this.chance(0.4)) { s.flags.chart = true; this.log('🗺️ 你在一间渔具店的柜台下面翻出一卷海图，江口往东有一座用红笔圈起来的小岛。', 'good'); }
      }
      if (k === 'nest') {
        this.gainCores(1, '尸巢的肉壁里', 3); this.gainCores(rint(1, 2), '尸巢的肉壁里', 2);
        if (ok && !s.flags.strain) { s.flags.strain = true; this.log('🧫 你们从尸巢中心割下了一块还在搏动的组织——「原始毒株」。', 'good'); }
      }
      if (k === 'lab' && s.flags.labDone && s.flags.cureLab && !s.flags.strain && (s.cure || 0) >= 40 && ok && this.chance(0.5)) {
        s.flags.strain = true; this.log('🧫 研究所地下四层的冷柜里，还剩一管贴着红标签的样本——「原始毒株」。', 'good');
      }
      if (k === 'airport' && !s.flags.runway) { s.flags.runway = true; this.points(30, '清理跑道'); this.log('✈️ 你们把跑道上的残骸推到了一边，在塔台上留下了你们的据点坐标。', 'good'); }
    },

    // ---------- 每天早上（在 startSurvivalDay 里、天气之后） ----------
    longMorning() {
      const s = this.s; this.ensureLong();
      const dis = this.disaster ? this.disaster() : null;
      const b = s.builds;
      if (s.sDay >= A2 && s.team.length >= 4) {
        s.ap++;
        if (!s.flags.splitHint) { s.flags.splitHint = true; this.log('[sys]👥 人手够多，可以分头行动了：每天 +1 行动点（队员 ≥ 4 人）。'); }
      }
      // 寒冬：一半的夜晚会降温；开春以后偶尔倒春寒
      const coldP = s.sDay >= A3 && s.sDay < A4 ? 0.45 : s.sDay >= A4 && s.sDay < A4 + 8 ? 0.15 : 0;
      if (coldP && !dis && this.chance(coldP)) { s.flags.coldTonight = true; s.today.weather = '大雪'; this.log('🌨️ 下了一夜的雪。今晚会很冷——木炭、电或者睡袋，总得有一样。', 'dim'); }
      if (s.sDay >= A3 && s.sDay < A4 && s.farm > 0 && !(b.greenhouse) && !s.flags.winterFarm) { s.flags.winterFarm = true; this.log('🥶 地冻住了。露天菜地这一冬都长得很慢——温室大棚不怕冷。', 'dim'); }
      if (s.sDay >= 22 && s.sDay % 7 === 1) {
        Object.keys(SCAV).forEach(k => { if (s.scavStock[k] != null && SCAV[k].decay) s.scavStock[k] = Math.min(1, s.scavStock[k] + 0.15); });
        this.log('🚚 尸潮过后，城外的人和东西被冲进了城里。各个搜刮点都回补了一些物资。', 'dim');
      }
      if (b.greenhouse) { const f = 2 + (s.flags.farmBook ? 1 : 0); this.addFood(f); this.log(`🌿 温室里摘了 ${f} 份菜。`, 'dim'); }
      if (b.cistern && dis !== 'acid') { let w = s.today.rain ? 4 : 2; if (dis === 'cold') w = Math.floor(w / 2); if (w) { this.addWater(w); this.log(`🛢️ 蓄水池攒了 ${w} 份水。`, 'dim'); } }
      if (b.watchtower && !(this.radarLevel && this.radarLevel() >= 2)) this.log(`🗼 瞭望塔：远处的尸群规模约 ${Math.round(s.tonight / 10) * 10}。`, 'dim');
      this.allyList().forEach(a => {
        if (!this.chance(0.06)) return;
        const g = a.gift && a.gift.length ? pickOne(a.gift) : null;
        if (g) { const n = this.add(g[0], rint(g[1], g[2] || g[1])); if (n) this.log(`${a.icon} ${a.name}托人捎来了${ITEMS[g[0]].icon}${ITEMS[g[0]].name}×${n}。`, 'good'); }
        else { this.addFood(4); this.log(`${a.icon} ${a.name}送来 4 份食物。`, 'good'); }
      });
      if (s.sDay === LAST) this.log('👑 最后一夜。雷达上，那个巨大的信号停在了三条街外。', 'big');
      s.apMax = s.ap;
    },
  });

  // ======================= 包装原有方法 =======================
  const _ssd = P.startSurvivalDay;
  P.startSurvivalDay = async function () { this._morning = true; try { return await _ssd.apply(this, arguments); } finally { this._morning = false; } };
  const _rw = P.rollWeather;
  P.rollWeather = function () {
    const r = _rw.apply(this, arguments);
    if (this._morning && this.s && this.s.phase === 'survival') { this._morning = false; this.longMorning(); }
    return r;
  };
  const _load = P.load;
  if (_load) P.load = function () { const r = _load.apply(this, arguments); if (this.s) this.ensureLong(); return r; };
  const _ng = P.newGame;
  P.newGame = function () { const r = _ng.apply(this, arguments); this.ensureLong(); return r; };

  // 尸群：前 30 天每天 +5，之后放缓到 +2.6；第 35 天后尸潮倍率降一点（但会混进两只变异体）；最后一夜尸王压阵
  P.nightStrength = function (n) {
    let v = n <= 30 ? 20 + n * 5 : 170 + (n - 30) * 2.6;
    v *= 0.85 + Math.random() * 0.3;
    if (n % 7 === 0) v *= n >= 35 ? 1.6 : 1.85;
    if (n >= LAST) v *= 1.6;
    return Math.round(v * (this.s.evolve || 1));
  };
  const _bp = P.battleParams;
  P.battleParams = function () {
    const p = _bp.apply(this, arguments); const s = this.s;
    if (s.sDay >= LAST) { p.king = true; p.tide = true; }
    p.allyHelp = s.today && s.today.allyHelp ? s.today.allyHelp : 0;
    return p;
  };
  const _dp = P.defenseParts;
  P.defenseParts = function () {
    const p = _dp.apply(this, arguments); const s = this.s; const b = s.builds || {};
    const tide = s.phase === 'survival' && (s.sDay % 7 === 0 || s.sDay >= LAST);
    p.extra += (b.watchtower ? 12 : 0) + (b.killzone ? 10 : 0) + (b.wall ? 28 : 0)
      + (tide ? Math.min(4, this.allyList ? this.allyList().length : 0) * 5 : 0) + (s.today && s.today.allyHelp ? s.today.allyHelp : 0);
    return p;
  };
  const _cap = P.cap;
  P.cap = function () { return _cap.apply(this, arguments) + (this.s.builds && this.s.builds.cellar ? 25 : 0); };
  const _sd = P.scavDanger;
  P.scavDanger = function (k) {
    const s = this.s; let d = _sd.call(this, k);
    if (this.disaster && this.disaster() === 'fog') d *= 1.25;
    if (s.builds && s.builds.watchtower) d *= 0.9;
    // 原公式每天 +1.5%，100 天会太离谱：第 30 天以后不再涨
    if (s.sDay > 30) d *= (1 + 30 * 0.015) / (1 + s.sDay * 0.015);
    return Math.round(d);
  };
  const _radio = P.doRadio;
  P.doRadio = async function () { if (this.s.builds && this.s.builds.antenna) this.s.radio += 1; return _radio.apply(this, arguments); };
  const _cons = P.consume;
  P.consume = function () {
    const r = _cons.apply(this, arguments); const s = this.s; const b = s.builds || {};
    if (b.infirmary) {
      this.healAll(4 + (s.flags.medBook ? 2 : 0));
      this.people().forEach(p => { if (p.infected && this.chance(0.25)) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; this.log(`🏥 ${p.name}在医务室躺了一夜，伤口的黑色退下去了。`, 'good'); } });
    }
    if (b.lounge) this.morale(2);
    if (s.flags.cure) { this.people().forEach(p => { p.ref.infected = 0; }); s.pInfected = 0; }
    else if ((s.cure || 0) >= 30) {
      const p = this.people().find(x => x.infected);
      if (p) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; this.log(`🧪 抗体雏形压住了${p.name}的感染。`, 'good'); }
    }
    return r;
  };
  const _mem = P.memberAct;
  if (_mem) P.memberAct = async function (uid, key) {
    const m = this.memUid ? this.memUid(uid) : null;
    const bad = m && m.knownAs && ['thief', 'spy'].indexOf(m.knownAs) >= 0;
    const r = await _mem.apply(this, arguments);
    if (key === 'expel' && m && !bad && !this.s.team.includes(m)) this.karma(-3, '赶走了同伴');
    return r;
  };
  const _meet = P.meetSurvivor;
  P.meetSurvivor = async function (opts) {
    const s = this.s; const n0 = s.team.length + (s.reserve || []).length, f0 = this.foodTotal();
    const r = await _meet.apply(this, arguments);
    if (s.team.length + (s.reserve || []).length > n0) this.karma(3); else if (this.foodTotal() < f0) this.karma(2); else if ((s.metSurvivors || []).length) this.karma(-1);
    return r;
  };
  const _raid = P.doRaid;
  if (_raid) P.doRaid = async function () { const r = await _raid.apply(this, arguments); if (this.s.flags.gangDone && !this.s.flags.raidKarma) { this.s.flags.raidKarma = true; this.karma(5, '端掉黑虎帮'); } return r; };

  // ======================= 结局 =======================
  D.ENDING_ORDER = ['rescue', 'evac30', 'safezone', 'base', 'alliance', 'cure', 'island', 'evolve', 'tyrant', 'lone', 'hidden', 'starve', 'frozen', 'overrun', 'betrayed', 'turned', 'collapse'];
  const PICK = {
    hidden: '握紧三块碎片，去见系统背后的人', cure: '把疫苗交给军方', alliance: '留下来，和盟友一起重建这座城', base: '留下来，建立幸存者基地',
    evolve: '跟觉醒者们走', tyrant: '这座城，是我的', rescue: '跟随军方撤离', lone: '一个人登上直升机',
  };
  P.endingOptions = function () {
    const s = this.s; const L = [];
    if (s.fragments >= 3) L.push('hidden');
    if (s.flags.cure) L.push('cure');
    if (this.allyList().length >= 3) L.push('alliance');
    if (s.team.length >= 6 && s.farm >= 2 && this.buildCount() >= 3 && this.defense() >= 200) L.push('base');
    if (s.ability && s.ability.lv >= 3 && s.flags.evoCall) L.push('evolve');
    if ((s.karma || 0) <= -30 || s.flags.gangLord) L.push('tyrant');
    L.push(s.team.length ? 'rescue' : 'lone');
    return L.sort((a, b) => D.ENDINGS[b].bonus - D.ENDINGS[a].bonus);
  };
  P.finalEnding = async function () {
    const s = this.s; s.sDay = LAST;
    const L = this.endingOptions();
    if (L.length === 1) return this.finish(L[0]);
    const i = await this.choose('第一百天', `${s.lastWin === false ? '天亮了。防线破了，但你们活了下来。尸王拖着伤退回了城北。' : '天亮了。尸王倒在了你们的墙下。'}\n\n远处传来螺旋桨的声音——最后一班撤离来了。\n\n但你知道，自己还有别的路可以走。`, L.map(id => ({ label: `${D.ENDINGS[id].icon} ${PICK[id] || D.ENDINGS[id].name}`, desc: `结局：${D.ENDINGS[id].name}` })), '🌅', '_last');
    return this.finish(L[i >= 0 && i < L.length ? i : 0]);
  };
  // 评级只有这一套标准（羁绊分、难度倍率加完以后也用它重算）
  P.gradeOf = function (total) { return total >= 3200 ? 'S' : total >= 2500 ? 'A' : total >= 1700 ? 'B' : total >= 900 ? 'C' : 'D'; };
  P.score = function (id) {
    const s = this.s; const E = D.ENDINGS[id];
    const days = E.kind === 'win' ? LAST : E.kind === 'exit' ? s.sDay : Math.max(0, s.sDay - 1);
    const parts = [
      ['存活天数', days, days * 8],
      ['囤货总量（格）', s.stats.hoard, Math.round(s.stats.hoard * 1.5)],
      ['救下的人', s.stats.rescued, s.stats.rescued * 25],
      ['存活队员', s.team.length, s.team.length * 15],
      ['累计积分', s.stats.pointsTotal, Math.round(s.stats.pointsTotal * 0.2)],
      ['守住的夜晚', s.stats.nightsWon, s.stats.nightsWon * 3],
      ['完成的队员心愿', s.stats.quests || 0, (s.stats.quests || 0) * 10],
      ['据点建筑', this.buildCount ? this.buildCount() : 0, (this.buildCount ? this.buildCount() : 0) * 12],
      ['盟友', this.allyList ? this.allyList().length : 0, (this.allyList ? this.allyList().length : 0) * 15],
      ['结局加成', E.name, E.bonus],
    ];
    const total = parts.reduce((a, p) => a + p[2], 0);
    const grade = this.gradeOf(total);
    return { parts, total, grade, days };
  };

  // 结局图鉴：跨存档记录（浏览器本地）
  // ?slot=xxx 的测试存档位用自己的图鉴，不碰玩家的
  let GKEY = 'doomsday_endings_v1';
  try { const sl = new URLSearchParams(root.location.search).get('slot'); if (sl) GKEY += '_' + sl.replace(/\W/g, ''); } catch (e) { /* 没有网址（跑模拟时） */ }
  const Gallery = {
    any() { return Object.keys(Gallery.read()).length > 0; },
    read() { try { return JSON.parse(root.localStorage.getItem(GKEY) || '{}') || {}; } catch (e) { return {}; } },
    record(id, grade) {
      const g = Gallery.read(); const old = g[id]; const rank = x => 'DCBAS'.indexOf(x);
      const isNew = !old;
      g[id] = { n: (old ? old.n : 0) + 1, best: old && rank(old.best) >= rank(grade) ? old.best : grade, first: old ? old.first : Date.now() };
      try { root.localStorage.setItem(GKEY, JSON.stringify(g)); } catch (e) { /* 隐私模式 */ }
      return { isNew, got: D.ENDING_ORDER.filter(k => g[k]).length, total: D.ENDING_ORDER.length };
    },
  };
  root.GameGallery = Gallery;
  P.finish = async function (id) {
    const s = this.s;
    if (s.phase === 'ending') return;
    s._allyNames = this.allyList().map(a => a.name).join('、');
    s.phase = 'ending'; s.ending = id;
    const E = D.ENDINGS[id]; const sc = this.score(id);
    const gal = Gallery.record(id, sc.grade);
    this.io.sfx(E.kind === 'lose' ? 'lose' : 'win');
    this.refresh();
    await this.io.ending({ id, ending: E, text: E.text(s), score: sc, stats: s.stats, state: s, gallery: gal });
  };

  // ======================= 剧情节点 =======================
  add({ id: 'act2', phase: 'survival', at: A2, icon: '📻', title: '第二幕 · 秩序',
    text: '第二十六天。城市安静了下来——不是丧尸少了，是活下来的人学会了躲。\n\n电台里开始出现新的声音：有人在旧货运站开了集市，有人在城南收「保护费」，有人一遍遍地喊着「安全区」……\n\n【系统：主线任务更新 · 第二幕「秩序」】\n◆ 解锁「黑市集市」（外出）：以物易物\n◆ 队员 ≥ 4 人时，每天 +1 行动点\n◆ 每过 7 天，搜刮点会回补一些物资\n◆ 第 30 天：军方第一批撤离（城东体育场）\n◆ 一共四幕、100 天。后面的路还很长',
    options: [{ label: '活下去', run: (s, G) => { s.flags.marketKnown = true; G.log('🎭 第二幕「秩序」', 'big'); G.log('解锁：⚖️ 黑市集市', 'sys'); } }] });
  add({ id: 'evac30', phase: 'survival', at: 30, icon: '🛫', title: '第一批撤离',
    text: (s, G) => `第三十天。电台里一遍遍地播着同一条通知：\n\n「……城东体育场撤离点今日开放，只登记健康人员，不得携带武器……」\n\n${s.team.length ? `${s.team.length} 位同伴都在看你。` : '屋里只有你一个人。'}去，还是留？\n\n（选择离开会直接进入结局；留下来，就要撑到第 100 天的最后一班）`,
    options: [
      { label: '🛫 去体育场，离开这座城', desc: '结局：第一班撤离', run: (s, G) => G.finish('evac30') },
      { label: '🏠 留下来', desc: '积分 +40，士气 +5', run: (s, G) => { s.flags.stayed = true; G.points(40, '坚守'); G.morale(5); G.log('你关掉了电台。「我们哪儿也不去。」', 'event'); } },
    ] });
  add({ id: 'stadium_fall', phase: 'survival', at: 31, icon: '🏟️', title: '体育场沦陷',
    text: '昨天半夜，城东方向传来连续的爆炸声，天边红了一整夜。\n\n早上的电台只剩下一段录音在循环：\n\n「……体育场撤离点失守……最后一批撤离改在第一百天，国际机场……重复……」\n\n第一班飞机走了多少人，没有人知道。',
    options: [{ label: '记下来', desc: '解锁搜刮地点：体育场废墟', run: (s, G) => { s.flags.stadiumFell = true; G.morale(-4); G.log('解锁搜刮地点：🏟️ 体育场废墟（军用物资）', 'sys'); } }] });
  add({ id: 'act3', phase: 'survival', at: A3, icon: '❄️', title: '第三幕 · 寒冬',
    text: '第五十一天，第一场雪。\n\n一夜之间，整座城白了。丧尸被冻得迟缓了，可活人也一样——柴火、睡袋、热水，每一样都成了命。\n\n【系统：主线任务更新 · 第三幕「寒冬」】\n◆ 入冬：将近一半的夜晚会降温，备好木炭、睡袋和电\n◆ 露天菜地长得很慢（温室不受影响）\n◆ 冬天里会有两场极寒\n◆ 熬过这个冬天',
    options: [{ label: '迎接寒冬', run: (s, G) => { G.log('🎭 第三幕「寒冬」', 'big'); } }] });
  add({ id: 'act4', phase: 'survival', at: A4, icon: '🧬', title: '第四幕 · 进化',
    text: '第七十六天，雪化了。\n\n融雪下面露出来的东西让所有人都沉默了：熬过冬天的丧尸，比秋天的时候更快、更壮，有的身上长出了骨刺。\n\n雷达上出现了一个从没见过的信号：巨大、缓慢，所到之处，所有的丧尸都在朝它靠拢。\n\n【系统警告：检测到高阶感染体「尸王」】\n【主线任务更新 · 第四幕「进化」】\n◆ 丧尸进化：夜袭更凶，尸潮里会出现两只变异体\n◆ 解锁国际机场——最后一班撤离的地方\n◆ 第 100 天：最后一班撤离。尸王会在最后一夜发起总攻',
    options: [{ label: '最后的二十五天', run: (s, G) => { s.evolve = (s.evolve || 1) * 1.08; G.log('🎭 第四幕「进化」', 'big'); G.log('解锁搜刮地点：✈️ 国际机场', 'sys'); } }] });
  add({ id: 'nest_found', phase: 'survival', at: A4 + 4, icon: '🕸️', title: '尸巢',
    text: s => `${s.perks.radar ? '雷达' : has(s, 'drone') ? '无人机' : '瞭望的人'}在城西的污水处理厂找到了那个信号的源头。\n\n整座厂房被一层暗红色的肉膜包住了，像一颗巨大的心脏，一张一缩。\n\n那里有数不清的晶核——也有数不清的丧尸。`,
    options: [{ label: '标记位置', desc: '解锁搜刮地点：尸巢', run: (s, G) => { s.flags.nestKnown = true; G.log('解锁搜刮地点：🕸️ 尸巢（晶核、原始毒株）', 'sys'); } }] });
  add({ id: 'last_eve', phase: 'survival', at: LAST, icon: '👑', title: '最后一夜',
    text: '天黑以后，尸王就会来。天亮以后，最后一班飞机就会降落。\n\n这是最后一个白天。',
    options: [
      { label: '🍲 摆一桌宴席', desc: '消耗 2 份食物/人，士气 +25', req: (s, G) => (G.foodTotal() < (1 + s.team.length) * 2 ? '食物不够' : null), run: (s, G) => { G.useFood((1 + s.team.length) * 2); G.morale(25); G.log('你们把剩下的好东西全拿了出来。有人哭了，有人在笑。', 'good'); } },
      { label: '🔨 加固到天亮', desc: '今晚防御 +20', run: (s, G) => { s.guard = (s.guard || 0) + 20; G.log('每一扇窗都钉死了，每一把刀都磨亮了。', 'good'); } },
      { label: '✉️ 给每个人写一封信', desc: '全队忠诚 +10，士气 +10', run: (s, G) => { if (G.loyalAll) G.loyalAll(10); G.morale(10); G.log('你写到半夜。信里没有一个字提到明天。', 'good'); } },
    ] });

  // ======================= 第二幕事件 =======================
  const S = (id, o) => add(Object.assign({ id, phase: 'survival', weight: 2 }, o));
  const thug = () => ({ key: 'thug', name: '黑虎帮刀手', icon: '🐯', hp: 90, combat: 3, desc: '投降的黑虎帮帮众', nature: { selfish: 60, thief: 40 } });

  S('gang_tax', { days: [A2, LAST - 1], weight: 3, repeat: true, icon: '🐯', title: '保护费',
    cond: s => !s.flags.gangDone && !s.flags.gangLord && s.sDay - (s.flags.taxDay || 0) >= 6,
    text: '三个胳膊上纹着黑虎的人堵在门口，领头的用砍刀拍了拍铁门：\n\n「老大说了，这片归黑虎帮管。一周十二份粮，保你们平安。」',
    options: [
      { label: '交 12 份粮', req: (s, G) => (G.foodTotal() < 12 ? '粮不够' : null), run: (s, G) => { s.flags.taxDay = s.sDay; G.useFood(12); G.morale(-4); G.log('他们扛着粮走了，临走还往门上踹了一脚。', 'dim'); } },
      { label: '「滚。」', desc: '战斗', run: (s, G) => {
        s.flags.taxDay = s.sDay;
        if (G.teamPower() * (0.7 + Math.random() * 0.6) >= 40 + s.sDay) { G.points(25, '不交保护费'); G.karma(2); s.flags.gangKnown = true; G.morale(5); G.log('你们一拥而上，三个人连滚带爬地跑了。逃跑的方向，正是城南旧冷库。', 'good'); }
        else { G.hurt('all', rint(8, 16), 'fight'); G.loseSupplies(0.08, '他们砸开仓库抢走了'); G.morale(-6); G.log('他们人多，下手也狠。', 'bad'); } } },
      { label: '假装答应，派人跟踪', desc: '先交粮，再摸到他们的据点', req: (s, G) => (G.foodTotal() < 12 ? '粮不够' : null), run: (s, G) => {
        s.flags.taxDay = s.sDay; G.useFood(12);
        if (G.trial(38 + s.sDay)) { s.flags.gangKnown = true; G.log('🏴 跟到了：城南旧冷库。雷达上标记了黑虎帮据点。', 'good'); }
        else G.log('跟到第三个路口就跟丢了。', 'dim'); } },
    ] });
  S('gang_remnant', { days: [A2, LAST - 2], weight: 5, icon: '🙇', title: '黑虎帮残部', cond: s => s.flags.gangDone && !s.flags.gangLord,
    text: '冷库被端掉的第几天，五六个黑虎帮的人跪在你们门口，有人胳膊上还缠着带血的布条：\n\n「老大死了，我们没地方去……以后跟你混。让砍谁就砍谁。」',
    options: [
      { label: '收编他们', desc: '多两个能打的手下；善恶 -15', run: (s, G) => { s.flags.gangLord = true; G.karma(-15, '收编黑虎帮'); G.recruit(thug(), { noCount: true }); if (s.team.length < 11) G.recruit(Object.assign(thug(), { name: '黑虎帮打手', icon: '🦹' }), { noCount: true }); G.log('从今天起，城南的人提到「黑虎帮」，说的是你。', 'event'); } },
      { label: '给点吃的，放他们走', desc: '消耗 6 份食物；善恶 +5', req: (s, G) => (G.foodTotal() < 6 ? '食物不够' : null), run: (s, G) => { G.useFood(6); G.karma(5); G.log('他们磕了个头，往城外走了。'); } },
      { label: '赶尽杀绝', desc: '善恶 -10', run: (s, G) => { G.karma(-10); G.addFood(6); G.morale(-3); G.log('有人拿走了他们身上的干粮。没有人再提起这件事。', 'bad'); } },
    ] });
  S('caravan_pact', { days: [A2, 75], weight: 3, icon: '🐫', title: '老秦商队',
    text: '三辆焊着钢板的货车停在楼下。领头的老秦叼着一根没点的烟：\n\n「我们在各个据点之间跑货。交个朋友？以后有什么缺的，招呼一声。」',
    options: [
      { label: '结盟（送 1 条烟酒）', req: s => (!has(s, 'cigarette') ? '没有烟酒' : null), run: (s, G) => { G.take('cigarette', 1); G.addAlly('caravan'); } },
      { label: '结盟（送 8 份食物）', req: (s, G) => (G.foodTotal() < 8 ? '食物不够' : null), run: (s, G) => { G.useFood(8); G.addAlly('caravan'); } },
      { label: '抢了他们', desc: '善恶 -20', run: (s, G) => {
        G.karma(-20, '抢劫商队');
        if (G.trial(55 + s.sDay)) { G.add('diesel', 2); G.add('ammo', 1); G.addFood(12); G.log('你们抢下了一辆车。老秦捂着流血的胳膊，看了你很久。', 'bad'); }
        else { G.hurt('all', rint(10, 18), 'fight'); G.log('车上的人全都有枪。你们狼狈地退了回来。', 'bad'); } } },
      { label: '不了', run: (s, G) => G.log('「随你。」货车开走了。') },
    ] });
  S('fishermen', { days: [A2, LAST - 2], weight: 4, icon: '🎣', title: '码头渔民帮', cond: s => !!(s.scavVisits && s.scavVisits.dock),
    text: '码头上那群渔民认出了你们：「上次来翻东西的就是你们吧？」\n\n领头的老渔民指了指江面——几只泡得发胀的丧尸正扒着渔船往上爬。「帮个忙，以后江里的鱼有你们一份。」',
    options: [
      { label: '帮他们打退江里的丧尸', desc: '有风险', run: (s, G) => {
        if (G.trial(42 + s.sDay)) { G.addAlly('fisher'); G.addFood(10); if (s.flags.boatFound && !s.flags.chart) { s.flags.chart = true; G.log('🗺️ 老渔民塞给你一卷海图：「你那条船要是修好了，往东走。」', 'good'); } }
        else { G.hurt('player', rint(10, 18), 'zombie'); G.log('你被拖下了水，呛了好几口才爬上来。', 'bad'); } } },
      { label: '送 2 桶柴油', req: s => (!has(s, 'diesel', 2) ? '柴油不够' : null), run: (s, G) => { G.take('diesel', 2); G.addAlly('fisher'); } },
      { label: '各走各路' },
    ].map(o => Object.assign({ run: (s, G) => G.log('你们没有停留。') }, o)) });
  S('farm_family', { days: [A2, A3 - 1], weight: 3, icon: '🌾', title: '老赵家的麦田',
    text: '城郊有一户人家，守着一片没人收的麦田。老赵的腿被咬了，地里的麦子再不收就要烂了。',
    options: [
      { label: '派人去帮忙收麦', desc: '消耗 1 行动点：食物 +10、种子 +2，结为盟友', req: s => (s.ap < 1 ? '没有行动点了' : null), run: (s, G) => { s.ap--; G.addFood(10); G.add('seeds', 2); G.addAlly('farmer'); G.karma(3); } },
      { label: '用 1 套木板换 2 包种子', req: s => (!has(s, 'board') ? '没有木板' : null), run: (s, G) => { G.take('board', 1); G.add('seeds', 2); } },
      { label: '离开', run: (s, G) => G.log('麦子在风里倒了一片。') },
    ] });
  S('church', { days: [28, 85], weight: 3, icon: '⛪', title: '圣心教堂',
    text: '老城区的教堂里，一位修女收留了二十多个孩子。她们用长椅堵住了大门，每天只敢开一次门。\n\n「我们不缺勇气，」修女说，「只缺吃的。」',
    options: [
      { label: '送去 10 份食物', desc: '善恶 +8，结为盟友', req: (s, G) => (G.foodTotal() < 10 ? '食物不够' : null), run: (s, G) => { G.useFood(10); G.karma(8); G.addAlly('church'); G.morale(5); } },
      { label: '让两个大点的孩子跟你们走', desc: '多两张嘴，也多两个帮手', req: s => (s.team.length >= 10 ? '队伍太大了' : null), run: (s, G) => { G.karma(4); G.recruit({ key: 'orphan1', name: '小石头', icon: '👦', hp: 60, combat: 0, desc: '教堂的孤儿' }); G.recruit({ key: 'orphan2', name: '豆豆', icon: '👧', hp: 55, combat: 0, desc: '教堂的孤儿' }); G.points(20, '收养孤儿'); } },
      { label: '抢走她们的存粮', desc: '善恶 -25', run: (s, G) => { G.karma(-25, '抢劫教堂'); G.addFood(15); G.morale(-8); G.log('孩子们缩在长椅后面，一声不吭。你们走的时候，修女在胸前画了一个十字。', 'bad'); } },
      { label: '离开', run: (s, G) => G.log('你们记下了教堂的位置。') },
    ] });
  S('sz_invite', { days: [32, 70], weight: 4, icon: '🏟️', title: '安全区的邀请', cond: s => has(s, 'radio') || s.flags.rescueKnown || s.flags.stadiumFell,
    text: s => `一辆插着红旗的装甲车停在楼下。特派员递过来一张表格：\n\n「城东安全区接收有生存能力的幸存者。带上你们全部的物资，统一登记，就能拿到居住证。」\n\n${s.flags.stadiumFell ? '他没提体育场的事。你也没问。' : ''}`,
    options: [
      { label: '🏟️ 全队搬进安全区', desc: '结局：围墙之内', run: (s, G) => G.finish('safezone') },
      { label: '「我们留在外面，保持联络。」', desc: '结为盟友', run: (s, G) => G.addAlly('safezone') },
      { label: '「我们自己能活。」', run: (s, G) => { G.morale(2); G.log('装甲车开走了。'); } },
    ] });
  S('ally_help', { days: [A2 + 2, LAST - 1], weight: 3, repeat: true, icon: '🆘', title: '盟友求援', cond: (s, G) => G.allyList().length >= 1,
    text: (s, G) => { const a = pickOne(G.allyList()); s._askAlly = a.id; return `${a.icon}${a.name}派人来了，满身是血：\n\n「昨晚尸群冲了我们的地方，伤了好几个……能不能匀一点吃的和药？」`; },
    options: [
      { label: '送 6 份食物', req: (s, G) => (G.foodTotal() < 6 ? '食物不够' : null), run: (s, G) => { G.useFood(6); G.karma(2); G.log('「这份情，我们记着。」'); } },
      { label: '送 1 个急救包', req: s => (!has(s, 'firstaid') ? '没有急救包' : null), run: (s, G) => { G.take('firstaid', 1); G.karma(2); G.log('「这份情，我们记着。」'); } },
      { label: '「我们也自身难保。」', run: (s, G) => { if (G.chance(0.5)) G.loseAlly(s._askAlly, '再也没有回过你们的信号'); else G.log('来人愣了一下，转身走了。'); } },
    ] });
  S('slaver', { days: [30, 85], weight: 2, icon: '⛓️', title: '人贩子',
    text: '一个男人牵着一串用麻绳拴着的人走过楼下，冲你们咧嘴一笑：\n\n「劳力，十份粮一个。能干活，能挡刀，不听话随便打。」\n\n队伍最后是个十几岁的姑娘，一直盯着你看。',
    options: [
      { label: '买一个', desc: '消耗 10 份食物；善恶 -12', req: (s, G) => (G.foodTotal() < 10 ? '食物不够' : s.team.length >= 11 ? '队伍太大了' : null), run: (s, G) => { G.useFood(10); G.karma(-12, '买卖人口'); G.recruit({ key: 'laborer', name: '阿哑', icon: '🧍', hp: 85, combat: 2, desc: '从人贩子手里买来的劳力', nature: { good: 60, coward: 40 } }, { noCount: true }); } },
      { label: '把他们都放了', desc: '战斗；善恶 +15', run: (s, G) => {
        if (G.trial(48 + s.sDay)) { G.karma(15, '解救'); G.points(30, '解救'); if (s.team.length < 11) G.recruit({ key: 'freed', name: '小禾', icon: '👩', hp: 70, combat: 1, skill: 'cook', desc: '被你们救下的姑娘', nature: { good: 90, saint: 10 } }); G.log('绳子断了。那些人一哄而散，只有那个姑娘留了下来。', 'good'); }
        else { G.hurt('player', rint(12, 20), 'fight'); G.karma(5); G.log('他身上有枪。你们只救下了一个人，眼睁睁看着他带着其他人跑了。', 'bad'); } } },
      { label: '拉上窗帘', desc: '善恶 -2', run: (s, G) => { G.karma(-2); G.log('脚步声渐渐远了。'); } },
    ] });
  S('dysentery', { days: [32, 90], weight: 2, icon: '🤢', title: '痢疾',
    text: '好几个人同时开始拉肚子、发烧。问题出在那桶接来的水上。',
    options: [
      { label: '用 2 盒净水片把所有水消毒', req: s => (!has(s, 'tablet', 2) ? '净水片不够' : null), run: (s, G) => { G.take('tablet', 2); G.log('折腾了一天，总算控制住了。', 'good'); } },
      { label: '吃抗生素', desc: '消耗 2 盒抗生素', req: s => (!has(s, 'antibiotic', 2) ? '抗生素不够' : null), run: (s, G) => { G.take('antibiotic', 2); G.log('第二天，大家都能下地了。', 'good'); } },
      { label: '硬扛', desc: '全队健康 -12，士气 -8', run: (s, G) => { G.hurt('all', 12, 'sick'); G.morale(-8); G.log('那几天，屋里全是呻吟声。', 'bad'); } },
    ] });
  S('convoy', { days: [A2, 70], weight: 2, icon: '🚛', title: '翻倒的军车',
    text: '一辆军用卡车侧翻在高架桥下，车厢门半开着。周围游荡着十几只穿迷彩服的丧尸。',
    options: [
      { label: '去搜（消耗 1 行动点）', desc: '有风险', req: s => (s.ap < 1 ? '没有行动点了' : null), run: (s, G) => {
        s.ap--;
        if (G.trial(45 + s.sDay)) { G.add('ammo', 2); G.add('biscuit', 2); G.add('firstaid', 1); s.flags.barracksKnown = true; G.log('子弹、压缩饼干、急救包——还有一张调令，上面写着城北军营的番号和位置。', 'good'); G.log('解锁搜刮地点：🎖️ 城北军营', 'sys'); }
        else { G.hurt('player', rint(12, 22), 'zombie'); G.log('那些丧尸生前受过训练似的，围得特别快。', 'bad'); } } },
      { label: '太危险了', run: (s, G) => G.log('你们绕开了高架桥。') },
    ] });
  S('radio_census', { days: [35, 85], weight: 2, icon: '📋', title: '幸存者登记', cond: s => has(s, 'radio'),
    text: '军方电台开始登记各个据点的幸存者人数，「以便安排最后一批撤离的运力」。',
    options: [
      { label: '如实登记', desc: '积分 +20', run: (s, G) => { s.flags.registered = true; G.points(20, '登记'); G.karma(1); } },
      { label: '多报几个人，多领点物资', desc: '积分 +35，善恶 -4', run: (s, G) => { s.flags.registered = true; G.points(35, '虚报'); G.karma(-4); G.addFood(6); } },
    ] });
  S('library', { days: [A2, 80], weight: 2, icon: '📚', title: '市图书馆',
    text: '你们在市图书馆的地下书库里躲了一下午。这里的书几乎没被人动过。\n\n只能背走一捆。',
    options: [
      { label: '《现代农业实用手册》', desc: '温室每天多 1 份菜，菜地每级多 1 份', run: (s, G) => { s.flags.farmBook = true; s.flags.goodSeeds = true; G.log('📗 你们学会了轮作和堆肥。', 'good'); } },
      { label: '《野战筑城》', desc: '加固上限 +8', run: (s, G) => { s.flags.fortBook = true; G.log('📕 原来沙袋要错缝垒。', 'good'); } },
      { label: '《急救与战地医学》', desc: '医务室效果更好，疫苗研究更快', run: (s, G) => { s.flags.medBook = true; G.log('📘 你们学会了清创和缝合。', 'good'); } },
      { label: '一捆小说和漫画', desc: '士气 +12', run: (s, G) => { G.morale(12); G.log('那天晚上，屋里第一次有了笑声。', 'good'); } },
    ] });
  // 结婚的两个人：成年、不是一家人、不是谁的恋人
  const wedPool = (s) => {
    const lov = {}; Object.keys(s.bonds || {}).forEach(id => { const b = s.bonds[id], B = D.BONDS[id]; if (b && b.lover && B) lov[B.key || id] = 1; });
    const age = m => { const B = D.BIOS[m.key] || D.BIOS[m.name]; const n = B && parseInt(B.tag, 10); return n > 0 ? n : 30; };
    return s.team.filter(m => !lov[m.key] && age(m) >= 18 && ['mom', 'dad', 'cousin', 'uncle'].indexOf(m.key) < 0 && (m.loyal || 0) >= 50);
  };
  S('wedding', { days: [30, LAST - 2], weight: 2, icon: '💒', title: '末日婚礼', cond: (s, G) => wedPool(s, G).length >= 2,
    text: (s, G) => { const t = wedPool(s, G).sort(() => Math.random() - 0.5); s._wed = [t[0].name, t[1].name]; return `${t[0].name}和${t[1].name}红着脸来找你：\n\n「我们……想结婚。不用多隆重，就是想让大家知道。」`; },
    options: [
      { label: '办一场婚礼', desc: '消耗 6 份食物，士气 +18，全队忠诚 +8', req: (s, G) => (G.foodTotal() < 6 ? '食物不够' : null), run: (s, G) => { G.useFood(6); G.morale(18); if (G.loyalAll) G.loyalAll(8); G.log(`你当了证婚人。${s._wed.join('和')}用易拉罐拉环当了戒指。那天晚上没有人去想丧尸。`, 'good'); } },
      { label: '「现在不是时候。」', desc: '士气 -3', run: (s, G) => { G.morale(-3); G.log('他们点点头，没再说什么。'); } },
    ] });
  S('memorial', { days: [10, LAST - 2], weight: 3, icon: '🕯️', title: '葬礼', cond: s => (s.stats.deaths || 0) >= 1,
    text: '你们在院子里给死去的同伴立了一块木牌。没有花，就插了几根从路边折的枯枝。',
    options: [{ label: '每个人都说几句', desc: '士气 +6，全队忠诚 +5', run: (s, G) => { G.morale(6); if (G.loyalAll) G.loyalAll(5); G.log('风很大，没有人哭出声。', 'event'); } }] });
  S('ration_fight', { days: [A2, LAST], weight: 2, repeat: true, icon: '🥣', title: '谁吃多了',
    cond: (s, G) => s.team.length >= 3 && G.foodTotal() / (1 + s.team.length) < 6,
    text: '分饭的时候吵起来了：干活多的说自己该多吃，体弱的说自己快饿晕了。',
    options: [
      { label: '按劳分配', desc: '士气 -2；能打的人更卖力', run: (s, G) => { G.morale(-2); s.team.filter(m => m.combat >= 3).forEach(m => G.loyal && G.loyal(m, 3)); } },
      { label: '平均分', desc: '士气 +2', run: (s, G) => G.morale(2) },
      { label: '「我那份分给大家。」', desc: '你健康 -6，士气 +6，善恶 +1', run: (s, G) => { G.hurt('player', 6, 'starve'); G.morale(6); G.karma(1); } },
    ] });

  // ======================= 第三、四幕事件 =======================
  S('hound_pack', { days: [35, LAST], weight: 2, repeat: true, icon: '🐺', title: '变异犬群',
    text: '一群眼睛发红的变异犬在楼下转了一整夜，到早上还没走。它们比丧尸聪明——会绕到你们背后。',
    options: [
      { label: '出去清理', desc: '有风险，可能有晶核', run: (s, G) => { if (G.trial(52 + s.sDay * 0.8)) { G.gainCores(1, '领头那只变异犬', 2); G.points(15, '清理犬群'); } else { G.hurt('player', rint(12, 20), 'zombie'); G.log('你被咬了一口，好在没咬穿防护。', 'bad'); } } },
      { label: '等它们走', desc: '-1 行动点', run: (s, G) => { s.ap = Math.max(0, s.ap - 1); G.log('一上午都不敢开门。', 'dim'); } },
    ] });
  S('spitter', { days: [A4, LAST - 1], weight: 3, icon: '🤮', title: '喷吐者',
    text: '一种新的丧尸出现了：它会趴在墙上，往砖缝里吐一种冒着白烟的黏液。早上起来，外墙已经被蚀出了好几个坑。',
    options: [
      { label: '用灭火器冲洗', req: s => (!has(s, 'fireext') ? '没有灭火器' : null), run: (s, G) => { G.take('fireext', 1); G.log('泡沫盖住了黏液，墙保住了。', 'good'); } },
      { label: '用 2 套木板把坑补上', req: s => (!has(s, 'board', 2) ? '木板不够' : null), run: (s, G) => { G.take('board', 2); G.log('补是补上了，就是不太好看。', 'dim'); } },
      { label: '不管它', desc: '工事破损 +15', run: (s, G) => { s.shelter.wear += 15; G.log('墙上的坑越来越深。', 'bad'); } },
    ] });
  S('snow_traveler', { days: [A3, A4 + 3], weight: 2, icon: '🧣', title: '雪地里的旅人', cond: s => s.team.length < 11,
    text: '大雪里，一个人拄着树枝一步一步挪到了你们门口，眉毛和胡子上全是冰碴。',
    options: [
      { label: '开门', run: (s, G) => G.meetSurvivor({ direct: true }) },
      { label: '从窗口扔下一个睡袋', req: s => (!has(s, 'sleepbag') ? '没有睡袋' : null), run: (s, G) => { G.take('sleepbag', 1); G.karma(3); G.log('他冲窗口鞠了一躬，裹着睡袋走进了风雪里。'); } },
      { label: '不开', run: (s, G) => { G.karma(-2); G.log('第二天早上，门口多了一个被雪盖住的人形。', 'bad'); } },
    ] });
  S('ice_fish', { days: [A3, A4 + 3], weight: 3, repeat: true, icon: '🎣', title: '冰钓', cond: (s, G) => s.flags.coldTonight || (G.disaster && G.disaster() === 'cold'),
    text: '护城河冻得结结实实。冰面下，能看见鱼在慢慢地游。',
    options: [
      { label: '凿冰钓鱼', desc: '消耗 1 行动点，食物 +8~14', req: s => (s.ap < 1 ? '没有行动点了' : null), run: (s, G) => { s.ap--; const f = rint(8, 14); G.addFood(f); G.morale(3); G.log(`钓了一上午，收获 ${f} 份鱼。冻得手都没知觉了。`, 'good'); } },
      { label: '太冷了，算了' },
    ].map(o => Object.assign({ run: (s, G) => G.log('你们缩回了被窝。', 'dim') }, o)) });
  S('blood_moon', { days: [60, 95], weight: 2, icon: '🌕', title: '血月',
    text: '傍晚升起来的月亮是暗红色的。所有的丧尸都停了下来，仰着头，像在听什么。\n\n然后，它们开始朝你们这边走。',
    options: [
      { label: '钉死门窗', desc: '消耗 2 套木板，今晚防御 +15', req: s => (!has(s, 'board', 2) ? '木板不够' : null), run: (s, G) => { G.take('board', 2); s.guard = (s.guard || 0) + 15; s.tonight = Math.round(s.tonight * 1.3); s.flags.mutantTonight = true; } },
      { label: '准备好挖晶核的刀', desc: '今晚尸群 +30%，会有变异体', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.3); s.flags.mutantTonight = true; G.log('血月之夜，尸群里会有大家伙。', 'dim'); } },
    ] });
  S('king_scout', { days: [A4 + 2, LAST - 1], weight: 2, repeat: true, icon: '👁️', title: '尸王的斥候',
    text: '雷达上那个巨大的信号又近了一点。今天早上，你在对面楼顶看见了一只蹲着的东西——它在看你们。',
    options: [
      { label: '主动出击，宰了它', desc: '有风险；成功能拿 1 颗二阶晶核', run: (s, G) => { if (G.trial(70 + s.sDay)) { G.gainCores(1, '斥候的脑袋里', 2); G.points(30, '猎杀斥候'); } else { G.hurt('player', rint(15, 25), 'zombie'); s.flags.mutantTonight = true; G.log('它跑了。今晚，它会带着同伴回来。', 'bad'); } } },
      { label: '守好家', desc: '今晚会有变异体', run: (s, G) => { s.flags.mutantTonight = true; G.log('你们把武器擦了又擦。', 'dim'); } },
    ] });
  S('evolve_call', { days: [A4, LAST - 1], weight: 10, icon: '🧬', title: '进化的召唤', cond: s => !!(s.ability && s.ability.lv >= 3),
    text: s => `夜里，你听见了一个声音——不是用耳朵听见的。\n\n「${s.name}。你体内的晶核已经足够了。」\n\n三个觉醒者站在对面的楼顶，眼睛在黑暗里发着淡淡的光。「第一百天，我们会离开这座城，去该去的地方。你可以跟我们一起。」`,
    options: [
      { label: '「我会考虑。」', desc: '解锁结局「新人类」', run: (s, G) => { s.flags.evoCall = true; G.log('他们消失了。你的掌心，有一点微光在跳。', 'sys'); } },
      { label: '「我是人。」', run: (s, G) => { G.morale(5); G.log('「……我们会再来的。」', 'dim'); } },
    ] });
  S('cure_idea', { days: [16, 85], weight: 6, icon: '🧪', title: '疫苗的可能', cond: s => (s.flags.labDone || s.flags.cureNotes) && !s.flags.cureLab,
    text: (s, G) => `你把从${s.flags.labDone ? '研究所' : '林晓的笔记'}里带回来的资料摊了一桌子。\n\n「观测样本」「抗体」「原始毒株」……很多字你看不懂，但有一页上画着一条曲线：某种抗体的浓度，在感染后第三天达到峰值。\n\n${G.hasSkill('medic') ? `${s.team.find(m => m.skill === 'medic').name}看了很久，抬起头：「这个……也许能做出来。」` : '要是队里有个懂医的人就好了。'}`,
    options: [{ label: '开始研究', desc: '解锁「研究疫苗」（据点）', run: (s, G) => { s.flags.cureLab = true; G.log('解锁行动：🧪 研究疫苗。进度到 100% 就能达成结局「人类曙光」。', 'sys'); } }] });
  S('winter_solstice', { days: [55, 62], weight: 3, icon: '🥟', title: '冬至',
    text: '有人掰着手指算了算：今天是冬至。按老家的规矩，要吃饺子。',
    options: [
      { label: '包饺子', desc: '消耗 4 份食物，士气 +12', req: (s, G) => (G.foodTotal() < 4 ? '食物不够' : null), run: (s, G) => { G.useFood(4); G.morale(12); G.log('面是糊的，馅是罐头肉的。大家都说是这辈子吃过最好吃的饺子。', 'good'); } },
      { label: '算了，省着点', run: (s, G) => G.log('你们煮了一锅清汤，假装那是饺子汤。', 'dim') },
    ] });
  S('mil_remnant', { days: [33, 80], weight: 2, icon: '🪖', title: '掉队的士兵', cond: s => s.team.length < 11,
    text: '一个穿着破烂作训服的年轻士兵敲开了你们的门。他是体育场撤离点的幸存者，枪里只剩三发子弹。',
    options: [
      { label: '收留他', run: (s, G) => { G.recruit({ key: 'soldier2', name: '小周班长', icon: '🪖', hp: 100, combat: 4, skill: 'soldier', desc: '体育场撤离点的幸存士兵', nature: { good: 80, coward: 20 } }); G.points(15, '收留'); G.karma(3); } },
      { label: '问清楚体育场发生了什么', desc: '解锁体育场废墟、军营', run: (s, G) => { s.flags.stadiumFell = true; s.flags.barracksKnown = true; G.log('「是从里面开始的。有人带着伤进了登记区……」他说完就走了。解锁：🏟️ 体育场废墟、🎖️ 城北军营', 'sys'); } },
    ] });
  S('supply_drop2', { days: [40, LAST - 2], weight: 2, repeat: true, icon: '🪂', title: '军方空投', cond: s => !!s.flags.registered || has(s, 'radio'),
    text: '一架运输机低空掠过，三个降落伞飘向不同的方向。离你们最近的那个落在了两条街外的屋顶上。',
    options: [
      { label: '抢在别人前面', desc: '有风险', run: (s, G) => { if (G.trial(40 + s.sDay)) { G.add('biscuit', 2); G.add('antibiotic', 1); G.addWater(6); G.log('压缩饼干、抗生素和水！', 'good'); } else { G.hurt('player', rint(8, 16), 'fight'); G.log('另一伙人先到了。你们挨了几下，空手而归。', 'bad'); } } },
      { label: '不去了', run: (s, G) => G.log('远处传来了枪声。') },
    ] });

  // ======================= 寒冬 =======================
  S('frozen_pipes', { days: [A3, A4 - 1], weight: 3, icon: '🧊', title: '水桶冻裂',
    text: '早上起来，靠窗的几个储水桶全冻裂了，冰坨子把塑料桶撑出了一道道口子。',
    options: [
      { label: '烧木炭把冰化开', desc: '消耗 1 箱木炭，水一点不少', req: s => (!has(s, 'firewood') ? '没有木炭' : null), run: (s, G) => { G.take('firewood', 1); G.log('冰化成了水，一滴没浪费。', 'good'); } },
      { label: '能抢救多少是多少', desc: '饮水 -6', run: (s, G) => { G.useWater(6); G.log('地上结了一层冰。', 'bad'); } },
    ] });
  S('coal_yard', { days: [A3, A4 - 1], weight: 3, icon: '⛏️', title: '煤场',
    text: '有人说，城郊铁路边的煤场还堆着小山一样的蜂窝煤，就是路上要穿过一片冻尸。',
    options: [
      { label: '去搬（消耗 1 行动点）', desc: '有风险；木炭 +3~5', req: s => (s.ap < 1 ? '没有行动点了' : null), run: (s, G) => { s.ap--; if (G.trial(40 + s.sDay * 0.6)) { const n = G.add('firewood', rint(3, 5)); G.log(`🪵 搬回来 ${n} 箱木炭。这个冬天有着落了。`, 'good'); } else { G.hurt('player', rint(10, 18), 'zombie'); G.add('firewood', 1); G.log('冻尸在雪里一动不动，你踩上去的时候它突然睁开了眼。', 'bad'); } } },
      { label: '不去', run: (s, G) => G.log('你们把能烧的旧家具又数了一遍。', 'dim') },
    ] });
  S('high_fever', { days: [A3, LAST - 2], weight: 2, repeat: true, icon: '🤒', title: '高烧不退', cond: s => s.team.length >= 1,
    text: (s, G) => { const m = pickOne(s.team); s._sick = m.uid; return `${m.icon}${m.name}烧到了四十度，裹着三床被子还在发抖，说胡话一直喊着家里人的名字。`; },
    options: [
      { label: '用抗生素', req: s => (!has(s, 'antibiotic') ? '没有抗生素' : null), run: (s, G) => { G.take('antibiotic', 1); G.log('第二天早上，烧退了。', 'good'); } },
      { label: '用 2 盒常用药', req: s => (!has(s, 'coldmed', 2) ? '常用药不够' : null), run: (s, G) => { G.take('coldmed', 2); G.log('烧了两天，总算退下去了。', 'good'); } },
      { label: '物理降温，硬扛', desc: 'TA 健康 -25', run: (s, G) => { G.hurtMember(s._sick, 25, 'sick'); G.log('你用雪水给 TA 擦了一整夜的身子。', 'bad'); } },
    ] });
  S('roof_snow', { days: [A3, A4 - 1], weight: 2, repeat: true, icon: '🏚️', title: '积雪压顶',
    text: '雪下了三天三夜，房顶被压得嘎吱嘎吱响，墙角裂了一道缝。',
    options: [
      { label: '上房扫雪', desc: '体力 -20', run: (s, G) => { G.stam(-20); G.log('扫了一上午，手冻得像胡萝卜。', 'dim'); } },
      { label: '不管它', desc: '工事破损 +12', run: (s, G) => { s.shelter.wear += 12; G.log('半夜，一块墙皮塌了下来。', 'bad'); } },
    ] });
  S('new_year', { days: [62, 70], weight: 6, icon: '🧨', title: '除夕',
    text: '有人在日历上画了一个红圈：今天是除夕。\n\n没有春晚，没有烟花，没有拜年的电话。但总得过个年。',
    options: [
      { label: '做一顿年夜饭', desc: '消耗 2 份食物/人，士气 +20，全队忠诚 +6', req: (s, G) => (G.foodTotal() < (1 + s.team.length) * 2 ? '食物不够' : null), run: (s, G) => { G.useFood((1 + s.team.length) * 2); G.morale(20); if (G.loyalAll) G.loyalAll(6); G.log('你们围着卡式炉守岁。零点的时候，有人小声说了句「新年快乐」，然后所有人都说了。', 'good'); } },
      { label: '放一挂鞭炮', desc: '士气 +10；今晚尸群 +15%', run: (s, G) => { G.morale(10); s.tonight = Math.round(s.tonight * 1.15); G.log('噼里啪啦的声音传出去很远。远处的嘶吼声也越来越近。', 'event'); } },
      { label: '跟平常一样过', run: (s, G) => G.log('窗外很安静。', 'dim') },
    ] });
  S('old_neighbor', { days: [A3, A4], weight: 2, icon: '👴', title: '对门的老人',
    text: '对门独居的老人好几天没动静了。你撬开门，他坐在藤椅上，已经冻硬了。\n\n屋里的柜子塞满了米面和腌菜——他攒了一辈子的东西。',
    options: [
      { label: '全部搬走', desc: '食物 +12，木炭 +2；善恶 -1', run: (s, G) => { G.addFood(12); G.add('firewood', 2); G.karma(-1); G.log('你们搬了三趟。', 'dim'); } },
      { label: '先把他好好埋了', desc: '食物 +8，士气 -2，善恶 +3', run: (s, G) => { G.addFood(8); G.morale(-2); G.karma(3); G.log('土冻得太硬，你们把他葬在了院子里的雪下面，插了一根木牌。', 'event'); } },
    ] });
  S('frostbite', { days: [A3, A4 - 1], weight: 2, repeat: true, icon: '🥶', title: '冻伤', cond: (s, G) => G.count('sleepbag') * 2 < 1 + s.team.length,
    text: '睡袋不够分，轮流睡在门口的人脚趾头冻得发紫。',
    options: [
      { label: '烧木炭取暖一整天', req: s => (!has(s, 'firewood') ? '没有木炭' : null), run: (s, G) => { G.take('firewood', 1); G.healAll(3); G.log('屋里暖和了，大家脸上有了血色。', 'good'); } },
      { label: '挤在一起睡', desc: '全队健康 -6', run: (s, G) => { G.hurt('all', 6, 'cold'); G.log('一夜都没睡踏实。', 'bad'); } },
    ] });
  S('starving_mob', { days: [A3, A4 + 5], weight: 2, repeat: true, icon: '🧟‍♂️', title: '饿疯了的人', cond: s => s.sDay - (s.flags.mobDay || 0) >= 8,
    text: '一群裹着棉被的人堵在楼下，眼睛通红：「给口吃的！不给我们就砸门了！」\n\n他们不是强盗。一个月前，他们可能是你楼下的邻居。',
    options: [
      { label: '分给他们 8 份食物', desc: '善恶 +4', req: (s, G) => (G.foodTotal() < 8 ? '食物不够' : null), run: (s, G) => { s.flags.mobDay = s.sDay; G.useFood(8); G.karma(4); G.log('他们分着吃了，有人跪下来磕了个头。', 'event'); } },
      { label: '让一个还能干活的人进来', desc: '可能多一个人；其他人散了', req: s => (s.team.length >= 10 ? '队伍太大了' : null), run: async (s, G) => { s.flags.mobDay = s.sDay; await G.meetSurvivor({ direct: true }); } },
      { label: '吓走他们', desc: '善恶 -4', run: (s, G) => { s.flags.mobDay = s.sDay; G.karma(-4); if (G.teamPower() < 25 + s.sDay * 0.4) { G.loseSupplies(0.06, '他们冲进来抢走了'); G.log('他们人太多了。', 'bad'); } else G.log('你们亮出了刀。人群慢慢散了，骂声在雪地里传了很远。', 'dim'); } },
    ] });

  // ======================= 开春 · 进化 =======================
  S('thaw_flood', { days: [A4, A4 + 8], weight: 5, icon: '🌊', title: '化雪',
    text: '雪一夜之间化了，水从门缝、墙缝往里灌，地上的东西泡在了泥水里。',
    options: [
      { label: '连夜把东西搬到高处', desc: '体力 -30', run: (s, G) => { G.stam(-30); G.log('天亮的时候，所有人都累瘫了，但东西保住了。', 'good'); } },
      { label: '先睡，明天再说', run: (s, G) => G.loseSupplies(0.05, '泡水泡坏了') },
    ] });
  S('spring_sow', { days: [A4, A4 + 12], weight: 5, icon: '🌱', title: '春耕', cond: s => SHELTERS[s.shelter.id].yard || !!(s.builds && s.builds.greenhouse),
    text: '地化开了，泥土里冒出了第一批野草。该播种了。',
    options: [{ label: '翻地、育苗', desc: '种子 +2；菜地 +1 级（不超过上限）', run: (s, G) => { G.add('seeds', 2); const cap = s.builds && s.builds.greenhouse ? 4 : 3; if (s.farm < cap) { s.farm++; if (s.farm === 1) s.farmDay = s.sDay; } G.log(`🌱 菜地 ${s.farm} 级。今年的第一茬菜，会是什么味道？`, 'good'); } }] });
  S('mil_offensive', { days: [A4 + 3, LAST - 5], weight: 4, icon: '🪖', title: '军方反攻',
    text: '一队装甲车从城北开了进来，车顶的喇叭在喊：「军方正在清理机场周边，需要熟悉地形的人带路！」',
    options: [
      { label: '去带路（消耗 1 行动点）', desc: '有风险；子弹、积分，跑道也会清出来', req: s => (s.ap < 1 ? '没有行动点了' : null), run: (s, G) => { s.ap--; if (G.trial(55 + s.sDay * 0.5)) { G.add('ammo', 3); s.flags.runway = true; G.points(40, '协助反攻'); G.log('你们带着装甲车绕开了尸群最密的街区。连长给你塞了三盒子弹：「第一百天，机场见。」', 'good'); } else { G.hurt('player', rint(12, 22), 'zombie'); G.points(15, '协助反攻'); G.log('车队在高架上被尸群堵住，你跳车跑了回来。', 'bad'); } } },
      { label: '「我们得守着家。」', run: (s, G) => G.log('车队开走了。') },
    ] });
  S('bone_spike', { days: [A4, LAST - 1], weight: 2, repeat: true, icon: '🦴', title: '骨刺丧尸',
    text: '一只背上长满骨刺的丧尸撞穿了外墙的一块铁皮，骨刺从破洞里扎进来，离你的脸只有一拳。',
    options: [
      { label: '隔着墙捅它', desc: '有风险，可能有晶核', run: (s, G) => { if (G.trial(60 + s.sDay * 0.5)) G.gainCores(1, '骨刺丧尸的后脑'); else G.hurt('player', rint(10, 18), 'zombie'); s.shelter.wear += 4; } },
      { label: '用钢板把洞堵上', req: s => (!has(s, 'steel') ? '没有钢板' : null), run: (s, G) => { G.take('steel', 1); G.log('它在外面撞了一夜，没撞进来。', 'dim'); } },
      { label: '躲远点', desc: '工事破损 +10', run: (s, G) => { s.shelter.wear += 10; } },
    ] });
  S('brood', { days: [A4 + 5, LAST - 2], weight: 3, repeat: true, icon: '🥚', title: '尸巢孵化', cond: s => !!s.flags.nestKnown,
    text: '尸巢那边传来一阵一阵的低吼，像是什么东西在破壳。雷达上，城西的光点又密了一圈。',
    options: [
      { label: '去烧掉卵囊（消耗 1 行动点）', desc: '消耗 2 桶柴油；有风险', req: s => (s.ap < 1 ? '没有行动点了' : !has(s, 'diesel', 2) ? '柴油不够' : null), run: (s, G) => { s.ap--; G.take('diesel', 2); if (G.trial(70 + s.sDay * 0.4)) { G.points(40, '烧毁卵囊'); G.gainCores(2, '烧焦的卵囊里'); s.tonight = Math.round(s.tonight * 0.85); } else { G.hurt('player', rint(15, 25), 'zombie'); G.log('火点着了，但你也被燎伤了。', 'bad'); } } },
      { label: '守好家', desc: '今晚尸群 +20%', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.2); } },
    ] });
  S('king_voice', { days: [A4 + 6, LAST - 3], weight: 3, icon: '🌀', title: '尸王的低语', cond: s => s.fragments >= 1,
    text: '你梦见了尸王。它没有脸，只有一团在黑暗里搏动的光，和你口袋里那块碎片一模一样的颜色。\n\n「……0427……你也是……样本……」',
    options: [{ label: '惊醒', desc: '士气 -3；系统似乎在回避什么', run: (s, G) => { G.morale(-3); G.log('【系统】：……宿主做噩梦了。建议休息。', 'sys'); } }] });
  S('last_broadcast', { days: [LAST - 6, LAST - 2], weight: 8, icon: '📡', title: '最后的广播', cond: s => has(s, 'radio') || s.flags.rescueKnown,
    text: s => `电台里，一个疲惫的女声：\n\n「……第一百天，国际机场，最后一批撤离。这是最后一次广播……${s.flags.registered ? '已登记的据点，请按坐标点燃信号烟……' : '请所有还活着的人，往机场方向……'}祝你们好运。」`,
    options: [{ label: '再撑几天', desc: '士气 +10', run: (s, G) => { G.morale(10); if (s.flags.registered) G.points(20, '登记的据点'); } }] });
  S('market_fair', { days: [A2 + 3, LAST - 1], weight: 1, repeat: true, icon: '🏮', title: '大集', cond: s => !!s.flags.marketKnown,
    text: '今天集市赶大集：周边几个据点的人都来了，月台上挤得水泄不通。顺路的车捎了你们一程。',
    options: [
      { label: '去赶集', desc: '不消耗行动点', run: async (s, G) => { await G.doMarket(); } },
      { label: '不去了', run: (s, G) => G.log('你们远远地听见了集市的喧闹声。', 'dim') },
    ] });
  S('teach_kids', { days: [A2, LAST - 1], weight: 2, icon: '📖', title: '临时课堂', cond: s => s.team.some(m => m.combat === 0),
    text: '队伍里的孩子已经很久没上过学了。有人从废墟里捡回来半本语文课本。',
    options: [{ label: '每天下午上一节课', desc: '士气 +8，全队忠诚 +4', run: (s, G) => { G.morale(8); if (G.loyalAll) G.loyalAll(4); G.log('「床前明月光——」孩子们念得特别大声。', 'good'); } }] });
})(typeof window !== 'undefined' ? window : globalThis);
