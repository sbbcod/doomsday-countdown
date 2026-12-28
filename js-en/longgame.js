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
    { n: 1, from: 1, name: 'Collapse', icon: '🏚️' },
    { n: 2, from: A2, name: 'Order', icon: '⚖️' },
    { n: 3, from: A3, name: 'Winter', icon: '❄️' },
    { n: 4, from: A4, name: 'Evolution', icon: '🧬' },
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
  D.DISASTERS.fog = { name: 'Corpse fog', icon: '🌫️', gi: 'skull-crossed-bones', len: [2, 3], mult: 1.2,
    text: 'A grey-white fog settles over the city, sweet with the stench of rot. In the fog you can hear hundreds of feet dragging on the ground.',
    effect: '◆ Scavenging danger +25%\n◆ Can\'t see in the fog: night attack strength +20%\n◆ Radar signals are jammed',
    omen: 'At dusk, a low white fog drifts in off the river and doesn\'t lift.' };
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
    watchtower: { name: 'Watchtower', icon: '🗼', cost: { board: 3, steel: 1 }, desc: 'Defense +12; scavenging danger -10%; reports the size of tonight\'s horde every morning' },
    greenhouse: { name: 'Greenhouse', icon: '🌿', cost: { board: 3, steel: 1, seeds: 1 }, desc: '+2 vegetables a day, even in acid rain or deep freeze; lets you farm on a rooftop, plot cap 4, no winter slowdown', need: s => (SHELTERS[s.shelter.id].noFarm ? 'No sunlight underground: nothing will grow' : null) },
    infirmary:  { name: 'Infirmary', icon: '🏥', cost: { board: 2, firstaid: 2 }, desc: 'Team health +4 every night; infections have a 25% chance to clear each night; faster vaccine research' },
    workshop:   { name: 'Workshop', icon: '🛠️', cost: { board: 2, steel: 2 }, desc: 'Unlocks "Workshop crafting": bolts, barricades, spike boards, fire traps, charcoal, reloaded ammo' },
    cistern:    { name: 'Cistern', icon: '🛢️', cost: { board: 2, steel: 1 }, desc: '+2 water a day, +4 on rainy days (not in acid rain, halved in deep freeze)' },
    lounge:     { name: 'Rec room', icon: '🎲', cost: { board: 2, candy: 1 }, desc: 'Morale +2 every night. Mahjong, cards and an old record player' },
    cellar:     { name: 'Cellar', icon: '🕳️', cost: { board: 3 }, desc: 'Warehouse capacity +25' },
    antenna:    { name: 'Radio mast', icon: '📡', cost: { steel: 1, battery: 2 }, need: s => (has(s, 'radio') ? null : 'Needs a shortwave radio'), desc: 'Radio contact progress doubled; easier to reach other survivor factions' },
    killzone:   { name: 'Trap belt', icon: '⛓️', cost: { wire: 2, nailtrap: 1 }, desc: 'A strip of barbed wire and spike boards in front of the door: defense +10' },
    wall:       { name: 'Reinforced concrete wall', icon: '🧱', cost: { steel: 4, board: 2 }, ap: 2, need: s => (s.sDay < 15 ? 'Only after day 15 (you need to know the area first)' : null), desc: 'A full day\'s major project: defense +28, fortification cap +15' },
  };
  D.RECIPES = [
    { id: 'bolts', name: 'Whittle bolts', icon: '🏹', cost: { board: 1 }, get: { bolts: 2 } },
    { id: 'barricade', name: 'Nail a barricade', icon: '🚧', cost: { board: 2 }, get: { barricade: 1 } },
    { id: 'nailtrap', name: 'Weld spike boards', icon: '📌', cost: { board: 1, steel: 1 }, get: { nailtrap: 2 } },
    { id: 'firetrap', name: 'Fill fire traps', icon: '🔥', cost: { diesel: 1 }, get: { firetrap: 2 } },
    { id: 'firewood', name: 'Make charcoal', icon: '🪵', cost: { board: 1 }, get: { firewood: 2 } },
    { id: 'spear', name: 'Grind a pipe spear', icon: '🔱', cost: { steel: 1 }, get: { spear: 1 } },
    { id: 'ammo', name: 'Reload ammo', icon: '🔫', cost: { steel: 1, diesel: 1 }, get: { ammo: 1 } },
    { id: 'firstaid', name: 'Homemade first-aid kit', icon: '🩹', cost: { coldmed: 2, tissue: 1 }, get: { firstaid: 1 } },
    { id: 'raincollector', name: 'Rig a rain barrel', icon: '🪣', cost: { board: 1, steel: 1 }, get: { raincollector: 1 } },
  ];
  D.ALLIES = {
    neighbor: { name: 'The neighbors\' squad', icon: '🏢', gift: [['water', 0, 0], ['board', 1, 1]] },
    school:   { name: 'The teachers at the Experimental Primary School', icon: '🏫', gift: [['coldmed', 1, 1], ['candy', 1, 1]] },
    caravan:  { name: 'Old Qin\'s caravan', icon: '🐫', gift: [['diesel', 1, 1], ['cigarette', 1, 1], ['battery', 1, 1]] },
    fisher:   { name: 'The dock fishermen', icon: '🎣', gift: [['diesel', 1, 1]] },
    farmer:   { name: 'The Zhao family farm', icon: '🌾', gift: [['seeds', 1, 1], ['rice', 1, 1]] },
    church:   { name: 'Sacred Heart Church', icon: '⛪', gift: [['firstaid', 1, 1], ['candy', 1, 1]] },
    awakened: { name: 'The Awakened', icon: '🔥', gift: [] },
    safezone: { name: 'City East Safe Zone', icon: '🏟️', gift: [['antibiotic', 1, 1], ['biscuit', 1, 1]] },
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
    { id: 'chart', give: { cores: 4 }, label: '🗺️ An old sea chart with an island marked on it', cond: s => s.flags.boatFound && !s.flags.chart, run: (s, G) => { s.flags.chart = true; G.log('🗺️ On the chart, three hundred nautical miles east of the river mouth, there\'s a small island circled in red.', 'good'); } },
    { id: 'barracks', give: { gold: 1 }, label: '🎖️ The location and back gate of the northern barracks', cond: s => !s.flags.barracksKnown && s.sDay >= 30, run: (s, G) => { s.flags.barracksKnown = true; G.log('New scavenge site: 🎖️ Northern barracks.', 'sys'); } },
    { id: 'merc', give: { food: 18 }, label: '🛡️ Hire a retired bodyguard', cond: s => !s.flags.mercHired && s.team.length < 11, run: (s, G) => { s.flags.mercHired = true; G.recruit({ key: 'merc', name: 'Old Han', icon: '🥷', hp: 110, combat: 4, skill: 'soldier', desc: 'A bodyguard hired at the market', nature: { good: 50, selfish: 50 } }, { noCount: true }); } },
    { id: 'nest', give: { cores: 2 }, label: '🕸️ The Zombie Nest\'s location', cond: s => s.sDay >= A4 && !s.flags.nestKnown, run: (s, G) => { s.flags.nestKnown = true; G.log('New scavenge site: 🕸️ Zombie Nest.', 'sys'); } },
    { id: 'strain', give: { cores: 6 }, label: '🧫 A vial of the "Original Strain" (smuggled out of the institute)', cond: s => s.flags.cureLab && !s.flags.strain && (s.cure || 0) >= 40, run: (s, G) => { s.flags.strain = true; G.log('🧫 You got the Original Strain. Vaccine research can continue.', 'good'); } },
  ];
  const PSEUDO = { food: ['food portions today', '🍚'], water: ['water portions today', '💧'], cores: ['cores', '💎'] };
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
      this.log(`${n > 0 ? '☯️ Good' : '🩸 Evil'} ${n > 0 ? '+' : ''}${n}${why ? ` (${why})` : ''} · karma ${s.karma}`, 'dim');
    },
    karmaName() { const k = this.s.karma || 0; return k >= 40 ? 'Living saint' : k >= 15 ? 'Good person' : k > -15 ? 'Ordinary person' : k > -40 ? 'Hard case' : 'Bully'; },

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
    buildWhy() { return Object.keys(D.BUILDS).every(k => this.s.builds && this.s.builds[k]) ? 'Everything is built' : null; },
    payWhy(cost) {
      const miss = Object.keys(cost).filter(k => this.count(k) < cost[k]);
      return miss.length ? 'Missing ' + miss.map(k => `${ITEMS[k].name}×${cost[k] - this.count(k)}`).join(', ') : null;
    },
    pay(cost) { Object.keys(cost).forEach(k => this.take(k, cost[k])); },
    async doBuild() {
      const s = this.s; this.ensureLong();
      const ids = Object.keys(D.BUILDS).filter(k => !s.builds[k]);
      const opts = ids.map(k => {
        const B = D.BUILDS[k]; const ap = B.ap || 1;
        const why = (B.need && B.need(s)) || this.payWhy(B.cost) || (ap > s.ap ? `Needs ${ap} AP` : null);
        return { label: `${B.icon} ${B.name}${ap > 1 ? ' (full day)' : ''}`, desc: `${goodsText(B.cost)} · ${B.desc}`, disabled: !!why, reason: why };
      });
      opts.push({ label: 'Never mind', desc: 'Costs no action' });
      const i = await this.choose('Base building', `Built: ${this.buildCount() ? Object.keys(s.builds).filter(k => s.builds[k]).map(k => D.BUILDS[k].icon + D.BUILDS[k].name).join(', ') : 'none'}\n\nBuilding materials mostly come from scavenging: the hardware store, the construction site, the furniture factory; you can also trade for them at the market.`, opts, '🏗️');
      if (i < 0 || i >= ids.length || opts[i].disabled) return false;
      const k = ids[i]; const B = D.BUILDS[k];
      this.pay(B.cost); s.builds[k] = s.sDay; s.stats.builds = (s.stats.builds || 0) + 1;
      this.io.sfx('coin');
      this.log(`${B.icon} ${B.name} is built! ${B.desc}`, 'good');
      this.points(15, 'Base building');
      if (this.buildCount() === 3) this.log('[sys]📜 Your base has 3 buildings now. One step closer to the "Wasteland Lord" ending.');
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
        opts.push({ label: made ? 'Done' : 'Never mind', desc: made ? `Made ${made} ${(made) == 1 ? 'thing' : 'things'} today` : 'Costs no action' });
        const i = await this.choose('Workshop crafting', `Make up to ${lim} ${(lim) == 1 ? 'thing' : 'things'} per action (done ${made}/${lim}).\nWarehouse space left: ${this.free()} ${(this.free()) == 1 ? 'slot' : 'slots'}.`, opts, '🛠️');
        if (i < 0 || i >= D.RECIPES.length || opts[i].disabled) break;
        const r = D.RECIPES[i]; this.pay(r.cost);
        Object.keys(r.get).forEach(k => { const n = this.add(k, r.get[k]); got.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); });
        made++; s.stats.crafts = (s.stats.crafts || 0) + 1;
      }
      if (!made) return false;
      this.log(`🛠️ A busy half-day of hammering in the workshop: ${got.join(', ')}`, 'good');
    },

    // ---------- 集市 ----------
    mkCan(o) {
      return Object.keys(o).every(k => (k === 'food' ? this.foodTotal() >= o[k] : k === 'water' ? this.waterTotal() >= o[k] : k === 'cores' ? (this.s.cores || 0) >= o[k] : this.count(k) >= o[k]));
    },
    mkGive(o) { Object.keys(o).forEach(k => { if (k === 'food') this.useFood(o[k]); else if (k === 'water') this.useWater(o[k]); else if (k === 'cores') this.s.cores -= o[k]; else this.take(k, o[k]); }); },
    mkGet(o) {
      return Object.keys(o).map(k => {
        if (k === 'food') { this.addFood(o[k]); return `🍚${o[k]} food portions today`; }
        if (k === 'water') { this.addWater(o[k]); return `💧${o[k]} water portions today`; }
        if (k === 'cores') { this.s.cores = (this.s.cores || 0) + o[k]; this.s.stats.cores = (this.s.stats.cores || 0) + o[k]; return `💎${o[k]} ${(o[k]) == 1 ? 'core' : 'cores'}`; }
        const n = this.add(k, o[k]); return `${ITEMS[k].icon}${ITEMS[k].name}×${n}`;
      }).join(', ');
    },
    async doMarket() {
      const s = this.s;
      if (this.chance(0.1) && this.scavPower() < 30 + s.sDay) {
        const h = rint(8, 15); this.hurt('player', h, 'fight'); const f = this.useFood(rint(2, 5));
        this.log(`🔪 On the way to the market, some drifters jumped you; you took a few hits (health -${h}) and lost ${f} ${(f) == 1 ? 'portion' : 'portions'} of food.`, 'bad');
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
        const opts = rows.map(x => ({ label: x.label, desc: `Trade ${goodsText(x.give)} for it`, disabled: !this.mkCan(x.give), reason: 'Not enough' }));
        opts.push({ label: 'Head back', desc: n ? `Trades today: ${n} ` : '' });
        const i = await this.choose('Black market', `The platforms of the old freight station are covered in stalls. Nobody takes money — here it's liquor and cigarettes, gold, ammo and cores.\n\nYou have:🍚${this.foodTotal()} · 💧${this.waterTotal()} · 💎${s.cores || 0} · 🚬${this.count('cigarette')} · 🪙${this.count('gold')}`, opts, '⚖️', '_market');
        if (i < 0 || i >= rows.length || opts[i].disabled) break;
        const x = rows[i]; this.mkGive(x.give);
        if (x.r) { mk.done['r_' + x.r.id] = 1; x.r.run(s, this); }
        else { mk.done[x.i] = 1; this.log(`⚖️ Traded: ${goodsText(x.give)} → ${this.mkGet(D.MARKET[x.i].get)}`, 'good'); }
        n++; s.stats.trades = (s.stats.trades || 0) + 1;
      }
      if (!n) this.log('You wander the market and trade nothing.', 'dim');
      else if (this.chance(0.35)) this.log(pickOne(['🗣️ A stallholder lowers his voice: "I hear the back gate of the northern barracks isn\'t locked..."', '🗣️ Someone says there\'s a fishing boat at the docks that could run again with some repairs.', '🗣️ "The Zombie King" — whenever people at the market say it, they glance around first.', '🗣️ An old woman is selling socks she knitted, says this winter will be especially cold.', '🗣️ Some Black Tiger Gang men stroll through the market; nobody dares trade with them.']), 'dim');
    },

    // ---------- 疫苗 ----------
    researchWhy() {
      const s = this.s;
      if ((s.cure || 0) >= 60 && !s.flags.strain) return 'Missing the "Original Strain": the Zombie Nest, deep in the research institute, or the market';
      if (!this.count('antibiotic') && !(s.cores > 0)) return 'Needs 1 box of antibiotics or 1 core';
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
      s._cureBy = who ? who.name : 'You';
      this.log(`🧪 ${who ? `${who.name} with you` : 'You'} used ${useCore ? 'a core' : 'a box of antibiotics'} for a full day of experiments. Vaccine progress +${g}% (${s.cure}%)`, 'good');
      if (before < 30 && s.cure >= 30) await this.sys('[Research progress]\n\nA prototype antibody is ready.\n\nFrom tonight on, it can hold back one person\'s infection each night.');
      if (before < 60 && s.cure >= 60 && !s.flags.strain) await this.sys('[Research stalled]\n\nFor the antibody to really work, it needs a sample of the "Original Strain" as a control.\n\n◆ The Zombie Nest (appears in Act 4)\n◆ Search the research institute\'s basement again\n◆ Sometimes someone sells it at the black market');
      if (s.cure >= 100 && !s.flags.cure) {
        s.flags.cure = true; this.points(120, 'Developed a vaccine'); this.morale(20); this.io.sfx('win');
        this.people().forEach(p => { p.ref.infected = 0; }); s.pInfected = 0;
        await this.sys('[DING! Major breakthrough]\n\nVaccine developed.\n\n◆ All infections on the team are cleared, and scratches won\'t get worse anymore\n◆ Unlocked ending "Dawn of Humanity": survive to day 100 and hand it to the military');
      }
    },

    // ---------- 盟友 ----------
    allyList() { const a = this.s.allies || {}; return Object.keys(a).filter(k => a[k] && D.ALLIES[k]).map(k => Object.assign({ id: k }, D.ALLIES[k], a[k])); },
    addAlly(id) {
      const s = this.s; this.ensureLong(); if (s.allies[id] || !D.ALLIES[id]) return;
      s.allies[id] = { since: s.sDay || 0, cd: 0 }; const A = D.ALLIES[id];
      this.log(`🤝 Formed an alliance with "${A.icon}${A.name}". (allies: ${this.allyList().length})`, 'good');
      this.points(15, 'Alliance');
      if (this.allyList().length === 3) this.log('[sys]📜 You have 3 allies now. Survive to day 100 to reach the "Sparks of Alliance" ending.');
    },
    loseAlly(id, why) { const s = this.s; if (!s.allies || !s.allies[id]) return; const A = D.ALLIES[id]; s.allies[id] = null; if (id === 'neighbor') s.flags.ally = false; this.log(`💔 "${A.icon}${A.name}" ${why || 'cut off contact with you'}.`, 'bad'); },
    allyWhy() { const L = this.allyList(); return L.length && L.every(a => (a.cd || 0) > this.s.sDay) ? 'Your allies have all helped recently (each once every 5 days)' : null; },
    async doAllies() {
      const s = this.s; const L = this.allyList().filter(a => (a.cd || 0) <= s.sDay);
      const opts = [];
      L.forEach(a => {
        opts.push({ label: `${a.icon} Ask ${a.name} for supplies`, desc: 'Food +6, water +6, maybe something extra', k: a.id, t: 'gift' });
        opts.push({ label: `${a.icon} Ask ${a.name} to send people to keep watch tonight`, desc: 'Defense tonight +18', k: a.id, t: 'help', disabled: !!s.today.allyHelp, reason: 'Someone\'s already coming tonight' });
      });
      opts.push({ label: 'Never mind', desc: 'Costs no action' });
      const i = await this.choose('Contact allies', 'The walkie-talkie crackles for a while, then someone answers.', opts, '🤝', '_radio');
      const o = opts[i]; if (!o || !o.k || o.disabled) return false;
      const A = D.ALLIES[o.k]; s.allies[o.k].cd = s.sDay + 5;
      if (o.t === 'gift') {
        this.addFood(6); this.addWater(6); const extra = A.gift && A.gift.length ? pickOne(A.gift) : null;
        if (extra) this.add(extra[0], extra[1]);
        this.log(`${A.icon} ${A.name} sent food and water ${extra ? `, plus ${ITEMS[extra[0]].icon}${ITEMS[extra[0]].name}` : ''}.`, 'good');
      } else { s.today.allyHelp = 18; this.log(`${A.icon} Before dark, ${A.name} sends a few people with weapons. Defense tonight +18.`, 'good'); }
    },

    // ---------- 渔船 ----------
    async doBoat() {
      const s = this.s; this.take('steel', 1); this.take('board', 1);
      s.boatRepair = (s.boatRepair || 0) + 1;
      this.log(`🔧 You hammer away at the docks all day. Boat repair progress ${s.boatRepair}/3.`, 'good');
      if (s.boatRepair >= 3) {
        s.flags.boatReady = true;
        await this.sys(`The fishing boat is fixed.\n\nThe diesel engine catches on the third try and chugs to life.\n\nTo set sail you need:\n◆ ${s.flags.chart ? '✅' : '◻️'} A sea chart (docks, fishermen, market)\n◆ ${this.count('diesel') >= 8 ? '✅' : '◻️'} 8 barrels of diesel\n◆ ${s.sDay >= 60 ? '✅' : '◻️'} After day 60 (waiting for the monsoon)\n\nUnlocked ending "The Faraway Island".`);
      }
    },
    async doSail() {
      const s = this.s;
      const i = await this.choose('Set sail', `${s.team.length ? `Take ${s.team.length} ${(s.team.length) == 1 ? 'companion' : 'companions'} behind you,` : ''} leave the city and head for the island on the chart.\n\nThis goes straight to the ending.`, [{ label: '⛵ Set off', desc: 'Ending: The Faraway Island' }, { label: 'Wait a bit longer', desc: '' }], '⛵', '_sail');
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
          await this.sys('At the farthest berth of the docks, you find a stranded fishing boat.\n\nThere\'s a hole in the hull and the engine is badly rusted, but the keel is sound.\n\nNew action: 🔧 Repair the fishing boat (Outside)');
        } else if (!s.flags.chart && this.chance(0.4)) { s.flags.chart = true; this.log('🗺️ Under the counter of a fishing tackle shop you find a rolled-up sea chart; east of the river mouth there\'s a small island circled in red.', 'good'); }
      }
      if (k === 'nest') {
        this.gainCores(1, 'From the Nest\'s fleshy walls', 3); this.gainCores(rint(1, 2), 'From the Nest\'s fleshy walls', 2);
        if (ok && !s.flags.strain) { s.flags.strain = true; this.log('🧫 From the heart of the Nest you cut out a piece of tissue that\'s still pulsing — the "Original Strain".', 'good'); }
      }
      if (k === 'lab' && s.flags.labDone && s.flags.cureLab && !s.flags.strain && (s.cure || 0) >= 40 && ok && this.chance(0.5)) {
        s.flags.strain = true; this.log('🧫 In a freezer four floors under the institute, one red-labeled vial is left — the "Original Strain".', 'good');
      }
      if (k === 'airport' && !s.flags.runway) { s.flags.runway = true; this.points(30, 'Cleared the runway'); this.log('✈️ You push the wreckage off the runway and leave your base\'s coordinates in the control tower.', 'good'); }
    },

    // ---------- 每天早上（在 startSurvivalDay 里、天气之后） ----------
    longMorning() {
      const s = this.s; this.ensureLong();
      const dis = this.disaster ? this.disaster() : null;
      const b = s.builds;
      if (s.sDay >= A2 && s.team.length >= 4) {
        s.ap++;
        if (!s.flags.splitHint) { s.flags.splitHint = true; this.log('[sys]👥 You have enough people to split up: +1 action point a day (4+ teammates).'); }
      }
      // 寒冬：一半的夜晚会降温；开春以后偶尔倒春寒
      const coldP = s.sDay >= A3 && s.sDay < A4 ? 0.45 : s.sDay >= A4 && s.sDay < A4 + 8 ? 0.15 : 0;
      if (coldP && !dis && this.chance(coldP)) { s.flags.coldTonight = true; s.today.weather = 'Heavy snow'; this.log('🌨️ It snowed all night. Tonight will be cold — charcoal, power or sleeping bags, you need at least one.', 'dim'); }
      if (s.sDay >= A3 && s.sDay < A4 && s.farm > 0 && !(b.greenhouse) && !s.flags.winterFarm) { s.flags.winterFarm = true; this.log('🥶 The ground has frozen. Outdoor plots will grow slowly all winter — greenhouses don\'t mind the cold.', 'dim'); }
      if (s.sDay >= 22 && s.sDay % 7 === 1) {
        Object.keys(SCAV).forEach(k => { if (s.scavStock[k] != null && SCAV[k].decay) s.scavStock[k] = Math.min(1, s.scavStock[k] + 0.15); });
        this.log('🚚 After the horde passed, people and supplies from outside got swept into the city. Every scavenge site has restocked a little.', 'dim');
      }
      if (b.greenhouse) { const f = 2 + (s.flags.farmBook ? 1 : 0); this.addFood(f); this.log(`🌿 Picked ${f} vegetables from the greenhouse.`, 'dim'); }
      if (b.cistern && dis !== 'acid') { let w = s.today.rain ? 4 : 2; if (dis === 'cold') w = Math.floor(w / 2); if (w) { this.addWater(w); this.log(`🛢️ The cistern collected ${w} ${(w) == 1 ? 'portion' : 'portions'} of water from the well.`, 'dim'); } }
      if (b.watchtower && !(this.radarLevel && this.radarLevel() >= 2)) this.log(`🗼 Watchtower: the distant horde is about ${Math.round(s.tonight / 10) * 10}.`, 'dim');
      this.allyList().forEach(a => {
        if (!this.chance(0.06)) return;
        const g = a.gift && a.gift.length ? pickOne(a.gift) : null;
        if (g) { const n = this.add(g[0], rint(g[1], g[2] || g[1])); if (n) this.log(`${a.icon} ${a.name} sent over ${ITEMS[g[0]].icon}${ITEMS[g[0]].name}×${n}.`, 'good'); }
        else { this.addFood(4); this.log(`${a.icon} ${a.name} sent 4 food.`, 'good'); }
      });
      if (s.sDay === LAST) this.log('👑 The final night. On the radar, that huge signal has stopped three streets away.', 'big');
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
      this.people().forEach(p => { if (p.infected && this.chance(0.25)) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; this.log(`🏥 ${p.name} spent the night in the infirmary; the black around the wound has faded.`, 'good'); } });
    }
    if (b.lounge) this.morale(2);
    if (s.flags.cure) { this.people().forEach(p => { p.ref.infected = 0; }); s.pInfected = 0; }
    else if ((s.cure || 0) >= 30) {
      const p = this.people().find(x => x.infected);
      if (p) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; this.log(`🧪 The prototype antibody held back ${p.name}'s infection.`, 'good'); }
    }
    return r;
  };
  const _mem = P.memberAct;
  if (_mem) P.memberAct = async function (uid, key) {
    const m = this.memUid ? this.memUid(uid) : null;
    const bad = m && m.knownAs && ['thief', 'spy'].indexOf(m.knownAs) >= 0;
    const r = await _mem.apply(this, arguments);
    if (key === 'expel' && m && !bad && !this.s.team.includes(m)) this.karma(-3, 'Drove away a companion');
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
  if (_raid) P.doRaid = async function () { const r = await _raid.apply(this, arguments); if (this.s.flags.gangDone && !this.s.flags.raidKarma) { this.s.flags.raidKarma = true; this.karma(5, 'Took down the Black Tiger Gang'); } return r; };

  // ======================= 结局 =======================
  D.ENDING_ORDER = ['rescue', 'evac30', 'safezone', 'base', 'alliance', 'cure', 'island', 'evolve', 'tyrant', 'lone', 'hidden', 'starve', 'frozen', 'overrun', 'betrayed', 'turned', 'collapse'];
  const PICK = {
    hidden: 'Hold the three shards and go meet whoever is behind the System', cure: 'Hand the vaccine to the military', alliance: 'Stay and rebuild the city with your allies', base: 'Stay and build a survivor base',
    evolve: 'Go with the Awakened', tyrant: 'This city is mine', rescue: 'Evacuate with the military', lone: 'Board the helicopter alone',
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
    const i = await this.choose('Day 100', `${s.lastWin === false ? 'Dawn. The line broke, but you made it through. The Zombie King dragged itself back north, wounded.' : 'Dawn. The Zombie King lies dead beneath your walls.'}\n\nThe sound of rotor blades in the distance — the last evacuation is here.\n\nBut you know there are other paths open to you.`, L.map(id => ({ label: `${D.ENDINGS[id].icon} ${PICK[id] || D.ENDINGS[id].name}`, desc: `Ending: ${D.ENDINGS[id].name}` })), '🌅', '_last');
    return this.finish(L[i >= 0 && i < L.length ? i : 0]);
  };
  // 评级只有这一套标准（羁绊分、难度倍率加完以后也用它重算）
  P.gradeOf = function (total) { return total >= 3200 ? 'S' : total >= 2500 ? 'A' : total >= 1700 ? 'B' : total >= 900 ? 'C' : 'D'; };
  P.score = function (id) {
    const s = this.s; const E = D.ENDINGS[id];
    const days = E.kind === 'win' ? LAST : E.kind === 'exit' ? s.sDay : Math.max(0, s.sDay - 1);
    const parts = [
      ['Days survived', days, days * 8],
      ['Total stockpile (slots)', s.stats.hoard, Math.round(s.stats.hoard * 1.5)],
      ['People rescued', s.stats.rescued, s.stats.rescued * 25],
      ['Surviving teammates', s.team.length, s.team.length * 15],
      ['Total points', s.stats.pointsTotal, Math.round(s.stats.pointsTotal * 0.2)],
      ['Nights held', s.stats.nightsWon, s.stats.nightsWon * 3],
      ['Teammate wishes fulfilled', s.stats.quests || 0, (s.stats.quests || 0) * 10],
      ['Base buildings', this.buildCount ? this.buildCount() : 0, (this.buildCount ? this.buildCount() : 0) * 12],
      ['Allies', this.allyList ? this.allyList().length : 0, (this.allyList ? this.allyList().length : 0) * 15],
      ['Ending bonus', E.name, E.bonus],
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
    s._allyNames = this.allyList().map(a => a.name).join(', ');
    s.phase = 'ending'; s.ending = id;
    const E = D.ENDINGS[id]; const sc = this.score(id);
    const gal = Gallery.record(id, sc.grade);
    this.io.sfx(E.kind === 'lose' ? 'lose' : 'win');
    this.refresh();
    await this.io.ending({ id, ending: E, text: E.text(s), score: sc, stats: s.stats, state: s, gallery: gal });
  };

  // ======================= 剧情节点 =======================
  add({ id: 'act2', phase: 'survival', at: A2, icon: '📻', title: 'Act 2 · Order',
    text: 'Day 26. The city has gone quiet — not because there are fewer zombies, but because the survivors have learned to hide.\n\nNew voices start appearing on the radio: someone has opened a market at the old freight station, someone is collecting "protection money" in the south, someone keeps calling about a "safe zone"...\n\n[System: main quest updated · Act 2 "Order"]\n◆ Unlocked "Black market" (Outside): barter trading\n◆ +1 action point a day with 4+ teammates\n◆ Every 7 days, scavenge sites restock a little\n◆ Day 30: the military\'s first evacuation (City East Stadium)\n◆ Four acts, 100 days in all. There\'s a long road ahead',
    options: [{ label: 'Keep living', run: (s, G) => { s.flags.marketKnown = true; G.log('🎭 Act 2 "Order"', 'big'); G.log('Unlocked: ⚖️ Black market', 'sys'); } }] });
  add({ id: 'evac30', phase: 'survival', at: 30, icon: '🛫', title: 'First evacuation',
    text: (s, G) => `Day 30. The radio plays the same notice over and over:\n\n"...The City East Stadium evacuation point is open today. Healthy people only. No weapons..."\n\n${s.team.length ? `${s.team.length} ${(s.team.length) == 1 ? 'companion' : 'companions'} are all looking at you.` : 'It\'s just you in the room.'} Go, or stay?\n\n(Leaving goes straight to an ending; if you stay, you'll have to hold out for the last flight on day 100)`,
    options: [
      { label: '🛫 Go to the stadium and leave the city', desc: 'Ending: First Evacuation', run: (s, G) => G.finish('evac30') },
      { label: '🏠 Stay', desc: 'Points +40, morale +5', run: (s, G) => { s.flags.stayed = true; G.points(40, 'Holding out'); G.morale(5); G.log('You switch off the radio. "We\'re not going anywhere."', 'event'); } },
    ] });
  add({ id: 'stadium_fall', phase: 'survival', at: 31, icon: '🏟️', title: 'The Stadium Falls',
    text: 'In the middle of last night, a string of explosions came from the east; the sky glowed red all night.\n\nIn the morning, the radio has nothing but a looping recording:\n\n"...The stadium evacuation point has fallen... the last evacuation is moved to day 100, at the international airport... repeat..."\n\nNo one knows how many people got out on the first flight.',
    options: [{ label: 'Note it down', desc: 'New scavenge site: Stadium ruins', run: (s, G) => { s.flags.stadiumFell = true; G.morale(-4); G.log('New scavenge site: 🏟️ Stadium ruins (military supplies)', 'sys'); } }] });
  add({ id: 'act3', phase: 'survival', at: A3, icon: '❄️', title: 'Act 3 · Winter',
    text: 'Day 51. The first snow.\n\nOvernight, the whole city turns white. The cold slows the zombies — and the living too. Firewood, sleeping bags, hot water: each one is life itself now.\n\n[System: main quest updated · Act 3 "Winter"]\n◆ Winter: nearly half the nights will turn cold; keep charcoal, sleeping bags and power ready\n◆ Outdoor vegetable plots grow slowly (greenhouses are unaffected)\n◆ There will be two deep freezes this winter\n◆ Make it through this winter',
    options: [{ label: 'Face the winter', run: (s, G) => { G.log('🎭 Act 3 "Winter"', 'big'); } }] });
  add({ id: 'act4', phase: 'survival', at: A4, icon: '🧬', title: 'Act 4 · Evolution',
    text: 'Day 76. The snow melts.\n\nWhat the melting snow reveals silences everyone: the zombies that survived the winter are faster and stronger than they were in autumn, and some have grown bone spikes.\n\nA signal you\'ve never seen before appears on the radar: huge and slow, and wherever it goes, every zombie moves toward it.\n\n[System warning: high-tier infected detected — the "Zombie King"]\n[Main quest updated · Act 4 "Evolution"]\n◆ Zombies evolve: night attacks get fiercer, and hordes include two mutants\n◆ The international airport unlocks — where the last evacuation leaves from\n◆ Day 100: the last evacuation. The Zombie King will launch an all-out assault on the final night',
    options: [{ label: 'The last twenty-five days', run: (s, G) => { s.evolve = (s.evolve || 1) * 1.08; G.log('🎭 Act 4 "Evolution"', 'big'); G.log('New scavenge site: ✈️ International airport', 'sys'); } }] });
  add({ id: 'nest_found', phase: 'survival', at: A4 + 4, icon: '🕸️', title: 'Zombie Nest',
    text: s => `${s.perks.radar ? 'The radar' : has(s, 'drone') ? 'Drone' : 'The lookout'} traced the source of that signal to the sewage treatment plant in the west of the city.\n\nThe whole plant is wrapped in a dark red membrane of flesh, swelling and shrinking like a giant heart.\n\nThere are countless cores in there — and countless zombies.`,
    options: [{ label: 'Mark the location', desc: 'New scavenge site: Zombie Nest', run: (s, G) => { s.flags.nestKnown = true; G.log('New scavenge site: 🕸️ Zombie Nest (cores, Original Strain)', 'sys'); } }] });
  add({ id: 'last_eve', phase: 'survival', at: LAST, icon: '👑', title: 'The Final Night',
    text: 'After dark, the Zombie King will come. After dawn, the last plane will land.\n\nThis is the last day.',
    options: [
      { label: '🍲 Lay out a feast', desc: 'Uses 2 food per person, morale +25', req: (s, G) => (G.foodTotal() < (1 + s.team.length) * 2 ? 'Not enough food' : null), run: (s, G) => { G.useFood((1 + s.team.length) * 2); G.morale(25); G.log('You bring out every good thing you have left. Some people cry; some laugh.', 'good'); } },
      { label: '🔨 Fortify until dawn', desc: 'Defense tonight +20', run: (s, G) => { s.guard = (s.guard || 0) + 20; G.log('Every window nailed shut, every blade sharpened.', 'good'); } },
      { label: '✉️ Write everyone a letter', desc: 'Team loyalty +10, morale +10', run: (s, G) => { if (G.loyalAll) G.loyalAll(10); G.morale(10); G.log('You write until midnight. Not one word in the letters mentions tomorrow.', 'good'); } },
    ] });

  // ======================= 第二幕事件 =======================
  const S = (id, o) => add(Object.assign({ id, phase: 'survival', weight: 2 }, o));
  const thug = () => ({ key: 'thug', name: 'Gang blade', icon: '🐯', hp: 90, combat: 3, desc: 'A Black Tiger Gang member who surrendered', nature: { selfish: 60, thief: 40 } });

  S('gang_tax', { days: [A2, LAST - 1], weight: 3, repeat: true, icon: '🐯', title: 'Protection money',
    cond: s => !s.flags.gangDone && !s.flags.gangLord && s.sDay - (s.flags.taxDay || 0) >= 6,
    text: 'Three men with black tigers tattooed on their arms block your door; the leader taps the iron door with a machete:\n\n"The boss says this area belongs to the Black Tiger Gang. Twelve portions of food a week and you\'ll be safe."',
    options: [
      { label: 'Pay 12 food', req: (s, G) => (G.foodTotal() < 12 ? 'Not enough food' : null), run: (s, G) => { s.flags.taxDay = s.sDay; G.useFood(12); G.morale(-4); G.log('They haul off the food, kicking the door on the way out.', 'dim'); } },
      { label: '"Get lost."', desc: 'Fight', run: (s, G) => {
        s.flags.taxDay = s.sDay;
        if (G.teamPower() * (0.7 + Math.random() * 0.6) >= 40 + s.sDay) { G.points(25, 'Refused to pay protection money'); G.karma(2); s.flags.gangKnown = true; G.morale(5); G.log('You rush them together; the three of them scramble away — straight toward the old cold-storage plant in the south.', 'good'); }
        else { G.hurt('all', rint(8, 16), 'fight'); G.loseSupplies(0.08, 'They smashed open the storeroom and took'); G.morale(-6); G.log('There are more of them, and they hit hard.', 'bad'); } } },
      { label: 'Pretend to agree and have them followed', desc: 'Pay first, then track them to their base', req: (s, G) => (G.foodTotal() < 12 ? 'Not enough food' : null), run: (s, G) => {
        s.flags.taxDay = s.sDay; G.useFood(12);
        if (G.trial(38 + s.sDay)) { s.flags.gangKnown = true; G.log('🏴 Tracked them: the old cold-storage plant in the south. Gang hideout marked on the radar.', 'good'); }
        else G.log('You lost them at the third intersection.', 'dim'); } },
    ] });
  S('gang_remnant', { days: [A2, LAST - 2], weight: 5, icon: '🙇', title: 'What\'s left of the gang', cond: s => s.flags.gangDone && !s.flags.gangLord,
    text: 'A few days after the cold storage fell, five or six Black Tiger Gang men kneel at your door, one with a bloody rag wrapped around his arm:\n\n"The boss is dead, we\'ve got nowhere to go... we\'ll follow you from now on. Tell us who to cut, and we\'ll cut them."',
    options: [
      { label: 'Take them in', desc: 'Two more fighters; karma -15', run: (s, G) => { s.flags.gangLord = true; G.karma(-15, 'Absorbed the Black Tiger Gang'); G.recruit(thug(), { noCount: true }); if (s.team.length < 11) G.recruit(Object.assign(thug(), { name: 'Gang enforcer', icon: '🦹' }), { noCount: true }); G.log('From today on, when people in the south say "the Black Tiger Gang", they mean you.', 'event'); } },
      { label: 'Give them some food and let them go', desc: 'Uses 6 food; karma +5', req: (s, G) => (G.foodTotal() < 6 ? 'Not enough food' : null), run: (s, G) => { G.useFood(6); G.karma(5); G.log('They kowtow and head out of the city.'); } },
      { label: 'Wipe them out', desc: 'Karma -10', run: (s, G) => { G.karma(-10); G.addFood(6); G.morale(-3); G.log('Someone takes the rations off their bodies. Nobody mentions it again.', 'bad'); } },
    ] });
  S('caravan_pact', { days: [A2, 75], weight: 3, icon: '🐫', title: 'Old Qin\'s caravan',
    text: 'Three trucks welded with steel plates pull up downstairs. Their leader, Old Qin, has an unlit cigarette in his mouth:\n\n"We run goods between the bases. Want to be friends? If you ever need anything, give us a shout."',
    options: [
      { label: 'Ally (give 1 carton of liquor & cigarettes)', req: s => (!has(s, 'cigarette') ? 'No liquor & cigarettes' : null), run: (s, G) => { G.take('cigarette', 1); G.addAlly('caravan'); } },
      { label: 'Ally (give 8 food)', req: (s, G) => (G.foodTotal() < 8 ? 'Not enough food' : null), run: (s, G) => { G.useFood(8); G.addAlly('caravan'); } },
      { label: 'Rob them', desc: 'Karma -20', run: (s, G) => {
        G.karma(-20, 'Robbed a caravan');
        if (G.trial(55 + s.sDay)) { G.add('diesel', 2); G.add('ammo', 1); G.addFood(12); G.log('You take one of the trucks. Old Qin clutches his bleeding arm and stares at you for a long time.', 'bad'); }
        else { G.hurt('all', rint(10, 18), 'fight'); G.log('Everyone on the trucks has a gun. You retreat in disarray.', 'bad'); } } },
      { label: 'No thanks', run: (s, G) => G.log('"Suit yourself." The trucks drive off.') },
    ] });
  S('fishermen', { days: [A2, LAST - 2], weight: 4, icon: '🎣', title: 'The dock fishermen', cond: s => !!(s.scavVisits && s.scavVisits.dock),
    text: 'The fishermen at the docks recognize you: "You\'re the ones who came rummaging around last time, right?"\n\nThe old fisherman in charge points at the river — a few bloated zombies are clawing their way up a boat. "Give us a hand, and you\'ll get a share of the fish from now on."',
    options: [
      { label: 'Help them fight off the zombies in the river', desc: 'Risky', run: (s, G) => {
        if (G.trial(42 + s.sDay)) { G.addAlly('fisher'); G.addFood(10); if (s.flags.boatFound && !s.flags.chart) { s.flags.chart = true; G.log('🗺️ The old fisherman presses a sea chart into your hand: "If you get that boat of yours running, head east."', 'good'); } }
        else { G.hurt('player', rint(10, 18), 'zombie'); G.log('You get dragged into the water and swallow a lot of it before you climb out.', 'bad'); } } },
      { label: 'Give 2 barrels of diesel', req: s => (!has(s, 'diesel', 2) ? 'Not enough diesel' : null), run: (s, G) => { G.take('diesel', 2); G.addAlly('fisher'); } },
      { label: 'Go separate ways' },
    ].map(o => Object.assign({ run: (s, G) => G.log('You don\'t stop.') }, o)) });
  S('farm_family', { days: [A2, A3 - 1], weight: 3, icon: '🌾', title: 'The Zhao family\'s wheat field',
    text: 'On the edge of town, one family is guarding a wheat field nobody has harvested. Old Zhao\'s leg was bitten, and if the wheat isn\'t brought in soon it will rot.',
    options: [
      { label: 'Send people to help with the harvest', desc: 'Uses 1 action point: food +10, seeds +2, become allies', req: s => (s.ap < 1 ? 'No action points left' : null), run: (s, G) => { s.ap--; G.addFood(10); G.add('seeds', 2); G.addAlly('farmer'); G.karma(3); } },
      { label: 'Trade 1 board set for 2 packs of seeds', req: s => (!has(s, 'board') ? 'No boards' : null), run: (s, G) => { G.take('board', 1); G.add('seeds', 2); } },
      { label: 'Leave', run: (s, G) => G.log('The wheat lies flattened by the wind.') },
    ] });
  S('church', { days: [28, 85], weight: 3, icon: '⛪', title: 'Sacred Heart Church',
    text: 'In a church in the old town, a nun has taken in more than twenty children. They\'ve blocked the doors with pews and only dare open them once a day.\n\n"We don\'t lack courage," the nun says. "Only food."',
    options: [
      { label: 'Send 10 food', desc: 'Karma +8, become allies', req: (s, G) => (G.foodTotal() < 10 ? 'Not enough food' : null), run: (s, G) => { G.useFood(10); G.karma(8); G.addAlly('church'); G.morale(5); } },
      { label: 'Let two of the older kids come with you', desc: 'Two more mouths, and two more helpers', req: s => (s.team.length >= 10 ? 'The team is too big' : null), run: (s, G) => { G.karma(4); G.recruit({ key: 'orphan1', name: 'Little Stone', icon: '👦', hp: 60, combat: 0, desc: 'An orphan from the church' }); G.recruit({ key: 'orphan2', name: 'Doudou', icon: '👧', hp: 55, combat: 0, desc: 'An orphan from the church' }); G.points(20, 'Adopted orphans'); } },
      { label: 'Take their food stores', desc: 'Karma -25', run: (s, G) => { G.karma(-25, 'Robbed a church'); G.addFood(15); G.morale(-8); G.log('The children huddle behind the pews without a sound. As you leave, the nun makes the sign of the cross.', 'bad'); } },
      { label: 'Leave', run: (s, G) => G.log('You note where the church is.') },
    ] });
  S('sz_invite', { days: [32, 70], weight: 4, icon: '🏟️', title: 'Invitation from the safe zone', cond: s => has(s, 'radio') || s.flags.rescueKnown || s.flags.stadiumFell,
    text: s => `An armored car flying a red flag pulls up downstairs. An envoy hands you a form:\n\n"The City East Safe Zone is accepting survivors who can pull their weight. Bring all your supplies, register together, and you'll get residence permits."\n\n${s.flags.stadiumFell ? 'He doesn\'t mention the stadium. You don\'t ask.' : ''}`,
    options: [
      { label: '🏟️ Move the whole team into the safe zone', desc: 'Ending: Inside the Walls', run: (s, G) => G.finish('safezone') },
      { label: '"We\'ll stay outside and keep in touch."', desc: 'Become allies', run: (s, G) => G.addAlly('safezone') },
      { label: '"We can survive on our own."', run: (s, G) => { G.morale(2); G.log('The armored car drives away.'); } },
    ] });
  S('ally_help', { days: [A2 + 2, LAST - 1], weight: 3, repeat: true, icon: '🆘', title: 'An ally asks for help', cond: (s, G) => G.allyList().length >= 1,
    text: (s, G) => { const a = pickOne(G.allyList()); s._askAlly = a.id; return `${a.icon}${a.name} sent someone, covered in blood:\n\n"A horde hit our place last night, several people hurt... can you spare some food and medicine?"`; },
    options: [
      { label: 'Send 6 food', req: (s, G) => (G.foodTotal() < 6 ? 'Not enough food' : null), run: (s, G) => { G.useFood(6); G.karma(2); G.log('"We won\'t forget this."'); } },
      { label: 'Send 1 first-aid kit', req: s => (!has(s, 'firstaid') ? 'No first-aid kit' : null), run: (s, G) => { G.take('firstaid', 1); G.karma(2); G.log('"We won\'t forget this."'); } },
      { label: '"We can barely look after ourselves."', run: (s, G) => { if (G.chance(0.5)) G.loseAlly(s._askAlly, 'never answered your signals again'); else G.log('The messenger hesitates, then turns and leaves.'); } },
    ] });
  S('slaver', { days: [30, 85], weight: 2, icon: '⛓️', title: 'Human trafficker',
    text: 'A man walks past downstairs leading a line of people tied together with rope, and grins up at you:\n\n"Laborers, ten food apiece. They work, they take a blade for you, hit \'em if they don\'t listen."\n\nAt the end of the line is a teenage girl who keeps staring at you.',
    options: [
      { label: 'Buy one', desc: 'Uses 10 food; karma -12', req: (s, G) => (G.foodTotal() < 10 ? 'Not enough food' : s.team.length >= 11 ? 'The team is too big' : null), run: (s, G) => { G.useFood(10); G.karma(-12, 'Human trafficking'); G.recruit({ key: 'laborer', name: 'A-Ya', icon: '🧍', hp: 85, combat: 2, desc: 'A laborer bought from a trafficker', nature: { good: 60, coward: 40 } }, { noCount: true }); } },
      { label: 'Free them all', desc: 'Fight; karma +15', run: (s, G) => {
        if (G.trial(48 + s.sDay)) { G.karma(15, 'Rescue'); G.points(30, 'Rescue'); if (s.team.length < 11) G.recruit({ key: 'freed', name: 'Xiao He', icon: '👩', hp: 70, combat: 1, skill: 'cook', desc: 'A girl you rescued', nature: { good: 90, saint: 10 } }); G.log('The rope snaps. The others scatter, and only the girl stays behind.', 'good'); }
        else { G.hurt('player', rint(12, 20), 'fight'); G.karma(5); G.log('He has a gun. You only save one person, and watch him run off with the rest.', 'bad'); } } },
      { label: 'Draw the curtains', desc: 'Karma -2', run: (s, G) => { G.karma(-2); G.log('The footsteps fade away.'); } },
    ] });
  S('dysentery', { days: [32, 90], weight: 2, icon: '🤢', title: 'Dysentery',
    text: 'Several people come down with diarrhea and fever at once. It\'s that bucket of collected water.',
    options: [
      { label: 'Disinfect all the water with 2 boxes of tablets', req: s => (!has(s, 'tablet', 2) ? 'Not enough purification tablets' : null), run: (s, G) => { G.take('tablet', 2); G.log('It takes all day, but you get it under control.', 'good'); } },
      { label: 'Take antibiotics', desc: 'Uses 2 boxes of antibiotics', req: s => (!has(s, 'antibiotic', 2) ? 'Not enough antibiotics' : null), run: (s, G) => { G.take('antibiotic', 2); G.log('By the next day, everyone\'s back on their feet.', 'good'); } },
      { label: 'Tough it out', desc: 'Team health -12, morale -8', run: (s, G) => { G.hurt('all', 12, 'sick'); G.morale(-8); G.log('For days, the place is full of groans.', 'bad'); } },
    ] });
  S('convoy', { days: [A2, 70], weight: 2, icon: '🚛', title: 'The overturned army truck',
    text: 'A military truck lies on its side under the overpass, cargo door half open. A dozen zombies in camouflage wander around it.',
    options: [
      { label: 'Search it (uses 1 action point)', desc: 'Risky', req: s => (s.ap < 1 ? 'No action points left' : null), run: (s, G) => {
        s.ap--;
        if (G.trial(45 + s.sDay)) { G.add('ammo', 2); G.add('biscuit', 2); G.add('firstaid', 1); s.flags.barracksKnown = true; G.log('Ammo, compressed biscuits, first-aid kits — and a transfer order with the unit number and location of the northern barracks.', 'good'); G.log('New scavenge site: 🎖️ Northern barracks', 'sys'); }
        else { G.hurt('player', rint(12, 22), 'zombie'); G.log('Those zombies close in fast, like they were trained in life.', 'bad'); } } },
      { label: 'Too dangerous', run: (s, G) => G.log('You go around the overpass.') },
    ] });
  S('radio_census', { days: [35, 85], weight: 2, icon: '📋', title: 'Survivor registration', cond: s => has(s, 'radio'),
    text: 'The military radio starts registering how many survivors each base has, "to plan transport capacity for the last evacuation".',
    options: [
      { label: 'Register honestly', desc: 'Points +20', run: (s, G) => { s.flags.registered = true; G.points(20, 'Registered'); G.karma(1); } },
      { label: 'Pad the numbers for more supplies', desc: 'Points +35, karma -4', run: (s, G) => { s.flags.registered = true; G.points(35, 'False report'); G.karma(-4); G.addFood(6); } },
    ] });
  S('library', { days: [A2, 80], weight: 2, icon: '📚', title: 'City library',
    text: 'You spend an afternoon hiding in the library\'s basement stacks. The books here have barely been touched.\n\nYou can only carry one bundle.',
    options: [
      { label: '"A Practical Handbook of Modern Agriculture"', desc: 'The greenhouse makes 1 more vegetable a day, and each plot level makes 1 more', run: (s, G) => { s.flags.farmBook = true; s.flags.goodSeeds = true; G.log('📗 You learn about crop rotation and composting.', 'good'); } },
      { label: '"Field Fortification"', desc: 'Fortification cap +8', run: (s, G) => { s.flags.fortBook = true; G.log('📕 So sandbags are supposed to be staggered.', 'good'); } },
      { label: '"First Aid and Field Medicine"', desc: 'The infirmary works better, vaccine research is faster', run: (s, G) => { s.flags.medBook = true; G.log('📘 You learn how to clean and stitch wounds.', 'good'); } },
      { label: 'A bundle of novels and comics', desc: 'Morale +12', run: (s, G) => { G.morale(12); G.log('That night, for the first time, there\'s laughter in the house.', 'good'); } },
    ] });
  // 结婚的两个人：成年、不是一家人、不是谁的恋人
  const wedPool = (s) => {
    const lov = {}; Object.keys(s.bonds || {}).forEach(id => { const b = s.bonds[id], B = D.BONDS[id]; if (b && b.lover && B) lov[B.key || id] = 1; });
    const age = m => { const B = D.BIOS[m.key] || D.BIOS[m.name]; const n = B && parseInt(B.tag, 10); return n > 0 ? n : 30; };
    return s.team.filter(m => !lov[m.key] && age(m) >= 18 && ['mom', 'dad', 'cousin', 'uncle'].indexOf(m.key) < 0 && (m.loyal || 0) >= 50);
  };
  S('wedding', { days: [30, LAST - 2], weight: 2, icon: '💒', title: 'An apocalypse wedding', cond: (s, G) => wedPool(s, G).length >= 2,
    text: (s, G) => { const t = wedPool(s, G).sort(() => Math.random() - 0.5); s._wed = [t[0].name, t[1].name]; return `${t[0].name} and ${t[1].name} come to you, blushing:\n\n"We... want to get married. Nothing big, we just want everyone to know."`; },
    options: [
      { label: 'Hold a wedding', desc: 'Uses 6 food, morale +18, team loyalty +8', req: (s, G) => (G.foodTotal() < 6 ? 'Not enough food' : null), run: (s, G) => { G.useFood(6); G.morale(18); if (G.loyalAll) G.loyalAll(8); G.log(`You officiated. ${s._wed.join(' and ')} used soda can tabs as rings. That night, nobody thought about zombies.`, 'good'); } },
      { label: '"Now\'s not the time."', desc: 'Morale -3', run: (s, G) => { G.morale(-3); G.log('They nod and say nothing more.'); } },
    ] });
  S('memorial', { days: [10, LAST - 2], weight: 3, icon: '🕯️', title: 'Funeral', cond: s => (s.stats.deaths || 0) >= 1,
    text: 'You put up a wooden marker in the yard for your fallen companions. There are no flowers, so you stick in a few dry branches from the roadside.',
    options: [{ label: 'Everyone says a few words', desc: 'Morale +6, team loyalty +5', run: (s, G) => { G.morale(6); if (G.loyalAll) G.loyalAll(5); G.log('The wind is strong. Nobody cries out loud.', 'event'); } }] });
  S('ration_fight', { days: [A2, LAST], weight: 2, repeat: true, icon: '🥣', title: 'Who ate too much',
    cond: (s, G) => s.team.length >= 3 && G.foodTotal() / (1 + s.team.length) < 6,
    text: 'An argument breaks out over dinner: the hardest workers say they deserve more, the weakest say they\'re about to faint from hunger.',
    options: [
      { label: 'According to work', desc: 'Morale -2; fighters work harder', run: (s, G) => { G.morale(-2); s.team.filter(m => m.combat >= 3).forEach(m => G.loyal && G.loyal(m, 3)); } },
      { label: 'Share equally', desc: 'Morale +2', run: (s, G) => G.morale(2) },
      { label: '"Split my share among everyone."', desc: 'Your health -6, morale +6, karma +1', run: (s, G) => { G.hurt('player', 6, 'starve'); G.morale(6); G.karma(1); } },
    ] });

  // ======================= 第三、四幕事件 =======================
  S('hound_pack', { days: [35, LAST], weight: 2, repeat: true, icon: '🐺', title: 'A pack of mutant dogs',
    text: 'A pack of red-eyed mutant dogs circled downstairs all night and still hasn\'t left by morning. They\'re smarter than zombies — they\'ll flank you.',
    options: [
      { label: 'Go out and clear them', desc: 'Risky, might drop cores', run: (s, G) => { if (G.trial(52 + s.sDay * 0.8)) { G.gainCores(1, 'The lead mutant dog', 2); G.points(15, 'Cleared the dog pack'); } else { G.hurt('player', rint(12, 20), 'zombie'); G.log('You got bitten, but luckily it didn\'t go through your gear.', 'bad'); } } },
      { label: 'Wait for them to leave', desc: '-1 action point', run: (s, G) => { s.ap = Math.max(0, s.ap - 1); G.log('You don\'t dare open the door all morning.', 'dim'); } },
    ] });
  S('spitter', { days: [A4, LAST - 1], weight: 3, icon: '🤮', title: 'Spitter',
    text: 'A new kind of zombie has appeared: it clings to the wall and spits a smoking slime into the cracks between the bricks. By morning, the outer wall is pitted with holes.',
    options: [
      { label: 'Hose it down with an extinguisher', req: s => (!has(s, 'fireext') ? 'No fire extinguisher' : null), run: (s, G) => { G.take('fireext', 1); G.log('The foam covers the slime; the wall is saved.', 'good'); } },
      { label: 'Patch the holes with 2 board sets', req: s => (!has(s, 'board', 2) ? 'Not enough boards' : null), run: (s, G) => { G.take('board', 2); G.log('It\'s patched, just not pretty.', 'dim'); } },
      { label: 'Leave it', desc: 'Wall damage +15', run: (s, G) => { s.shelter.wear += 15; G.log('The holes in the wall keep getting deeper.', 'bad'); } },
    ] });
  S('snow_traveler', { days: [A3, A4 + 3], weight: 2, icon: '🧣', title: 'A traveler in the snow', cond: s => s.team.length < 11,
    text: 'Through the heavy snow, someone leaning on a branch drags themselves step by step to your door, eyebrows and beard caked with ice.',
    options: [
      { label: 'Open the door', run: (s, G) => G.meetSurvivor({ direct: true }) },
      { label: 'Drop a sleeping bag from the window', req: s => (!has(s, 'sleepbag') ? 'No sleeping bag' : null), run: (s, G) => { G.take('sleepbag', 1); G.karma(3); G.log('He bows to the window, wraps himself in the sleeping bag and walks off into the blizzard.'); } },
      { label: 'Don\'t open', run: (s, G) => { G.karma(-2); G.log('The next morning, there\'s a human-shaped mound of snow outside the door.', 'bad'); } },
    ] });
  S('ice_fish', { days: [A3, A4 + 3], weight: 3, repeat: true, icon: '🎣', title: 'Ice fishing', cond: (s, G) => s.flags.coldTonight || (G.disaster && G.disaster() === 'cold'),
    text: 'The moat has frozen solid. Under the ice, you can see fish swimming slowly.',
    options: [
      { label: 'Cut a hole and fish', desc: 'Uses 1 action point, food +8~14', req: s => (s.ap < 1 ? 'No action points left' : null), run: (s, G) => { s.ap--; const f = rint(8, 14); G.addFood(f); G.morale(3); G.log(`A morning of fishing brings in ${f} ${(f) == 1 ? 'portion' : 'portions'} of fish. Your hands are numb with cold.`, 'good'); } },
      { label: 'Too cold, forget it' },
    ].map(o => Object.assign({ run: (s, G) => G.log('You crawl back under the covers.', 'dim') }, o)) });
  S('blood_moon', { days: [60, 95], weight: 2, icon: '🌕', title: 'Blood moon',
    text: 'The moon that rises at dusk is a dark red. Every zombie stops, heads raised, as if listening for something.\n\nThen they start walking toward you.',
    options: [
      { label: 'Nail the doors and windows shut', desc: 'Uses 2 board sets, defense tonight +15', req: s => (!has(s, 'board', 2) ? 'Not enough boards' : null), run: (s, G) => { G.take('board', 2); s.guard = (s.guard || 0) + 15; s.tonight = Math.round(s.tonight * 1.3); s.flags.mutantTonight = true; } },
      { label: 'Get your core-digging knife ready', desc: 'Tonight\'s horde +30%, with mutants', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.3); s.flags.mutantTonight = true; G.log('On a blood moon night, there will be big ones in the horde.', 'dim'); } },
    ] });
  S('king_scout', { days: [A4 + 2, LAST - 1], weight: 2, repeat: true, icon: '👁️', title: 'The Zombie King\'s scout',
    text: 'The huge signal on the radar has moved a little closer. This morning you saw something crouched on the roof across the street — watching you.',
    options: [
      { label: 'Strike first and kill it', desc: 'Risky; success gives 1 tier-2 core', run: (s, G) => { if (G.trial(70 + s.sDay)) { G.gainCores(1, 'From the scout\'s skull', 2); G.points(30, 'Hunted the scout'); } else { G.hurt('player', rint(15, 25), 'zombie'); s.flags.mutantTonight = true; G.log('It got away. Tonight it\'ll come back with friends.', 'bad'); } } },
      { label: 'Guard the house', desc: 'There will be mutants tonight', run: (s, G) => { s.flags.mutantTonight = true; G.log('You clean your weapons again and again.', 'dim'); } },
    ] });
  S('evolve_call', { days: [A4, LAST - 1], weight: 10, icon: '🧬', title: 'The Call of Evolution', cond: s => !!(s.ability && s.ability.lv >= 3),
    text: s => `At night you hear a voice — and not with your ears.\n\n"${s.name}. You have absorbed enough cores."\n\nThree Awakened stand on the roof across the street, eyes glowing faintly in the dark. "On day 100 we'll leave this city for where we belong. You can come with us."`,
    options: [
      { label: '"I\'ll think about it."', desc: 'Unlocks the ending "The New Humans"', run: (s, G) => { s.flags.evoCall = true; G.log('They vanish. In your palm, a faint light is flickering.', 'sys'); } },
      { label: '"I\'m human."', run: (s, G) => { G.morale(5); G.log('"...We\'ll be back."', 'dim'); } },
    ] });
  S('cure_idea', { days: [16, 85], weight: 6, icon: '🧪', title: 'A chance at a vaccine', cond: s => (s.flags.labDone || s.flags.cureNotes) && !s.flags.cureLab,
    text: (s, G) => `You spread the material you brought back from ${s.flags.labDone ? 'the institute' : 'Lin Xiao\'s notes'} across the whole table.\n\n"Observation sample", "antibodies", "Original Strain"... you don't understand much of it, but one page has a curve: the concentration of some antibody peaks on the third day after infection.\n\n${G.hasSkill('medic') ? `${s.team.find(m => m.skill === 'medic').name} looks at it for a long time, then looks up: "This... might actually be doable."` : 'If only someone on the team knew medicine.'}`,
    options: [{ label: 'Start research', desc: 'Unlocks "Research a vaccine" (Base)', run: (s, G) => { s.flags.cureLab = true; G.log('New action: 🧪 Research a vaccine. Reach 100% to achieve the ending "Dawn of Humanity".', 'sys'); } }] });
  S('winter_solstice', { days: [55, 62], weight: 3, icon: '🥟', title: 'Winter solstice',
    text: 'Someone counts on their fingers: today is the winter solstice. Back home, that means dumplings.',
    options: [
      { label: 'Make dumplings', desc: 'Uses 4 food, morale +12', req: (s, G) => (G.foodTotal() < 4 ? 'Not enough food' : null), run: (s, G) => { G.useFood(4); G.morale(12); G.log('The dough is gummy and the filling is canned meat. Everyone says they\'re the best dumplings they\'ve ever eaten.', 'good'); } },
      { label: 'Never mind, let\'s save it', run: (s, G) => G.log('You boil a pot of clear soup and pretend it\'s dumpling broth.', 'dim') },
    ] });
  S('mil_remnant', { days: [33, 80], weight: 2, icon: '🪖', title: 'A straggling soldier', cond: s => s.team.length < 11,
    text: 'A young soldier in a ragged training uniform knocks at your door. He survived the stadium evacuation point; there are three bullets left in his gun.',
    options: [
      { label: 'Take him in', run: (s, G) => { G.recruit({ key: 'soldier2', name: 'Squad Leader Zhou', icon: '🪖', hp: 100, combat: 4, skill: 'soldier', desc: 'A soldier who survived the stadium evacuation point', nature: { good: 80, coward: 20 } }); G.points(15, 'Took someone in'); G.karma(3); } },
      { label: 'Ask what happened at the stadium', desc: 'Unlocks the stadium ruins and the barracks', run: (s, G) => { s.flags.stadiumFell = true; s.flags.barracksKnown = true; G.log('"It started inside. Someone with a wound got into the registration area..." He leaves after saying it. Unlocked: 🏟️ Stadium ruins, 🎖️ Northern barracks', 'sys'); } },
    ] });
  S('supply_drop2', { days: [40, LAST - 2], weight: 2, repeat: true, icon: '🪂', title: 'Military airdrop', cond: s => !!s.flags.registered || has(s, 'radio'),
    text: 'A transport plane passes low overhead; three parachutes drift off in different directions. The nearest one lands on a rooftop two streets away.',
    options: [
      { label: 'Get there first', desc: 'Risky', run: (s, G) => { if (G.trial(40 + s.sDay)) { G.add('biscuit', 2); G.add('antibiotic', 1); G.addWater(6); G.log('Compressed biscuits, antibiotics and water!', 'good'); } else { G.hurt('player', rint(8, 16), 'fight'); G.log('Another group got there first. You take a few hits and come back empty-handed.', 'bad'); } } },
      { label: 'Don\'t go', run: (s, G) => G.log('Gunshots in the distance.') },
    ] });

  // ======================= 寒冬 =======================
  S('frozen_pipes', { days: [A3, A4 - 1], weight: 3, icon: '🧊', title: 'Frozen water buckets',
    text: 'In the morning, the water buckets by the window have all frozen and split; the ice has burst the plastic open.',
    options: [
      { label: 'Melt the ice with charcoal', desc: 'Uses 1 charcoal, no water lost', req: s => (!has(s, 'firewood') ? 'No charcoal' : null), run: (s, G) => { G.take('firewood', 1); G.log('The ice melts back into water; not a drop wasted.', 'good'); } },
      { label: 'Save what you can', desc: 'Water -6', run: (s, G) => { G.useWater(6); G.log('A sheet of ice covers the floor.', 'bad'); } },
    ] });
  S('coal_yard', { days: [A3, A4 - 1], weight: 3, icon: '⛏️', title: 'Coal yard',
    text: 'Someone says the coal yard by the railway on the edge of town still has hills of coal briquettes — but you have to cross a field of frozen corpses to get there.',
    options: [
      { label: 'Go haul it (uses 1 action point)', desc: 'Risky; charcoal +3~5', req: s => (s.ap < 1 ? 'No action points left' : null), run: (s, G) => { s.ap--; if (G.trial(40 + s.sDay * 0.6)) { const n = G.add('firewood', rint(3, 5)); G.log(`🪵 Brought back ${n} ${(n) == 1 ? 'box' : 'boxes'} of charcoal. This winter is covered.`, 'good'); } else { G.hurt('player', rint(10, 18), 'zombie'); G.add('firewood', 1); G.log('A frozen corpse lies motionless in the snow; when you step on it, its eyes snap open.', 'bad'); } } },
      { label: 'Don\'t go', run: (s, G) => G.log('You count up the old furniture you could burn, again.', 'dim') },
    ] });
  S('high_fever', { days: [A3, LAST - 2], weight: 2, repeat: true, icon: '🤒', title: 'A fever that won\'t break', cond: s => s.team.length >= 1,
    text: (s, G) => { const m = pickOne(s.team); s._sick = m.uid; return `${m.icon}${m.name} has a fever of forty degrees, shivering under three blankets, calling out family members' names in delirium.`; },
    options: [
      { label: 'Use antibiotics', req: s => (!has(s, 'antibiotic') ? 'No antibiotics' : null), run: (s, G) => { G.take('antibiotic', 1); G.log('By the next morning, the fever breaks.', 'good'); } },
      { label: 'Use 2 boxes of common medicine', req: s => (!has(s, 'coldmed', 2) ? 'Not enough common medicine' : null), run: (s, G) => { G.take('coldmed', 2); G.log('The fever lasts two days, then finally breaks.', 'good'); } },
      { label: 'Cool them down and tough it out', desc: 'Their health -25', run: (s, G) => { G.hurtMember(s._sick, 25, 'sick'); G.log('You spend all night wiping them down with snowmelt.', 'bad'); } },
    ] });
  S('roof_snow', { days: [A3, A4 - 1], weight: 2, repeat: true, icon: '🏚️', title: 'Snow on the roof',
    text: 'It\'s snowed for three days and nights; the roof creaks under the weight and a crack has opened in the corner.',
    options: [
      { label: 'Climb up and clear the snow', desc: 'Stamina -20', run: (s, G) => { G.stam(-20); G.log('A morning of shoveling; your hands are frozen red as carrots.', 'dim'); } },
      { label: 'Leave it', desc: 'Wall damage +12', run: (s, G) => { s.shelter.wear += 12; G.log('In the middle of the night, a chunk of plaster comes down.', 'bad'); } },
    ] });
  S('new_year', { days: [62, 70], weight: 6, icon: '🧨', title: 'New Year\'s Eve',
    text: 'Someone has drawn a red circle on the calendar: today is Lunar New Year\'s Eve.\n\nNo gala on TV, no fireworks, no New Year phone calls. But you still have to celebrate.',
    options: [
      { label: 'Cook a New Year\'s Eve dinner', desc: 'Uses 2 food per person, morale +20, team loyalty +6', req: (s, G) => (G.foodTotal() < (1 + s.team.length) * 2 ? 'Not enough food' : null), run: (s, G) => { G.useFood((1 + s.team.length) * 2); G.morale(20); if (G.loyalAll) G.loyalAll(6); G.log('You stay up around the camping stove. At midnight, someone quietly says "Happy New Year", and then everyone does.', 'good'); } },
      { label: 'Set off firecrackers', desc: 'Morale +10; tonight\'s horde +15%', run: (s, G) => { G.morale(10); s.tonight = Math.round(s.tonight * 1.15); G.log('The crackle carries a long way. The distant howling gets closer too.', 'event'); } },
      { label: 'Spend it like any other day', run: (s, G) => G.log('It\'s quiet outside.', 'dim') },
    ] });
  S('old_neighbor', { days: [A3, A4], weight: 2, icon: '👴', title: 'The old man across the hall',
    text: 'The old man who lived alone across the hall hasn\'t made a sound for days. You pry open his door: he\'s sitting in a rattan chair, frozen stiff.\n\nThe cabinets are crammed with rice, flour and pickled vegetables — everything he saved up over a lifetime.',
    options: [
      { label: 'Take it all', desc: 'Food +12, charcoal +2; karma -1', run: (s, G) => { G.addFood(12); G.add('firewood', 2); G.karma(-1); G.log('It takes three trips.', 'dim'); } },
      { label: 'Bury him properly first', desc: 'Food +8, morale -2, karma +3', run: (s, G) => { G.addFood(8); G.morale(-2); G.karma(3); G.log('The ground is frozen too hard; you lay him to rest under the snow in the yard and put up a wooden marker.', 'event'); } },
    ] });
  S('frostbite', { days: [A3, A4 - 1], weight: 2, repeat: true, icon: '🥶', title: 'Frostbite', cond: (s, G) => G.count('sleepbag') * 2 < 1 + s.team.length,
    text: 'There aren\'t enough sleeping bags; the people taking turns sleeping by the door have purple toes.',
    options: [
      { label: 'Burn charcoal for heat all day', req: s => (!has(s, 'firewood') ? 'No charcoal' : null), run: (s, G) => { G.take('firewood', 1); G.healAll(3); G.log('The room warms up and color comes back into everyone\'s faces.', 'good'); } },
      { label: 'Huddle together to sleep', desc: 'Team health -6', run: (s, G) => { G.hurt('all', 6, 'cold'); G.log('Nobody sleeps well.', 'bad'); } },
    ] });
  S('starving_mob', { days: [A3, A4 + 5], weight: 2, repeat: true, icon: '🧟‍♂️', title: 'The starving', cond: s => s.sDay - (s.flags.mobDay || 0) >= 8,
    text: 'A crowd wrapped in quilts blocks the entrance downstairs, eyes red: "Give us something to eat! Or we\'ll break the door down!"\n\nThey aren\'t bandits. A month ago they might have been your downstairs neighbors.',
    options: [
      { label: 'Share 8 food with them', desc: 'Karma +4', req: (s, G) => (G.foodTotal() < 8 ? 'Not enough food' : null), run: (s, G) => { s.flags.mobDay = s.sDay; G.useFood(8); G.karma(4); G.log('They share it out; someone kneels and kowtows.', 'event'); } },
      { label: 'Let in one who can still work', desc: 'Maybe one more person; the rest scatter', req: s => (s.team.length >= 10 ? 'The team is too big' : null), run: async (s, G) => { s.flags.mobDay = s.sDay; await G.meetSurvivor({ direct: true }); } },
      { label: 'Scare them off', desc: 'Karma -4', run: (s, G) => { s.flags.mobDay = s.sDay; G.karma(-4); if (G.teamPower() < 25 + s.sDay * 0.4) { G.loseSupplies(0.06, 'They rushed in and grabbed'); G.log('There are too many of them.', 'bad'); } else G.log('You draw your blades. The crowd slowly breaks up, their curses echoing far across the snow.', 'dim'); } },
    ] });

  // ======================= 开春 · 进化 =======================
  S('thaw_flood', { days: [A4, A4 + 8], weight: 5, icon: '🌊', title: 'Thaw',
    text: 'The snow melted overnight; water is pouring in through the gaps in the door and walls, and everything on the floor is soaking in mud.',
    options: [
      { label: 'Move everything up high overnight', desc: 'Stamina -30', run: (s, G) => { G.stam(-30); G.log('By dawn everyone is exhausted, but the supplies are saved.', 'good'); } },
      { label: 'Sleep now, deal with it tomorrow', run: (s, G) => G.loseSupplies(0.05, 'Ruined by the water') },
    ] });
  S('spring_sow', { days: [A4, A4 + 12], weight: 5, icon: '🌱', title: 'Spring planting', cond: s => SHELTERS[s.shelter.id].yard || !!(s.builds && s.builds.greenhouse),
    text: 'The ground has thawed and the first weeds are poking up. Time to sow.',
    options: [{ label: 'Turn the soil, raise seedlings', desc: 'Seeds +2; vegetable plot +1 level (up to the cap)', run: (s, G) => { G.add('seeds', 2); const cap = s.builds && s.builds.greenhouse ? 4 : 3; if (s.farm < cap) { s.farm++; if (s.farm === 1) s.farmDay = s.sDay; } G.log(`🌱 Plot level ${s.farm}. What will this year's first harvest taste like?`, 'good'); } }] });
  S('mil_offensive', { days: [A4 + 3, LAST - 5], weight: 4, icon: '🪖', title: 'Military counteroffensive',
    text: 'A column of armored vehicles rolls in from the north, a loudspeaker on top shouting: "The military is clearing the area around the airport and needs someone who knows the terrain to guide us!"',
    options: [
      { label: 'Guide them (uses 1 action point)', desc: 'Risky; ammo and points, and the runway gets cleared too', req: s => (s.ap < 1 ? 'No action points left' : null), run: (s, G) => { s.ap--; if (G.trial(55 + s.sDay * 0.5)) { G.add('ammo', 3); s.flags.runway = true; G.points(40, 'Helped the counteroffensive'); G.log('You lead the armor around the blocks with the thickest hordes. The company commander hands you three boxes of ammo: "Day 100. See you at the airport."', 'good'); } else { G.hurt('player', rint(12, 22), 'zombie'); G.points(15, 'Helped the counteroffensive'); G.log('The convoy gets stuck on the overpass by a horde; you jump out and run home.', 'bad'); } } },
      { label: '"We have to guard our home."', run: (s, G) => G.log('The convoy drives away.') },
    ] });
  S('bone_spike', { days: [A4, LAST - 1], weight: 2, repeat: true, icon: '🦴', title: 'Bone-spike zombie',
    text: 'A zombie covered in bone spikes rams through a sheet of iron in the outer wall; a spike stabs through the hole, a fist\'s length from your face.',
    options: [
      { label: 'Stab it through the wall', desc: 'Risky, might drop cores', run: (s, G) => { if (G.trial(60 + s.sDay * 0.5)) G.gainCores(1, 'From the back of the bone-spike zombie\'s skull'); else G.hurt('player', rint(10, 18), 'zombie'); s.shelter.wear += 4; } },
      { label: 'Plug the hole with a steel plate', req: s => (!has(s, 'steel') ? 'No steel plates' : null), run: (s, G) => { G.take('steel', 1); G.log('It slams against the wall all night but can\'t get in.', 'dim'); } },
      { label: 'Stay well back', desc: 'Wall damage +10', run: (s, G) => { s.shelter.wear += 10; } },
    ] });
  S('brood', { days: [A4 + 5, LAST - 2], weight: 3, repeat: true, icon: '🥚', title: 'The Nest is hatching', cond: s => !!s.flags.nestKnown,
    text: 'Low roars keep rolling out of the Zombie Nest, like something breaking out of a shell. On the radar, the dots in the west have grown thicker again.',
    options: [
      { label: 'Go burn the egg sacs (uses 1 action point)', desc: 'Uses 2 barrels of diesel; risky', req: s => (s.ap < 1 ? 'No action points left' : !has(s, 'diesel', 2) ? 'Not enough diesel' : null), run: (s, G) => { s.ap--; G.take('diesel', 2); if (G.trial(70 + s.sDay * 0.4)) { G.points(40, 'Burned the egg sacs'); G.gainCores(2, 'From the charred egg sacs'); s.tonight = Math.round(s.tonight * 0.85); } else { G.hurt('player', rint(15, 25), 'zombie'); G.log('The fire caught, but it singed you too.', 'bad'); } } },
      { label: 'Guard the house', desc: 'Tonight\'s horde +20%', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.2); } },
    ] });
  S('king_voice', { days: [A4 + 6, LAST - 3], weight: 3, icon: '🌀', title: 'The Zombie King\'s whisper', cond: s => s.fragments >= 1,
    text: 'You dream of the Zombie King. It has no face, only a mass of light pulsing in the dark — exactly the color of the shard in your pocket.\n\n"...0427... you\'re a... sample too..."',
    options: [{ label: 'Wake with a start', desc: 'Morale -3; the System seems to be avoiding something', run: (s, G) => { G.morale(-3); G.log('[System]: ...The Host had a nightmare. Rest is recommended.', 'sys'); } }] });
  S('last_broadcast', { days: [LAST - 6, LAST - 2], weight: 8, icon: '📡', title: 'The last broadcast', cond: s => has(s, 'radio') || s.flags.rescueKnown,
    text: s => `On the radio, a tired woman's voice:\n\n"...Day 100, the international airport, the last evacuation. This is the last broadcast... ${s.flags.registered ? 'Registered bases, please light your smoke signals at your coordinates...' : 'Everyone still alive, please head toward the airport...'} Good luck to you all."`,
    options: [{ label: 'Hold on a few more days', desc: 'Morale +10', run: (s, G) => { G.morale(10); if (s.flags.registered) G.points(20, 'Registered base'); } }] });
  S('market_fair', { days: [A2 + 3, LAST - 1], weight: 1, repeat: true, icon: '🏮', title: 'Market day', cond: s => !!s.flags.marketKnown,
    text: 'It\'s market day: people from all the nearby bases have come, and the platforms are packed. A passing truck gives you a lift.',
    options: [
      { label: 'Go to the market', desc: 'Costs no action points', run: async (s, G) => { await G.doMarket(); } },
      { label: 'Don\'t go', run: (s, G) => G.log('You can hear the market\'s bustle from far away.', 'dim') },
    ] });
  S('teach_kids', { days: [A2, LAST - 1], weight: 2, icon: '📖', title: 'A makeshift classroom', cond: s => s.team.some(m => m.combat === 0),
    text: 'The kids on the team haven\'t been to school in a long time. Someone found half a Chinese textbook in the ruins.',
    options: [{ label: 'A lesson every afternoon', desc: 'Morale +8, team loyalty +4', run: (s, G) => { G.morale(8); if (G.loyalAll) G.loyalAll(4); G.log('"Moonlight before my bed —" the children recite at the top of their voices.', 'good'); } }] });
})(typeof window !== 'undefined' ? window : globalThis);
