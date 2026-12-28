/* 游戏引擎：只管规则和状态，不碰 DOM。
 * 界面通过 io 对象接入：log / system / choose / shop / cinematic / ending / update / sfx / toast / pop / save
 * （tools/sim.js 用同一个引擎跑自动对局来调数值）
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const EV = root.GameEvents;
  const { CONFIG, ITEMS, STORES, SHELTERS, UPGRADES, NPCS, SURVIVORS, SHOP, TASKS, FIXED_TASKS, STASKS, SCAV } = D;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fmt = n => '¥' + Math.round(n).toLocaleString('en-US');
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wpick = list => { let t = 0; list.forEach(e => { t += e.weight || 1; }); let r = Math.random() * t; for (const e of list) { r -= e.weight || 1; if (r <= 0) return e; } return list[list.length - 1]; };
  const randRound = x => Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0);

  const FOOD_ORDER = ['noodle', 'rice', 'meat', 'instant_rice', 'hotpot', 'can', 'biscuit', 'honey'];
  const WATER_ORDER = ['water', 'bucket', 'tablet'];
  const MORALE_ORDER = ['coffee', 'candy', 'tissue', 'cigarette'];
  const ACT = {}; D.ACTIONS.forEach(a => { ACT[a.id] = a; });
  const TASK = {}; TASKS.forEach(t => { TASK[t.id] = t; });
  const STASK = {}; STASKS.forEach(t => { STASK[t.id] = t; });

  const NPC_LINES = {
    mom: { ok: ['Mom is quiet for a long time, then says: "You never lied, not even as a kid. Mom believes you."', 'She promises to come over on the evening of day 5 with rice and cured meat from home.'],
      no: ['"Son, are you under too much stress at work? Why don\'t you come home for a few days?"', 'Mom\'s voice is full of worry.'] },
    dad: { ok: ['Dad stubs out his cigarette: "Fine. Tell me how many boards you need; I\'ll get them from the plant."', 'He promises to come over the night before the end, and bring his tools.'],
      no: ['"Nonsense! Why isn\'t it on the news?" Dad hangs up.'] },
    ajie: { ok: ['A-Jie scratches his head: "I don\'t get it, but I believe you, bro!"', 'He slaps the pickup keys into your hand: "Drive it whenever you want these next few days."'],
      no: ['"Bro, have you been reading too many web novels?" A-Jie roars with laughter.'] },
    linxiao: { ok: ['Lin Xiao\'s hands are shaking: "Three died in our department this week... the autopsy reports were sealed. I\'m coming with you."', 'She\'ll find a way to bring some medicine out of the hospital.'],
      no: ['"There\'s no such thing, medically speaking." Lin Xiao pushes up her glasses. "You should see a psychiatrist."'] },
    zhou: { ok: ['Uncle Zhou nods, his eyes sharp as a blade: "Twelve years in the army, I\'ve seen a lot. What do you need me to do?"', 'With his help, upgrading the safehouse will go faster.'],
      no: ['Uncle Zhou gives you one look, says nothing, and closes the door.'] },
    uncle: { ok: ['Second Uncle freezes, half believing: "...Really? Then maybe I\'ll... stock up a bit?"'],
      no: ['"Hahahaha!" Second Uncle laughs till he cries. "I always said there was something wrong with your head! I\'m telling the family group right now!"'] },
    zhangwei: { ok: ['For the first time, Zhang Wei looks serious: "...Bro, don\'t scare me."'],
      no: ['"The end of the world? Hahaha, just wait, I\'m screenshotting this for the group chat!"'] },
  };
  const HINT_LINES = {
    mom: '"Mom, keep more rice and medicine at home lately, don\'t ask why." Mom grumbles that you nag too much, but agrees.',
    dad: 'You ask Dad to fix up the doors and windows at home. He mutters "making trouble for nothing", but picks up his toolbox.',
    ajie: '"Don\'t travel far lately, and keep extra fuel at the shop." A-Jie says "got it", sounding a little puzzled.',
    linxiao: '"If strange patients show up at the hospital, protect yourself." Lin Xiao says she\'ll be careful.',
    zhou: '"Uncle Zhou, things aren\'t safe lately; keep some extra food." Uncle Zhou looks at you for a long moment and nods.',
  };

  function newDs() {
    return { food: 0, water: 0, raised: 0, persuaded: 0, contacts: 0, def: 0, trained: 0, meds: 0, weapons: 0, wholesale: 0, spent: 0, online: 0, worked: false };
  }

  function initState(name) {
    const npcs = {};
    Object.keys(NPCS).forEach(k => { npcs[k] = { trust: NPCS[k].trust, told: 0, believed: false, hinted: false, mocked: false, asked: false, borrowed: false, joined: false }; });
    return {
      v: 1, name: name || 'Chen Mo', phase: 'intro', day: 1, slot: 0, slotMax: CONFIG.slotsPerDay, sDay: 0, ap: 0,
      money: CONFIG.startMoney, points: 0,
      stamina: 100, staminaMax: 100, hp: 100, hpMax: 100, morale: 70, pInfected: 0, lastCause: '',
      skills: { fitness: 0, firstaid: 0, combat: 0, driving: 0 },
      job: 'employed', hasCar: true, truck: false, pickup: false, loans: 0,
      inv: {}, opened: { food: 0, water: 0, power: 0, bolts: 0, ammo: 0 },
      shelter: { id: 'apartment', upgrades: {}, fort: 0, wear: 0, bonusCap: 0 },
      npcs, team: [], perks: {}, shopBought: {}, fragments: 0,
      tasks: [], sTask: null, ds: newDs(), counts: {}, flags: {}, seen: {}, lastSeen: {}, today: {},
      orders: [], pending: [], limits: {}, discount: {}, priceMod: 1,
      farm: 0, farmDay: 0, radio: 0, guard: 0, tonight: 0, streak: 0, lowMorale: 0, dark: false, scavStock: {}, scavVisits: {},
      stats: { hoard: 0, spent: 0, raised: 0, rescued: 0, kills: 0, nightsWon: 0, nightsLost: 0, scavs: 0, pointsTotal: 0, deaths: 0, tasksDone: 0 },
      uid: 1, log: [], ending: null, _usage: 0,
    };
  }

  const nullIO = {
    log() {}, system() { return Promise.resolve(); }, choose() { return Promise.resolve(0); }, shop() { return Promise.resolve(null); },
    cinematic() { return Promise.resolve(); }, battle(p) { return Promise.resolve(root.GameBattle.auto(p)); }, ending() { return Promise.resolve(); }, update() {}, sfx() {}, toast() {}, pop() {}, save() {}, fx() {},
  };

  class Engine {
    constructor(io) { this.io = Object.assign({}, nullIO, io || {}); this.s = null; this.busy = false; }

    // ================= 基础工具 =================
    rint(a, b) { return rint(a, b); }
    chance(p) { return Math.random() < p; }
    pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    fmt(n) { return fmt(n); }

    log(t, cls) {
      let c = cls || '';
      const m = /^\[(sys|dim|big|good|bad|event|title)\]/.exec(t);
      if (m) { c = m[1]; t = t.slice(m[0].length); }
      this.s.log.push([t, c]);
      if (this.s.log.length > 150) this.s.log.splice(0, this.s.log.length - 150);
      this.io.log(t, c);
    }
    sys(t) { this.io.sfx('ding'); return this.io.system(t); }
    choose(title, text, options, icon, eid, who) { return this.io.choose({ title, text, options, icon, eid, who }); }
    save() { if (this.s) this.io.save(this.s); }
    refresh() { const s = this.s; this.clampWear(); s._usage = this.used() / this.cap(); this.io.update(); }
    // 破损不能超过工事本身：超出的部分以前会变成看不见的「欠账」，把之后的加固全吞掉
    clampWear() { const sh = this.s.shelter; if (!sh) return; let upg = 0; Object.keys(sh.upgrades).forEach(k => { upg += (UPGRADES[k] && UPGRADES[k].def) || 0; }); const st = upg + (sh.fort || 0); if (sh.wear > st) sh.wear = st; if (!(sh.wear > 0)) sh.wear = 0; }

    // ================= 开局卡牌加成 =================
    originCards() {
      const o = this.s && this.s.origin; const O = D.ORIGINS;
      if (!o || !O) return [];
      return [O.find('job', o.job), O.find('bg', o.bg), O.find('trait', o.trait)].filter(Boolean);
    }
    mod(k) { let v = 0; this.originCards().forEach(c => { v += (c.mods && c.mods[k]) || 0; }); return v; }
    hasOrigin(id) { return this.originCards().some(c => c.id === id); }

    // ================= 钱：职业决定存款、信用卡、贷款、车和干活方式；家境决定房子 =================
    jobCard() { const o = this.s && this.s.origin; return o && D.ORIGINS ? D.ORIGINS.find('job', o.job) : null; }
    bgCard() { const o = this.s && this.s.origin; return o && D.ORIGINS ? D.ORIGINS.find('bg', o.bg) : null; }
    workInfo() {
      const j = this.jobCard();
      return Object.assign({ type: 'employee', boss: 'boss "The Skinflint"', place: 'Company', group: '🏢 Company', act: 'Slack off at work', slots: 4, stamina: 15, pay: 500, desc: 'Daily pay + overtime',
        lines: ['At your desk, you watch your coworkers argue red-faced over a PowerPoint, and it all feels absurd.', 'Your boss spends half an hour promising the moon in a meeting; you write a full page of hoarding lists in your notebook.'] }, j && j.work);
    }
    finance() {
      const j = this.jobCard(), b = this.bgCard();
      const f = Object.assign({ savings: CONFIG.startMoney, credit: 30000, bank: 60000, bankName: 'Bank credit loan', online: [3, 15000], car: j ? null : { name: 'Private car', value: 40000, carry: 16 } }, j && j.fin);
      const home = Object.assign({ type: 'mortgage', name: 'Old two-bedroom flat', value: 150000 }, b && b.home);
      const STOCK = { coder: 50000, rider: 2000, clerk: 3000, writer: 1000, heir: 500000, expert: 100000, foreman: 30000, sales: 20000, nurse: 20000, veteran: 10000 };
      return Object.assign({}, f, { credit: f.credit + this.mod('credit'), online: [f.online[0] + ((b && b.online) || 0), f.online[1]], home, borrow: (b && b.borrow) || 1, stock: STOCK[j && j.id] || 12000 });
    }
    applyVehicle(f) {
      const s = this.s; const c = f.car;
      s.hasCar = !!c; s.carName = c ? c.name : f.ebike ? 'E-bike' : ''; s.carValue = c ? c.value : 0; s.carCarry = c ? c.carry : 0; s.ebike = !c && !!f.ebike;
      if (c && c.pickup) s.pickup = true;
    }

    // ================= 仓库 =================
    cap() {
      const s = this.s;
      return SHELTERS[s.shelter.id].cap + (s.shelter.upgrades.shelves ? UPGRADES.shelves.cap : 0) + (s.shelter.upgrades.storeroom ? UPGRADES.storeroom.cap : 0) + (s.shelter.bonusCap || 0) + (s.perks.space ? 50 : 0) + this.mod('cap')
        + (+s.perks.space2 || 0) * 40 + (this.abilityBonus ? this.abilityBonus('space') : 0);
    }
    used() { let u = 0; const inv = this.s.inv; for (const k in inv) u += inv[k] * ITEMS[k].space; return u; }
    free() { return this.cap() - this.used(); }
    count(id) { return this.s.inv[id] || 0; }
    add(id, n) {
      n = Math.max(0, Math.round(n || 0));
      if (!n) return 0;
      const it = ITEMS[id];
      if (it.fresh && this.addFresh) { this.addFresh(n * it.fresh); return n; }   // 新鲜食物进冰箱，不进仓库
      const room = this.free() + (this.yardRoom ? this.yardRoom(id) : 0);
      const k = Math.min(n, Math.floor(room / it.space));
      if (k > 0) { this.s.inv[id] = (this.s.inv[id] || 0) + k; this.io.pop(id); }
      if (k < n) this.log(`Warehouse full: ${n - k}× ${it.name} won't fit and had to be thrown away.`, 'bad');
      return k;
    }
    take(id, n) {
      const s = this.s; const k = Math.min(n, s.inv[id] || 0);
      if (k > 0) { s.inv[id] -= k; if (!s.inv[id]) delete s.inv[id]; }
      return k;
    }
    foodTotal() { let t = this.s.opened.food; (this.foodOrder ? this.foodOrder() : FOOD_ORDER).forEach(k => { t += this.count(k) * ITEMS[k].food; }); return t; }
    waterTotal() { let t = this.s.opened.water; WATER_ORDER.forEach(k => { t += this.count(k) * ITEMS[k].water; }); return t; }
    powerDays() {
      const s = this.s; let p = this.count('battery');
      if (this.count('generator')) p += s.opened.power + this.count('diesel') * (4 + (this.hasSkill('mechanic') ? 1 : 0) + this.mod('diesel'));
      return p;
    }
    addFood(n) { this.s.opened.food += Math.max(0, Math.round(n)); }
    addWater(n) { this.s.opened.water += Math.max(0, Math.round(n)); }
    // 吃掉 n 份食物，返回实际吃到的
    useFood(n, eating) { return this._consume('food', this.foodOrder ? this.foodOrder() : FOOD_ORDER, n, eating); }
    useWater(n) { return this._consume('water', WATER_ORDER, n, false); }
    _consume(key, order, n, eating) {
      const s = this.s; let got = 0;
      while (got < n) {
        if (s.opened[key] > 0) { const t = Math.min(n - got, s.opened[key]); s.opened[key] -= t; got += t; continue; }
        const id = order.find(k => this.count(k) > 0);
        if (!id) break;
        this.take(id, 1); s.opened[key] += ITEMS[id][key];
        if (eating && ITEMS[id].morale) this.morale(ITEMS[id].morale);
      }
      return got;
    }
    loseSupplies(frac, why) {
      const s = this.s;
      const used = this.used();
      const protect = s.perks.space ? 50 : 0;
      const eff = used > 0 ? frac * Math.max(0, (used - protect) / used) : 0;
      const lost = [];
      Object.keys(s.inv).forEach(k => {
        if (['food', 'water', 'med', 'misc'].indexOf(ITEMS[k].cat) < 0 && k !== 'diesel' && k !== 'battery') return;
        const n = randRound(s.inv[k] * eff);
        if (n > 0) { this.take(k, n); lost.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); }
      });
      s.opened.food = Math.round(s.opened.food * (1 - eff)); s.opened.water = Math.round(s.opened.water * (1 - eff));
      if (lost.length) this.log(`${why}: ${lost.join(', ')}`, 'bad');
      else this.log(`${why}...luckily, not much was lost.`, 'bad');
      if (s.perks.space) this.log('[sys] The supplies in your pocket space are safe.');
    }

    // ================= 数值 =================
    money(n) {
      const s = this.s;
      if (n < 0) { const paid = Math.min(-n, s.money); s.ds.spent += paid; s.stats.spent += paid; s.money -= paid; }
      else s.money += n;
    }
    raise(n, why) { const s = this.s; this.money(n); s.ds.raised += n; s.stats.raised += n; this.log(`💰 ${why}: +${fmt(n)}`, 'good'); this.io.sfx('coin'); }
    points(n, why) {
      const s = this.s;
      if (n > 0 && this.mod('points')) n = Math.round(n * (1 + this.mod('points')));
      s.points += n;
      if (n > 0) { s.stats.pointsTotal += n; if (why) this.log(`✨ ${why}: points +${n}`, 'sys'); this.io.sfx('ding'); }
    }
    morale(n) { this.s.morale = clamp(Math.round(this.s.morale + n), 0, 100); }
    stam(n) { this.s.stamina = clamp(Math.round(this.s.stamina + n), 0, this.s.staminaMax); }
    slotsLeft() { return this.s.slotMax - this.s.slot; }
    useSlots(n) { this.s.slot = Math.min(this.s.slotMax, this.s.slot + n); }
    hasSkill(sk) { return this.s.team.some(m => m.skill === sk); }
    skillCount(sk) { return this.s.team.filter(m => m.skill === sk).length; }
    findMember(uid) { return this.s.team.find(m => m.uid === uid); }
    pickMember() { const t = this.s.team; return t.length ? this.pick(t) : { uid: 0, name: 'You' }; }
    hurt(who, n, cause) {
      const s = this.s;
      if (who === 'player' || who === 0) {
        if (this.count('armor') && (cause === 'zombie' || cause === 'fight')) n = Math.round(n * 0.7);
        s.hp = Math.max(0, s.hp - n); s.lastCause = cause || ''; this.io.fx('hurt');
      }
      else if (who === 'all') { this.hurt('player', n, cause); s.team.forEach(m => { if (!m.away) m.hp -= n; }); }
      else this.hurtMember(who, n, cause);
    }
    hurtMember(uid, n, cause) {
      if (!uid) return this.hurt('player', n, cause);
      const m = this.findMember(uid); if (m && !m.away) { m.hp -= n; if (cause === 'infect') m.infected = 1; }
    }
    healAll(n) { const s = this.s; s.hp = Math.min(s.hpMax, s.hp + n); s.team.forEach(m => { m.hp = Math.min(m.hpMax, m.hp + n); }); }

    // 弹药池：散装 + 整盒
    ammoPool(type) { return (this.s.opened[type] || 0) + this.count(type) * ITEMS[type].ammo; }
    useAmmo(type, n) {
      const s = this.s; let left = n;
      while (left > 0) {
        if ((s.opened[type] || 0) > 0) { const t = Math.min(left, s.opened[type]); s.opened[type] -= t; left -= t; continue; }
        if (!this.take(type, 1)) break;
        s.opened[type] = (s.opened[type] || 0) + ITEMS[type].ammo;
      }
      return n - left;
    }
    // 武器（远程没弹药时只算 2 点：弩当棍子、枪当锤子）
    weaponObjs() {
      const w = [];
      ['shotgun', 'pistol', 'crossbow', 'machete', 'axe', 'spear', 'bat'].forEach(k => {
        const I = ITEMS[k]; const dry = I.ranged && this.ammoPool(I.ranged) <= 0;
        for (let i = 0; i < this.count(k); i++) w.push({ key: k, v: dry ? 2 : I.weapon, ranged: dry ? null : I.ranged || null, spread: !!I.spread, reach: I.reach || 6 });
      });
      w.sort((a, b) => b.v - a.v);
      return w;
    }
    weaponList() { return this.weaponObjs().map(o => o.v); }
    playerBase() { const s = this.s; return 4 + s.skills.combat * 3 + (s.perks.combat ? 6 : 0) + this.mod('combat') + (this.abilityBonus ? this.abilityBonus('str') : 0); }
    // 每个能战斗的人：战力 = 自身 + 分到的武器（重伤减半；胆小的人在危险的夜里会躲起来；忠诚 ≥ 80 的人更拼命）
    fightersList() {
      const s = this.s;
      const list = [];
      if (s.hp > 0) list.push({ name: s.name, icon: '🧑', base: this.playerBase(), arm: true, weak: s.hp < s.hpMax * 0.3, isPlayer: true });
      s.team.forEach(m => { if (s.phase === 'survival' && (m.hide === s.sDay || m.away)) return; list.push({ name: m.name, icon: m.icon, npc: m.npc, key: m.key, uid: m.uid, base: m.combat * 2 + (m.loyal >= 80 && m.combat > 0 ? 2 : 0), arm: m.combat > 0, weak: m.hp < m.hpMax * 0.3 }); });
      list.sort((a, b) => b.base - a.base);
      const w = this.weaponObjs();
      let wi = 0;
      list.forEach(f => {
        let v = f.base;
        if (f.arm && wi < w.length) { const o = w[wi++]; f.wkey = o.key; f.weapon = ITEMS[o.key].icon; f.wv = o.v; f.ranged = o.ranged; f.spread = o.spread; f.reach = o.reach; v += o.v; }
        f.power = f.weak ? v / 2 : v;
      });
      return list.filter(f => f.power > 0);
    }
    fighters() { return this.fightersList().reduce((a, f) => a + f.power, 0); }
    teamPower() { return Math.round(this.fighters()); }
    hasPowerSource() { return this.count('solar') > 0 || this.count('battery') > 0 || (this.count('generator') > 0 && (this.count('diesel') > 0 || this.s.opened.power > 0)); }
    defenseParts() {
      const s = this.s; const sh = s.shelter;
      let upg = 0; Object.keys(sh.upgrades).forEach(k => { upg += UPGRADES[k].def || 0; });
      const struct = upg + sh.fort; const wear = Math.min(sh.wear, struct);
      const parts = {
        base: SHELTERS[sh.id].def, build: struct - wear,
        wire: Math.min(5, this.count('wire')) * 4 + Math.min(5, this.count('nailtrap')) * 3,
        people: Math.round(this.fighters()),
        light: s.phase === 'survival' ? (s.dark ? -6 : 5) : (this.hasPowerSource() ? 5 : -6),
        gear: this.gearDef(),
        extra: Math.min(2, this.s.team.filter(m => m.skill === 'soldier' && !m.away).length) * 8 + (s.flags.dog ? 3 : 0) + (s.flags.ally ? 8 : 0) + (s.perks.barrier ? 25 : 0) + (s.guard || 0) + this.mod('nightDef')
          + (s.flags.dadGate ? 12 : 0) + (s.flags.patrol ? 6 : 0) + (s.flags.protector && s.phase === 'survival' ? 20 : 0) + (s.today && s.today.oiled ? 4 : 0) + (this.abilityBonus ? this.abilityBonus('fire') : 0),
      };
      return parts;
    }
    powered() { return this.s.phase === 'survival' ? !this.s.dark : this.hasPowerSource(); }
    gearDef() {
      const u = this.s.shelter.upgrades; const on = this.powered();
      return (u.efence && on ? 10 : 0) + (u.searchlight && on ? 5 : 0) + (u.holes ? 6 : 0) + (u.turret && this.ammoPool('bolts') > 0 ? 10 : 0)
        + Math.min(3, this.count('barricade')) * 5 + Math.min(3, this.count('firetrap')) * 4;
    }
    defense() { const p = this.defenseParts(); return Math.max(0, Math.round(p.base + p.build + p.wire + p.people + p.light + p.extra + p.gear)); }
    scavPower() {
      const s = this.s;
      const w = this.weaponList();
      let p = this.playerBase() + (w[0] || 0);
      if (this.count('flashlight')) p += 6;
      p += s.skills.driving * 3;
      if (s.flags.fullTank) p += 4;
      if (s.team.length) {
        const best = s.team.filter(m => m.hp > m.hpMax * 0.4).sort((a, b) => b.combat - a.combat)[0];
        if (best) p += best.combat * 3 + (w[1] || 0);
      }
      if (this.hasSkill('mechanic')) p += 5;
      if (this.count('walkie')) p += 5;
      if (s.flags.warCar) p += 8;
      p += this.mod('scav') + (this.abilityBonus ? this.abilityBonus('spd') : 0);
      if (s.hp < 40) p *= 0.7;
      return Math.round(p);
    }
    carry() { const s = this.s, c = CONFIG.carry; return (s.truck ? c.truck : s.pickup ? c.pickup : s.hasCar ? (s.carCarry || c.car) : s.ebike ? 10 : c.foot) + this.mod('carry'); }
    price(id, storeId) {
      const s = this.s; const st = STORES[storeId];
      const dm = CONFIG.dayPrice[Math.min(s.day, 5) - 1];
      return Math.max(1, Math.round(ITEMS[id].price * (st.mult || 1) * dm * s.priceMod * (s.discount[storeId] || 1) * (1 + this.mod('price') + (storeId === 'market' ? this.mod('marketPrice') : 0))));
    }

    // ================= 新游戏 / 读档 =================
    newGame(name, origin) {
      this.s = initState(name);
      if (origin) {
        this.s.origin = origin;
        const f = this.finance();
        this.s.money = f.savings;
        this.applyVehicle(f);
        this.s.job = { employee: 'employed', self: 'self', freelance: 'free', idle: 'idle' }[this.workInfo().type] || 'employed';
        this.originCards().forEach(c => { if (c.start) c.start(this.s, this); });
        this.s.slotMax = CONFIG.slotsPerDay + this.mod('slots');
        this.s.stats.hoard = 0;
      }
      return this.s;
    }
    load(obj) {
      const base = initState(obj && obj.name);
      this.s = Object.assign(base, obj);
      this.s.stats = Object.assign(initState().stats, obj.stats || {});
      if (obj.scavDep && !obj.scavStock) { this.s.scavStock = Object.assign({}, obj.scavDep); }
      this.s.scavStock = this.s.scavStock || {}; this.s.scavVisits = this.s.scavVisits || {};
      this.s.cores = this.s.cores || 0;
      if (this.ensureMembers) this.ensureMembers();
      if (this.s.phase === 'survival' && this.scheduleDisasters) this.scheduleDisasters();
      this.refresh();
      return this.s;
    }

    async intro() {
      const s = this.s;
      this.log('—— Day 1 ——', 'title');
      const cards = this.originCards();
      const morning = cards.length && cards[0].morning;
      D.OPENING.forEach((l, i) => {
        if (i === 1 && cards.length) {
          this.log(cards[0].intro || `You're a ${cards[0].name}.`);
          this.log(`[dim][${cards[1].icon} ${cards[1].name}]${cards[1].desc} [${cards[2].icon} ${cards[2].name}]${cards[2].desc}`);
          const f = this.finance();
          this.log(`[dim]💰 Savings ${fmt(s.money)} · credit limit ${fmt(f.credit)} · ${f.bank ? `The bank will lend you up to ${fmt(f.bank)}` : 'The bank won\'t lend you money'} · ${f.home.type === 'rent' ? 'Renting' : f.home.name} · ${s.carName || 'No car'}`);
        }
        if (morning && (i === 1 || i === 2)) this.log(morning[i - 1]); else this.log(l);
      });
      this.io.sfx('glitch');
      await this.sys('[Doomsday Survival System] bound.\n\nA global zombie virus outbreak has been detected 5 days from now.\nHost, begin preparations immediately.');
      this.log('You sit bolt upright in bed. ...Was that in your head?');
      this.log('Your phone screen is lit: Monday, 08:00. Traffic outside, the breakfast stall downstairs calling out the same as always.');
      await this.sys('The Host need not doubt.\n\nThis System issues daily quests. Complete them to earn [points], and trade them for cheat abilities in the [System Shop].\n\nStarter gift: 100 points credited.');
      this.points(100, 'Starter gift');
      this.log('You stare at the blue panel floating in your mind for a long time.', 'dim');
      this.log('Then you smile. Mortgage? Credit app? Credit cards? — In five days, those are just numbers.', 'event');
      this.log('[dim] Tip: each day has 12 hours, 08:00–20:00, and every action takes time. Warehouse space, money and time are all limited; you\'ll have to choose.');
      s.phase = 'prep';
      this.rollWeather();
      this.genTasks();
      this.refresh();
      await this.announceTasks();
      this.save();
    }

    // ================= 行动 =================
    costOf(a) {
      const s = this.s;
      if (a.store) { const st = STORES[a.store]; return { slots: st.slots, stamina: st.stamina, money: 0, ap: 0 }; }
      let slots = a.slots || 0, stamina = a.stamina || 0;
      if (a.dynCost) { const c = a.dynCost(s, this); slots = c.slots; stamina = c.stamina; }
      if (a.npc === 'zhou' && s.shelter.id !== 'apartment') slots += 1;
      if (a.id.indexOf('up_') === 0 && s.npcs.zhou.believed) slots = Math.max(1, slots - 1);
      return { slots, stamina, money: a.cost || 0, ap: a.ap || 0 };
    }
    reason(a) {
      const s = this.s;
      const grp = D.ACTION_GROUPS.find(g => g.id === a.group);
      if (!grp || grp.phase !== s.phase) return 'You can\'t do that right now';
      if (a.show && !a.show(s, this)) return 'hidden';
      const max = a.maxf ? a.maxf(s, this) : a.max;
      if (max && (s.counts[a.id] || 0) >= max) return 'Already done';
      const c = this.costOf(a);
      if (a.store) {
        const st = STORES[a.store];
        if (st.big && !s.truck && !s.pickup) return 'Needs a truck or pickup';
      }
      if (s.phase === 'prep' && c.slots > this.slotsLeft()) return 'Not enough time today';
      if (s.phase === 'survival' && c.ap > s.ap) return 'No action points left today';
      if (c.stamina > s.stamina) return 'Not enough stamina';
      if (c.money > 0 && c.money > s.money) return 'Not enough money';
      if (a.req) { const r = a.req(s, this); if (r) return r; }
      return null;
    }
    listActions() {
      const s = this.s;
      if (!s || (s.phase !== 'prep' && s.phase !== 'survival')) return [];
      return D.ACTION_GROUPS.filter(g => g.phase === s.phase).map(g => {
        const acts = D.ACTIONS.filter(a => a.group === g.id).map(a => {
          const why = this.reason(a);
          if (why === 'hidden') return null;
          const c = this.costOf(a);
          let name = a.name, icon = a.icon, desc = a.desc;
          if (a.store) { const st = STORES[a.store]; name = st.name; icon = st.icon; desc = st.desc; }
          if (a.dyn) { const d = a.dyn(s, this) || {}; if (d.name) name = d.name; if (d.desc) desc = d.desc; if (d.icon) icon = d.icon; }
          if (a.id === 'scav') desc = `Scavenging power ${this.scavPower()}. ${a.desc}`;
          const cost = [];
          if (s.phase === 'prep' && c.slots) cost.push(`⏱${c.slots}h`);
          if (s.phase === 'survival' && c.ap) cost.push(`◆${c.ap}`);
          if (c.money) cost.push(fmt(c.money));
          if (c.stamina) cost.push(`⚡${c.stamina}`);
          return { id: a.id, name, icon, desc, cost: cost.join(' '), enabled: !why, reason: why };
        }).filter(Boolean);
        return { id: g.id, name: g.id === 'work' ? this.workInfo().group : g.name, actions: acts };
      }).filter(g => g.actions.length);
    }

    async act(id) {
      const s = this.s;
      if (this.busy || this._menu || !s) return;   // _menu：势力、营救之类的对话还没答完
      const a = ACT[id]; if (!a) return;
      const why = this.reason(a);
      if (why) { this.io.toast(why === 'hidden' ? 'You can\'t do that right now' : why); return; }
      this.busy = true;
      try {
        const phase = s.phase;
        const c = this.costOf(a);
        const r = await a.run(s, this);
        if (r !== false && s.phase === phase) {
          if (phase === 'prep') { this.useSlots(r && r.slots != null ? r.slots : c.slots); }
          else { s.ap = Math.max(0, s.ap - (r && r.ap != null ? r.ap : c.ap)); }
          if (c.stamina) this.stam(-c.stamina);
          if (c.money) this.money(-c.money);
          s.counts[id] = (s.counts[id] || 0) + 1;
        }
        this.refresh();
        if (r !== false) await this.after(a, phase);
      } finally {
        this.busy = false;
        if (this.s && this.s.phase !== 'ending') this.save();
        if (this.s) this.refresh();
      }
    }

    async after(a, phase) {
      const s = this.s;
      if (s.phase !== phase) return;
      if (phase === 'prep') {
        await this.checkTasks();
        if (!a.noEvent && this.slotsLeft() > 0 && this.chance(CONFIG.eventChance)) {
          const e = this.pickEvent('prep');
          if (e) { await this.runEvent(e); this.refresh(); await this.checkTasks(); }
        }
        if (s.phase === 'prep' && this.slotsLeft() <= 0) await this.endPrepDay();
      } else if (phase === 'survival') {
        if (await this.checkDeath()) return;
        if (s.phase === 'survival' && s.ap <= 0 && a.id !== 'send') await this.endSurvivalDay();
      }
    }

    // ================= 事件 =================
    pickEvent(phase) {
      const s = this.s; const day = phase === 'survival' ? s.sDay : s.day;
      const list = EV.filter(e => {
        if (e.phase !== phase || e.at || e.weight === 0) return false;   // weight 0：主线剧情，只由各自的条件触发，不进随机池
        if (e.days && (day < e.days[0] || day > e.days[1])) return false;
        if (s.today[e.id]) return false;
        if (e.repeat) { if (day - (s.lastSeen[e.id] == null ? -99 : s.lastSeen[e.id]) < 3) return false; }
        else if (s.seen[e.id]) return false;
        try { return !e.cond || e.cond(s, this); } catch (err) { return false; }
      });
      return list.length ? wpick(list) : null;
    }
    async runEvent(e) {
      const s = this.s;
      s.seen[e.id] = (s.seen[e.id] || 0) + 1;
      s.lastSeen[e.id] = s.phase === 'survival' ? s.sDay : s.day;
      s.today[e.id] = 1;
      const text = typeof e.text === 'function' ? e.text(s, this) : e.text;
      const opts = e.options.map(o => {
        const r = o.req ? o.req(s, this) : null;
        const desc = typeof o.desc === 'function' ? o.desc(s, this) : o.desc;
        return { label: o.label, desc, disabled: !!r, reason: r };
      });
      this.log(`[${e.title}]`, 'event');
      this.io.sfx('event');
      if (opts.every(o => o.disabled)) opts.push({ label: 'Nothing you can do right now; walk away', desc: '' });   // 保底：一个能选的都没有会卡死
      let i = await this.choose(e.title, text, opts, e.icon, e.id);
      if (!(i >= 0 && i < opts.length) || opts[i].disabled) i = opts.findIndex(o => !o.disabled);
      if (e.options[i]) await e.options[i].run(s, this);
      this.refresh();
    }

    // ================= 系统任务 =================
    genTasks() {
      const s = this.s;
      let ids = FIXED_TASKS[s.day] ? FIXED_TASKS[s.day].slice() : null;
      if (!ids) {
        const pool = shuffle(TASKS.filter(t => !t.cond || t.cond(s)).map(t => t.id));
        ids = pool.slice(0, s.day >= 4 ? 3 : 2 + (Math.random() < 0.5 ? 1 : 0));
      }
      s.tasks = ids.map(id => { const T = TASK[id]; const tg = T.target(s.day); return { id, target: tg, text: T.text(tg), reward: T.reward(s.day), done: false }; });
    }
    announceTasks() {
      const s = this.s;
      return this.sys('Today\'s System quests:\n\n' + s.tasks.map(t => `◆ ${t.text} (${t.reward} ${(t.reward) == 1 ? 'point' : 'points'})`).join('\n'));
    }
    async checkTasks() {
      const s = this.s;
      for (const t of s.tasks) {
        if (t.done) continue;
        let ok = false;
        try { ok = TASK[t.id].check(s, s.ds, t.target); } catch (e) { ok = false; }
        if (ok) {
          t.done = true; s.stats.tasksDone++;
          this.points(t.reward);
          this.log(`✔ Quest complete: ${t.text} (points +${t.reward})`, 'sys');
          await this.sys(`Quest complete: ${t.text}\n\nReward: ${t.reward} ${(t.reward) == 1 ? 'point' : 'points'}`);
        }
      }
    }
    genSTask() {
      const s = this.s;
      const T = this.pick(STASKS.filter(t => t.id !== (s.lastSTask || '') && (!t.need || t.need(s, this))));
      const base = T.start(s, this);
      s.sTask = { id: T.id, base, deadline: s.sDay + 2, text: T.textf ? T.textf(base) : T.text, reward: T.reward };
      s.lastSTask = T.id;
      if (T.id === 'nights') s.streak = 0;
      this.log(`📜 System quest: ${s.sTask.text} (within 3 days, ${T.reward} ${(T.reward) == 1 ? 'point' : 'points'})`, 'sys');
    }
    async checkSTask() {
      const s = this.s; const t = s.sTask; if (!t) return;
      if (STASK[t.id].check(s, t.base, this)) {
        s.sTask = null; s.stats.tasksDone++; this.points(t.reward);
        await this.sys(`Quest complete: ${t.text}\n\nReward: ${t.reward} ${(t.reward) == 1 ? 'point' : 'points'}`);
      } else if (s.sDay >= t.deadline) {
        this.log(`✗ Quest failed: ${t.text}`, 'dim'); s.sTask = null;
      }
    }

    // ================= 系统商城 =================
    shopPrice(item) { return Math.round(item.price * (1 - this.mod('shopDisc')) * (this.isDeal && this.isDeal(item.id) ? 0.7 : 1)); }
    shopState(item) {
      const s = this.s; const n = s.shopBought[item.id] || 0;
      if (n >= item.limit) return 'Redeemed';
      if (item.prepOnly && s.phase !== 'prep') return 'Prep phase only';
      if (item.survOnly && s.phase !== 'survival') return 'Only after the outbreak';
      if (s.phase !== 'prep' && s.phase !== 'survival') return 'Can\'t redeem right now';
      if (item.need && !s.perks[item.need]) { const it = SHOP.find(x => x.id === item.need); return `Redeem "${it ? it.name : item.need}" first`; }
      if (item.id === 'timecard' && s.today.timecard) return 'Already used today';
      if (item.daily && (s.today['shop_' + item.id] || 0) >= item.daily) return 'Already redeemed today';
      if (item.id === 'stealth' && s.today.stealth) return 'Already used today';
      if (item.id === 'repair' && !Math.min(s.shelter.wear, this.structTotal())) return 'No damage';
      if (item.id === 'gift' && this.free() < 5) return 'Not enough warehouse space';
      if (item.id === 'box' && this.free() < 3) return 'Not enough warehouse space';
      if (s.points < this.shopPrice(item)) return 'Not enough points';
      return null;
    }
    async buyShop(id) {
      const item = SHOP.find(i => i.id === id);
      if (!item || this.busy) return;
      const why = this.shopState(item);
      if (why) { this.io.toast(why); return; }
      this.busy = true;
      try {
        this.s.points -= this.shopPrice(item);
        this.s.shopBought[id] = (this.s.shopBought[id] || 0) + 1; this.s.today['shop_' + id] = (this.s.today['shop_' + id] || 0) + 1;
        this.log(`✨ Redeemed [${item.name}] (-${this.shopPrice(item)} ${(this.shopPrice(item)) == 1 ? 'point' : 'points'})`, 'sys');
        await this.grantPerk(id);
      } finally { this.busy = false; this.refresh(); this.save(); }
    }
    async grantPerk(id) {
      const s = this.s;
      switch (id) {
        case 'gift': this.add('can', 2); this.add('water', 2); this.add('firstaid', 1); break;
        case 'credit': this.raise(40000, 'System credit line'); break;
        case 'body': s.staminaMax += 25; s.hpMax += 20; s.hp += 20; this.stam(25); break;
        case 'timecard': s.today.timecard = 1; s.slotMax += 3; break;
        case 'lottery': this.log('You bought a lottery ticket with the numbers the System gave you.'); if (s.phase !== 'prep' || s.day >= CONFIG.prepDays) this.raise(100000, 'Lottery win'); else s.pending.push({ day: s.day + 1, amount: 100000, why: 'Lottery win' }); break;
        case 'truth': await this.fragment('System Shop'); return;
        case 'ration': this.addFood(10); break;
        case 'aqua': this.addWater(10); break;
        case 'ammopack': s.opened.ammo = (s.opened.ammo || 0) + 20; s.opened.bolts = (s.opened.bolts || 0) + 12; break;
        case 'box': await this.openBox(); return;
        case 'repair': s.shelter.wear = 0; this.log('🔧 A flash of blue light, and every crack in the doors and windows closes up.', 'sys'); break;
        case 'stealth': s.today.stealth = 1; s.tonight = Math.round(s.tonight * 0.7); this.log('🧴 You sprinkle the potion around the doors and windows. The human smell in the air fades.', 'sys'); break;
        case 'appraise': s.appraiseCards = (s.appraiseCards || 0) + 1; this.log('🔍 The appraisal card is in your bag: tap someone under "Team" to see through them.', 'sys'); break;
        case 'space2': s.perks.space2 = (+s.perks.space2 || 0) + 1; break;
        case 'mind': s.perks.mind = true; s.team.forEach(m => { m.knownAs = m.nature; }); break;
        default: s.perks[id] = true;
      }
      const it = SHOP.find(i => i.id === id);
      this.io.sfx('ding');
      await this.io.system(`Redeemed: [${it.name}]\n\n${it.desc}`);
    }
    async fragment(why) {
      const s = this.s; s.fragments++;
      this.log(`🧩 Got an [Access Shard] (${s.fragments}/3)`, 'sys');
      this.io.sfx('glitch');
      await this.io.system(`Got [Access Shard] ×1 (${s.fragments}/3)\n\nSource: ${why}\n${s.fragments >= 3 ? `...Access complete. On day ${CONFIG.surviveDays}, you'll know everything.` : 'Collect 3 shards and you might learn the truth about the System.'}`);
    }

    // ================= 准备期：行动实现 =================
    async doWork() {
      const s = this.s; const w = this.workInfo(); s.ds.worked = true;
      this.log(this.pick(w.lines));
      let pay = w.pay + (w.type === 'employee' ? this.mod('salary') : 0);
      if (w.tips) pay += this.rint(0, w.tips);
      this.raise(pay, `${w.act} (${{ employee: 'Salary', self: 'Progress payment', freelance: 'Income', idle: 'Pocket money' }[w.type] || 'Income'})`);
      if (w.deal && !s.flags.dealDone && this.chance(w.deal[0])) { s.flags.dealDone = true; this.raise(w.deal[1], 'Sales commission'); this.log('The client signs on the spot. Watching the commission come in, you think: this is probably the last apartment you\'ll ever sell.', 'good'); }
      if (w.points) this.points(w.points, 'Writing inspiration');
      if (w.bonus && this.chance(0.35) && this.free() >= ITEMS[w.bonus].space) { this.receive(w.bonus, 1); this.log(`Brought back ${ITEMS[w.bonus].icon}${ITEMS[w.bonus].name} ×1.`, 'dim'); }
    }
    // 包工头：讨工程款
    async doCollect() {
      const s = this.s; const amt = this.finance().receivable || 0; if (!amt) return false;
      const i = await this.choose('Collect payment', `In the client's office, the project manager holds his teacup: "Money's a bit tight lately, just wait a little, just wait."\n\nFinal payment of ${fmt(amt)}, already six months late.`, [
        { label: 'Wear him down', desc: '60% chance to get it all back, otherwise only half' },
        { label: 'Bring twenty workers to block his door', desc: 'You\'ll definitely get it, but the workers take ¥8,000 for their trouble' },
        { label: '"20% off, pay today"', desc: `Guaranteed ${fmt(Math.round(amt * 0.8))}` },
        { label: 'Forget it, come back another day', desc: 'Takes no time' },
      ], '🧾', '_office');
      if (i === 3 || i < 0) return false;
      if (i === 0) { if (this.chance(0.6)) { this.raise(amt, 'Final project payment'); this.log('You sit in his office all afternoon until the ashtray is full. He finally gives in.', 'good'); } else { this.raise(Math.round(amt / 2), 'Final project payment (half)'); this.log('"Half now, the rest next month." You know there is no next month.', 'dim'); } }
      else if (i === 1) { this.raise(amt - 8000, 'Final project payment (minus the workers\' cut)'); s.flags.paidWorkers = true; this.log('Twenty workers in hard hats line up at the door; finance transfers the money in five minutes. The workers say "stick with the boss and you eat well".', 'good'); }
      else { this.raise(Math.round(amt * 0.8), 'Final project payment (20% off)'); this.log('He grins like he got a bargain. You grin too — in five days his money is paper.', 'event'); }
    }
    async doSellCar() {
      const s = this.s; const v = s.carValue || 40000; const nm = s.carName || 'Car';
      const wasPickup = this.finance().car && this.finance().car.pickup;
      s.hasCar = false; s.carValue = 0;
      if (wasPickup) s.pickup = !!(s.npcs.ajie.believed || this.hasOrigin('pickup') || s.ownPickup);
      this.raise(v, `Sell ${nm}`);
      this.log(nm === 'Supercar' ? 'The dealer walks around your supercar five times and offers half price. When you sign, his hand is shakier than yours.' : 'The used car dealer circles your car three times and lowballs you brutally. You sign without blinking.');
    }
    async doResign() {
      const s = this.s;
      const i = await this.choose('Resign', 'Your resignation letter is written. How do you want to hand it in?', [
        { label: 'Resign gracefully', desc: `Get your final pay ${fmt(this.workInfo().pay * 10)}` },
        { label: `Slap the letter on your ${this.workInfo().boss.replace(/\s*[「"].*[」"]/, '')}'s face`, desc: `Only get ${fmt(this.workInfo().pay * 4)}, but it feels great (points +15)` },
        { label: 'Think it over', desc: 'Takes no time' },
      ], '📝', '_office');
      if (i === 2) return false;
      s.job = 'quit';
      if (i === 0) { this.log('HR handles the paperwork and politely says "best of luck in the future".'); this.raise(this.workInfo().pay * 10, 'Final pay'); }
      else {
        s.flags.bossTold = true;
        this.log(`"SLAP!" The resignation letter lands on your ${this.workInfo().boss.replace(/\s*[「"].*[」"]/, '')}'s shiny, greasy face.`, 'event');
        this.log('The whole office falls silent. With everyone watching, you walk out with your head held high.', 'good');
        this.raise(this.workInfo().pay * 4, 'Final pay (mostly docked)'); this.points(15, 'The peak of life');
      }
    }
    async doStore(id) {
      const s = this.s; const st = STORES[id];
      const carry = st.online ? Math.max(0, this.free() - this.orderSpace()) : this.carry();
      const items = st.items.map(k => {
        let max = 99;
        if (st.limits && st.limits[k] && !(k === 'antibiotic' && s.flags.rx)) max = st.limits[k];
        if (s.limits[id]) max = Math.min(max, s.limits[id]);
        return { id: k, price: this.price(k, id), max };
      });
      const eta = s.day + 2;
      const cart = await this.io.shop({ storeId: id, store: st, items, carry, free: this.free(), reserved: this.orderSpace(), money: s.money, online: !!st.online, eta, day: s.day });
      if (!cart) return false;
      let total = 0, space = 0, stored = 0; const lines = [];
      for (const k in cart) {
        const q = cart[k]; if (!q) continue;
        const it = items.find(x => x.id === k); if (!it) continue;
        total += it.price * q; space += ITEMS[k].space * q; if (!ITEMS[k].fresh) stored += ITEMS[k].space * q;   // 新鲜食物放冰箱，不占仓库
        lines.push(`${ITEMS[k].icon}${ITEMS[k].name}×${q}`);
      }
      if (!lines.length) return false;
      if (total > s.money || space > carry || stored > this.free()) { this.io.toast('Over budget or too much to carry'); return false; }
      this.money(-total);
      if (st.online) {
        const o = { day: eta, items: Object.assign({}, cart), safe: false, risk: s.day >= 3 ? 0.35 : 0.1 };
        s.orders.push(o); s.ds.online++;
        this.log(`📦 Order placed: ${lines.join(', ')}, total ${fmt(total)}. Expected on day ${eta} ${eta > 5 ? '...but by then the end of the world will have come.' : '.'}`, eta > 5 ? 'bad' : '');
        return;
      }
      for (const k in cart) { if (cart[k]) this.receive(k, cart[k]); }
      if (id === 'wholesale') s.ds.wholesale++;
      this.log(`${st.icon} at ${st.name} bought: ${lines.join(', ')}, spent ${fmt(total)}.`);
      this.io.sfx('coin');
    }
    // 还没送到的网购订单要占的格子
    orderSpace() { let n = 0; (this.s.orders || []).forEach(o => { for (const k in o.items) n += (o.items[k] || 0) * ITEMS[k].space; }); return n; }
    receive(k, q) {
      const s = this.s; const it = ITEMS[k];
      if (it.fresh && this.addFresh) { this.addFresh(q * it.fresh); s.ds.food += q * it.fresh; return q; }
      const got = this.add(k, q);
      s.stats.hoard += got * it.space;
      if (it.food) s.ds.food += got * it.food;
      if (it.water) s.ds.water += got * it.water;
      if (it.cat === 'med') s.ds.meds += got;
      if (it.cat === 'weapon') s.ds.weapons += got;
      return got;
    }
    async doUpgrade(k) {
      const s = this.s; const U = UPGRADES[k];
      s.shelter.upgrades[k] = true;
      if (U.def) s.ds.def += U.def;
      if (U.gear) s.ds.def += U.gear;
      if (U.water) { this.addWater(U.water); s.ds.water += U.water; }
      this.log(`${U.icon} ${U.name} done. ${U.desc}. ${s.npcs.zhou.believed ? ' (Uncle Zhou helped a lot and saved you time)' : ''}`, 'good');
    }
    async doFortify(mat, n) {
      // (见 data.js：木板/钢板)
      const s = this.s; this.take(mat, n);
      s.shelter.mats = s.shelter.mats || {}; s.shelter.mats[mat] = (s.shelter.mats[mat] || 0) + n;
      const v = Math.min(Math.round(ITEMS[mat].mat * n * (1 + this.mod('fortMult')) * (SHELTERS[s.shelter.id].fortMult || 1)), CONFIG.fortCap - s.shelter.fort);
      s.shelter.fort += v; s.ds.def += v;
      this.log(mat === 'board' ? `An afternoon of banging and every window is boarded up. Defense +${v}.` : `Welding sparks fly everywhere; the steel plates seal the windows tight. Defense +${v}.`, 'good');
    }
    async doMove(id) {
      const s = this.s; const S = SHELTERS[id];
      const veh = s.truck || s.pickup || s.hasCar;
      // 新住处放不下：先说清楚，让玩家选丢掉多出来的东西，还是不搬
      const old = s.shelter; s.shelter = { id, upgrades: {}, fort: 0, wear: 0, bonusCap: 0 };
      const over = this.used() - this.cap(); s.shelter = old;
      if (over > 0) {
        const i = await this.choose(`Move to ${S.name}`, `The new place only has ${S.cap} storage slots; your things are ${over} ${(over) == 1 ? 'slot' : 'slots'} over and won't fit.\n\nYou can throw away the least valuable things first, or not move for now.`, [{ label: `Throw away the extra ${over} ${(over) == 1 ? 'slot' : 'slots'} and move`, desc: 'Cheapest per slot goes first' }, { label: 'Don\'t move for now', desc: 'Costs no money and no time' }], S.icon);
        if (i !== 0) return false;
        s.shelter = { id, upgrades: {}, fort: 0, wear: 0, bonusCap: 0 };
        const L = Object.keys(s.inv).filter(k => ITEMS[k]).sort((a, b) => ITEMS[a].price / ITEMS[a].space - ITEMS[b].price / ITEMS[b].space); const lost = [];
        for (const k of L) { let n = 0; while (this.used() > this.cap() && s.inv[k]) { this.take(k, 1); n++; } if (n) lost.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); if (this.used() <= this.cap()) break; }
        if (lost.length) this.log(`🗑️ Couldn't take it all; left behind: ${lost.join(', ')}.`, 'bad');
      }
      s.shelter = { id, upgrades: {}, fort: 0, wear: 0, bonusCap: 0 };
      const MOVE_TEXT = {
        villa: 'You find a detached house with a yard on the edge of town. The landlord can\'t stop grinning when you pay a full year up front.',
        bunker: 'You find an unused civil-defense shelter and pay a crew to renovate it overnight. The thick concrete walls give you a strange sense of safety.',
        farmhouse: 'You drive back to your hometown 80 km away. The gate of the old family house creaks open; the well water is as cold as ever.',
        factory: 'The gatekeeper of the bankrupt machine factory takes a year\'s rent and shoves a big ring of keys at you: "Use whatever you like. Nobody wants it anyway."',
        boat: 'You buy a used steel fishing boat from a fisherman and have it taken out to anchor mid-river. Water on every side — for the first time, you sleep soundly.',
        tower: 'A 32-story penthouse duplex worth ¥8 million — you can\'t afford to buy it, but you can afford to rent it. The owner is rushing abroad and keeps cutting the year\'s rent; you settle at ¥480,000. You have workers seal off every stairwell above the 30th floor.',
      };
      this.log(MOVE_TEXT[id] || `You moved into ${S.name}.`);
      if (!veh) { this.money(-2000); this.log('No car, so you had to hire movers (¥2,000); it took 2 extra hours.'); }
      this.log(`${S.icon} New base: ${S.name} (base defense ${S.def}, warehouse ${S.cap} ${(S.cap) == 1 ? 'slot' : 'slots'})`, 'good');
      return { slots: S.slots + (veh ? 0 : 2) };
    }
    npcUseful(k) { const n = this.s.npcs[k]; const N = NPCS[k]; if (n.joined) return false; if (this.s.flags.noFamily && (k === 'mom' || k === 'dad')) return false; return !n.believed || (!!N.borrow && !n.borrowed); }
    persuadeChance(k, bonus) {
      const s = this.s; const N = NPCS[k]; const n = s.npcs[k];
      let c = n.trust + (s.day - 1) * 5 + n.told * 5 + (s.perks.talk ? 25 : 0) + this.mod('persuade') + (s.stats.hoard >= 20 ? 5 : 0) + (bonus || 0);
      if (s.flags.rumor && (k === 'mom' || k === 'dad')) c -= 10;
      if (N.mocker) c = Math.min(c, k === 'uncle' ? 12 : 20);
      return clamp(Math.round(c), 5, 95);
    }
    tryPersuade(k, bonus) {
      const s = this.s; const n = s.npcs[k]; const N = NPCS[k];
      const c = this.persuadeChance(k, bonus);
      n.told++;
      if (rint(1, 100) <= c) {
        n.believed = true; s.ds.persuaded++;
        NPC_LINES[k].ok.forEach(l => this.log(l, 'good'));
        if (N.member) this.log(`${N.icon} ${N.name} will come to your safehouse before the end.`, 'sys');
        if (k === 'ajie') s.pickup = true;
        if (k === 'linxiao') { s.flags.rx = true; this.log('With Lin Xiao\'s help, there\'s no limit on how many antibiotics you can buy.', 'dim'); }
        if (k === 'mom') { s.npcs.dad.trust += 25; }
        this.io.sfx('ding');
        return true;
      }
      NPC_LINES[k].no.forEach(l => this.log(l, 'bad'));
      if (N.mocker) n.mocked = true;
      if (k === 'uncle') s.flags.rumor = true;
      return false;
    }
    async doContact(k) {
      const s = this.s; const N = NPCS[k]; const n = s.npcs[k];
      const c = this.persuadeChance(k);
      const opts = []; const keys = [];
      const push = (key, o) => { keys.push(key); opts.push(o); };
      if (!n.believed) push('truth', { label: 'Tell them the truth', desc: `Success rate about ${c}%. ${N.member && !N.mocker ? 'If it works, they\'ll join your team' : ''}` });
      if (!n.believed && !n.hinted && !N.mocker) push('hint', { label: 'Drop a hint: get them to stock up', desc: k === 'mom' || k === 'dad' ? 'Family will make some preparations of their own; you might be reunited after the end' : 'They\'ll make some preparations of their own and might come to you after the end' });
      const bm = this.finance().borrow;
      if (N.borrow && !n.borrowed) push('borrow', { label: 'Ask to borrow money', desc: `about ${fmt(Math.round((n.believed && N.borrowBelieved ? N.borrowBelieved : N.borrow) * bm))}${N.mocker ? ', but they\'ll laugh at you' : ''}` });
      push('chat', { label: 'Just chat', desc: 'Stamina +5' });
      push('cancel', { label: 'Never mind', desc: 'Takes no time' });
      const B = D.BIOS && D.BIOS[k];
      const text = `${N.rel} · ${N.desc}${B ? `\n${B.tag}: ${B.pages[0]}` : ''}\n\n${n.believed ? '✅ They already believe you.' : n.told ? `You've already told them ${n.told} ${(n.told) == 1 ? 'time' : 'times'}.` : ''}`;
      const i = await this.choose(`${N.name}`, text, opts, N.icon);
      const key = keys[i];
      if (key === 'cancel' || key == null) return false;
      s.ds.contacts++;
      const slots = N.slots + (k === 'zhou' && s.shelter.id !== 'apartment' ? 1 : 0);
      if (key === 'truth') { this.log(`You meet ${N.name} and, gathering your courage, tell them everything: the System, the countdown, the end of the world in five days.`); this.tryPersuade(k, 0); }
      else if (key === 'hint') { n.hinted = true; this.log(HINT_LINES[k] || 'You drop a few vague warnings.'); }
      else if (key === 'borrow') {
        const amt = Math.round((n.believed && N.borrowBelieved ? N.borrowBelieved : N.borrow) * this.finance().borrow);
        n.borrowed = true;
        if (k === 'uncle') { n.mocked = true; this.log('Second Uncle grudgingly transfers ¥5,000, then posts in the family group: "Young people these days, no savings at all."', 'bad'); }
        else if (k === 'mom') this.log(n.believed ? 'Mom withdraws everything from her savings book: "Take it, take all of it, buy whatever you need."' : 'Mom transfers ¥20,000 without a word: "Did something happen? Don\'t hide it from Mom."');
        else this.log('A-Jie sends ¥10,000 straight away: "Between brothers, who\'s talking about loans?"');
        this.raise(amt, `${N.name}'s loan`);
      } else { this.stam(5); this.log(`You chat with ${N.name} for a while. One last ordinary day — that's nice too.`); }
      return { slots };
    }
    async doTrain(sk) {
      const s = this.s; s.skills[sk]++; s.ds.trained++;
      if (sk === 'fitness') { s.staminaMax += 10; s.hpMax += 10; s.hp += 10; this.log('Sore all over, but you can feel your body getting stronger. Max stamina +10, max health +10.', 'good'); }
      if (sk === 'firstaid') this.log('You learn to stop bleeding, bandage wounds and do CPR. First aid +1.', 'good');
      if (sk === 'combat') this.log('The coach throws you a hundred times; the hundred and first time, you throw him. Fighting +1.', 'good');
      if (sk === 'driving') this.log('You spend the afternoon practicing drifts and reversing on a muddy road out of town. Driving +1.', 'good');
    }

    // ================= 准备期：日夜 =================
    async endPrepDay() {
      const s = this.s; if (s.phase !== 'prep') return;
      this.log('It\'s late.', 'dim');
      s.tasks.forEach(t => { if (!t.done) this.log(`✗ Quest not completed: ${t.text}`, 'dim'); });
      if (this.chance(CONFIG.nightEventChance)) { const e = this.pickEvent('night'); if (e) await this.runEvent(e); }
      s.day++; s.slot = 0; s.slotMax = CONFIG.slotsPerDay + this.mod('slots'); s.limits = {}; s.discount = {}; s.ds = newDs(); s.today = {};
      s.stamina = Math.max(20, s.staminaMax - (s.flags.tired || 0)); s.flags.tired = 0;
      if (s.day > CONFIG.prepDays) { await this.outbreak(); return; }
      await this.startPrepDay();
    }
    rollWeather() {
      const s = this.s;
      const w = this.pick(['Sunny', 'Sunny', 'Cloudy', 'Overcast', 'Light rain', 'Fog']);
      s.today.weather = w;
      if (w === 'Light rain') s.today.rain = 1;
    }
    async startPrepDay() {
      const s = this.s;
      this.rollWeather();
      this.log(`—— Day ${s.day} ——`, 'title');
      s.pending = s.pending.filter(p => { if (p.day <= s.day) { this.raise(p.amount, p.why); return false; } return true; });
      s.orders = s.orders.filter(o => {
        if (o.day > s.day) return true;
        if (!o.safe && !o.delayed && this.chance(o.risk)) { o.delayed = true; o.day++; this.log('📦 Delivery notice: your order is delayed by a day.', 'bad'); return true; }
        const got = []; for (const k in o.items) { if (o.items[k]) { const n = this.receive(k, o.items[k]); if (n) got.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); } }
        this.log(`📦 Delivery arrived: ${got.join(', ') || ' (no room for it, so someone walked off with it)'}`, 'good');
        return false;
      });
      (D.DAY_STORIES[s.day] || []).forEach(l => this.log(l));
      if (s.day === 5) { s.limits.market = 4; this.log('The supermarket limits every item to 4 today.', 'bad'); }
      this.genTasks();
      this.refresh();
      await this.announceTasks();
    }
    async outbreak() {
      const s = this.s;
      s.phase = 'outbreak';
      const arriving = Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker && !(s.flags.noFamily && (k === 'mom' || k === 'dad')));
      if (arriving.length) this.log(`On the eve of the end, ${arriving.map(k => NPCS[k].name).join(', ')} arrives at your safehouse with their luggage.`, 'event');
      s.orders.forEach(() => this.log('📦 One online order will never arrive.', 'dim'));
      s.orders = [];
      this.save();
      this.io.sfx('outbreak');
      await this.io.cinematic(D.OUTBREAK);
      s.phase = 'survival'; s.sDay = 1; s.stamina = s.staminaMax;
      if (this.scheduleDisasters) this.scheduleDisasters();
      this.log('—— THE END BEGINS ——', 'title');
      arriving.forEach(k => {
        this.recruitNpc(k, { noCount: true });
        const b = NPCS[k].bring || {};
        Object.keys(b).forEach(i => this.add(i, b[i]));
      });
      Object.keys(s.npcs).forEach(k => { if (NPCS[k].mocker && s.npcs[k].believed) s.npcs[k].survivedAlone = true; });
      if (s.flags.cat) this.morale(5);
      if (s.flags.goodMemory) this.morale(10);
      if (s.flags.drawing) this.morale(5);
      this.refresh();
      await this.sys(`Survival phase begins.\n\n◆ Every night, each person uses food and water, and the base uses power\n◆ Each day you have ${CONFIG.survivalAP} action points: scavenge, fortify, heal, rest...\n◆ Night attacks: you hold if defense ≥ zombie strength\n◆ A horde every 7 days; several disasters over the course of the apocalypse\n◆ You never really know people: not everyone on your team is a good person\n◆ Kill brutes and mutants to dig out cores; absorb them to awaken abilities\n\nThe apocalypse has four acts: Collapse (days 1-25), Order (26-50), Winter (51-75), Evolution (76-100).\nThe first evacuation is on day 30; the last one is on day 100.\nSurvive 100 days — or find an ending of your own.`);
      await this.startSurvivalDay();
    }

    // 队里、预备队、被扣的人质、囚室里的人
    allPeople() { const s = this.s; return (s.team || []).concat(s.reserve || [], (s.hostages || []).map(h => h.m).filter(Boolean), s.prisoners || []); }
    // 没有名字的人（「偷东西的人」「黑虎帮的人」）和重名的人，进队时换一个没人用的名字
    freshName(name, anon) {
      const here = this.allPeople().map(m => m.name);
      if (!anon && here.indexOf(name) < 0) return name;
      const L = ['A-Cheng', 'Old Han', 'Wu', 'A-Nan', 'Old Wei', 'Tang Jr.', 'A-Kun', 'Old Geng', 'Yan', 'A-Kuan', 'Old Xing', 'Dong'].filter(n => here.indexOf(n) < 0);
      return L.length ? this.pick(L) : name;
    }
    recruit(t, opts) {
      const s = this.s; opts = opts || {};
      if (!opts.npc) { const nm = this.freshName(t.name, t.anon); if (nm !== t.name) t = Object.assign({}, t, { name: nm }); }
      const m = { uid: s.uid++, name: t.name, icon: t.icon, hp: t.hp, hpMax: t.hp, combat: t.combat || 0, skill: t.skill || null, npc: opts.npc || null, infected: 0, desc: t.desc || '' };
      if (this.initMember) this.initMember(m, Object.assign({}, t, { key: t.key || t.id || opts.npc }));
      s.team.push(m);
      if (!opts.noCount) s.stats.rescued++;
      const N = m.knownAs && D.NATURES ? D.NATURES[m.knownAs] : null;
      this.log(`${m.icon} ${m.name} joined the team! ${m.skill ? ` (${D.SKILLS[m.skill]})` : ''}${N ? ` Nature: ${N.icon}${N.name}` : ''}`, 'good');
      return m;
    }
    recruitNpc(k, opts) {
      const n = this.s.npcs[k]; if (n.joined) return null;
      n.joined = true; const N = NPCS[k];
      return this.recruit(Object.assign({ name: N.name, icon: N.icon }, N.member), Object.assign({ npc: k }, opts || {}));
    }
    memberLeaves() {
      const s = this.s;
      const cand = s.team.filter(m => m.npc !== 'mom' && m.npc !== 'dad').sort((a, b) => (a.loyal || 50) - (b.loyal || 50));
      if (!cand.length) return;
      const m = cand[0].loyal != null && cand[0].loyal < 60 ? cand[0] : this.pick(cand);
      s.team = s.team.filter(x => x !== m);
      const f = this.useFood(this.rint(2, 5));
      this.log(`${m.icon} ${m.name} slipped away in the night, taking ${f} ${(f) == 1 ? 'portion' : 'portions'} of food.`, 'bad');
    }

    // ================= 生存期 =================
    nightStrength(n) {
      let v = 20 + n * 5;
      v *= 0.85 + Math.random() * 0.3;
      if (n % 7 === 0) v *= 1.85;
      return Math.round(v * (this.s.evolve || 1));
    }
    async startSurvivalDay() {
      if (this._fold) this._fold = 'morning';
      const s = this.s;
      s.ap = CONFIG.survivalAP + (this.abilityLv && this.abilityLv('spd') >= 3 ? 1 : 0); s.guard = 0; s.today = {}; s.flags.coldTonight = false; s.flags.insideJob = false;
      this.log(`—— Day ${s.sDay} ——`, 'title');
      if (this.scheduleDisasters) this.scheduleDisasters();
      const dis = this.disaster ? this.disaster() : null;
      const DX = dis ? D.DISASTERS[dis] : null;
      s.tonight = Math.round(this.nightStrength(s.sDay) * (SHELTERS[s.shelter.id].zMult || 1) * (DX ? DX.mult : 1) * (this.abilityLv && this.abilityLv('mind') >= 3 ? 0.9 : 1));
      if (s.sDay > 1) this.decaySites();
      this.rollWeather();
      if (dis === 'acid') { s.today.rain = 1; s.today.weather = 'Acid rain'; }
      else if (dis === 'cold') { s.today.rain = 0; s.today.weather = 'Deep freeze'; }
      else if (dis === 'heat') { s.today.rain = 0; s.today.weather = 'Heatwave'; }
      if (this.disasterMorning) await this.disasterMorning();
      if (s.today.rain && dis !== 'acid') { this.addWater(2); this.log('🌧️ A light rain; everyone puts buckets outside and catches 2 portions of water.', 'dim'); }
      if (s.today.weather === 'Fog') { s.tonight = Math.round(s.tonight * 1.1); this.log('🌫️ Thick fog. You can\'t see outside; tonight will be more dangerous.', 'dim'); }
      if (s.sDay === 1) this.log('The power grid is down. The city goes quiet overnight; only the howling is left.', 'dim');
      if (s.sDay === 3) this.log('The tap water has stopped. From today on, every drop counts.', 'bad');
      // 被动产出（极寒减半；酸雨时接不到能喝的雨水）
      const half = n => (dis === 'cold' ? Math.floor(n / 2) : n);
      const pur = half(Math.round((this.effN ? this.effN('purifier', 2) : Math.min(2, this.count('purifier'))) * 2));
      if (pur) { this.addWater(pur); this.log(`⚗️ The purifier made ${pur} ${(pur) == 1 ? 'portion' : 'portions'} of water. ${dis === 'cold' ? ' (half the pipes froze)' : ''}`, 'dim'); }
      if (s.perks.signin) { this.addFood(2); this.addWater(2); this.log('[sys]📅 Supply check-in card: food +2, water +2.'); }
      if (s.perks.spring) { this.addWater(3); this.healAll(3); this.log('[sys]⛲ Spirit spring: water +3, team health +3.'); }
      const SH = SHELTERS[s.shelter.id];
      if (SH.water) {
        const w = s.shelter.id === 'tower' && dis === 'acid' ? 0 : half(SH.water);
        if (w) { this.addWater(w); this.log(s.shelter.id === 'farmhouse' ? `🪣 Drew ${w} ${(w) == 1 ? 'portion' : 'portions'} of water from the well.` : s.shelter.id === 'boat' ? `🌊 Boiled river water and got ${w} ${(w) == 1 ? 'portion' : 'portions'} of water.` : `🌧️ The rooftop caught ${w} ${(w) == 1 ? 'portion' : 'portions'} of rainwater.`, 'dim'); }
      }
      if (SH.food) { if (this.addFresh) this.addFresh(SH.food); else this.addFood(SH.food); this.log(`🎣 The net off the stern brought up ${SH.food} ${(SH.food) == 1 ? 'portion' : 'portions'} of fish.`, 'dim'); }
      const rc = dis === 'acid' ? 0 : half(Math.round(this.effN ? this.effN('raincollector', 2) : Math.min(2, this.count('raincollector'))));
      if (rc) { this.addWater(rc); this.log(`🛢️ The rain barrels collected ${rc} ${(rc) == 1 ? 'portion' : 'portions'} of water from the well.`, 'dim'); }
      const hens = Math.min(6, this.count('chicken'));
      if (hens >= 2 && SHELTERS[s.shelter.id].yard) { const eg = Math.floor(hens / 2); if (this.addFresh) this.addFresh(eg); else this.addFood(eg); this.log(`🐔 The hens laid ${eg} ${(eg) == 1 ? 'portion' : 'portions'} of eggs.`, 'dim'); }
      else if (hens && !SHELTERS[s.shelter.id].yard && !s.flags.henWarn) { s.flags.henWarn = true; this.log('🐔 No yard: the hens flap around the flat and don\'t lay a single egg.', 'dim'); }
      if (this.count('drone') && !s.perks.radar) this.log(`🛸 Drone recon: tonight's horde is about ${Math.round(s.tonight / 10) * 10}.`, 'dim');
      if (s.farm > 0 && s.sDay >= s.farmDay + 5) {
        let f = s.farm * (3 + (s.flags.goodSeeds ? 1 : 0)) + this.skillCount('farmer') * 2;
        if (dis === 'acid') f = Math.floor(f / 2);
        if (this.farmMult) f = Math.floor(f * this.farmMult());
        if (this.addFresh) this.addFresh(f); else this.addFood(f); this.log(`🥬 The vegetable plot yielded ${f} ${(f) == 1 ? 'portion' : 'portions'} of vegetables. ${dis === 'acid' ? ' (the acid rain ruined half)' : ''}`, 'good');
      } else if (s.farm > 0) this.log(`🌱 The seedlings are growing; harvest in ${s.farmDay + 5 - s.sDay} ${(s.farmDay + 5 - s.sDay) == 1 ? 'day' : 'days'}.`, 'dim');
      if (this.rollRadarDay) this.rollRadarDay();
      if (this.socialMorning) this.socialMorning();
      if (this.radarLevel && this.radarLevel() >= 2) {
        this.log(`[sys]📡 Radar: tonight's zombie strength is about ${s.tonight}.`);
        if (s.sDay % 7 === 0) await this.sys(`⚠ HORDE WARNING ⚠\n\nA huge horde will pass through tonight, strength about ${s.tonight}!\nCurrent defense: ${this.defense()}`);
      }
      if (this.coreTip) await this.coreTip();
      if (s.sDay === 15 && !s.flags.baseHint) {
        s.flags.baseHint = true;
        await this.sys('Hidden quest unlocked: [Build a survivor base]\n\nOn day 100, if you have:\n◆ 6+ teammates\n◆ Vegetable plot level 2+\n◆ 3+ base buildings ("Base building")\n◆ Defense ≥ 200\n\nyou can choose to stay and become a leader.\n\n(This apocalypse has 18 endings. Check the "Ending gallery" on the title screen for hints.)');
      }
      // 剧情 / 随机事件
      const sc = EV.find(e => e.phase === 'survival' && e.at === s.sDay && !s.seen[e.id] && (!e.cond || e.cond(s, this)));
      if (sc) await this.runEvent(sc);
      else if (this.chance(CONFIG.survivalEventChance)) { const e = this.pickEvent('survival'); if (e) await this.runEvent(e); }
      if (!s.sTask && s.sDay % 4 === 1) this.genSTask();
      this.refresh();
      await this.checkDeath();
    }

    rationOf() { return D.RATIONS[this.s.ration] || D.RATIONS.normal; }
    waterRuleOf() { return D.WATER_RULES[this.s.waterRule] || D.WATER_RULES.normal; }
    // 换伙食标准：敞开吃了好几天再降下来，大家心里有落差
    setRation(k) {
      const s = this.s; if (!D.RATIONS[k] || s.ration === k) return;
      if ((s.ration === 'feast') && (s.feastDays || 0) >= 3) { this.morale(-5); this.log('🍽️ After days of eating freely, tightening belts again stings (morale -5).', 'bad'); }
      s.ration = k; s.feastDays = 0;
      this.log(`🍽️ Meal standard changed to: ${D.RATIONS[k].icon}${D.RATIONS[k].name}.`, D.RATIONS[k].morale < 0 ? 'bad' : 'good');
      this.refresh(); this.save();
    }
    setWaterRule(k) {
      const s = this.s; if (!D.WATER_RULES[k]) return; s.waterRule = k;
      this.log(`💧 Water standard changed to: ${D.WATER_RULES[k].icon}${D.WATER_RULES[k].name}.`, k === 'save' ? 'bad' : 'good');
      this.refresh(); this.save();
    }
    consume() {
      const s = this.s; const home = s.team.filter(m => !m.away).length; const n = 1 + home;
      const dis = this.disaster ? this.disaster() : null;
      // 伙食标准（D.RATIONS）和用水标准（D.WATER_RULES）
      const R = this.rationOf(); const rf = R.rate; const WR = this.waterRuleOf();
      s.feastDays = s.ration === 'feast' ? (s.feastDays || 0) + 1 : 0;
      s.foodAcc = (s.foodAcc || 0) + (1 - this.mod('foodSave'));
      const self = Math.floor(s.foodAcc); s.foodAcc -= self;
      const nf = home + self;
      const want = Math.max(0, Math.round(nf * rf));
      const f0 = this.useFood(want, true);
      const short = want - f0;
      const wBase = dis === 'heat' && !(this.iceCool && this.iceCool()) ? n + Math.ceil(n / 2) : n;
      const wNeed = Math.max(1, Math.round(wBase * WR.rate));
      const w = this.useWater(wNeed);
      let fed = true;
      if (short > 0) {
        fed = false; const miss = Math.min(n, Math.ceil(short / rf));
        const dmg = Math.round(18 * miss / n) + 4;
        this.hurt('all', dmg, 'starve'); this.morale(-6 - miss * 2);
        this.log(`🍞 Not enough food! ${miss} ${(miss) == 1 ? 'person' : 'people'} short on rations; everyone goes hungry (health -${dmg}).`, 'bad');
      } else if (want < nf && R.morale < 0) {
        this.morale(R.morale);
        if (R.hurt) { this.hurt('all', R.hurt, 'starve'); this.log(`💀 Starvation rations: a few mouthfuls a day each, and everyone is wasting away (health -${R.hurt}).`, 'bad'); }
        else if (rf <= 0.5) this.log('🍞 Tight rations: everyone gets half a portion, and stomachs won\'t stop growling.', 'dim');
        if (R.sick && this.sick) s.team.forEach(m => { if (!m.away && Math.random() < R.sick) this.sick(m, 'flu'); });
      }
      else if (want > nf && R.morale > 0) { this.morale(R.morale); if (R.heal) this.healAll(R.heal); }
      if (w < wNeed) {
        fed = false; const miss = Math.min(n, wNeed - w);
        const dmg = Math.round(24 * miss / n) + 5;
        this.hurt('all', dmg, 'thirst'); this.morale(-8 - miss * 2);
        this.log(`💧 Not enough water! Cracked lips, throats on fire (health -${dmg}). ${dis === 'heat' ? 'In the heatwave, everyone needs half a portion more water.' : ''}`, 'bad');
      }
      if (w >= wNeed && WR.morale) this.morale(WR.morale);
      s._fed = fed;
      // 电力 & 取暖（极寒/寒潮：木炭 > 额外 1 份电 > 人手一个睡袋）
      const cold = !!s.flags.coldTonight;
      let heated = false;
      if (cold && ((s.woodAcc || 0) > 0 || this.count('firewood'))) {
        if (!((s.woodAcc || 0) > 0)) { this.take('firewood', 1); s.woodAcc = 2; }
        s.woodAcc--; heated = true; this.log('🔥 Burning charcoal for heat; the room is nice and warm.', 'dim');
      }
      const need = 1 + (SHELTERS[s.shelter.id].powerExtra || 0) + (cold && !heated ? 1 : 0);
      const ok = this.usePower(need);
      s.dark = !ok;
      if (!ok && this.count('lantern')) {
        s.dark = false; s.lanternAcc = (s.lanternAcc || 0) + 1;
        if (s.lanternAcc >= 5) { s.lanternAcc = 0; this.take('lantern', 1); }
        this.log('🏮 No power, but the camping lantern is on; there\'s still a little light.', 'dim');
      } else if (!ok) this.morale(-5), this.log('🔌 No power. In the dark, everyone huddles together, listening to the sounds outside.', 'bad');
      if (!ok && cold && !heated) {
        if (this.count('sleepbag') * 2 >= 1 + s.team.length) this.log('🛌 The cold cuts to the bone, but luckily everyone is in a sleeping bag.', 'dim');
        else { const d = dis === 'cold' ? 14 : 10; this.hurt('all', d, 'cold'); if (dis === 'cold') this.morale(-3); this.log(`Everyone is shivering with cold (health -${d}). Charcoal, power or sleeping bags — you need at least one.`, 'bad'); }
      }
      if (this.count('stove')) {
        this.morale(2); s.stoveAcc = (s.stoveAcc || 0) + 1;
        if (s.stoveAcc >= 6) { s.stoveAcc = 0; this.take('stove', 1); this.log('🔥 Used up a set of camping stove gas.', 'dim'); }
      }
      if (this.count('vitamin')) {
        this.healAll(2); s.vitAcc = (s.vitAcc || 0) + 1;
        if (s.vitAcc >= 6) { s.vitAcc = 0; this.take('vitamin', 1); }
      }
      // 士气
      this.morale(-3 + Math.min(2, this.skillCount('cook')) * 3 + this.mod('morale') + (SHELTERS[s.shelter.id].morale || 0));
      if (s.morale < (s.rules && s.rules.moraleAt != null ? s.rules.moraleAt : 70) && !(s.rules && s.rules.autoMorale === false)) {
        const id = MORALE_ORDER.find(k => this.count(k) > 0);
        if (id) { this.take(id, 1); this.morale(ITEMS[id].moraleUse); this.log(`${ITEMS[id].icon} Everyone shared ${ITEMS[id].unit === 'unit' ? (/^[AEIOU]/.test(ITEMS[id].name) ? 'an' : 'a') : 'a ' + ITEMS[id].unit + ' of'} ${ITEMS[id].name} and cracked a smile.`, 'dim'); }
      }
      // 恢复
      if (fed) this.healAll(3);
      if (s.perks.heal) this.healAll(6);
      const hl = this.abilityBonus ? this.abilityBonus('heal') : 0;
      if (hl) this.healAll(hl);
      if (this.hasSkill('medic')) {
        const hurtList = this.people().filter(p => p.hp < p.hpMax * 0.8).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax).slice(0, 2);
        hurtList.forEach(p => this.healPerson(p, 10));
      }
      // 感染（治愈系异能、林晓的笔记都能代替抗生素）
      const hLv = this.abilityLv ? this.abilityLv('heal') : 0;
      let cures = hLv >= 3 ? 99 : hLv >= 2 ? 1 : 0;
      let notes = s.flags.cureNotes && this.hasSkill('medic') ? 1 : 0;
      this.people().forEach(p => {
        if (!p.infected) return;
        if (cures > 0 || notes > 0) {
          const how = cures > 0 ? '💚 The green light of the healing ability' : '🩺 The medic, following Lin Xiao\'s notes,';
          if (cures > 0) cures--; else notes--;
          p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0;
          this.log(`${how} held back ${p.name}'s infection.`, 'good'); return;
        }
        if (this.count('antibiotic')) { this.take('antibiotic', 1); p.ref.infected = 0; if (p.ref === s) s.pInfected = 0; this.log(`💉 ${p.name} took antibiotics; the infection is under control.`, 'good'); return; }
        if (this.count('serum')) { this.take('serum', 1); p.ref.infected = 0; if (p.ref === s) s.pInfected = 0; this.healPerson(p, 40); this.log(`🧪 ${p.name} took a shot of immune serum; the infection is under control (health +40).`, 'good'); return; }
        if (p.ref === s) { s.pInfected++; this.hurt('player', 12, 'infect'); }
        else { p.ref.infected++; p.ref.hp -= 12; }
        this.log(`🩸 ${p.name}'s wound infection is getting worse (health -12). Needs antibiotics!`, 'bad');
      });
    }
    people() {
      const s = this.s;
      const list = [{ name: 'You', hp: s.hp, hpMax: s.hpMax, infected: s.pInfected, ref: s, isPlayer: true }];
      s.team.forEach(m => { if (!m.away) list.push({ name: m.name, hp: m.hp, hpMax: m.hpMax, infected: m.infected, ref: m }); });   // 远征在外的人不在家
      return list;
    }
    healPerson(p, n) { p.ref.hp = Math.min(p.hpMax, p.ref.hp + Math.round(n)); }
    usePower(need) {
      const s = this.s;
      let rem = need - (this.effN ? this.effN('solar', 2) : Math.min(2, this.count('solar'))) * (1 + (SHELTERS[s.shelter.id].solarBonus || 0));
      if (rem <= 0) return true;
      if (this.count('generator') && !(this.s.today && this.s.today.genDown)) {
        while (rem > 0) {
          if (s.opened.power > 0) { const t = Math.min(rem, s.opened.power); s.opened.power -= t; rem -= t; continue; }
          if (this.take('diesel', 1)) s.opened.power += Math.max(1, Math.round((4 + (this.hasSkill('mechanic') ? 1 : 0) + this.mod('diesel')) * (this.durEff ? this.durEff('generator') : 1))); else break;
        }
      }
      while (rem > 0 && this.take('battery', 1)) rem--;
      return rem <= 0;
    }
    battleParams() {
      const s = this.s; const p = this.defenseParts();
      return {
        str: s.tonight, sDay: s.sDay, tide: s.sDay % 7 === 0, mutant: !!s.flags.mutantTonight,
        wall: Math.round((p.base + p.build + p.extra) * (s.flags.insideJob ? 0.5 : 1)), wire: Math.min(5, this.count('wire')), spikes: Math.min(5, this.count('nailtrap')), dark: s.dark,
        fireballs: this.abilityBonus ? this.abilityBonus('fireballs') : 0, tough: !!(this.abilityLv && this.abilityLv('str') >= 3), insideJob: !!s.flags.insideJob,
        defenders: this.fightersList().map(f => ({ name: f.name, icon: f.icon, npc: f.npc, key: f.key, uid: f.uid, weapon: f.weapon, wkey: f.wkey, wv: f.wv || 0, ranged: f.ranged || null, spread: !!f.spread, reach: f.reach, power: f.power, isPlayer: !!f.isPlayer })),
        ammo: { bolts: this.ammoPool('bolts'), ammo: this.ammoPool('ammo') },
        turret: !!s.shelter.upgrades.turret, holes: !!s.shelter.upgrades.holes,
        efence: !!s.shelter.upgrades.efence && !s.dark, searchlight: !!s.shelter.upgrades.searchlight && !s.dark,
        wade: s.shelter.id === 'boat',
        barricades: Math.min(3, this.count('barricade')), firetraps: Math.min(3, this.count('firetrap')),
        items: { cigarette: this.count('cigarette'), board: this.count('board'), flashlight: (this.count('flashlight') && !s.dark ? 1 : 0) + (this.count('fireext') ? 1 : 0) },
        combat: s.skills.combat, radar: !!s.perks.radar, def: this.defense(), shelter: s.shelter.id, night: s.sDay,
      };
    }
    async nightAttack() {
      const s = this.s; const str = s.tonight;
      const tide = s.sDay % 7 === 0;
      // 内鬼开门 / 被将计就计；胆小的人躲起来
      const spyRes = this.spyNight ? await this.spyNight() : null;
      const hid = this.cowardsHide ? this.cowardsHide() : [];
      const def = this.defense();
      this.io.sfx('night');
      if (tide) this.log('🧟🧟🧟 The horde is here! A black tide of zombies floods the streets!', 'big');
      else this.log(this.pick(['🧟 Midnight. The howling downstairs gets closer...', '🧟 Nails scraped the iron door all night.', '🧟 Something in the dark is ramming the door.']));
      const r = await this.io.battle(this.battleParams());
      s.lastWin = !!r.win;
      hid.forEach(m => { this.log(`🐭 ${m.name} hid in the wardrobe and didn't come out all night.`, 'bad'); if (this.reveal) this.reveal(m); m.hide = 0; });
      // 晶核：巨尸、变异体的脑子里才有
      const kb = r.killsBy || {};
      const cores = Math.round((kb.brute || 0) * 0.2 + (kb.mutant || 0) * 0.6 + (tide && r.win ? 1 : 0) - 0.2 + Math.random() * 0.4);
      if (cores > 0 && this.gainCores) this.gainCores(cores, 'Dug out of the pile of bodies at dawn');
      const c2 = Math.round((kb.mutant || 0) * 0.25 - 0.3 + Math.random() * 0.5);
      if (c2 > 0 && this.gainCores) this.gainCores(c2, 'from a mutant\'s brain', 2);
      if (kb.king && this.gainCores) this.gainCores(kb.king, 'from the Zombie King\'s skull', 4);
      if (r.used) {
        const u = r.used;
        if (u.cigarette) this.take('cigarette', u.cigarette);
        if (u.board) this.take('board', u.board);
        if (u.barricade) { this.take('barricade', u.barricade); this.log(`🚧 ${u.barricade} ${(u.barricade) == 1 ? 'barricade' : 'barricades'} were hacked apart.`, 'dim'); }
        if (u.firetrap) { this.take('firetrap', u.firetrap); this.log(`🔥 Set off ${u.firetrap} fire traps.`, 'dim'); }
        if (u.flashlight > (this.count('flashlight') && !s.dark ? 1 : 0) && this.count('fireext')) this.take('fireext', 1);
        if (u.bolts) { this.useAmmo('bolts', u.bolts); this.log(`🏹 Fired ${r.shots.bolts} ${(r.shots.bolts) == 1 ? 'bolt' : 'bolts'}, recovered ${r.shots.bolts - u.bolts} at dawn.`, 'dim'); }
        if (u.ammo) { this.useAmmo('ammo', u.ammo); this.log(`🔫 Fired ${u.ammo} ${(u.ammo) == 1 ? 'round' : 'rounds'}, ${this.ammoPool('ammo')} left.`, 'dim'); }
      }
      if (r.playerHurt) { this.hurt('player', r.playerHurt, 'fight'); this.log(`🪓 You charged out to fight hand to hand and got hurt (health -${r.playerHurt}).`, 'bad'); }
      s.stats.kills += r.kills || 0;
      s.flags.mutantTonight = false;
      if (r.win) {
        s.stats.nightsWon++; s.streak++;
        s.shelter.wear += Math.round((1 - r.wallFrac) * 8);
        this.morale(2);
        this.log(`🛡️ The line held! (defense ${def} vs zombies ${str}) Kills: ${r.kills}. ${r.wallFrac < 0.6 ? 'The defenses are badly damaged and need repairs.' : ''}`, 'good');
        if (tide) this.points(20, 'Repelled the horde');
      } else {
        const diff = r.diff;
        s.stats.nightsLost++; s.streak = 0;
        s.shelter.wear += Math.ceil(diff * 0.35) + 4;
        this.log(`💥 The line was broken! (defense ${def} vs zombies ${str}) Kills: ${r.kills}, but some zombies got into the house.`, 'bad');
        this.io.fx('shake'); this.io.sfx('hit');
        const soft = s.builds && s.builds.tunnel ? 0.5 : 1;
        if (soft < 1) this.log('🕳️ Everyone fell back into the escape tunnel; losses were halved.', 'dim');
        const lo = Math.round(diff * 0.3 * soft), hi = Math.round(diff * 0.6 * soft);
        // 平时一晚最多掉 50 血；最后一夜尸王总攻，最多掉 80：带伤迎战的人会死
        const capH = s.sDay >= CONFIG.surviveDays ? 80 : 50;
        this.hurt('player', Math.min(capH, this.rint(lo, hi)), 'zombie');
        s.team.forEach(m => { if (!m.away) m.hp -= Math.min(capH, this.rint(lo, hi)); });
        if (diff > 12 && this.chance(0.3)) {
          const p = this.pick(this.people());
          if (p.isPlayer) s.pInfected = 1; else p.ref.infected = 1;
          this.log(`🩸 ${p.name} got scratched; the wound is turning black...`, 'bad');
        }
        if (diff > def * 0.4) this.loseSupplies(0.12 * soft, 'Zombies got into the house and destroyed');
        this.morale(-5 - Math.min(18, Math.round(diff / 3)));
      }
      if (spyRes === 'inside') {
        s._betrayNight = s.sDay;
        this.loseSupplies(0.2, 'The Black Tiger Gang used the chaos to steal');
        this.morale(-10); s.flags.gangKnown = true; s.flags.exposed = false; if (this.facMeet) this.facMeet('tiger', '🐯 So this is the Black Tiger Gang everyone\'s been whispering about.');
        this.log('At dawn, the radar shows them pulling back to the south of the city. 🏴 Gang hideout marked.', 'sys');
      }
      s.flags.insideJob = false;
      s.guard = 0;
    }
    async checkDeath() {
      const s = this.s;
      const dead = s.team.filter(m => m.hp <= 0);
      dead.forEach(m => { s.stats.deaths++; this.morale(-15); this.log(`💀 ${m.name} didn't make it...`, 'bad'); });
      if (dead.length) s.team = s.team.filter(m => m.hp > 0);
      if (s.hp <= 0 && s.perks.puppet === true) {
        s.perks.puppet = 'used'; s.hp = 40;
        this.io.sfx('glitch');
        this.log('🪆 The stand-in puppet in your coat snaps in two with a crack. You come back to life.', 'sys');
        await this.sys('[Stand-in puppet] activated.\n\nThe Host took a fatal blow; the puppet took it instead.\nHealth restored to 40.\n\nLuck like this only comes once.');
      }
      if (s.hp <= 0) {
        const c = s.lastCause;
        await this.finish(s._betrayNight === s.sDay && (c === 'zombie' || c === 'fight') ? 'betrayed' : c === 'starve' || c === 'thirst' ? 'starve' : c === 'cold' ? 'frozen' : c === 'infect' ? 'turned' : 'overrun');
        return true;
      }
      return false;
    }
    async endSurvivalDay() {
      const s = this.s; if (s.phase !== 'survival') return;
      this.log('Night falls.', 'dim'); if (this._fold) this._fold = 'night';
      this.consume();
      if (await this.checkDeath()) return;
      await this.nightAttack();
      if (await this.checkDeath()) return;
      if (s.morale <= 0) {
        s.lowMorale++;
        if (s.lowMorale >= 3) { await this.finish('collapse'); return; }
        this.log('😶 Morale has hit rock bottom. If this keeps up, everyone will break.', 'bad');
      } else s.lowMorale = 0;
      if (this.socialNight) this.socialNight();
      if (s.morale < 25 && s.team.length && this.chance(0.25)) this.memberLeaves();
      if (s.flags.thiefCouple && this.chance(0.15)) { s.flags.thiefCouple = false; this.log('The couple sneaked off in the night with some of the supplies.', 'bad'); s.team = s.team.filter(m => m.name !== 'Xiao Zhou' && m.name !== 'Xiao Lin'); this.loseSupplies(0.1, 'Stolen'); }
      await this.checkSTask();
      this.stam(35);
      this.refresh();
      s.sDay++;
      if (s.sDay > CONFIG.surviveDays) { await this.finalEnding(); return; }
      await this.startSurvivalDay();
    }

    // ----- 生存期行动 -----
    scavDanger(k) {
      const s = this.s;
      return Math.round(SCAV[k].danger * (SHELTERS[s.shelter.id].scavMult || 1) * (s.perks.radar ? 0.75 : 1) * (this.count('drone') ? 0.9 : 1) * ((k === 'clinic' || k === 'lab' || k === 'hospital') && this.count('gasmask') ? 0.8 : 1)
        * (this.abilityLv && this.abilityLv('spd') >= 2 ? 0.9 : 1) * (1 + s.sDay * 0.015));
    }
    async doScavenge() {
      const s = this.s;
      const power = this.scavPower();
      const sites = Object.keys(SCAV).filter(k => { const v = SCAV[k]; return s.sDay >= v.unlock && (!v.needFlag || s.flags[v.needFlag]); });
      const dangerOf = k => this.scavDanger(k);
      const tgt = this._scavTarget; this._scavTarget = null;
      let k;
      if (tgt && sites.indexOf(tgt.k) >= 0) {
        k = tgt.k;
        if (SCAV[k].ap > s.ap) { this.io.toast(`Needs ${SCAV[k].ap} AP`); return false; }
      } else {
        sites.sort((a, b) => SCAV[a].ap - SCAV[b].ap || SCAV[a].danger - SCAV[b].danger);
        const opts = sites.map(q => {
          const v = SCAV[q]; const d = dangerOf(q);
          const risk = power >= d * 1.2 ? 'Safe' : power >= d ? 'Risky' : power >= d * 0.7 ? 'Dangerous' : 'Deadly';
          const st = this.siteStock(q), n = s.scavVisits[q] || 0;
          const left = st > 0.75 ? 'plenty' : st > 0.45 ? 'some' : st > 0.2 ? 'not much' : 'almost empty';
          return { pic: 'scav:' + q, label: `${v.icon} ${v.name}${v.ap > 1 ? ' (full day)' : ''}${s.today.life === q ? ' 💓' : ''}`, desc: `Danger ${d} (${risk}) · supplies ${this.stockBar(st)} ${Math.round(st * 100)}% (${left}) ${n ? ` · scavenged ${n} ${(n) == 1 ? 'time' : 'times'}` : ''} · ${v.desc}`, disabled: v.ap > s.ap, reason: v.ap > s.ap ? 'Needs 2 action points' : null };
        });
        opts.push({ label: 'Never mind, don\'t go', desc: 'Costs no action' });
        const i = await this.choose('Go scavenging', `Your scavenging power: ${power}\n(weapons, a flashlight, driving and companions all raise it; you can also tap a place on the radar to go)`, opts, '🎒');
        if (i < 0 || i >= sites.length) return false;
        k = sites[i];
      }
      const v = SCAV[k]; const danger = dangerOf(k);
      const life = (tgt && tgt.opts && tgt.opts.life) || s.today.life === k;
      const dis = this.disaster ? this.disaster() : null;
      if (SHELTERS[s.shelter.id].scavStam) { this.stam(-SHELTERS[s.shelter.id].scavStam); this.log(s.shelter.id === 'boat' ? 'You row the dinghy ashore.' : 'You climb down the blocked stairwell floor by floor.', 'dim'); }
      if (dis === 'heat') { this.stam(-10); this.log('🔥 Under a 45-degree sun, two steps and you\'re drenched in sweat.', 'dim'); }
      if (dis === 'acid') {
        if (this.count('raincoat')) this.log('🧥 The acid rain sizzles on your raincoat. Good thing you wore it.', 'dim');
        else { const h = this.rint(6, 10); this.hurt('player', h, 'acid'); this.log(`☣️ The acid rain burns your skin (health -${h}). Remember the raincoat next time.`, 'bad'); }
      }
      const dep = this.siteStock(k);
      s.scavVisits[k] = (s.scavVisits[k] || 0) + 1;
      s.stats.scavs++; s.lastScavDay = s.sDay;
      const top = this.weaponObjs()[0];
      if (top && top.ranged) { const n = top.ranged === 'bolts' ? 2 : 4; this.useAmmo(top.ranged, n); this.log(top.ranged === 'bolts' ? `🏹 Fired a few bolts on the way (used ${n}).` : `🔫 Fired a few shots (used ${n} ${(n) == 1 ? 'round' : 'rounds'}); the gunfire drew more zombies.`, 'dim'); }
      const roll = power * (0.6 + Math.random() * 0.8);
      let mult, hurt = 0, infect = 0;
      this.log(`${v.icon} You sneak into ${v.name}.`);
      if (roll >= danger) { mult = 1 + Math.random() * 0.3; this.log(this.pick(['A few close calls, but nothing serious.', 'You quietly take out two wandering zombies.', 'Lucky — this place has barely been touched.']), 'good'); }
      else if (roll >= danger * 0.6) { mult = 0.6; hurt = this.rint(8, 18); infect = 0.1; this.log('A pack of zombies caught you on the way out; you got hurt.', 'bad'); }
      else { mult = 0.25; hurt = this.rint(18, 32); infect = 0.3; this.log('The horde surrounded you; you dropped most of the loot and barely escaped with your lives.', 'bad'); }
      // 搬走多少取决于这次顺不顺利：顺利能拿走三成，狼狈逃跑只拿走一点
      s.scavStock[k] = Math.max(0.03, this.rawStock(k) - (mult >= 1 ? 0.3 : mult >= 0.6 ? 0.18 : 0.08));
      if (dep < 0.25) this.log('This place has been turned upside down; there\'s not much left to take.', 'dim');
      mult *= dep;
      if (s.perks.scavenger) mult *= 1.3;
      if (k === 'super' && s.flags.superCode && mult > 0.2) { s.flags.superCode = false; mult *= 2; this.log('🔐 You enter the code Manager Sun gave you; the back storeroom door clicks open.', 'good'); }
      const got = [];
      const fd = Math.round(this.rint(v.food[0], v.food[1]) * mult); if (fd) { this.addFood(fd); got.push(`🍞Food ${fd} ${(fd) == 1 ? 'portion' : 'portions'}`); }
      const wt = Math.round(this.rint(v.water[0], v.water[1]) * mult); if (wt) { this.addWater(wt); got.push(`💧Water ${wt} ${(wt) == 1 ? 'portion' : 'portions'}`); }
      v.loot.forEach(([id, a, b]) => { const n = randRound(this.rint(a, b) * mult); if (n > 0) { const g = this.add(id, n); if (g) got.push(`${ITEMS[id].icon}${ITEMS[id].name}×${g}`); } });
      this.log(got.length ? `Loot: ${got.join(', ')}` : 'Nothing found.', got.length ? 'good' : 'dim');
      if (hurt) { this.hurt('player', hurt, 'zombie'); this.log(`You got hurt (health -${hurt}).`, 'bad'); if (this.chance(infect * (this.count('gasmask') ? 0.5 : 1))) { s.pInfected = 1; this.log('🩸 The wound is turning black... you\'re infected.', 'bad'); } }
      if (k === 'clinic' && s.sDay >= 5 && !s.flags.clinicChip && mult > 0.4 && this.chance(0.4)) {
        s.flags.clinicChip = true;
        this.log('In the safe in the director\'s office, you find a glowing metal plate engraved with "#0427".', 'event');
        await this.fragment('The community hospital safe');
      }
      if (k === 'lab' && !s.flags.labDone && mult > 0.4) {
        s.flags.labDone = true;
        this.log('Three floors under the research institute, every screen shows the same line: "Observation sample #0427 · Progress 87%".', 'event');
        this.log('Set into the console next to the incubation pods is a shard exactly the color of the System panel in your head.', 'event');
        await this.fragment('Bio research institute');
      }
      if (k === 'police' && s.flags.armoryKey && !s.flags.armoryUsed && roll >= danger * 0.6) {
        s.flags.armoryUsed = true; this.add(this.count('pistol') ? 'ammo' : 'pistol', 1); this.add('ammo', 3); this.add('armor', 1);
        this.log('🔑 Officer Liu\'s key opens the armory: a pistol, three boxes of ammo, a stab vest.', 'good');
      }
      // 晶核：危险的地方有巨尸
      if (this.scavHook) await this.scavHook(k, roll >= danger, roll >= danger * 0.6);
      if (roll >= danger * 0.6 && (danger >= 40 || k === 'lab') && this.gainCores && this.chance(k === 'lab' ? 1 : 0.35)) this.gainCores(k === 'lab' ? 2 : 1, 'From a brute\'s skull you dug out');
      if (roll >= danger * 0.6 && s.team.length < 11 && (life || this.chance((v.survivor || 0.15) + (this.count('walkie') ? 0.05 : 0) + (s.builds && s.builds.beacon ? 0.08 : 0)))) await this.meetSurvivor();
      else if (life) this.log('💓 By the time you got there, the life signal was gone.', 'dim');
      if (life) s.today.life = null;
      if (this.coreTip) await this.coreTip();
      return { ap: v.ap };
    }
    rawStock(k) { const v = this.s.scavStock[k]; return v == null ? 1 : v; }
    siteStock(k) { return this.rawStock(k); }
    stockBar(st) { const n = Math.round(st * 5); return '▮'.repeat(n) + '▯'.repeat(5 - n); }
    // 每过一天，其他幸存者也在搜刮、食物在腐坏
    decaySites() {
      const s = this.s;
      Object.keys(SCAV).forEach(k => {
        const d = SCAV[k].decay == null ? 0.03 : SCAV[k].decay;
        if (d && s.sDay >= SCAV[k].unlock) s.scavStock[k] = Math.max(0.03, this.rawStock(k) * (1 - d));
      });
    }
    async meetSurvivor(opts) {
      const s = this.s; opts = opts || {};
      s.metSurvivors = s.metSurvivors || [];
      const used = s.team.map(m => m.key || m.name).concat(s.metSurvivors);
      let pool = SURVIVORS.filter(t => used.indexOf(t.id || t.name) < 0);
      if (!pool.length) { const here = this.allPeople().map(m => m.name); pool = SURVIVORS.filter(t => here.indexOf(t.name) < 0); }
      if (!pool.length) return;
      const t = this.pick(pool);
      s.metSurvivors.push(t.id || t.name);
      const intro = opts.direct ? 'A travel-worn stranger stands outside the door.' : this.pick(['On the way back, you find a survivor inside an overturned bus.', 'Behind the supermarket freezers, you find someone curled up in a ball.', 'Under the footbridge, someone waves a piece of clothing at you.']);
      const i = await this.choose('Survivor', `${intro}\n\n${t.icon} ${t.name}, ${t.desc}. Combat ${t.combat}${t.skill ? `, ${D.SKILLS[t.skill]}` : ''}.\n\n${t.look || 'They look like they haven\'t eaten in days.'}\n\n(You never really know people. Before you take them home, this is all you can see.)`, [
        { label: 'Take them back', desc: 'One more pair of hands, one more mouth' },
        { label: 'Give them some food and go separate ways', desc: 'Costs 2 food, points +10' },
        { label: 'Leave', desc: '' },
      ], '🧍', opts.direct ? '_door' : '_street', t);
      if (i === 0) { this.recruit(t); this.points(20, 'Rescued a survivor'); }
      else if (i === 1) { this.useFood(2); this.points(10, 'Kindness'); this.log('They take the food and bow deeply to you.'); }
      else this.log('You don\'t stop.');
    }
    async doSurvFortify() {
      const s = this.s; const handy = ((this.hasSkill('handy') ? 1.5 : 1) + this.mod('fortMult')) * (SHELTERS[s.shelter.id].fortMult || 1);
      const opts = [
        { label: '🪵 Reinforce with 1 board set', desc: `Defense +${Math.round(6 * handy)} (repairs damage first)`, disabled: !this.count('board'), reason: 'No boards' },
        { label: '🔩 Reinforce with 1 steel plate', desc: `Defense +${Math.round(10 * handy)} (repairs damage first)`, disabled: !this.count('steel'), reason: 'No steel plates' },
        { label: '🧰 Patch by hand with furniture', desc: `Repair ${Math.round(5 * handy)} damage (current damage ${Math.min(s.shelter.wear, this.structTotal())})` },
        { label: 'Never mind', desc: 'Costs no action' },
      ];
      const i = await this.choose('Fortify', `Current defense: ${this.defense()}`, opts, '🔨');
      if (i === 3 || i < 0) return false;
      let v;
      s.shelter.mats = s.shelter.mats || {};
      if (i === 0) { this.take('board', 1); v = Math.round(6 * handy); s.shelter.mats.board = (s.shelter.mats.board || 0) + 1; }
      else if (i === 1) { this.take('steel', 1); v = Math.round(10 * handy); s.shelter.mats.steel = (s.shelter.mats.steel || 0) + 1; }
      else { const r = Math.min(s.shelter.wear, Math.round(5 * handy)); s.shelter.wear -= r; this.log(`You tear apart a few cabinets and patch the damage. Repaired ${r}.`); return; }
      const rep = Math.min(s.shelter.wear, v); s.shelter.wear -= rep;
      const add = Math.min(v - rep, (this.fortCap ? this.fortCap() : CONFIG.fortCap) - s.shelter.fort); s.shelter.fort += Math.max(0, add);
      this.log(`An afternoon of hammering. ${rep ? `Repair ${rep},` : ''} Defense +${Math.max(0, add)}.`, 'good');
    }
    structTotal() { const sh = this.s.shelter; let u = 0; Object.keys(sh.upgrades).forEach(k => { u += UPGRADES[k].def || 0; }); return u + sh.fort; }
    async doHeal() {
      const s = this.s;
      const fa = (1 + s.skills.firstaid * 0.3) * (this.hasSkill('medic') ? 1.5 : 1);
      const list = this.people().filter(p => p.hp < p.hpMax || p.infected).sort((a, b) => (b.infected ? 1 : 0) - (a.infected ? 1 : 0) || a.hp / a.hpMax - b.hp / b.hpMax);
      if (!list.length) { this.io.toast('Everyone is healthy'); return false; }
      const done = [];
      list.slice(0, 2).forEach(p => {
        if (p.infected && this.take('antibiotic', 1)) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; done.push(`${p.name}: antibiotics stopped the infection`); }
        else if (p.infected && this.take('serum', 1)) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; this.healPerson(p, 40); done.push(`${p.name}: immune serum cured the infection`); }
        const lack = p.hpMax - p.ref.hp;
        if (lack <= 0) return;
        if (lack >= 25 && this.take('firstaid', 1)) { this.healPerson(p, 35 * fa); done.push(`${p.name}: first-aid kit +${Math.round(35 * fa)}`); }
        else if (lack >= 15 && this.take('painkiller', 1)) { this.healPerson(p, 20 * fa); done.push(`${p.name}: painkillers +${Math.round(20 * fa)}`); }
        else if (this.take('coldmed', 1)) { this.healPerson(p, 12 * fa); done.push(`${p.name}: common medicine +${Math.round(12 * fa)}`); }
        else if (this.take('painkiller', 1)) { this.healPerson(p, 20 * fa); done.push(`${p.name}: painkillers +${Math.round(20 * fa)}`); }
        else if (this.take('firstaid', 1)) { this.healPerson(p, 35 * fa); done.push(`${p.name}: first-aid kit +${Math.round(35 * fa)}`); }
        else { this.healPerson(p, 8 * fa); done.push(`${p.name}: simple bandage +${Math.round(8 * fa)}`); }
      });
      this.log(`🩹 Treatment: ${done.join('; ')}`, 'good');
    }
    async doFarm() {
      const s = this.s; this.take('seeds', 1);
      s.farm++; if (s.farm === 1) s.farmDay = s.sDay;
      this.log(`You turn the soil, sow and carry water in the yard. Vegetable plot level ${s.farm}. ${s.farm === 1 ? '5 days until harvest.' : 'Yield went up.'}`, 'good');
    }
    async doRadio() {
      const s = this.s;
      s.radio += (this.hasSkill('tech') || this.mod('radio')) ? 2 : 1;
      if (s.radio >= 2 && !s.flags.rescueKnown) {
        s.flags.rescueKnown = true; s.flags.labKnown = true;
        this.log('A clear human voice comes through the static: "...On day thirty, a rescue point will open at the stadium in the east of the city... the Northern bio research institute is the source of the outbreak, stay away..."', 'event');
        this.morale(15); this.points(20, 'Picked up a military broadcast');
        this.log('New scavenge site: Bio research institute.', 'sys');
      } else if (s.radio >= 4 && !s.flags.milContact) {
        s.flags.milContact = true;
        this.log('"Copy, copy! Your coordinates are registered; priority rescue on day thirty. Hold on!"', 'good');
        this.points(30, 'Made contact with the military'); this.morale(10);
      } else this.log(this.pick(['Nothing but static on the radio.', 'You hear a broken distress call, then screaming, then silence.', 'One frequency is looping an old song. You listen for a long time.']), 'dim');
    }
    async doDrill() {
      const s = this.s; const m = s.team.filter(x => x.combat < 5).sort((a, b) => a.combat - b.combat)[0];
      const up = Math.min(s.flags.drillMaster ? 2 : 1, 5 - m.combat); m.combat += up; this.log(`You spend the afternoon training ${m.name} in chopping and teamwork. ${m.name} combat +${up} (${m.combat}).`, 'good');
    }
    async doRest() { this.stam(45); this.healAll(8); this.morale(4); this.log('Everyone finally gets a good night\'s sleep. Stamina +45, health +8.', 'good'); }

    // ================= 结局 =================
    // 结局选择在 longgame.js 里（按条件列出可选结局）
    async finalEnding() { return this.finish('rescue'); }
    score(id) {
      const s = this.s; const E = D.ENDINGS[id];
      const days = ['rescue', 'base', 'hidden'].indexOf(id) >= 0 ? CONFIG.surviveDays : Math.max(0, s.sDay - 1);
      const parts = [
        ['Days survived', days, days * 12],
        ['Total stockpile (slots)', s.stats.hoard, Math.round(s.stats.hoard * 1.5)],
        ['People rescued', s.stats.rescued, s.stats.rescued * 25],
        ['Surviving teammates', s.team.length, s.team.length * 15],
        ['Total points', s.stats.pointsTotal, Math.round(s.stats.pointsTotal * 0.4)],
        ['Nights held', s.stats.nightsWon, s.stats.nightsWon * 4],
        ['Teammate wishes fulfilled', s.stats.quests || 0, (s.stats.quests || 0) * 10],
        ['Ending bonus', E.name, E.bonus],
      ];
      const total = parts.reduce((a, p) => a + p[2], 0);
      const grade = total >= 1500 ? 'S' : total >= 1200 ? 'A' : total >= 900 ? 'B' : total >= 550 ? 'C' : 'D';
      return { parts, total, grade, days };
    }
    async finish(id) {
      const s = this.s;
      if (s.phase === 'ending') return;
      s.phase = 'ending'; s.ending = id;
      const sc = this.score(id);
      this.io.sfx(['rescue', 'base', 'hidden'].indexOf(id) >= 0 ? 'win' : 'lose');
      this.refresh();
      await this.io.ending({ id, ending: D.ENDINGS[id], text: D.ENDINGS[id].text(s), score: sc, stats: s.stats, state: s });
    }
  }

  root.GameEngine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
