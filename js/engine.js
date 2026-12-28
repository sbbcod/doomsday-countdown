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
    mom: { ok: ['妈妈沉默了很久，然后说：「你从小就不撒谎。妈信你。」', '她答应第五天晚上带着家里的米和腊肉过来。'],
      no: ['「儿子，你是不是工作压力太大了？要不回家住几天？」', '妈妈的声音里全是担心。'] },
    dad: { ok: ['爸爸把烟掐灭了：「行。你说要几块木板，我去厂里找。」', '他答应末日前一晚过来，还会带上工具。'],
      no: ['「胡说八道！新闻上怎么没说？」爸爸挂断了电话。'] },
    ajie: { ok: ['阿杰挠了挠头：「虽然听不懂，但兄弟我信你！」', '他把皮卡钥匙拍在你手里：「这几天车你随便开。」'],
      no: ['「哥们儿你最近是不是网文看多了？」阿杰哈哈大笑。'] },
    linxiao: { ok: ['林晓的手在发抖：「我们科这周死了三个……尸检报告被封存了。我跟你走。」', '她会想办法从医院带一些药品出来。'],
      no: ['「医学上不存在这种东西。」林晓推了推眼镜，「你该去看看心理科。」'] },
    zhou: { ok: ['周叔点点头，眼神变得像刀一样：「我当了十二年兵，见过不少事。需要我做什么？」', '有他帮忙，之后安全屋的改造会快一些。'],
      no: ['周叔看了你一眼，什么都没说，关上了门。'] },
    uncle: { ok: ['二舅愣住了，半信半疑地说：「……真的？那我也……囤点？」'],
      no: ['「哈哈哈哈！」二舅笑出了眼泪，「我早说你脑子有问题！我这就去家族群里说说！」'] },
    zhangwei: { ok: ['张伟的表情第一次认真起来：「……兄弟，你别吓我。」'],
      no: ['「末日？哈哈哈，你等着，我这就截图发群里！」'] },
  };
  const HINT_LINES = {
    mom: '「妈，最近家里多备点米和药，别问为什么。」妈妈嘴上嫌你唠叨，还是答应了。',
    dad: '你让爸爸把家里的门窗修一修。他嘟囔着「没事找事」，但还是拿起了工具箱。',
    ajie: '「最近别出远门，店里多备点油。」阿杰说「知道了」，语气里有点疑惑。',
    linxiao: '「医院最近要是有怪病人，你一定保护好自己。」林晓说她会注意的。',
    zhou: '「周叔，最近不太平，您多备点吃的。」周叔深深看了你一眼，点了点头。',
  };

  function newDs() {
    return { food: 0, water: 0, raised: 0, persuaded: 0, contacts: 0, def: 0, trained: 0, meds: 0, weapons: 0, wholesale: 0, spent: 0, online: 0, worked: false };
  }

  function initState(name) {
    const npcs = {};
    Object.keys(NPCS).forEach(k => { npcs[k] = { trust: NPCS[k].trust, told: 0, believed: false, hinted: false, mocked: false, asked: false, borrowed: false, joined: false }; });
    return {
      v: 1, name: name || '陈默', phase: 'intro', day: 1, slot: 0, slotMax: CONFIG.slotsPerDay, sDay: 0, ap: 0,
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
      return Object.assign({ type: 'employee', boss: '老板「周扒皮」', place: '公司', group: '🏢 公司', act: '上班摸鱼', slots: 4, stamina: 15, pay: 500, desc: '日薪 + 加班费',
        lines: ['你坐在工位上，看着同事们为了一个 PPT 吵得面红耳赤，心里只觉得荒诞。', '老板在会上画了半小时的饼，你在笔记本上列了一页囤货清单。'] }, j && j.work);
    }
    finance() {
      const j = this.jobCard(), b = this.bgCard();
      const f = Object.assign({ savings: CONFIG.startMoney, credit: 30000, bank: 60000, bankName: '银行信用贷', online: [3, 15000], car: j ? null : { name: '私家车', value: 40000, carry: 16 } }, j && j.fin);
      const home = Object.assign({ type: 'mortgage', name: '老小区两居室', value: 150000 }, b && b.home);
      const STOCK = { coder: 50000, rider: 2000, clerk: 3000, writer: 1000, heir: 500000, expert: 100000, foreman: 30000, sales: 20000, nurse: 20000, veteran: 10000 };
      return Object.assign({}, f, { credit: f.credit + this.mod('credit'), online: [f.online[0] + ((b && b.online) || 0), f.online[1]], home, borrow: (b && b.borrow) || 1, stock: STOCK[j && j.id] || 12000 });
    }
    applyVehicle(f) {
      const s = this.s; const c = f.car;
      s.hasCar = !!c; s.carName = c ? c.name : f.ebike ? '电动车' : ''; s.carValue = c ? c.value : 0; s.carCarry = c ? c.carry : 0; s.ebike = !c && !!f.ebike;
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
      if (k < n) this.log(`仓库满了，${n - k} ${it.unit}${it.name}放不下，只能丢掉。`, 'bad');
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
      if (lost.length) this.log(`${why}：${lost.join('、')}`, 'bad');
      else this.log(`${why}……幸好损失不大。`, 'bad');
      if (s.perks.space) this.log('[sys]随身空间里的物资安然无恙。');
    }

    // ================= 数值 =================
    money(n) {
      const s = this.s;
      if (n < 0) { const paid = Math.min(-n, s.money); s.ds.spent += paid; s.stats.spent += paid; s.money -= paid; }
      else s.money += n;
    }
    raise(n, why) { const s = this.s; this.money(n); s.ds.raised += n; s.stats.raised += n; this.log(`💰 ${why}：+${fmt(n)}`, 'good'); this.io.sfx('coin'); }
    points(n, why) {
      const s = this.s;
      if (n > 0 && this.mod('points')) n = Math.round(n * (1 + this.mod('points')));
      s.points += n;
      if (n > 0) { s.stats.pointsTotal += n; if (why) this.log(`✨ ${why}：积分 +${n}`, 'sys'); this.io.sfx('ding'); }
    }
    morale(n) { this.s.morale = clamp(Math.round(this.s.morale + n), 0, 100); }
    stam(n) { this.s.stamina = clamp(Math.round(this.s.stamina + n), 0, this.s.staminaMax); }
    slotsLeft() { return this.s.slotMax - this.s.slot; }
    useSlots(n) { this.s.slot = Math.min(this.s.slotMax, this.s.slot + n); }
    hasSkill(sk) { return this.s.team.some(m => m.skill === sk); }
    skillCount(sk) { return this.s.team.filter(m => m.skill === sk).length; }
    findMember(uid) { return this.s.team.find(m => m.uid === uid); }
    pickMember() { const t = this.s.team; return t.length ? this.pick(t) : { uid: 0, name: '你' }; }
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
      this.log('—— 第 1 天 ——', 'title');
      const cards = this.originCards();
      const morning = cards.length && cards[0].morning;
      D.OPENING.forEach((l, i) => {
        if (i === 1 && cards.length) {
          this.log(cards[0].intro || `你是一名${cards[0].name}。`);
          this.log(`[dim]【${cards[1].icon} ${cards[1].name}】${cards[1].desc}　【${cards[2].icon} ${cards[2].name}】${cards[2].desc}`);
          const f = this.finance();
          this.log(`[dim]💰 存款 ${fmt(s.money)} · 信用卡额度 ${fmt(f.credit)} · ${f.bank ? `银行最多能贷 ${fmt(f.bank)}` : '银行不借钱给你'} · ${f.home.type === 'rent' ? '租房住' : f.home.name} · ${s.carName || '没有车'}`);
        }
        if (morning && (i === 1 || i === 2)) this.log(morning[i - 1]); else this.log(l);
      });
      this.io.sfx('glitch');
      await this.sys('【末日生存系统】已绑定。\n\n检测到 5 天后全球将爆发丧尸病毒。\n请宿主立即开始准备。');
      this.log('你猛地从床上坐起来。……幻听？');
      this.log('手机屏幕亮着：周一，08:00。窗外车水马龙，楼下早餐摊的吆喝声和往常一样。');
      await this.sys('宿主不必怀疑。\n\n本系统每天发布任务，完成可获得【积分】，在【系统商城】兑换外挂能力。\n\n新手礼包：100 积分已到账。');
      this.points(100, '新手礼包');
      this.log('你盯着脑海里浮现的蓝色面板，看了很久。', 'dim');
      this.log('然后你笑了。房贷？花呗？信用卡？——五天之后，这些都只是数字。', 'event');
      this.log('[dim]提示：每天 08:00–20:00 共 12 小时，每个行动都会花费时间。仓库容量、金钱和时间都有限，必须取舍。');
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
      if (!grp || grp.phase !== s.phase) return '现在不能这样做';
      if (a.show && !a.show(s, this)) return 'hidden';
      const max = a.maxf ? a.maxf(s, this) : a.max;
      if (max && (s.counts[a.id] || 0) >= max) return '已经做过了';
      const c = this.costOf(a);
      if (a.store) {
        const st = STORES[a.store];
        if (st.big && !s.truck && !s.pickup) return '需要货车或皮卡';
      }
      if (s.phase === 'prep' && c.slots > this.slotsLeft()) return '今天时间不够';
      if (s.phase === 'survival' && c.ap > s.ap) return '今天没有行动点了';
      if (c.stamina > s.stamina) return '体力不足';
      if (c.money > 0 && c.money > s.money) return '钱不够';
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
          if (a.id === 'scav') desc = `搜刮战力 ${this.scavPower()}。${a.desc}`;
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
      if (why) { this.io.toast(why === 'hidden' ? '现在不能这样做' : why); return; }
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
      this.log(`【${e.title}】`, 'event');
      this.io.sfx('event');
      if (opts.every(o => o.disabled)) opts.push({ label: '现在什么也做不了，先离开', desc: '' });   // 保底：一个能选的都没有会卡死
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
      return this.sys('今日系统任务已发布：\n\n' + s.tasks.map(t => `◆ ${t.text}（${t.reward} 积分）`).join('\n'));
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
          this.log(`✔ 任务完成：${t.text}（积分 +${t.reward}）`, 'sys');
          await this.sys(`任务完成：${t.text}\n\n奖励：${t.reward} 积分`);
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
      this.log(`📜 系统任务：${s.sTask.text}（3 天内，${T.reward} 积分）`, 'sys');
    }
    async checkSTask() {
      const s = this.s; const t = s.sTask; if (!t) return;
      if (STASK[t.id].check(s, t.base, this)) {
        s.sTask = null; s.stats.tasksDone++; this.points(t.reward);
        await this.sys(`任务完成：${t.text}\n\n奖励：${t.reward} 积分`);
      } else if (s.sDay >= t.deadline) {
        this.log(`✗ 任务失败：${t.text}`, 'dim'); s.sTask = null;
      }
    }

    // ================= 系统商城 =================
    shopPrice(item) { return Math.round(item.price * (1 - this.mod('shopDisc')) * (this.isDeal && this.isDeal(item.id) ? 0.7 : 1)); }
    shopState(item) {
      const s = this.s; const n = s.shopBought[item.id] || 0;
      if (n >= item.limit) return '已兑换';
      if (item.prepOnly && s.phase !== 'prep') return '仅准备期可用';
      if (item.survOnly && s.phase !== 'survival') return '末日后才能用';
      if (s.phase !== 'prep' && s.phase !== 'survival') return '现在不能兑换';
      if (item.need && !s.perks[item.need]) { const it = SHOP.find(x => x.id === item.need); return `需要先兑换「${it ? it.name : item.need}」`; }
      if (item.id === 'timecard' && s.today.timecard) return '今天已用过';
      if (item.daily && (s.today['shop_' + item.id] || 0) >= item.daily) return '今天已兑换';
      if (item.id === 'stealth' && s.today.stealth) return '今天已用过';
      if (item.id === 'repair' && !Math.min(s.shelter.wear, this.structTotal())) return '没有破损';
      if (item.id === 'gift' && this.free() < 5) return '仓库空间不足';
      if (item.id === 'box' && this.free() < 3) return '仓库空间不足';
      if (s.points < this.shopPrice(item)) return '积分不足';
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
        this.log(`✨ 兑换【${item.name}】（-${this.shopPrice(item)} 积分）`, 'sys');
        await this.grantPerk(id);
      } finally { this.busy = false; this.refresh(); this.save(); }
    }
    async grantPerk(id) {
      const s = this.s;
      switch (id) {
        case 'gift': this.add('can', 2); this.add('water', 2); this.add('firstaid', 1); break;
        case 'credit': this.raise(40000, '系统信用额度'); break;
        case 'body': s.staminaMax += 25; s.hpMax += 20; s.hp += 20; this.stam(25); break;
        case 'timecard': s.today.timecard = 1; s.slotMax += 3; break;
        case 'lottery': this.log('你按照系统给的号码买了一注彩票。'); if (s.phase !== 'prep' || s.day >= CONFIG.prepDays) this.raise(100000, '彩票中奖'); else s.pending.push({ day: s.day + 1, amount: 100000, why: '彩票中奖' }); break;
        case 'truth': await this.fragment('系统商城'); return;
        case 'ration': this.addFood(10); break;
        case 'aqua': this.addWater(10); break;
        case 'ammopack': s.opened.ammo = (s.opened.ammo || 0) + 20; s.opened.bolts = (s.opened.bolts || 0) + 12; break;
        case 'box': await this.openBox(); return;
        case 'repair': s.shelter.wear = 0; this.log('🔧 一道蓝光扫过，门窗上的裂缝全都合上了。', 'sys'); break;
        case 'stealth': s.today.stealth = 1; s.tonight = Math.round(s.tonight * 0.7); this.log('🧴 你把药剂洒在门窗四周。空气里的人味儿淡了。', 'sys'); break;
        case 'appraise': s.appraiseCards = (s.appraiseCards || 0) + 1; this.log('🔍 鉴定卡已放进背包：在「队伍」里点一个人，就能看穿 TA。', 'sys'); break;
        case 'space2': s.perks.space2 = (+s.perks.space2 || 0) + 1; break;
        case 'mind': s.perks.mind = true; s.team.forEach(m => { m.knownAs = m.nature; }); break;
        default: s.perks[id] = true;
      }
      const it = SHOP.find(i => i.id === id);
      this.io.sfx('ding');
      await this.io.system(`兑换成功：【${it.name}】\n\n${it.desc}`);
    }
    async fragment(why) {
      const s = this.s; s.fragments++;
      this.log(`🧩 获得【权限碎片】（${s.fragments}/3）`, 'sys');
      this.io.sfx('glitch');
      await this.io.system(`获得【权限碎片】×1（${s.fragments}/3）\n\n来源：${why}\n${s.fragments >= 3 ? `……权限已集齐。在第 ${CONFIG.surviveDays} 天，你会知道一切。` : '集齐 3 块碎片，或许能知道系统的真相。'}`);
    }

    // ================= 准备期：行动实现 =================
    async doWork() {
      const s = this.s; const w = this.workInfo(); s.ds.worked = true;
      this.log(this.pick(w.lines));
      let pay = w.pay + (w.type === 'employee' ? this.mod('salary') : 0);
      if (w.tips) pay += this.rint(0, w.tips);
      this.raise(pay, `${w.act}（${{ employee: '工资', self: '进度款', freelance: '收入', idle: '零花钱' }[w.type] || '收入'}）`);
      if (w.deal && !s.flags.dealDone && this.chance(w.deal[0])) { s.flags.dealDone = true; this.raise(w.deal[1], '签单提成'); this.log('客户当场签了合同。你看着提成到账，心想：这大概是你卖出的最后一套房了。', 'good'); }
      if (w.points) this.points(w.points, '码字的灵感');
      if (w.bonus && this.chance(0.35) && this.free() >= ITEMS[w.bonus].space) { this.receive(w.bonus, 1); this.log(`顺手带回了 ${ITEMS[w.bonus].icon}${ITEMS[w.bonus].name} ×1。`, 'dim'); }
    }
    // 包工头：讨工程款
    async doCollect() {
      const s = this.s; const amt = this.finance().receivable || 0; if (!amt) return false;
      const i = await this.choose('讨工程款', `甲方的办公室里，项目经理端着茶杯：「最近资金紧张嘛，再等等，再等等。」\n\n尾款 ${fmt(amt)}，已经拖了半年。`, [
        { label: '软磨硬泡', desc: '六成把握要回全款，不然只能要回一半' },
        { label: '带二十个工人去堵门', desc: '一定能要回来，但工人们要分 ¥8,000 辛苦费' },
        { label: '「打八折，今天就结」', desc: `稳拿 ${fmt(Math.round(amt * 0.8))}` },
        { label: '算了，改天再来', desc: '不消耗时间' },
      ], '🧾', '_office');
      if (i === 3 || i < 0) return false;
      if (i === 0) { if (this.chance(0.6)) { this.raise(amt, '工程尾款'); this.log('你在他办公室坐了一下午，烟灰缸都满了。他终于松了口。', 'good'); } else { this.raise(Math.round(amt / 2), '工程尾款（一半）'); this.log('「先结一半，剩下的下个月。」你知道，没有下个月了。', 'dim'); } }
      else if (i === 1) { this.raise(amt - 8000, '工程尾款（扣掉工人的辛苦费）'); s.flags.paidWorkers = true; this.log('二十个戴安全帽的工人往门口一站，财务五分钟就把钱打了过来。工人们都说「跟着老大有肉吃」。', 'good'); }
      else { this.raise(Math.round(amt * 0.8), '工程尾款（八折）'); this.log('他笑得像捡了个大便宜。你也笑了——五天后，他的钱就是废纸。', 'event'); }
    }
    async doSellCar() {
      const s = this.s; const v = s.carValue || 40000; const nm = s.carName || '车';
      const wasPickup = this.finance().car && this.finance().car.pickup;
      s.hasCar = false; s.carValue = 0;
      if (wasPickup) s.pickup = !!(s.npcs.ajie.believed || this.hasOrigin('pickup') || s.ownPickup);
      this.raise(v, `卖${nm}`);
      this.log(nm === '超跑' ? '车行老板绕着你的超跑转了五圈，最后报了个半价。你签字的时候，他的手比你还抖。' : '二手车贩子围着你的车转了三圈，压价压到骨折。你签字的时候连眼都没眨。');
    }
    async doResign() {
      const s = this.s;
      const i = await this.choose('辞职', '辞职信已经写好了。你打算怎么交？', [
        { label: '体面辞职', desc: `拿到结算工资 ${fmt(this.workInfo().pay * 10)}` },
        { label: `把辞职信拍在${this.workInfo().boss.replace(/\s*[「"].*[」"]/, '')}脸上`, desc: `只拿 ${fmt(this.workInfo().pay * 4)}，但是很爽（积分 +15）` },
        { label: '再想想', desc: '不消耗时间' },
      ], '📝', '_office');
      if (i === 2) return false;
      s.job = 'quit';
      if (i === 0) { this.log('人事给你办完手续，客客气气地说「祝你前程似锦」。'); this.raise(this.workInfo().pay * 10, '结算工资'); }
      else {
        s.flags.bossTold = true;
        this.log(`「啪！」辞职信拍在了${this.workInfo().boss.replace(/\s*[「"].*[」"]/, '')}那张油光锃亮的脸上。`, 'event');
        this.log('整个办公室鸦雀无声。你在所有人的注视下，昂首挺胸地走了出去。', 'good');
        this.raise(this.workInfo().pay * 4, '结算工资（被扣了一大半）'); this.points(15, '人生巅峰');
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
      if (total > s.money || space > carry || stored > this.free()) { this.io.toast('超出预算或搬不动'); return false; }
      this.money(-total);
      if (st.online) {
        const o = { day: eta, items: Object.assign({}, cart), safe: false, risk: s.day >= 3 ? 0.35 : 0.1 };
        s.orders.push(o); s.ds.online++;
        this.log(`📦 下单成功：${lines.join('、')}，共 ${fmt(total)}。预计第 ${eta} 天送达${eta > 5 ? '……可那时末日已经来了。' : '。'}`, eta > 5 ? 'bad' : '');
        return;
      }
      for (const k in cart) { if (cart[k]) this.receive(k, cart[k]); }
      if (id === 'wholesale') s.ds.wholesale++;
      this.log(`${st.icon} 在${st.name}买了：${lines.join('、')}，花费 ${fmt(total)}。`);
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
      this.log(`${U.icon} ${U.name}完成。${U.desc}。${s.npcs.zhou.believed ? '（周叔帮了大忙，省了不少时间）' : ''}`, 'good');
    }
    async doFortify(mat, n) {
      // (见 data.js：木板/钢板)
      const s = this.s; this.take(mat, n);
      s.shelter.mats = s.shelter.mats || {}; s.shelter.mats[mat] = (s.shelter.mats[mat] || 0) + n;
      const v = Math.min(Math.round(ITEMS[mat].mat * n * (1 + this.mod('fortMult')) * (SHELTERS[s.shelter.id].fortMult || 1)), CONFIG.fortCap - s.shelter.fort);
      s.shelter.fort += v; s.ds.def += v;
      this.log(mat === 'board' ? `叮叮当当敲了一下午，窗户全部钉上了木板。防御 +${v}。` : `电焊的火花溅了一地，钢板严丝合缝地封死了窗户。防御 +${v}。`, 'good');
    }
    async doMove(id) {
      const s = this.s; const S = SHELTERS[id];
      const veh = s.truck || s.pickup || s.hasCar;
      // 新住处放不下：先说清楚，让玩家选丢掉多出来的东西，还是不搬
      const old = s.shelter; s.shelter = { id, upgrades: {}, fort: 0, wear: 0, bonusCap: 0 };
      const over = this.used() - this.cap(); s.shelter = old;
      if (over > 0) {
        const i = await this.choose(`搬去${S.name}`, `新住处的仓库只有 ${S.cap} 格，你现在的东西多出 ${over} 格，搬过去放不下。\n\n可以先把最不值钱的东西丢掉再搬，或者先不搬。`, [{ label: `丢掉多出来的 ${over} 格，搬家`, desc: '按单价从低到高丢' }, { label: '先不搬了', desc: '不花钱，不花时间' }], S.icon);
        if (i !== 0) return false;
        s.shelter = { id, upgrades: {}, fort: 0, wear: 0, bonusCap: 0 };
        const L = Object.keys(s.inv).filter(k => ITEMS[k]).sort((a, b) => ITEMS[a].price / ITEMS[a].space - ITEMS[b].price / ITEMS[b].space); const lost = [];
        for (const k of L) { let n = 0; while (this.used() > this.cap() && s.inv[k]) { this.take(k, 1); n++; } if (n) lost.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); if (this.used() <= this.cap()) break; }
        if (lost.length) this.log(`🗑️ 搬不走，只能丢下：${lost.join('、')}。`, 'bad');
      }
      s.shelter = { id, upgrades: {}, fort: 0, wear: 0, bonusCap: 0 };
      const MOVE_TEXT = {
        villa: '你在城郊找到一栋带院子的独栋小楼。房东看你一次付清一年租金，乐得合不拢嘴。',
        bunker: '你找到了一处闲置的人防工程，砸钱请施工队连夜改造。厚重的混凝土墙给人一种奇异的安全感。',
        farmhouse: '你开车回到八十公里外的老家。祖屋的院门吱呀一声推开，井水还是那么凉。',
        factory: '倒闭机械厂的看门大爷收了一年的租金，把一大串钥匙塞给你：「随便用，反正也没人要了。」',
        boat: '你从渔民手里买下一条二手钢壳渔船，雇人把它开到江心抛锚。四面都是水，你第一次睡了个安稳觉。',
        tower: '三十二层顶楼复式，市值八百万——你买不起，但租得起。房主急着出国，一年的租金一砍再砍，最后四十八万成交。你让工人把 30 层往上的楼梯间全部封死。',
      };
      this.log(MOVE_TEXT[id] || `你搬进了${S.name}。`);
      if (!veh) { this.money(-2000); this.log('没有车，只能请搬家公司（¥2,000），多花了 2 小时。'); }
      this.log(`${S.icon} 新据点：${S.name}（基础防御 ${S.def}，仓库 ${S.cap} 格）`, 'good');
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
        if (N.member) this.log(`${N.icon} ${N.name}会在末日降临前来到你的安全屋。`, 'sys');
        if (k === 'ajie') s.pickup = true;
        if (k === 'linxiao') { s.flags.rx = true; this.log('有林晓帮忙，你买抗生素不再限购。', 'dim'); }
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
      if (!n.believed) push('truth', { label: '告诉 TA 真相', desc: `成功率约 ${c}%。${N.member && !N.mocker ? '成功后 TA 会成为你的队友' : ''}` });
      if (!n.believed && !n.hinted && !N.mocker) push('hint', { label: '旁敲侧击：让 TA 多囤点物资', desc: k === 'mom' || k === 'dad' ? '家人会自己做些准备，末日后或许还有机会团聚' : 'TA 会自己做些准备，末日后可能来投奔你' });
      const bm = this.finance().borrow;
      if (N.borrow && !n.borrowed) push('borrow', { label: '开口借钱', desc: `约 ${fmt(Math.round((n.believed && N.borrowBelieved ? N.borrowBelieved : N.borrow) * bm))}${N.mocker ? '，但会被看笑话' : ''}` });
      push('chat', { label: '随便聊聊', desc: '体力 +5' });
      push('cancel', { label: '算了', desc: '不消耗时间' });
      const B = D.BIOS && D.BIOS[k];
      const text = `${N.rel} · ${N.desc}${B ? `\n${B.tag}：${B.pages[0]}` : ''}\n\n${n.believed ? '✅ TA 已经相信你了。' : n.told ? `你已经跟 TA 说过 ${n.told} 次了。` : ''}`;
      const i = await this.choose(`${N.name}`, text, opts, N.icon);
      const key = keys[i];
      if (key === 'cancel' || key == null) return false;
      s.ds.contacts++;
      const slots = N.slots + (k === 'zhou' && s.shelter.id !== 'apartment' ? 1 : 0);
      if (key === 'truth') { this.log(`你约${N.name}见面，鼓起勇气说出了一切：系统、倒计时、五天后的末日。`); this.tryPersuade(k, 0); }
      else if (key === 'hint') { n.hinted = true; this.log(HINT_LINES[k] || '你含糊地提醒了几句。'); }
      else if (key === 'borrow') {
        const amt = Math.round((n.believed && N.borrowBelieved ? N.borrowBelieved : N.borrow) * this.finance().borrow);
        n.borrowed = true;
        if (k === 'uncle') { n.mocked = true; this.log('二舅磨磨蹭蹭转了五千，然后在家族群里发了一句：「现在的年轻人啊，一点存款都没有。」', 'bad'); }
        else if (k === 'mom') this.log(n.believed ? '妈妈把存折里的钱全取了出来：「拿去，都拿去，要买什么就买。」' : '妈妈二话不说转了两万：「是不是遇到什么事了？别瞒着妈。」');
        else this.log('阿杰直接转了一万：「兄弟之间，说什么借。」');
        this.raise(amt, `${N.name}的借款`);
      } else { this.stam(5); this.log(`你和${N.name}随便聊了聊。最后一个平凡的日子，也挺好。`); }
      return { slots };
    }
    async doTrain(sk) {
      const s = this.s; s.skills[sk]++; s.ds.trained++;
      if (sk === 'fitness') { s.staminaMax += 10; s.hpMax += 10; s.hp += 10; this.log('浑身酸痛，但你能感觉到身体在变强。体力上限 +10，健康上限 +10。', 'good'); }
      if (sk === 'firstaid') this.log('你学会了止血、包扎、心肺复苏。急救 +1。', 'good');
      if (sk === 'combat') this.log('教练把你摔了一百次，第一百零一次你把他摔了出去。格斗 +1。', 'good');
      if (sk === 'driving') this.log('你在郊外的烂泥路上练了一下午甩尾和倒车。驾驶 +1。', 'good');
    }

    // ================= 准备期：日夜 =================
    async endPrepDay() {
      const s = this.s; if (s.phase !== 'prep') return;
      this.log('夜深了。', 'dim');
      s.tasks.forEach(t => { if (!t.done) this.log(`✗ 任务未完成：${t.text}`, 'dim'); });
      if (this.chance(CONFIG.nightEventChance)) { const e = this.pickEvent('night'); if (e) await this.runEvent(e); }
      s.day++; s.slot = 0; s.slotMax = CONFIG.slotsPerDay + this.mod('slots'); s.limits = {}; s.discount = {}; s.ds = newDs(); s.today = {};
      s.stamina = Math.max(20, s.staminaMax - (s.flags.tired || 0)); s.flags.tired = 0;
      if (s.day > CONFIG.prepDays) { await this.outbreak(); return; }
      await this.startPrepDay();
    }
    rollWeather() {
      const s = this.s;
      const w = this.pick(['晴', '晴', '多云', '阴', '小雨', '雾']);
      s.today.weather = w;
      if (w === '小雨') s.today.rain = 1;
    }
    async startPrepDay() {
      const s = this.s;
      this.rollWeather();
      this.log(`—— 第 ${s.day} 天 ——`, 'title');
      s.pending = s.pending.filter(p => { if (p.day <= s.day) { this.raise(p.amount, p.why); return false; } return true; });
      s.orders = s.orders.filter(o => {
        if (o.day > s.day) return true;
        if (!o.safe && !o.delayed && this.chance(o.risk)) { o.delayed = true; o.day++; this.log('📦 快递通知：你的订单延误了一天。', 'bad'); return true; }
        const got = []; for (const k in o.items) { if (o.items[k]) { const n = this.receive(k, o.items[k]); if (n) got.push(`${ITEMS[k].icon}${ITEMS[k].name}×${n}`); } }
        this.log(`📦 快递到了：${got.join('、') || '（放不下，全被人顺走了）'}`, 'good');
        return false;
      });
      (D.DAY_STORIES[s.day] || []).forEach(l => this.log(l));
      if (s.day === 5) { s.limits.market = 4; this.log('今天超市每种商品限购 4 件。', 'bad'); }
      this.genTasks();
      this.refresh();
      await this.announceTasks();
    }
    async outbreak() {
      const s = this.s;
      s.phase = 'outbreak';
      const arriving = Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker && !(s.flags.noFamily && (k === 'mom' || k === 'dad')));
      if (arriving.length) this.log(`末日前夜，${arriving.map(k => NPCS[k].name).join('、')}带着行李来到了你的安全屋。`, 'event');
      s.orders.forEach(() => this.log('📦 有一笔网购订单永远不会送到了。', 'dim'));
      s.orders = [];
      this.save();
      this.io.sfx('outbreak');
      await this.io.cinematic(D.OUTBREAK);
      s.phase = 'survival'; s.sDay = 1; s.stamina = s.staminaMax;
      if (this.scheduleDisasters) this.scheduleDisasters();
      this.log('—— 末日降临 ——', 'title');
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
      await this.sys(`生存阶段开启。\n\n◆ 每晚按人数消耗食物、饮水，按据点消耗电力\n◆ 每天 ${CONFIG.survivalAP} 个行动点：搜刮、加固、治疗、休整……\n◆ 夜晚丧尸袭击：防御值 ≥ 丧尸强度才能守住\n◆ 每 7 天会有一次尸潮；末日里还有好几场天灾\n◆ 人心隔肚皮：队伍里未必都是好人\n◆ 击杀巨尸、变异体能挖到晶核，吸收后觉醒异能\n\n末日分四幕：崩塌（1-25 天）、秩序（26-50）、寒冬（51-75）、进化（76-100）。\n第 30 天有第一批撤离，第 100 天是最后一班。\n存活 100 天——或者，找到属于你的结局。`);
      await this.startSurvivalDay();
    }

    // 队里、预备队、被扣的人质、囚室里的人
    allPeople() { const s = this.s; return (s.team || []).concat(s.reserve || [], (s.hostages || []).map(h => h.m).filter(Boolean), s.prisoners || []); }
    // 没有名字的人（「偷东西的人」「黑虎帮的人」）和重名的人，进队时换一个没人用的名字
    freshName(name, anon) {
      const here = this.allPeople().map(m => m.name);
      if (!anon && here.indexOf(name) < 0) return name;
      const L = ['阿成', '老韩', '小武', '阿南', '老魏', '小唐', '阿坤', '老耿', '小严', '阿宽', '老邢', '小冬'].filter(n => here.indexOf(n) < 0);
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
      this.log(`${m.icon} ${m.name}加入了队伍！${m.skill ? `（${D.SKILLS[m.skill]}）` : ''}${N ? ` 性格：${N.icon}${N.name}` : ''}`, 'good');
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
      this.log(`${m.icon} ${m.name}趁夜离开了，还带走了 ${f} 份食物。`, 'bad');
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
      this.log(`—— 末日第 ${s.sDay} 天 ——`, 'title');
      if (this.scheduleDisasters) this.scheduleDisasters();
      const dis = this.disaster ? this.disaster() : null;
      const DX = dis ? D.DISASTERS[dis] : null;
      s.tonight = Math.round(this.nightStrength(s.sDay) * (SHELTERS[s.shelter.id].zMult || 1) * (DX ? DX.mult : 1) * (this.abilityLv && this.abilityLv('mind') >= 3 ? 0.9 : 1));
      if (s.sDay > 1) this.decaySites();
      this.rollWeather();
      if (dis === 'acid') { s.today.rain = 1; s.today.weather = '酸雨'; }
      else if (dis === 'cold') { s.today.rain = 0; s.today.weather = '极寒'; }
      else if (dis === 'heat') { s.today.rain = 0; s.today.weather = '酷暑'; }
      if (this.disasterMorning) await this.disasterMorning();
      if (s.today.rain && dis !== 'acid') { this.addWater(2); this.log('🌧️ 下着小雨，大家把桶摆在外面接了 2 份水。', 'dim'); }
      if (s.today.weather === '雾') { s.tonight = Math.round(s.tonight * 1.1); this.log('🌫️ 大雾。看不清外面，今晚会更危险。', 'dim'); }
      if (s.sDay === 1) this.log('电网断了。城市在一夜之间安静下来，只剩下嘶吼声。', 'dim');
      if (s.sDay === 3) this.log('自来水停了。从今天起，每一滴水都要精打细算。', 'bad');
      // 被动产出（极寒减半；酸雨时接不到能喝的雨水）
      const half = n => (dis === 'cold' ? Math.floor(n / 2) : n);
      const pur = half(Math.round((this.effN ? this.effN('purifier', 2) : Math.min(2, this.count('purifier'))) * 2));
      if (pur) { this.addWater(pur); this.log(`⚗️ 净水器产出 ${pur} 份饮水。${dis === 'cold' ? '（管子冻住了一半）' : ''}`, 'dim'); }
      if (s.perks.signin) { this.addFood(2); this.addWater(2); this.log('[sys]📅 物资签到卡：食物 +2，饮水 +2。'); }
      if (s.perks.spring) { this.addWater(3); this.healAll(3); this.log('[sys]⛲ 空间灵泉：饮水 +3，全队健康 +3。'); }
      const SH = SHELTERS[s.shelter.id];
      if (SH.water) {
        const w = s.shelter.id === 'tower' && dis === 'acid' ? 0 : half(SH.water);
        if (w) { this.addWater(w); this.log(s.shelter.id === 'farmhouse' ? `🪣 从井里打了 ${w} 份水。` : s.shelter.id === 'boat' ? `🌊 烧开江水，得到 ${w} 份饮水。` : `🌧️ 天台接了 ${w} 份雨水。`, 'dim'); }
      }
      if (SH.food) { if (this.addFresh) this.addFresh(SH.food); else this.addFood(SH.food); this.log(`🎣 船尾的渔网捞上来 ${SH.food} 份鱼。`, 'dim'); }
      const rc = dis === 'acid' ? 0 : half(Math.round(this.effN ? this.effN('raincollector', 2) : Math.min(2, this.count('raincollector'))));
      if (rc) { this.addWater(rc); this.log(`🛢️ 雨水桶收集了 ${rc} 份水。`, 'dim'); }
      const hens = Math.min(6, this.count('chicken'));
      if (hens >= 2 && SHELTERS[s.shelter.id].yard) { const eg = Math.floor(hens / 2); if (this.addFresh) this.addFresh(eg); else this.addFood(eg); this.log(`🐔 母鸡下了 ${eg} 份蛋。`, 'dim'); }
      else if (hens && !SHELTERS[s.shelter.id].yard && !s.flags.henWarn) { s.flags.henWarn = true; this.log('🐔 没有院子，母鸡在屋里乱飞，一个蛋也不下。', 'dim'); }
      if (this.count('drone') && !s.perks.radar) this.log(`🛸 无人机侦察：今晚尸群规模约 ${Math.round(s.tonight / 10) * 10}。`, 'dim');
      if (s.farm > 0 && s.sDay >= s.farmDay + 5) {
        let f = s.farm * (3 + (s.flags.goodSeeds ? 1 : 0)) + this.skillCount('farmer') * 2;
        if (dis === 'acid') f = Math.floor(f / 2);
        if (this.farmMult) f = Math.floor(f * this.farmMult());
        if (this.addFresh) this.addFresh(f); else this.addFood(f); this.log(`🥬 菜地收获了 ${f} 份蔬菜。${dis === 'acid' ? '（酸雨打坏了一半）' : ''}`, 'good');
      } else if (s.farm > 0) this.log(`🌱 菜苗在长，再过 ${s.farmDay + 5 - s.sDay} 天就能收获。`, 'dim');
      if (this.rollRadarDay) this.rollRadarDay();
      if (this.socialMorning) this.socialMorning();
      if (this.radarLevel && this.radarLevel() >= 2) {
        this.log(`[sys]📡 雷达：今晚丧尸强度约 ${s.tonight}。`);
        if (s.sDay % 7 === 0) await this.sys(`⚠ 尸潮预警 ⚠\n\n今晚将有大规模尸群经过，强度约 ${s.tonight}！\n当前防御：${this.defense()}`);
      }
      if (this.coreTip) await this.coreTip();
      if (s.sDay === 15 && !s.flags.baseHint) {
        s.flags.baseHint = true;
        await this.sys('隐藏任务已解锁：【建立幸存者基地】\n\n第 100 天时满足：\n◆ 队员 ≥ 6 人\n◆ 菜地 ≥ 2 级\n◆ 据点建筑 ≥ 3 座（「据点建设」）\n◆ 防御 ≥ 200\n\n即可选择留下，成为一方领袖。\n\n（这个末日有 18 种结局。标题画面的「结局图鉴」里能看到提示。）');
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
      if ((s.ration === 'feast') && (s.feastDays || 0) >= 3) { this.morale(-5); this.log('🍽️ 敞开吃了好几天，突然又要省着吃，大家脸上都挂不住（士气 -5）。', 'bad'); }
      s.ration = k; s.feastDays = 0;
      this.log(`🍽️ 伙食标准改为：${D.RATIONS[k].icon}${D.RATIONS[k].name}。`, D.RATIONS[k].morale < 0 ? 'bad' : 'good');
      this.refresh(); this.save();
    }
    setWaterRule(k) {
      const s = this.s; if (!D.WATER_RULES[k]) return; s.waterRule = k;
      this.log(`💧 用水标准改为：${D.WATER_RULES[k].icon}${D.WATER_RULES[k].name}。`, k === 'save' ? 'bad' : 'good');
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
        this.log(`🍞 食物不够了！${miss} 人份的口粮缺口，所有人都在挨饿（健康 -${dmg}）。`, 'bad');
      } else if (want < nf && R.morale < 0) {
        this.morale(R.morale);
        if (R.hurt) { this.hurt('all', R.hurt, 'starve'); this.log(`💀 断粮保命：每人一天只有几口吃的，所有人都在掉秤（健康 -${R.hurt}）。`, 'bad'); }
        else if (rf <= 0.5) this.log('🍞 紧缩伙食：每人只分到半份口粮，肚子一直在叫。', 'dim');
        if (R.sick && this.sick) s.team.forEach(m => { if (!m.away && Math.random() < R.sick) this.sick(m, 'flu'); });
      }
      else if (want > nf && R.morale > 0) { this.morale(R.morale); if (R.heal) this.healAll(R.heal); }
      if (w < wNeed) {
        fed = false; const miss = Math.min(n, wNeed - w);
        const dmg = Math.round(24 * miss / n) + 5;
        this.hurt('all', dmg, 'thirst'); this.morale(-8 - miss * 2);
        this.log(`💧 水不够了！嘴唇干裂，喉咙像着了火（健康 -${dmg}）。${dis === 'heat' ? '酷暑里，每个人都要多喝半份水。' : ''}`, 'bad');
      }
      if (w >= wNeed && WR.morale) this.morale(WR.morale);
      s._fed = fed;
      // 电力 & 取暖（极寒/寒潮：木炭 > 额外 1 份电 > 人手一个睡袋）
      const cold = !!s.flags.coldTonight;
      let heated = false;
      if (cold && ((s.woodAcc || 0) > 0 || this.count('firewood'))) {
        if (!((s.woodAcc || 0) > 0)) { this.take('firewood', 1); s.woodAcc = 2; }
        s.woodAcc--; heated = true; this.log('🔥 烧着木炭取暖，屋里暖烘烘的。', 'dim');
      }
      const need = 1 + (SHELTERS[s.shelter.id].powerExtra || 0) + (cold && !heated ? 1 : 0);
      const ok = this.usePower(need);
      s.dark = !ok;
      if (!ok && this.count('lantern')) {
        s.dark = false; s.lanternAcc = (s.lanternAcc || 0) + 1;
        if (s.lanternAcc >= 5) { s.lanternAcc = 0; this.take('lantern', 1); }
        this.log('🏮 没有电，但露营灯亮着，屋里还有一点光。', 'dim');
      } else if (!ok) this.morale(-5), this.log('🔌 没有电。黑暗中，大家缩在一起，听着外面的声音。', 'bad');
      if (!ok && cold && !heated) {
        if (this.count('sleepbag') * 2 >= 1 + s.team.length) this.log('🛌 寒气透骨，好在每个人都钻进了睡袋。', 'dim');
        else { const d = dis === 'cold' ? 14 : 10; this.hurt('all', d, 'cold'); if (dis === 'cold') this.morale(-3); this.log(`寒冷让每个人都冻得发抖（健康 -${d}）。木炭、电或者睡袋，总得有一样。`, 'bad'); }
      }
      if (this.count('stove')) {
        this.morale(2); s.stoveAcc = (s.stoveAcc || 0) + 1;
        if (s.stoveAcc >= 6) { s.stoveAcc = 0; this.take('stove', 1); this.log('🔥 用完了一套卡式炉气罐。', 'dim'); }
      }
      if (this.count('vitamin')) {
        this.healAll(2); s.vitAcc = (s.vitAcc || 0) + 1;
        if (s.vitAcc >= 6) { s.vitAcc = 0; this.take('vitamin', 1); }
      }
      // 士气
      this.morale(-3 + Math.min(2, this.skillCount('cook')) * 3 + this.mod('morale') + (SHELTERS[s.shelter.id].morale || 0));
      if (s.morale < (s.rules && s.rules.moraleAt != null ? s.rules.moraleAt : 70) && !(s.rules && s.rules.autoMorale === false)) {
        const id = MORALE_ORDER.find(k => this.count(k) > 0);
        if (id) { this.take(id, 1); this.morale(ITEMS[id].moraleUse); this.log(`${ITEMS[id].icon} 大家分了一${ITEMS[id].unit}${ITEMS[id].name}，脸上有了点笑容。`, 'dim'); }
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
          const how = cures > 0 ? '💚 治愈异能的绿光' : '🩺 医生照着林晓的笔记';
          if (cures > 0) cures--; else notes--;
          p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0;
          this.log(`${how}压住了${p.name}的感染。`, 'good'); return;
        }
        if (this.count('antibiotic')) { this.take('antibiotic', 1); p.ref.infected = 0; if (p.ref === s) s.pInfected = 0; this.log(`💉 ${p.name}用了抗生素，感染得到控制。`, 'good'); return; }
        if (this.count('serum')) { this.take('serum', 1); p.ref.infected = 0; if (p.ref === s) s.pInfected = 0; this.healPerson(p, 40); this.log(`🧪 ${p.name}打了一支免疫血清，感染压下去了（健康 +40）。`, 'good'); return; }
        if (p.ref === s) { s.pInfected++; this.hurt('player', 12, 'infect'); }
        else { p.ref.infected++; p.ref.hp -= 12; }
        this.log(`🩸 ${p.name}的伤口感染在恶化（健康 -12）。需要抗生素！`, 'bad');
      });
    }
    people() {
      const s = this.s;
      const list = [{ name: '你', hp: s.hp, hpMax: s.hpMax, infected: s.pInfected, ref: s, isPlayer: true }];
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
      if (tide) this.log('🧟🧟🧟 尸潮来了！黑压压的尸群像潮水一样涌过街道！', 'big');
      else this.log(this.pick(['🧟 午夜，楼下的嘶吼声越来越近……', '🧟 指甲刮擦铁门的声音响了一整夜。', '🧟 黑暗里，有什么东西在撞门。']));
      const r = await this.io.battle(this.battleParams());
      s.lastWin = !!r.win;
      hid.forEach(m => { this.log(`🐭 ${m.name}躲进了衣柜，一整夜都没出来。`, 'bad'); if (this.reveal) this.reveal(m); m.hide = 0; });
      // 晶核：巨尸、变异体的脑子里才有
      const kb = r.killsBy || {};
      const cores = Math.round((kb.brute || 0) * 0.2 + (kb.mutant || 0) * 0.6 + (tide && r.win ? 1 : 0) - 0.2 + Math.random() * 0.4);
      if (cores > 0 && this.gainCores) this.gainCores(cores, '天亮后从尸堆里挖出');
      const c2 = Math.round((kb.mutant || 0) * 0.25 - 0.3 + Math.random() * 0.5);
      if (c2 > 0 && this.gainCores) this.gainCores(c2, '变异体的脑子里', 2);
      if (kb.king && this.gainCores) this.gainCores(kb.king, '尸王的头颅里', 4);
      if (r.used) {
        const u = r.used;
        if (u.cigarette) this.take('cigarette', u.cigarette);
        if (u.board) this.take('board', u.board);
        if (u.barricade) { this.take('barricade', u.barricade); this.log(`🚧 ${u.barricade} 个拒马被砍烂了。`, 'dim'); }
        if (u.firetrap) { this.take('firetrap', u.firetrap); this.log(`🔥 引燃了 ${u.firetrap} 个燃烧陷阱。`, 'dim'); }
        if (u.flashlight > (this.count('flashlight') && !s.dark ? 1 : 0) && this.count('fireext')) this.take('fireext', 1);
        if (u.bolts) { this.useAmmo('bolts', u.bolts); this.log(`🏹 射出 ${r.shots.bolts} 支弩箭，天亮后捡回 ${r.shots.bolts - u.bolts} 支。`, 'dim'); }
        if (u.ammo) { this.useAmmo('ammo', u.ammo); this.log(`🔫 打掉 ${u.ammo} 发子弹，还剩 ${this.ammoPool('ammo')} 发。`, 'dim'); }
      }
      if (r.playerHurt) { this.hurt('player', r.playerHurt, 'fight'); this.log(`🪓 你冲出去近身搏杀，挂了彩（健康 -${r.playerHurt}）。`, 'bad'); }
      s.stats.kills += r.kills || 0;
      s.flags.mutantTonight = false;
      if (r.win) {
        s.stats.nightsWon++; s.streak++;
        s.shelter.wear += Math.round((1 - r.wallFrac) * 8);
        this.morale(2);
        this.log(`🛡️ 防线守住了！（防御 ${def} vs 丧尸 ${str}）击杀 ${r.kills} 只。${r.wallFrac < 0.6 ? '工事受损严重，需要修补。' : ''}`, 'good');
        if (tide) this.points(20, '击退尸潮');
      } else {
        const diff = r.diff;
        s.stats.nightsLost++; s.streak = 0;
        s.shelter.wear += Math.ceil(diff * 0.35) + 4;
        this.log(`💥 防线被突破了！（防御 ${def} vs 丧尸 ${str}）击杀 ${r.kills} 只，但有丧尸冲进了屋里。`, 'bad');
        this.io.fx('shake'); this.io.sfx('hit');
        const soft = s.builds && s.builds.tunnel ? 0.5 : 1;
        if (soft < 1) this.log('🕳️ 大家退进了逃生地道，损失少了一半。', 'dim');
        const lo = Math.round(diff * 0.3 * soft), hi = Math.round(diff * 0.6 * soft);
        // 平时一晚最多掉 50 血；最后一夜尸王总攻，最多掉 80：带伤迎战的人会死
        const capH = s.sDay >= CONFIG.surviveDays ? 80 : 50;
        this.hurt('player', Math.min(capH, this.rint(lo, hi)), 'zombie');
        s.team.forEach(m => { if (!m.away) m.hp -= Math.min(capH, this.rint(lo, hi)); });
        if (diff > 12 && this.chance(0.3)) {
          const p = this.pick(this.people());
          if (p.isPlayer) s.pInfected = 1; else p.ref.infected = 1;
          this.log(`🩸 ${p.name}被抓伤了，伤口发黑……`, 'bad');
        }
        if (diff > def * 0.4) this.loseSupplies(0.12 * soft, '丧尸冲进屋里，毁掉了');
        this.morale(-5 - Math.min(18, Math.round(diff / 3)));
      }
      if (spyRes === 'inside') {
        s._betrayNight = s.sDay;
        this.loseSupplies(0.2, '黑虎帮趁乱抢走了');
        this.morale(-10); s.flags.gangKnown = true; s.flags.exposed = false; if (this.facMeet) this.facMeet('tiger', '🐯 原来这就是传闻里的黑虎帮。');
        this.log('天亮时，你在雷达上看到他们往城南的方向撤走了。🏴 黑虎帮据点已标记。', 'sys');
      }
      s.flags.insideJob = false;
      s.guard = 0;
    }
    async checkDeath() {
      const s = this.s;
      const dead = s.team.filter(m => m.hp <= 0);
      dead.forEach(m => { s.stats.deaths++; this.morale(-15); this.log(`💀 ${m.name}没能撑过去……`, 'bad'); });
      if (dead.length) s.team = s.team.filter(m => m.hp > 0);
      if (s.hp <= 0 && s.perks.puppet === true) {
        s.perks.puppet = 'used'; s.hp = 40;
        this.io.sfx('glitch');
        this.log('🪆 怀里的替身木偶「咔」地碎成了两半。你又活了过来。', 'sys');
        await this.sys('【替身木偶】已生效。\n\n宿主受到致命伤害，木偶代为承受。\n健康恢复至 40。\n\n这样的好运，只有一次。');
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
      this.log('夜幕降临。', 'dim'); if (this._fold) this._fold = 'night';
      this.consume();
      if (await this.checkDeath()) return;
      await this.nightAttack();
      if (await this.checkDeath()) return;
      if (s.morale <= 0) {
        s.lowMorale++;
        if (s.lowMorale >= 3) { await this.finish('collapse'); return; }
        this.log('😶 士气跌到了谷底。再这样下去，所有人都会崩溃。', 'bad');
      } else s.lowMorale = 0;
      if (this.socialNight) this.socialNight();
      if (s.morale < 25 && s.team.length && this.chance(0.25)) this.memberLeaves();
      if (s.flags.thiefCouple && this.chance(0.15)) { s.flags.thiefCouple = false; this.log('那对情侣半夜偷偷拿走了一些物资，消失了。', 'bad'); s.team = s.team.filter(m => m.name !== '小周' && m.name !== '小林'); this.loseSupplies(0.1, '被偷走'); }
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
        if (SCAV[k].ap > s.ap) { this.io.toast(`需要 ${SCAV[k].ap} 个行动点`); return false; }
      } else {
        sites.sort((a, b) => SCAV[a].ap - SCAV[b].ap || SCAV[a].danger - SCAV[b].danger);
        const opts = sites.map(q => {
          const v = SCAV[q]; const d = dangerOf(q);
          const risk = power >= d * 1.2 ? '安全' : power >= d ? '有风险' : power >= d * 0.7 ? '危险' : '极度危险';
          const st = this.siteStock(q), n = s.scavVisits[q] || 0;
          const left = st > 0.75 ? '充足' : st > 0.45 ? '一般' : st > 0.2 ? '不多了' : '几乎搬空';
          return { pic: 'scav:' + q, label: `${v.icon} ${v.name}${v.ap > 1 ? '（一整天）' : ''}${s.today.life === q ? ' 💓' : ''}`, desc: `危险度 ${d}（${risk}）· 物资 ${this.stockBar(st)} ${Math.round(st * 100)}%（${left}）${n ? ` · 已搜刮 ${n} 次` : ''} · ${v.desc}`, disabled: v.ap > s.ap, reason: v.ap > s.ap ? '需要 2 个行动点' : null };
        });
        opts.push({ label: '算了，不去了', desc: '不消耗行动' });
        const i = await this.choose('外出搜刮', `你的搜刮战力：${power}\n（武器、手电、驾驶、同伴都能提高战力；雷达上可以直接点地点出发）`, opts, '🎒');
        if (i < 0 || i >= sites.length) return false;
        k = sites[i];
      }
      const v = SCAV[k]; const danger = dangerOf(k);
      const life = (tgt && tgt.opts && tgt.opts.life) || s.today.life === k;
      const dis = this.disaster ? this.disaster() : null;
      if (SHELTERS[s.shelter.id].scavStam) { this.stam(-SHELTERS[s.shelter.id].scavStam); this.log(s.shelter.id === 'boat' ? '你们划着小船上了岸。' : '你们沿着堵死的楼梯间一层层往下爬。', 'dim'); }
      if (dis === 'heat') { this.stam(-10); this.log('🔥 四十五度的太阳底下，走两步就一身汗。', 'dim'); }
      if (dis === 'acid') {
        if (this.count('raincoat')) this.log('🧥 酸雨打在雨衣上滋滋作响。还好穿了雨衣。', 'dim');
        else { const h = this.rint(6, 10); this.hurt('player', h, 'acid'); this.log(`☣️ 酸雨灼伤了皮肤（健康 -${h}）。下次记得穿雨衣。`, 'bad'); }
      }
      const dep = this.siteStock(k);
      s.scavVisits[k] = (s.scavVisits[k] || 0) + 1;
      s.stats.scavs++; s.lastScavDay = s.sDay;
      const top = this.weaponObjs()[0];
      if (top && top.ranged) { const n = top.ranged === 'bolts' ? 2 : 4; this.useAmmo(top.ranged, n); this.log(top.ranged === 'bolts' ? `🏹 一路上射出几支弩箭（消耗 ${n} 支）。` : `🔫 开了几枪（消耗 ${n} 发子弹），枪声引来了更多丧尸。`, 'dim'); }
      const roll = power * (0.6 + Math.random() * 0.8);
      let mult, hurt = 0, infect = 0;
      this.log(`${v.icon} 你们摸进了${v.name}。`);
      if (roll >= danger) { mult = 1 + Math.random() * 0.3; this.log(this.pick(['一路上有惊无险。', '你们悄无声息地解决了两只游荡的丧尸。', '运气不错，这里几乎没被人翻过。']), 'good'); }
      else if (roll >= danger * 0.6) { mult = 0.6; hurt = this.rint(8, 18); infect = 0.1; this.log('撤退时被一群丧尸缠上，你挂了彩。', 'bad'); }
      else { mult = 0.25; hurt = this.rint(18, 32); infect = 0.3; this.log('你们被尸群包围，丢下大半物资才拼死逃了回来。', 'bad'); }
      // 搬走多少取决于这次顺不顺利：顺利能拿走三成，狼狈逃跑只拿走一点
      s.scavStock[k] = Math.max(0.03, this.rawStock(k) - (mult >= 1 ? 0.3 : mult >= 0.6 ? 0.18 : 0.08));
      if (dep < 0.25) this.log('这里已经被翻得底朝天了，能拿的东西不多。', 'dim');
      mult *= dep;
      if (s.perks.scavenger) mult *= 1.3;
      if (k === 'super' && s.flags.superCode && mult > 0.2) { s.flags.superCode = false; mult *= 2; this.log('🔐 你输入孙经理给的密码，后仓的门「嘀」地一声开了。', 'good'); }
      const got = [];
      const fd = Math.round(this.rint(v.food[0], v.food[1]) * mult); if (fd) { this.addFood(fd); got.push(`🍞食物 ${fd} 份`); }
      const wt = Math.round(this.rint(v.water[0], v.water[1]) * mult); if (wt) { this.addWater(wt); got.push(`💧饮水 ${wt} 份`); }
      v.loot.forEach(([id, a, b]) => { const n = randRound(this.rint(a, b) * mult); if (n > 0) { const g = this.add(id, n); if (g) got.push(`${ITEMS[id].icon}${ITEMS[id].name}×${g}`); } });
      this.log(got.length ? `收获：${got.join('、')}` : '一无所获。', got.length ? 'good' : 'dim');
      if (hurt) { this.hurt('player', hurt, 'zombie'); this.log(`你受伤了（健康 -${hurt}）。`, 'bad'); if (this.chance(infect * (this.count('gasmask') ? 0.5 : 1))) { s.pInfected = 1; this.log('🩸 伤口开始发黑……你被感染了。', 'bad'); } }
      if (k === 'clinic' && s.sDay >= 5 && !s.flags.clinicChip && mult > 0.4 && this.chance(0.4)) {
        s.flags.clinicChip = true;
        this.log('在院长办公室的保险柜里，你发现了一块会发光的金属片，上面刻着「#0427」。', 'event');
        await this.fragment('社区医院的保险柜');
      }
      if (k === 'lab' && !s.flags.labDone && mult > 0.4) {
        s.flags.labDone = true;
        this.log('研究所的地下三层，所有的屏幕都亮着同一行字：「观测样本 #0427 · 进度 87%」。', 'event');
        this.log('培养舱旁边的控制台上，嵌着一块和你脑海中系统界面一模一样颜色的碎片。', 'event');
        await this.fragment('生物研究所');
      }
      if (k === 'police' && s.flags.armoryKey && !s.flags.armoryUsed && roll >= danger * 0.6) {
        s.flags.armoryUsed = true; this.add(this.count('pistol') ? 'ammo' : 'pistol', 1); this.add('ammo', 3); this.add('armor', 1);
        this.log('🔑 刘警官的钥匙打开了枪械室：手枪、三盒子弹、一件防刺背心。', 'good');
      }
      // 晶核：危险的地方有巨尸
      if (this.scavHook) await this.scavHook(k, roll >= danger, roll >= danger * 0.6);
      if (roll >= danger * 0.6 && (danger >= 40 || k === 'lab') && this.gainCores && this.chance(k === 'lab' ? 1 : 0.35)) this.gainCores(k === 'lab' ? 2 : 1, '你从一只巨尸的脑袋里挖出');
      if (roll >= danger * 0.6 && s.team.length < 11 && (life || this.chance((v.survivor || 0.15) + (this.count('walkie') ? 0.05 : 0) + (s.builds && s.builds.beacon ? 0.08 : 0)))) await this.meetSurvivor();
      else if (life) this.log('💓 你们赶到时，生命信号已经消失了。', 'dim');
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
      const intro = opts.direct ? '门外站着一个风尘仆仆的人。' : this.pick(['回去的路上，你们在一辆翻倒的公交车里发现了一个幸存者。', '你们在超市的冷柜后面，发现了一个缩成一团的人。', '天桥底下，有人冲你们挥着一件衣服。']);
      const i = await this.choose('幸存者', `${intro}\n\n${t.icon} ${t.name}，${t.desc}。战斗力 ${t.combat}${t.skill ? `，${D.SKILLS[t.skill]}` : ''}。\n\n${t.look || 'TA 看起来已经好几天没吃东西了。'}\n\n（人心隔肚皮。带回去之前，你只能看见这些。）`, [
        { label: '带 TA 回去', desc: '多一个帮手，也多一张嘴' },
        { label: '给点吃的，各走各路', desc: '消耗 2 份食物，积分 +10' },
        { label: '离开', desc: '' },
      ], '🧍', opts.direct ? '_door' : '_street', t);
      if (i === 0) { this.recruit(t); this.points(20, '救下幸存者'); }
      else if (i === 1) { this.useFood(2); this.points(10, '善意'); this.log('TA 接过食物，冲你们深深地鞠了一躬。'); }
      else this.log('你们没有停留。');
    }
    async doSurvFortify() {
      const s = this.s; const handy = ((this.hasSkill('handy') ? 1.5 : 1) + this.mod('fortMult')) * (SHELTERS[s.shelter.id].fortMult || 1);
      const opts = [
        { label: '🪵 用 1 套木板加固', desc: `防御 +${Math.round(6 * handy)}（优先修补破损）`, disabled: !this.count('board'), reason: '没有木板' },
        { label: '🔩 用 1 块钢板加固', desc: `防御 +${Math.round(10 * handy)}（优先修补破损）`, disabled: !this.count('steel'), reason: '没有钢板' },
        { label: '🧰 拆家具徒手修补', desc: `修复破损 ${Math.round(5 * handy)} 点（当前破损 ${Math.min(s.shelter.wear, this.structTotal())}）` },
        { label: '算了', desc: '不消耗行动' },
      ];
      const i = await this.choose('加固防御', `当前防御：${this.defense()}`, opts, '🔨');
      if (i === 3 || i < 0) return false;
      let v;
      s.shelter.mats = s.shelter.mats || {};
      if (i === 0) { this.take('board', 1); v = Math.round(6 * handy); s.shelter.mats.board = (s.shelter.mats.board || 0) + 1; }
      else if (i === 1) { this.take('steel', 1); v = Math.round(10 * handy); s.shelter.mats.steel = (s.shelter.mats.steel || 0) + 1; }
      else { const r = Math.min(s.shelter.wear, Math.round(5 * handy)); s.shelter.wear -= r; this.log(`你拆了几个柜子，把破损的地方补上了。修复 ${r} 点。`); return; }
      const rep = Math.min(s.shelter.wear, v); s.shelter.wear -= rep;
      const add = Math.min(v - rep, (this.fortCap ? this.fortCap() : CONFIG.fortCap) - s.shelter.fort); s.shelter.fort += Math.max(0, add);
      this.log(`叮叮当当一下午。${rep ? `修复破损 ${rep} 点，` : ''}防御 +${Math.max(0, add)}。`, 'good');
    }
    structTotal() { const sh = this.s.shelter; let u = 0; Object.keys(sh.upgrades).forEach(k => { u += UPGRADES[k].def || 0; }); return u + sh.fort; }
    async doHeal() {
      const s = this.s;
      const fa = (1 + s.skills.firstaid * 0.3) * (this.hasSkill('medic') ? 1.5 : 1);
      const list = this.people().filter(p => p.hp < p.hpMax || p.infected).sort((a, b) => (b.infected ? 1 : 0) - (a.infected ? 1 : 0) || a.hp / a.hpMax - b.hp / b.hpMax);
      if (!list.length) { this.io.toast('大家都很健康'); return false; }
      const done = [];
      list.slice(0, 2).forEach(p => {
        if (p.infected && this.take('antibiotic', 1)) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; done.push(`${p.name}：抗生素控制住了感染`); }
        else if (p.infected && this.take('serum', 1)) { p.ref.infected = 0; if (p.isPlayer) s.pInfected = 0; this.healPerson(p, 40); done.push(`${p.name}：免疫血清治好了感染`); }
        const lack = p.hpMax - p.ref.hp;
        if (lack <= 0) return;
        if (lack >= 25 && this.take('firstaid', 1)) { this.healPerson(p, 35 * fa); done.push(`${p.name}：急救包 +${Math.round(35 * fa)}`); }
        else if (lack >= 15 && this.take('painkiller', 1)) { this.healPerson(p, 20 * fa); done.push(`${p.name}：止痛药 +${Math.round(20 * fa)}`); }
        else if (this.take('coldmed', 1)) { this.healPerson(p, 12 * fa); done.push(`${p.name}：常用药 +${Math.round(12 * fa)}`); }
        else if (this.take('painkiller', 1)) { this.healPerson(p, 20 * fa); done.push(`${p.name}：止痛药 +${Math.round(20 * fa)}`); }
        else if (this.take('firstaid', 1)) { this.healPerson(p, 35 * fa); done.push(`${p.name}：急救包 +${Math.round(35 * fa)}`); }
        else { this.healPerson(p, 8 * fa); done.push(`${p.name}：简单包扎 +${Math.round(8 * fa)}`); }
      });
      this.log(`🩹 治疗：${done.join('；')}`, 'good');
    }
    async doFarm() {
      const s = this.s; this.take('seeds', 1);
      s.farm++; if (s.farm === 1) s.farmDay = s.sDay;
      this.log(`你们在院子里翻土、播种、挑水。菜地 ${s.farm} 级。${s.farm === 1 ? '5 天后就能收获。' : '产量提高了。'}`, 'good');
    }
    async doRadio() {
      const s = this.s;
      s.radio += (this.hasSkill('tech') || this.mod('radio')) ? 2 : 1;
      if (s.radio >= 2 && !s.flags.rescueKnown) {
        s.flags.rescueKnown = true; s.flags.labKnown = true;
        this.log('杂音里传出清晰的人声：「……第三十天，城东体育场设立救援点……城北生物研究所为疫情源头，禁止靠近……」', 'event');
        this.morale(15); this.points(20, '收到军方广播');
        this.log('解锁搜刮地点：生物研究所。', 'sys');
      } else if (s.radio >= 4 && !s.flags.milContact) {
        s.flags.milContact = true;
        this.log('「收到，收到！你们的坐标已登记，第三十天优先救援。坚持住！」', 'good');
        this.points(30, '与军方取得联系'); this.morale(10);
      } else this.log(this.pick(['电台里只有沙沙的杂音。', '你听到一段断断续续的求救信号，然后是尖叫，然后是寂静。', '某个频段在循环播放一首老歌。你听了很久。']), 'dim');
    }
    async doDrill() {
      const s = this.s; const m = s.team.filter(x => x.combat < 5).sort((a, b) => a.combat - b.combat)[0];
      const up = Math.min(s.flags.drillMaster ? 2 : 1, 5 - m.combat); m.combat += up; this.log(`你带着${m.name}练了一下午劈砍和配合。${m.name}战斗力 +${up}（${m.combat}）。`, 'good');
    }
    async doRest() { this.stam(45); this.healAll(8); this.morale(4); this.log('你们难得睡了个好觉。体力 +45，健康 +8。', 'good'); }

    // ================= 结局 =================
    // 结局选择在 longgame.js 里（按条件列出可选结局）
    async finalEnding() { return this.finish('rescue'); }
    score(id) {
      const s = this.s; const E = D.ENDINGS[id];
      const days = ['rescue', 'base', 'hidden'].indexOf(id) >= 0 ? CONFIG.surviveDays : Math.max(0, s.sDay - 1);
      const parts = [
        ['存活天数', days, days * 12],
        ['囤货总量（格）', s.stats.hoard, Math.round(s.stats.hoard * 1.5)],
        ['救下的人', s.stats.rescued, s.stats.rescued * 25],
        ['存活队员', s.team.length, s.team.length * 15],
        ['累计积分', s.stats.pointsTotal, Math.round(s.stats.pointsTotal * 0.4)],
        ['守住的夜晚', s.stats.nightsWon, s.stats.nightsWon * 4],
        ['完成的队员心愿', s.stats.quests || 0, (s.stats.quests || 0) * 10],
        ['结局加成', E.name, E.bonus],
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
