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
  D.FAC_CATS = [['all', 'All'], ['def', 'Defense'], ['prod', 'Production'], ['life', 'Living'], ['med', 'Medical'], ['roof', 'Rooftop'], ['special', 'Unique']];
  const CATS = { watchtower: 'def', killzone: 'def', wall: 'def', greenhouse: 'prod', workshop: 'prod', cistern: 'prod', infirmary: 'med', lounge: 'life', cellar: 'life', antenna: 'roof' };
  Object.keys(CATS).forEach(k => { B[k].cat = CATS[k]; });
  B.wall.lv = 2;
  const yard = s => !!SHELTERS[s.shelter.id].yard;
  Object.assign(B, {
    isolation:  { cat: 'med', name: 'Isolation room', icon: '🚪', cost: { board: 2, steel: 1 }, desc: 'Bitten teammates go in here for observation: no infection damage, and a daily chance to recover. Infected people outside isolation may turn inside the house at night' },
    stash:      { cat: 'life', name: 'Hidden stash', icon: '🗝️', cost: { board: 2 }, desc: 'Hides 20 slots of supplies: thieves can\'t steal it, the Black Tiger Gang can\'t rob it, zombies can\'t wreck it' },
    prison:     { cat: 'def', name: 'Prison cell', icon: '⛓️', cost: { steel: 2, board: 1 }, lv: 2, desc: 'Holds captured gang members, thieves and moles (up to 3): interrogate, ransom, win them over, release or execute' },
    bunks:      { cat: 'life', name: 'Bunk beds', icon: '🛏️', cost: { board: 2 }, desc: 'Beds +2' },
    tents:      { cat: 'life', name: 'Yard tents', icon: '⛺', cost: { board: 1, sleepbag: 1 }, need: s => (yard(s) ? null : 'Needs a yard'), desc: 'Beds +3' },
    dorm:       { cat: 'life', name: 'Dormitory', icon: '🏘️', cost: { board: 4, steel: 1 }, lv: 3, desc: 'Beds +4' },
    soundproof: { cat: 'life', name: 'Soundproof room', icon: '🔇', cost: { board: 3 }, desc: 'Shut the generator inside: noise -4' },
    garbagepit: { cat: 'life', name: 'Garbage pit', icon: '🗑️', cost: { board: 1 }, desc: 'Bury the trash: smell -3' },
    shower:     { cat: 'life', name: 'Shower', icon: '🚿', cost: { board: 1, steel: 1 }, desc: 'Hygiene +6 per day (uses 1 water)' },
    latrine:    { cat: 'life', name: 'Outhouse', icon: '🚽', cost: { board: 1 }, desc: 'Hygiene drops slower by 40%' },
    smokehouse: { cat: 'prod', name: 'Smokehouse', icon: '🥓', cost: { board: 2, steel: 1 }, desc: 'Smoke fresh food into cured meat that never spoils (once a day, burns 1 charcoal or 1 board set); smell +2' },
    pickle:     { cat: 'prod', name: 'Pickling jars', icon: '🫙', cost: { board: 1 }, desc: 'Pickle fresh vegetables so they never spoil (once a day)' },
    icecellar:  { cat: 'prod', name: 'Ice cellar', icon: '🧊', cost: { board: 3 }, lv: 2, desc: 'Stores ice in winter: fresh food keeps 3 days longer; in a heatwave the ice keeps you cool, so no extra water' },
    mushroom:   { cat: 'prod', name: 'Mushroom room', icon: '🍄', cost: { board: 2, seeds: 1 }, desc: '+2 fresh mushrooms per day, grows even in winter' },
    rabbit:     { cat: 'prod', name: 'Rabbit hutch', icon: '🐇', cost: { board: 2, wire: 1 }, desc: '+1 rabbit meat per day; another +1' },
    fishpond:   { cat: 'prod', name: 'Fish pond', icon: '🐟', cost: { board: 2, steel: 1 }, need: s => (built(s, 'greenhouse') ? null : 'Build a greenhouse first'), desc: 'Aquaponics with the greenhouse: +2 fish per day' },
    beehive:    { cat: 'prod', name: 'Beehive', icon: '🐝', cost: { board: 1, candy: 1 }, need: s => (yard(s) || built(s, 'greenhouse') ? null : 'Needs a yard or a greenhouse'), desc: '1 jar of honey every 5 days; morale +1' },
    bikegen:    { cat: 'prod', name: 'Bike generator', icon: '🚲', cost: { steel: 1, parts: 1 }, desc: 'Pedal out 1 day of power per day (stamina -20). Wears out' },
    windmill:   { cat: 'prod', name: 'Wind turbine', icon: '🌀', cost: { steel: 2, parts: 2, battery: 1 }, lv: 2, desc: 'Makes 1 day of power on windy days (about half the time). Wears out' },
    logs:       { cat: 'def', name: 'Log traps', icon: '🪵', cost: { board: 3 }, desc: 'Night fights: drops logs when zombies pile up at the wall, twice a night' },
    flamer:     { cat: 'def', name: 'Flame vent', icon: '🔥', cost: { steel: 2, parts: 1 }, lv: 2, desc: 'Night fights: keeps burning zombies at the wall; uses 1 barrel of diesel per night (does nothing without diesel)' },
    lure:       { cat: 'def', name: 'Noise lure', icon: '📢', cost: { battery: 1, parts: 1 }, desc: 'On nights with power, draws over a tenth of the horde to another street (night attacks -12%)' },
    camo:       { cat: 'def', name: 'Camo netting', icon: '🎋', cost: { wire: 1, tissue: 1 }, desc: 'Night attacks -5%; noise -2; harder for the Black Tiger Gang to spot you' },
    tunnel:     { cat: 'def', name: 'Escape tunnel', icon: '⛏️', cost: { board: 3, steel: 1 }, ap: 2, lv: 2, desc: 'A full day\'s work: when the line breaks, injuries and supply losses are halved' },
    sniper:     { cat: 'roof', name: 'Rooftop sniper nest', icon: '🎯', cost: { board: 2, steel: 1 }, desc: 'High ground: crossbow and gun damage in night fights +25%' },
    helipad:    { cat: 'roof', name: 'Helipad', icon: '🚁', cost: { board: 4, steel: 2 }, lv: 3, desc: 'The evacuation helicopter can land right here: +60 points on a winning ending' },
    beacon:     { cat: 'roof', name: 'Signal light', icon: '🔦', cost: { battery: 1, steel: 1 }, desc: 'Meet survivors more often (+8%) and make allies more easily; noise +1' },
    // ---- 每种据点的专属改造 ----
    breakwall:  { cat: 'special', only: ['apartment'], name: 'Break into next door', icon: '🔨', cost: { steel: 1, board: 2 }, desc: 'Knock through to the empty flat next door: warehouse +30 slots, beds +2' },
    sealstairs: { cat: 'special', only: ['apartment'], name: 'Seal the stairwell', icon: '🚧', cost: { board: 3, steel: 2 }, desc: 'Turn the whole floor into a fortress: defense +18' },
    pool:       { cat: 'special', only: ['villa'], name: 'Pool reservoir', icon: '🏊', cost: { tablet: 1, board: 1 }, desc: '+3 water per day (except during acid rain)' },
    warcar:     { cat: 'special', only: ['villa'], name: 'Garage war wagon', icon: '🚙', cost: { steel: 3, parts: 2 }, desc: 'Weld the car into a war wagon: scavenging power +10' },
    airfilter:  { cat: 'special', only: ['bunker'], name: 'Air filtration', icon: '🌬️', cost: { parts: 2, steel: 1 }, desc: 'Corpse fog no longer strengthens night attacks; hygiene drops slower by 20%' },
    nuke:       { cat: 'special', only: ['bunker'], name: 'Nuclear battery', icon: '☢️', cost: { parts: 3, battery: 2 }, lv: 3, desc: 'An old battery bank left in the civil-defense works: +2 days of power per day' },
    biogas:     { cat: 'special', only: ['farmhouse'], name: 'Biogas pit', icon: '♨️', cost: { board: 2, steel: 1 }, desc: '+1 day of power per day; smell -2' },
    barn:       { cat: 'special', only: ['farmhouse'], name: 'Livestock shed', icon: '🐄', cost: { board: 3 }, desc: '+2 fresh meat, eggs and milk per day' },
    line:       { cat: 'special', only: ['factory'], name: 'Production line', icon: '🏭', cost: { steel: 2, parts: 2 }, desc: 'The workshop can make up to 6 things at once' },
    forklift:   { cat: 'special', only: ['factory'], name: 'Forklift barricade', icon: '🚜', cost: { diesel: 1, parts: 1 }, desc: 'Defense +15' },
    nets:       { cat: 'special', only: ['boat'], name: 'Better nets', icon: '🎣', cost: { wire: 1, board: 1 }, desc: '+3 fish per day' },
    cabin:      { cat: 'special', only: ['boat'], name: 'Cabin extension', icon: '🛶', cost: { board: 3, steel: 1 }, desc: 'Beds +3, warehouse +20 slots' },
    shafttrap:  { cat: 'special', only: ['tower'], name: 'Elevator shaft trap', icon: '🕳️', cost: { board: 2, nailtrap: 2 }, desc: 'Defense +15' },
    rooftower:  { cat: 'special', only: ['tower'], name: 'Rooftop signal mast', icon: '📶', cost: { steel: 2, battery: 1 }, desc: 'Radio progress +1; easier to reach other factions' },
  });
  D.BASE_LEVELS = [[0, 'Hideout'], [3, 'Camp'], [7, 'Outpost'], [12, 'Fortress'], [18, 'Citadel']];

  // ======================= 耐久 =======================
  // wear：每天 / 每次使用掉多少；breakdown：低于 20% 时每天出故障的概率
  D.DURABLE = {
    generator: { name: 'Generator' }, solar: { name: 'Solar panel' }, purifier: { name: 'Water purifier' }, raincollector: { name: 'Rain barrel' },
    radio: { name: 'Radio' }, drone: { name: 'Drone' }, walkie: { name: 'Walkie-talkie' }, flashlight: { name: 'Flashlight' },
    bat: {}, axe: {}, crossbow: {}, spear: {}, machete: {}, pistol: {}, shotgun: {}, armor: {}, gasmask: {},
  };
  D.FAC_DUR = { windmill: 1, bikegen: 1 };
  const effOf = d => (d >= 50 ? 1 : d >= 20 ? 0.75 : d > 0 ? 0.5 : 0);

  Object.assign(P, {
    // ---------------- 设施 ----------------
    facAllowed(k) { const F = B[k]; return !F.only || F.only.indexOf(this.s.shelter.id) >= 0; },
    facWhy(k) {
      const s = this.s; const F = B[k];
      if (built(s, k)) return 'Built';
      if (!this.facAllowed(k)) return 'Can\'t build this at this base';
      const proj = s.projects && s.projects[k];   // 已经派人开工的：材料付过了
      if (!proj) {
        if (F.lv && this.baseLevel().lv < F.lv) return `Base must reach "${D.BASE_LEVELS[F.lv - 1][1]}"`;
        const n = F.need && F.need(s, this); if (n) return n;
      }
      const c = this.crewWhy && this.crewWhy(k); if (c) return c;
      if (!proj) { const p = this.payWhy(F.cost); if (p) return p; }
      if (s.phase !== 'survival') return 'Only after the outbreak';
      if ((F.ap || 1) > s.ap) return `Needs ${F.ap || 1} AP`;
      if (s.stamina < 25) return 'Not enough stamina';
      return null;
    },
    facList(cat) { return Object.keys(B).filter(k => this.facAllowed(k) && (!cat || cat === 'all' || B[k].cat === cat)); },
    buildWhy() { return this.facList().every(k => built(this.s, k)) ? 'Everything is built' : null; },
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
      this.log(`${F.icon} ${F.name} is built! ${F.desc}`, 'good');
      this.points(15, 'Base building');
      const L = this.baseLevel();
      if (L.lv > lv0) { this.log(`🏰 Base upgraded: "${L.name}" (${L.n} ${(L.n) == 1 ? 'facility' : 'facilities'}). New facilities unlocked.`, 'big'); this.points(30, 'Base upgrade'); this.morale(5); }
      if (this.buildCount() === 3) this.log('[sys]📜 Your base has 3 facilities now. One step closer to the "Wasteland Lord" ending.');
    },
    // 原来的「据点建设」行动：按分类列出能建的
    async doBuild() {
      const s = this.s; this.ensureLong();
      const ids = this.facList().filter(k => !built(s, k)).sort((a, b) => (this.facWhy(a) ? 1 : 0) - (this.facWhy(b) ? 1 : 0));
      const opts = ids.map(k => { const F = B[k]; const why = this.facWhy(k); const pj = s.projects && s.projects[k]; return { label: `${F.icon} ${F.name}${(F.ap || 1) > 1 ? ' (full day)' : ''}${pj ? ' (started)' : ''}`, desc: `${pj ? `Materials paid, progress ${pj.done}/${pj.need}— finish it yourself` : this.goodsText(F.cost)} · ${F.desc}`, disabled: !!why, reason: why }; });
      opts.push({ label: 'Never mind', desc: 'Costs no action' });
      const i = await this.choose('Base building', `Base: ${this.baseLevel().name} (${this.buildCount()} ${(this.buildCount()) == 1 ? 'facility' : 'facilities'})`, opts, '🏗️');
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
      if (!this.isoCap()) { this.io.toast('No isolation room yet'); return; }
      if (this.isoList().length >= this.isoCap()) { this.io.toast('Isolation room is full'); return; }
      m.iso = 1; m.isoStart = s.sDay; m.hide = s.sDay;
      this.log(`🚪 ${m.name} moved into the isolation room. The door is bolted from outside.`, 'event'); this.refresh(); this.save();
    },
    release(uid) {
      const m = this.memUid(uid); if (!m || !m.iso) return;
      m.iso = 0; m.hide = 0;
      this.log(`🚪 ${m.name} came out of isolation. ${m.infected ? 'The wound hasn\'t healed; everyone keeps their distance.' : ''}`, m.infected ? 'bad' : 'good'); this.refresh(); this.save();
    },

    // ---------------- 密室 ----------------
    stashCap() { return built(this.s, 'stash') ? 20 : 0; },
    stashUsed() { const st = this.s.stash || {}; let u = 0; for (const k in st) u += st[k] * ITEMS[k].space; return u; },
    stashMove(id, n, into) {
      const s = this.s; s.stash = s.stash || {};
      if (into) {
        const room = Math.floor((this.stashCap() - this.stashUsed()) / ITEMS[id].space);
        n = Math.min(n, this.count(id), room); if (n <= 0) { this.io.toast(room <= 0 ? 'The stash is full' : 'None left'); return 0; }
        // 有耐久的东西：把被拿走的那几件的耐久一起记进密室，拿出来时还原（以前进出一趟就变回 100%）
        if (D.DURABLE && D.DURABLE[id]) { const a = this.durArr(id).slice(); s.stashDur = s.stashDur || {}; s.stashDur[id] = (s.stashDur[id] || []).concat(a.slice(a.length - n)); }
        this._noLg = true; try { this.take(id, n); } finally { this._noLg = false; }
        s.stash[id] = (s.stash[id] || 0) + n;
      } else {
        n = Math.min(n, s.stash[id] || 0, Math.floor(this.free() / ITEMS[id].space)); if (n <= 0) { this.io.toast('No room in the warehouse'); return 0; }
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
      this.log(`⛓️ ${p.icon || '🧍'}${p.name} was locked in the cell.`, 'event');
      return true;
    },
    prisonOpts(pr) {
      const s = this.s; const done = pr.done === s.sDay;
      return [
        { id: 'ask', label: 'Interrogate', desc: pr.asked ? 'Nothing more to get out of them' : 'Force out intel; karma -1', disabled: pr.asked || done },
        { id: 'ransom', label: 'Ransom', desc: 'The Black Tiger Gang will trade food and ammo for them', disabled: pr.kind !== 'gang' || !!s.flags.gangDone || done },
        { id: 'convert', label: `Win over (${pr.loyal}/100)`, desc: 'Talk every day, give an extra bowl: at 100 they join you', disabled: done },
        { id: 'free', label: 'Release', desc: 'Karma +3' },
        { id: 'kill', label: 'Execute', desc: 'Karma -8, morale -3', danger: true },
      ];
    },
    async prisonerAct(pid, act) {
      const s = this.s; const L = s.prisoners || []; const pr = L.find(x => x.pid === pid); if (!pr || this.busy) return;
      const drop = () => { s.prisoners = L.filter(x => x !== pr); };
      if (act === 'ask' && !pr.asked) {
        pr.asked = true; pr.done = s.sDay; this.karma(-1);
        const spy = s.team.find(m => m.nature === 'spy' && m.knownAs !== 'spy');
        if (pr.kind === 'gang' && !s.flags.gangKnown) { s.flags.gangKnown = true; this.log(`⛓️ ${pr.name} breaks: "The old cold-storage plant in the south of the city... the boss is there." 🏴 Gang hideout marked.`, 'good'); }
        else if (spy && Math.random() < 0.6) { spy.knownAs = 'spy'; this.log(`⛓️ ${pr.name} sneers: "That ${spy.name} in your house? Been one of ours all along."`, 'bad'); }
        else if (!s.flags.barracksKnown && s.sDay >= 25) { s.flags.barracksKnown = true; this.log(`⛓️ ${pr.name} gives up the back gate of the northern barracks. New scavenge site: 🎖️ Northern Barracks`, 'good'); }
        else { this.add('parts', 1); this.addFood(4); this.log(`⛓️ ${pr.name} gives up a hiding spot. You dig up a box of parts and a few packs of food.`, 'good'); }
      } else if (act === 'ransom') {
        drop(); this.addFood(10); this.add('ammo', 1); this.points(15, 'Ransom');
        this.log(`⛓️ The gang sends 10 portions of food and a box of ammo, and takes ${pr.name} back.`, 'good');
      } else if (act === 'convert') {
        pr.done = s.sDay; pr.loyal = Math.min(100, pr.loyal + rint(10, 18) + (built(s, 'lounge') ? 4 : 0) + ((s.karma || 0) >= 20 ? 4 : 0));
        if (this.foodTotal() > 0) this.useFood(1);
        if (pr.loyal >= 100) {
          drop(); this.karma(4, 'Win over');
          this.recruit({ key: 'convert' + pr.pid, name: pr.name, anon: pr.anon, icon: pr.icon || '🧍', hp: 90, combat: pr.kind === 'gang' ? 3 : 2, desc: 'Someone who walked out of your prison cell', nature: { good: 60, selfish: 30, thief: 10 } }, { noCount: true });
        } else this.log(`⛓️ You gave ${pr.name} an extra bowl and talked for a long time. (${pr.loyal}/100)`, 'dim');
      } else if (act === 'free') {
        drop(); this.karma(3); this.log(`⛓️ ${pr.name} looks back once on the way out and says nothing.`, 'dim');
      } else if (act === 'kill') {
        drop(); this.karma(-8, 'Execute'); this.morale(-3); this.log(`⛓️ There's a new mound of earth in the yard. Nobody ate much that night.`, 'bad');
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
    iceCool() { const s = this.s; if (built(s, 'icecellar') && (s.ice || 0) > 0) { s.ice--; this.log('🧊 Ice water from the ice cellar: no extra water needed in the heat.', 'dim'); return true; } return false; },
    async processFood(kind) {
      const s = this.s; s.today = s.today || {};
      if (s.today['proc_' + kind]) { this.io.toast('Already done today'); return; }
      const fresh = this.freshTotal();
      if (kind === 'smoke') {
        if (fresh < 5) { this.io.toast('Less than 5 fresh food'); return; }
        const fuel = this.count('firewood') ? 'firewood' : this.count('board') ? 'board' : null;
        if (!fuel) { this.io.toast('Needs 1 charcoal or 1 board set'); return; }
        const n = Math.floor(Math.min(fresh, 10) / 5);
        this.take(fuel, 1); this.eatFresh(n * 5); this._lg('out', 'food', n * 5); this.add('meat', n); s.today.proc_smoke = 1; s.today.smell = (s.today.smell || 0) + 1;
        this.log(`🥓 A whole day of smoke in the smokehouse: ${n * 5} fresh food became ${n} ${(n) == 1 ? 'string' : 'strings'} of cured meat.`, 'good');
      } else {
        if (fresh < 4) { this.io.toast('Less than 4 fresh food'); return; }
        const n = Math.floor(Math.min(fresh, 8) / 4);
        this.eatFresh(n * 4); this._lg('out', 'food', n * 4); this.add('pickle', n); s.today.proc_pickle = 1;
        this.log(`🫙 ${n * 4} ${(n * 4) == 1 ? 'portion' : 'portions'} of vegetables went into the jars, making ${n} ${(n) == 1 ? 'jar' : 'jars'} of pickles.`, 'good');
      }
      this.refresh(); this.save();
    },
    async pedal() {
      const s = this.s; s.today = s.today || {};
      if (!built(s, 'bikegen')) return;
      if (s.today.pedal) { this.io.toast('Already pedaled today'); return; }
      if ((s.fdur && s.fdur.bikegen) <= 0) { this.io.toast('The bike generator is broken, fix it first'); return; }
      if (s.stamina < 20) { this.io.toast('Not enough stamina'); return; }
      s.today.pedal = 1; this.stam(-20); s.bikePower = Math.min(3, (s.bikePower || 0) + 1); this.wearFac('bikegen', 4);
      this.log('🚲 You pedal for an hour until your legs give out. 1 day of power stored.', 'good'); this.refresh(); this.save();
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
        this.log(`💥 ${ITEMS[id].icon}${ITEMS[id].name} is completely broken! (Repair it with parts in the warehouse, or strip it for parts)`, 'bad');
      } else a.sort((x, y) => y - x);
    },
    wearFac(k, amt) {
      const s = this.s; s.fdur = s.fdur || {}; if (s.fdur[k] == null) s.fdur[k] = 100;
      const was = s.fdur[k]; s.fdur[k] = Math.max(0, was - amt * (s.perks.toolkit ? 0.75 : 1));
      if (was > 0 && s.fdur[k] <= 0) this.log(`💥 ${B[k].icon}${B[k].name} is broken and can't be used until repaired.`, 'bad');
    },
    repairAmt() { return 40 + (this.hasSkill('mechanic') ? 20 : 0) + (this.hasSkill('handy') ? 10 : 0) + (this.s.perks.toolkit ? 20 : 0); },
    repairWhy() { if (!this.count('parts')) return 'No parts'; if (this.s.stamina < 10) return 'Not enough stamina'; return null; },
    repair(id) {
      const s = this.s; const why = this.repairWhy(); if (why) { this.io.toast(why); return; }
      if (D.FAC_DUR[id]) {
        if ((s.fdur[id] || 0) >= 100) return;
        this.take('parts', 1); this.stam(-10); s.fdur[id] = Math.min(100, (s.fdur[id] || 0) + this.repairAmt());
        this.log(`🔧 Repaired ${B[id].name} (${Math.round(s.fdur[id])}%).`, 'good');
      } else {
        const a = this.durArr(id); if (!a.length) return;
        const i = a.length - 1; if (a[i] >= 100) { this.io.toast('Already at full durability'); return; }
        this.take('parts', 1); this.stam(-10); a[i] = Math.min(100, a[i] + this.repairAmt()); a.sort((x, y) => y - x);
        this.log(`🔧 Repaired ${ITEMS[id].name} (${Math.round(a.find(d => d) || 0)}%).`, 'good');
      }
      this.refresh(); this.save();
    },
    fixBroken(id) {
      const s = this.s; if (!(s.broken && s.broken[id])) return;
      if (this.count('parts') < 2) { this.io.toast('Needs 2 boxes of parts'); return; }
      if (this.free() < ITEMS[id].space) { this.io.toast('No room in the warehouse'); return; }
      this.take('parts', 2); this.stam(-10); s.broken[id]--; if (!s.broken[id]) delete s.broken[id];
      s._nextDur = s._nextDur || {}; s._nextDur[id] = 50;
      this._noLg = true; try { this.add(id, 1); } finally { this._noLg = false; }
      this.durArr(id); this.log(`🔧 You fixed the broken ${ITEMS[id].name} (50%).`, 'good'); this.refresh(); this.save();
    },
    scrap(id) {
      const s = this.s; if (!(s.broken && s.broken[id])) return;
      s.broken[id]--; if (!s.broken[id]) delete s.broken[id];
      const n = ['generator', 'solar', 'drone', 'shotgun', 'pistol'].indexOf(id) >= 0 ? 2 : 1;
      this.add('parts', n); this.log(`🪛 Stripped the broken ${ITEMS[id].name} and got ${n} ${(n) == 1 ? 'box' : 'boxes'} of parts.`, 'dim'); this.refresh(); this.save();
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
      if (this.signinState && this.signinState().can) { const r = await this.signIn(); if (r) done.push('Check-in'); }
      if (s.phase === 'survival') {
        let talked = 0;
        this._quietTalk = true;   // 批量谈心不弹对话框
        try { for (const m of s.team.slice()) if (!m.iso && !m.away && !s.today['talk_' + m.uid]) { await this.memberAct(m.uid, 'talk'); talked++; } } finally { this._quietTalk = false; }
        if (talked) done.push(`Talked with ${talked} ${(talked) == 1 ? 'person' : 'people'}`);
        const R = [['sofa', 'chat'], ['table', 'meeting'], ['desk', 'diary'], ['desk', 'photo'], ['plant', 'water'], ['bath', 'mirror'], ['pet', 'pet'], ['weapons', 'oil'], ['farm', 'water'], ['well', 'draw'], ['net', 'haul']];
        let chores = 0;
        for (const [h, k] of R) {
          let op = null; try { op = this.roomOpts(h).find(x => x.key === k); } catch (e) { op = null; }
          if (op && !op.disabled && !op.used && !op.why && !op.cost && !op.act) { await this.roomDo(h, k); chores++; }
        }
        if (chores) done.push(`Chores ${chores} done`);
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
        if (bad) { this._lg('lost', 'food', bad); this.log(`🤢 ${bad} ${(bad) == 1 ? 'portion' : 'portions'} of fresh food went bad. (A smokehouse, pickling jars or an ice cellar keep it)`, 'bad'); }
      }
      // 免疫血清要冷藏：断电 3 天就失效
      if (this.count('serum') && s.phase === 'survival') {
        if (s.dark) { s.serumWarm = (s.serumWarm || 0) + 1; if (s.serumWarm >= 3) { const n = this.count('serum'); this.take('serum', n); s.serumWarm = 0; this.log(`🧪 The power was out too long; ${n} vials of immune serum have spoiled.`, 'bad'); } else this.log(`🧪 No power: the immune serum is warming up (another ${3 - s.serumWarm} ${(3 - s.serumWarm) == 1 ? 'day' : 'days'} without power and it's ruined).`, 'bad'); }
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
      if (fr) { this.addFresh(fr); this.log(`🧺 The mushroom room, hutch, pond and the rest produced ${fr} fresh food today.`, 'dim'); }
      if (b.beehive) { this.morale(1); if ((s.sDay - b.beehive) % 5 === 4) { this.add('honey', 1); this.log('🐝 Harvested a jar of honey from the hive.', 'good'); } }
      if (b.pool && dis !== 'acid') { this.addWater(3); }
      // 电力设施
      let fp = (b.nuke ? 2 : 0) + (b.biogas ? 1 : 0);
      if (b.windmill && (s.fdur ? s.fdur.windmill : 100) > 0 && Math.random() < 0.5) { fp += 1; this.wearFac('windmill', 1.5); s.today.windy = 1; this.log('🌀 The wind picked up; the turbine spun all day.', 'dim'); }
      s.today.facPower = fp;
      // 设备日常磨损 & 故障
      this.wearItem('purifier', 1.2, 2); this.wearItem('raincollector', dis === 'acid' ? 2 : 0.4, 2);
      this.wearItem('drone', 0.8); this.wearItem('walkie', 0.3);
      const g = this.count('generator') ? this.durArr('generator')[0] : 100;
      if (g < 20 && Math.random() < 0.15) { s.today.genDown = 1; this.log('⚙️ The generator coughed a few times and died. Can\'t fix it today — durability is too low, get it some parts.', 'bad'); }
      const w = this.durWarnings(); if (w.length && s.sDay % 2 === 0) this.log(`⚠️ About to break: ${w.join(', ')}. Repair with parts in the warehouse.`, 'bad');
      // 床位
      const over = this.bedsUsed() - this.bedsTotal();
      const bedPen = over > 0 ? Math.min(3, Math.ceil(over / 2)) : 0;
      if (bedPen) { this.morale(-bedPen); if (s.sDay % 3 === 0) this.log(`🛏️ Not enough beds, ${over} ${(over) == 1 ? 'person' : 'people'} sleeping on the floor (morale -${bedPen}). Build bunk beds, tents or a dorm.`, 'dim'); }
      // 卫生
      const ppl = this.bedsUsed();
      let dec = 1 + ppl * 0.25 + Math.max(0, over) * 0.3;
      if (b.latrine) dec *= 0.6; if (b.airfilter) dec *= 0.8;
      s.hyg = Math.max(0, s.hyg - dec);
      if (b.shower && this.waterTotal() > 0) { this.useWater(1); s.hyg = Math.min(100, s.hyg + 6); }
      if (s.hyg < 35 && Math.random() < (s.hyg < 15 ? 0.2 : 0.08)) {
        const p = pickOne(this.people()); this.hurt(p.isPlayer ? 'player' : p.ref.uid, 8, 'sick'); this.morale(-1);
        this.log(`🦠 Too long without washing properly, ${p.name} has diarrhea and a fever (health -8). Hygiene ${Math.round(s.hyg)}.`, 'bad');
      }
      // 士气预警：快崩溃之前提醒一次（每 4 天最多一次）
      if (s.morale < 25 && s.sDay - (s.flags.moraleWarn || -9) >= 4) {
        s.flags.moraleWarn = s.sDay;
        this.log(`[sys]⚠️ Morale is down to ${s.morale}: if it hits 0 three nights in a row, the team falls apart. Fixes: cook a hot meal, hold a family meeting, take a bath, hand out chocolate or coffee, build a rec room, cut down on floor sleeping, don't let anyone starve.`);
      }
      // 气味
      const sm = this.smell();
      if (sm >= 4 && Math.random() < sm * 0.03) { const f = this.useFood(rint(3, 6)); this.log(`🐀 The smell drew a nest of rats; they ate ${f} ${(f) == 1 ? 'portion' : 'portions'} of food. (A garbage pit lowers smell)`, 'bad'); }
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
        if (!m.infected) { if (s.sDay - (m.isoStart || s.sDay) >= 1) { m.iso = 0; m.hide = 0; this.log(`🚪 ${m.name}'s wound has healed; out of isolation.`, 'good'); } continue; }
        if (s.sDay - (m.isoStart || s.sDay) >= 3 && Math.random() < 0.45) {
          this.io.sfx('hit');
          const i = await this.choose('Isolation room', `In the middle of the night, something is slamming against the isolation room door.\n\nThrough the little window in the door, you see ${m.name}'s eyes have gone grey-white, and their nails have gouged long pale scratches into the door.\n\nThat thing isn't them anymore.`, [
            { label: 'End it yourself', desc: 'Morale -8' },
            { label: 'Lock the door and wait for it to go quiet', desc: 'A gamble: maybe they can still be saved, maybe it breaks out' },
          ], '🚪', '_iso');
          if (i === 1 && Math.random() < 0.35) { m.infected = 0; m.hp = Math.max(10, Math.round(m.hpMax * 0.3)); this.log(`🚪 On the third morning, the pounding stops. ${m.name} knocks weakly: "...It's me." A miracle.`, 'good'); this.morale(8); }
          else if (i === 1) { s.team = s.team.filter(x => x !== m); s.stats.deaths++; this.hurt('all', 10, 'zombie'); this.morale(-12); this.log(`🧟 ${m.name} smashes the door open! It takes everything you have to drag it out...`, 'bad'); }
          else { s.team = s.team.filter(x => x !== m); s.stats.deaths++; this.morale(-8); this.log(`🕯️ You laid ${m.name} to rest. Another wooden marker in the yard.`, 'bad'); }
        }
      }
      // 囚犯逃跑
      for (const pr of (s.prisoners || []).slice()) {
        if (Math.random() < 0.05) {
          s.prisoners = s.prisoners.filter(x => x !== pr);
          this.log(`⛓️ ${pr.name} picked the cell lock and escaped! ${pr.kind === 'gang' && !s.flags.gangDone ? 'The Black Tiger Gang will soon know where you are.' : ''}`, 'bad');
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
    if (solarN) this.wearItem('solar', 0.4 + (dis === 'acid' ? 2.5 : 0) + (dis === 'cold' || (s.today && s.today.weather === 'Heavy snow') ? 0.8 : 0), 2);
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
    return miss.length ? 'Missing ' + miss.map(k => (this.count(k) >= cost[k] ? `${ITEMS[k].name} (reserved/locked)` : `${ITEMS[k].name}×${cost[k] - this.count(k)}`)).join(', ') : null;
  };
  wrap('mkCan', function (o, a) {
    const g = a[0]; if (!o.apply(this, a)) return false;
    return Object.keys(g).every(k => ['food', 'water', 'cores'].indexOf(k) >= 0 || this.spare(k) >= g[k]);
  });
  wrap('researchWhy', function (o, a) { const r = o.apply(this, a); if (r) return r; if (!this.spare('antibiotic') && !(this.s.cores > 0)) return 'Antibiotics are reserved/locked, and you have no cores'; return null; });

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
        if (s.noFresh >= 10 && !this.count('vitamin') && s.noFresh % 2 === 0) { this.morale(-1); if (s.noFresh % 6 === 0) this.log(`🍜 It's been ${s.noFresh} ${(s.noFresh) == 1 ? 'day' : 'days'} without anything fresh; everyone gags at the sight of instant noodles (morale -1). Growing vegetables, keeping hens or taking vitamins all help.`, 'dim'); }
      }
    }
    iso.forEach(m => {
      if (m.infected && this.spare('antibiotic') > 0) { this.take('antibiotic', 1); m.infected = 0; this.log(`💊 Gave ${m.name} in the isolation room a pack of antibiotics; the fever broke.`, 'good'); return; }
      const p = 0.25 + (built(s, 'infirmary') ? 0.2 : 0) + Math.min(0.3, (s.cure || 0) / 250);
      if (Math.random() < p) { m.infected = 0; this.log(`🚪 In the isolation room, ${m.name}'s fever broke; the wound isn't turning black anymore.`, 'good'); }
    });
    s.team.filter(m => m.infected >= 3 && !m.iso && m.hp > 0).forEach(m => {
      if (Math.random() < 0.05) {
        m.hp = 0; this.hurt('all', 8, 'zombie'); this.morale(-10);
        this.log(`🧟 In the middle of the night, ${m.name} suddenly sits up on the floor mat — eyes grey-white! Everyone grabs a weapon to hold it down. (Infected people belong in the isolation room)`, 'bad');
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
      if (nz >= 3) this.log(`🔊 The base is too loud (noise ${nz}) and it drew the horde in.`, 'dim');
      if (b.lure && !s.dark) this.log('📢 The noise lure goes off two streets away; part of the horde turns aside.', 'dim');
      if (Math.abs(before - s.tonight) >= 1 && s.perks.radar) this.log(`📡 Tonight's horde: ${before} → ${s.tonight}`, 'dim');
    }
    s.today.flamer = b.flamer && this.count('diesel') > 0 ? 1 : 0;
    const r = await o.apply(this, a);
    if (s.today.flamer && s.phase === 'survival') { this.take('diesel', 1); this.log('🔥 The flame vent burned 1 barrel of diesel.', 'dim'); }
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
    if (r === 'ambush' && spy && this.capture({ name: spy.name, icon: spy.icon, kind: 'spy' })) this.log(`⛓️ This time you didn't throw ${spy.name} out — into the cell, for questioning.`, 'event');
    return r;
  });
  [['gang_tax', 1, { name: 'Gang thug', icon: '🐯', kind: 'gang' }], ['slaver', 1, { name: 'Human trafficker', icon: '🧔', kind: 'bandit' }]].forEach(([id, i, who]) => {
    const e = EV.find(x => x.id === id); if (!e) return;
    const op = e.options[i]; const run = op.run;
    op.run = async (s, G) => { const p0 = s.stats.pointsTotal; await run(s, G); if (s.stats.pointsTotal > p0 && G.prisonCap() && Math.random() < 0.6) G.capture(Object.assign({}, who)); };
  });
  // 档案里：送进 / 放出隔离室，关进囚室
  wrap('profile', function (o, a) {
    const P2 = o.apply(this, a); if (!P2) return P2;
    const s = this.s; const m = P2.m; const surv = s.phase === 'survival';
    const extra = [];
    if (m.iso) extra.push({ id: 'uniso', label: 'Let out of isolation', gi: 'exit-door', desc: m.infected ? 'Wound not healed' : 'Fine now' });
    else if (surv && this.isoCap()) extra.push({ id: 'iso', label: 'Send to isolation', gi: 'padlock', desc: m.infected ? 'Keeps the infected under watch so they can\'t turn inside the house' : 'Not infected, no need to isolate', disabled: !m.infected || this.isoList().length >= this.isoCap(), reason: !m.infected ? 'Not infected' : 'Isolation room is full' });
    if (surv && this.prisonCap() && m.knownAs && ['thief', 'spy'].indexOf(m.knownAs) >= 0) extra.push({ id: 'jail', label: 'Lock in the cell', gi: 'padlock', desc: 'Lock up thieves and moles to interrogate or win over', disabled: (s.prisoners || []).length >= this.prisonCap(), reason: 'The cell is full' });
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
    if (built(this.s, 'helipad') && E.kind === 'win') { r.parts.splice(r.parts.length - 1, 0, ['Helipad', 'Helicopter lands right here', 60]); r.total += 60; }
    return r;
  });

  // ======================= 新事件 =======================
  const S = (id, o) => EV.push(Object.assign({ id, phase: 'survival', weight: 2 }, o));
  S('night_intruder', { days: [8, D.CONFIG.surviveDays - 1], repeat: true, icon: '🔦', title: 'Night intruder', cond: s => s.sDay - (s.flags.intruderDay || 0) >= 9,
    text: 'In the middle of the night a rustling wakes you. Your flashlight finds a man so thin he\'s barely recognizable, crouched in the storeroom, stuffing cans into his coat.',
    options: [
      { label: 'Lock in the cell', desc: 'Interrogate, win over, or let go later', req: (s, G) => (!G.prisonCap() ? 'No prison cell' : s.prisoners.length >= G.prisonCap() ? 'The cell is full' : null), run: (s, G) => { s.flags.intruderDay = s.sDay; G.capture({ name: 'Thief', icon: '🥷', kind: 'thief', anon: true }); } },
      { label: 'Beat him and throw him out', desc: 'Karma -2', run: (s, G) => { s.flags.intruderDay = s.sDay; G.karma(-2); G.log('He scrambles away, cans rolling across the floor.', 'dim'); } },
      { label: 'Let him take the cans', desc: 'Food -3, karma +3', run: (s, G) => { s.flags.intruderDay = s.sDay; G.useFood(3); G.karma(3); G.log('He stares for a long time, then disappears into the dark holding the cans.', 'event'); } },
    ] });
  S('gen_noise', { days: [6, D.CONFIG.surviveDays - 1], repeat: true, icon: '🔊', title: 'The generator\'s roar', cond: (s, G) => G.count('generator') && !(s.builds && s.builds.soundproof) && s.sDay - (s.flags.genNoiseDay || 0) >= 12,
    text: 'The generator thudded all night. In the morning there\'s a ring of fresh footprints downstairs — zombies, and people.',
    options: [
      { label: 'No generator tonight', desc: 'Only solar and batteries tonight; noise -3', run: (s, G) => { s.flags.genNoiseDay = s.sDay; s.today.noise = -3; s.today.genDown = 1; G.log('You spend the night with the lights mostly off.', 'dim'); } },
      { label: 'Run it anyway', desc: 'Noise tonight +2', run: (s, G) => { s.flags.genNoiseDay = s.sDay; s.today.noise = (s.today.noise || 0) + 2; } },
    ] });
  S('repair_tutorial', { days: [3, D.CONFIG.surviveDays - 1], weight: 8, icon: '🔧', title: 'Creaking', cond: (s, G) => G.durWarnings().length > 0 || Object.keys(s.broken || {}).length > 0,
    text: (s, G) => `${G.durWarnings()[0] || 'A device'} is starting to sound wrong.\n\nDevices and weapons wear out: below 50% durability they lose efficiency, below 20% they can break any time.\n\nParts fix them — find them at the hardware store, gas station, docks and barracks, or strip broken things for parts.`,
    options: [{ label: 'Got it', run: (s, G) => G.log('[sys]📦 Tap an item in the warehouse to see its durability and repair it.') }] });
})(typeof window !== 'undefined' ? window : globalThis);
