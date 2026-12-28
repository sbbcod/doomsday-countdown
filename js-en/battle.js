/* 夜袭战斗模型（不碰 DOM）
 * 塔防画面（td.js）和「自动结算」、自动对局（sim.js）都用同一套规则。
 * 坐标：x 从 0（屋内）到 100（街道尽头），墙在 x = K.wallX；3 条路线 lane 0..2
 */
(function (root) {
  'use strict';

  const K = {
    H: 7.5,        // 丧尸强度 → 总血量
    D: 0.3,        // 战力 → 每秒伤害
    W: 10,         // 防御（建筑） → 城墙耐久
    M: 1.2,        // 近战伤害倍率（只能打墙边，但砍得狠）
    RB: 1.3,       // 远程伤害倍率（要消耗弹药，所以更强）
    T: 0.3,        // 工事反击：贴墙的丧尸每秒共承受 防御×T 伤害（尖刺、门缝里捅出去的长矛……）
    wallX: 14,
    spawnX: 100,
    tSpawn: 18,    // 尸群陆续到达的时间
    lit: 0.95,     // 有照明时的命中率
    darkHit: 0.7,  // 停电时的命中率
  };

  const TYPES = {
    walker: { name: 'Zombie', icon: '🧟', hp: 10, speed: 7.5, dmg: 2.2, cost: 10, size: 1 },
    runner: { name: 'Runner', icon: '🧟‍♀️', hp: 7, speed: 13, dmg: 1.6, cost: 9, size: 0.9 },
    brute:  { name: 'Brute', icon: '🧟‍♂️', hp: 36, speed: 5, dmg: 6, cost: 32, size: 1.5 },
    mutant: { name: 'Mutant', icon: '👹', hp: 100, speed: 6, dmg: 12, cost: 90, size: 1.8 },
    king:   { name: 'Zombie King', icon: '👑', hp: 420, speed: 3.6, dmg: 26, cost: 400, size: 2.5 },
  };

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  class Battle {
    // p: { str, sDay, tide, mutant, wall, wire, dark, defenders:[{name,icon,power,isPlayer}], items:{cigarette,board,flashlight}, combat, seed }
    constructor(p) {
      this.p = p;
      this.r = rng(p.seed || Math.floor(Math.random() * 1e9));
      this.t = 0;
      this.wallMax = Math.max(20, Math.round(p.wall * K.W));
      this.wall = this.wallMax;
      this.zombies = []; this.queue = []; this.fires = []; this.fx = [];
      this.kills = 0; this.killsBy = { walker: 0, runner: 0, brute: 0, mutant: 0, king: 0 }; this.breachHp = 0; this.breached = false; this.done = false; this.uid = 1;
      this.stun = 0;
      this.used = { cigarette: 0, board: 0, flashlight: 0, bolts: 0, ammo: 0, barricade: 0, firetrap: 0 };
      this.ammo = { bolts: (p.ammo && p.ammo.bolts) || 0, ammo: (p.ammo && p.ammo.ammo) || 0 };
      this.shots = { bolts: 0, ammo: 0 };
      this.playerHurt = 0;
      this.charges2 = 3;
      this.charges = 8 + (p.combat || 0) * 2;
      this.logs = p.logs || 0;     // 滚木礌石：墙边扎堆时自动砸
      this.fireballs = p.fireballs || 0;   // 火系异能：不消耗烟酒的火球
      this.molotovs = Math.min(3, (p.items && p.items.cigarette) || 0) + this.fireballs;
      this.boards = Math.min(2, (p.items && p.items.board) || 0);
      this.flashes = (p.items && p.items.flashlight) || 0;
      // 守卫：分到三条路线后面
      // 远程（弩/枪）消耗弹药，能打远处；近战只能砍贴到墙边的丧尸（长矛够得更远）
      const RATE = { bolts: 0.75, ammo: 1.1 };
      this.defenders = (p.defenders || []).map((d, i) => ({ ...d, lane: i % 3, slot: Math.floor(i / 3), cd: this.r() * 0.8, rate: d.ranged ? (d.spread ? 0.6 : RATE[d.ranged]) : 1.1, reach: d.reach || 6 }));
      if (p.turret) this.defenders.push({ name: 'Repeating crossbow', turret: true, power: 14, wv: 14, ranged: 'bolts', rate: 1, lane: 1, slot: 0, cd: 0.5, reach: 6 });
      // 拒马：堵路，丧尸要先砍烂
      this.barriers = [];
      for (let i = 0; i < Math.min(3, p.barricades || 0); i++) this.barriers.push({ x: 24 + (i % 2) * 5, lane: [1, 0, 2][i], hp: 70, maxHp: 70 });
      // 燃烧陷阱：尸群经过时自动引燃
      this.firetraps = [];
      for (let i = 0; i < Math.min(3, p.firetraps || 0); i++) this.firetraps.push({ x: 50 + i * 9, lane: [1, 2, 0][i], armed: true });
      // 陷阱（铁丝网）
      this.traps = [];
      for (let i = 0; i < Math.min(5, p.wire || 0); i++) this.traps.push({ x: 30 + i * 11, lane: i % 3, kind: 'wire' });
      for (let i = 0; i < Math.min(5, p.spikes || 0); i++) this.traps.push({ x: 36 + i * 11, lane: (i + 1) % 3, kind: 'spike' });
      this.buildQueue();
    }

    buildQueue() {
      const p = this.p; const day = p.sDay || 1;
      let budget = Math.max(20, p.str * K.H);
      const span = K.tSpawn * (p.tide ? 1.15 : 1);
      const pickType = () => {
        const w = [['walker', 10], ['runner', day >= 4 ? (day >= 21 ? 6 : 4) : 0], ['brute', day >= 8 ? (p.tide ? 4 : 2) + (day >= 41 ? 1 : 0) : 0]];
        let t = 0; w.forEach(x => { t += x[1]; }); let x = this.r() * t;
        for (const [k, v] of w) { x -= v; if (x <= 0) return k; } return 'walker';
      };
      if (p.mutant || (p.tide && day >= 14)) { this.queue.push({ type: 'mutant', t: span * 0.85 }); budget -= TYPES.mutant.hp; }
      // 第三幕：尸潮里混进第二只变异体；最后一夜尸王压阵
      if (p.tide && day >= 35) { this.queue.push({ type: 'mutant', t: span * 0.55 }); budget -= TYPES.mutant.hp; }
      if (p.king) { this.queue.push({ type: 'king', t: span * 0.7 }); budget -= TYPES.king.hp; }
      while (budget > 0) {
        const k = pickType();
        this.queue.push({ type: k, t: this.r() * span });
        budget -= TYPES[k].hp;
      }
      this.queue.sort((a, b) => a.t - b.t);
      this.total = this.queue.length;
    }

    spawn(q) {
      const T = TYPES[q.type];
      this.zombies.push({ id: this.uid++, type: q.type, hp: T.hp, maxHp: T.hp, x: K.spawnX + this.r() * 6, lane: Math.floor(this.r() * 3), jitter: this.r() - 0.5, speed: T.speed * (0.85 + this.r() * 0.3) * (this.p.wade ? 0.7 : 1), dmg: T.dmg, atWall: false, hitT: 0 });
    }

    damage(z, n, kind) {
      if (z.hp <= 0) return;
      z.hp -= n; z.hitT = 0.15;
      this.fx.push({ k: 'dmg', x: z.x, lane: z.lane, n: Math.round(n), t: 0.7, kind });
      if (z.hp <= 0) { this.kills++; this.killsBy[z.type] = (this.killsBy[z.type] || 0) + 1; this.fx.push({ k: 'die', x: z.x, lane: z.lane, id: z.id, type: z.type, jitter: z.jitter, icon: TYPES[z.type].icon, t: 0.6 }); }
    }

    step(dt) {
      if (this.done) return;
      this.t += dt;
      while (this.queue.length && this.queue[0].t <= this.t) this.spawn(this.queue.shift());
      if (this.stun > 0) this.stun -= dt;
      // 移动 & 攻城
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        if (z.hitT > 0) z.hitT -= dt;
        if (this.stun > 0) continue;
        const on = this.traps.filter(t => t.lane === z.lane && Math.abs(t.x - z.x) < 4);
        const trap = on.some(t => t.kind === 'wire');
        z.slowed = trap;
        if (trap) this.damage(z, 1.5 * dt, 'trap');
        if (on.some(t => t.kind === 'spike')) this.damage(z, 4 * dt, 'trap');
        // 被拒马挡住
        const bar = this.barriers.find(b => b.hp > 0 && b.lane === z.lane && z.x > b.x && z.x - b.x < 3);
        z.atBar = bar || null;
        if (bar) {
          z.atWall = false;
          bar.hp -= z.dmg * dt;
          if (bar.hp <= 0) { this.used.barricade++; this.fx.push({ k: 'break', x: bar.x, lane: bar.lane, t: 0.8 }); }
          continue;
        }
        if (!this.breached && z.x <= K.wallX) {
          z.atWall = true; this.wall -= z.dmg * dt;
          if (this.p.efence) { this.damage(z, 5 * dt, 'shock'); if (this.r() < dt * 3) this.fx.push({ k: 'spark', x: z.x, lane: z.lane, t: 0.25 }); }
          if (this.p.flamer) { this.damage(z, 6 * dt, 'fire'); if (this.r() < dt * 4) this.fx.push({ k: 'spark', x: z.x + 1, lane: z.lane, t: 0.3 }); }
          if (this.wall <= 0) { this.wall = 0; this.breached = true; this.fx.push({ k: 'breach', t: 1.5 }); }
        } else {
          z.atWall = false;
          z.x -= z.speed * dt * (trap ? 0.5 : 1);
          if (this.breached && z.x <= 2) { this.breachHp += Math.max(0, z.hp); z.hp = 0; z.inside = true; }
        }
      }
      // 滚木礌石：某条路线墙边挤了 4 只以上，就砸下去
      if (this.logs > 0 && !this.breached) {
        for (let ln = 0; ln < 3 && this.logs > 0; ln++) {
          const pile = this.zombies.filter(z => z.hp > 0 && z.atWall && z.lane === ln);
          if (pile.length >= 4) { this.logs--; this.used.logs = (this.used.logs || 0) + 1; pile.forEach(z => this.damage(z, 40, 'log')); this.fx.push({ k: 'break', x: K.wallX + 2, lane: ln, t: 0.9 }); }
        }
      }
      // 工事反击
      if (!this.breached) {
        const at = this.zombies.filter(z => z.hp > 0 && z.atWall);
        if (at.length) { const per = this.p.wall * K.T * dt / at.length; at.forEach(z => this.damage(z, per, 'wall')); }
      }
      // 燃烧陷阱
      for (const ft of this.firetraps) {
        if (!ft.armed) continue;
        const near = this.zombies.filter(z => z.hp > 0 && z.lane === ft.lane && Math.abs(z.x - ft.x) < 6);
        if (near.length >= 3 || near.some(z => z.type === 'brute' || z.type === 'mutant' || z.type === 'king')) {
          ft.armed = false; this.used.firetrap++;
          this.fires.push({ x: ft.x, lane: ft.lane, t: 4 }); this.fx.push({ k: 'boom', x: ft.x, lane: ft.lane, t: 0.6 });
        }
      }
      // 燃烧瓶火焰
      for (const f of this.fires) {
        f.t -= dt;
        for (const z of this.zombies) if (z.hp > 0 && Math.abs(z.x - f.x) < 9 && Math.abs(z.lane - f.lane) <= 1) this.damage(z, 14 * dt, 'fire');
      }
      this.fires = this.fires.filter(f => f.t > 0);
      // 守卫开火：优先打离墙最近的
      const hit = this.p.dark ? K.darkHit : this.p.searchlight ? 1 : K.lit;
      const rangedBonus = K.RB * (this.p.holes ? 1.25 : 1) * (this.p.searchlight && !this.p.dark ? 1.1 : 1);
      for (const d of this.defenders) {
        d.cd -= dt;
        if (d.cd > 0) continue;
        // 没弹药了：弩当棍子、枪当锤子
        if (d.ranged && this.ammo[d.ranged] <= 0 && !d.dry) {
          d.dry = true; d.power = Math.max(2, d.power - (d.wv || 0) + 2); d.rate = 1.1;
          if (!d.turret) this.fx.push({ k: 'dry', from: d, ammo: d.ranged, t: 1.6 });
        }
        if (d.turret && d.dry) { d.cd = 99; continue; }
        const ranged = d.ranged && !d.dry;
        const reach = ranged ? 999 : d.reach;
        let best = null;
        for (const z of this.zombies) { if (z.hp > 0 && z.x < 96 && z.x <= K.wallX + reach && (!best || z.x < best.x)) best = z; }
        if (!best) { d.cd = 0.2; continue; }
        d.cd = 1 / d.rate;
        if (ranged) {
          this.ammo[d.ranged]--; this.shots[d.ranged]++;
          const ok = this.r() < hit;
          this.fx.push({ k: 'shot', from: d, x: best.x, lane: best.lane, ok, ammo: d.ranged, t: 0.14 });
          if (ok) {
            const dmg = d.power * K.D / d.rate * rangedBonus;
            this.damage(best, dmg, 'shot');
            if (d.spread) this.zombies.filter(z => z !== best && z.hp > 0 && z.lane === best.lane && Math.abs(z.x - best.x) < 10).slice(0, 2).forEach(z => this.damage(z, dmg * 0.6, 'shot'));
          }
        } else {
          this.fx.push({ k: 'swing', from: d, x: best.x, lane: best.lane, t: 0.2 });
          this.damage(best, d.power * K.D * K.M / d.rate, 'melee');
        }
      }
      this.zombies = this.zombies.filter(z => z.hp > 0);
      for (const f of this.fx) f.t -= dt;
      this.fx = this.fx.filter(f => f.t > 0);
      if (!this.queue.length && !this.zombies.length) this.done = true;
      if (this.t > 240) this.done = true;
    }

    // ----- 玩家操作 -----
    snipe(zid) {
      if (this.charges <= 0) return false;
      const z = this.zombies.find(q => q.id === zid); if (!z) return false;
      this.charges--;
      this.damage(z, 6 + (this.p.combat || 0) * 2, 'snipe');
      return true;
    }
    molotov(x, lane) {
      if (this.molotovs <= 0) return false;
      this.molotovs--; if (this.fireballs > 0) this.fireballs--; else this.used.cigarette++;
      this.fires.push({ x, lane, t: 3.5 });
      this.fx.push({ k: 'boom', x, lane, t: 0.5 });
      return true;
    }
    repair() {
      if (this.boards <= 0 || this.breached) return false;
      this.boards--; this.used.board++;
      this.wall = Math.min(this.wallMax, this.wall + 6 * K.W);
      this.fx.push({ k: 'repair', t: 0.8 });
      return true;
    }
    // 冲出去近战：砍翻墙边的一片丧尸，但自己会挂彩
    charge() {
      if (this.charges2 <= 0) return false;
      const near = this.zombies.filter(z => z.hp > 0 && z.x <= K.wallX + 12);
      if (!near.length) return false;
      this.charges2--;
      near.forEach(z => this.damage(z, 14 + (this.p.combat || 0) * 3, 'melee'));
      if (!this.p.tough) this.playerHurt = Math.min(30, this.playerHurt + Math.min(18, near.length * 3));
      this.fx.push({ k: 'charge', t: 0.5 });
      return true;
    }
    flash() {
      if (this.flashes <= 0) return false;
      this.flashes--; this.used.flashlight++;
      this.stun = 3;
      this.fx.push({ k: 'flash', t: 0.6 });
      return true;
    }

    result() {
      return {
        win: !this.breached,
        wallFrac: this.wall / this.wallMax,
        breachHp: this.breachHp,
        diff: this.breached ? Math.max(6, Math.round(this.breachHp / K.H) + 6) : 0,
        kills: this.kills, killsBy: Object.assign({}, this.killsBy),
        used: Object.assign({}, this.used, { bolts: this.shots.bolts - Math.floor(this.shots.bolts / 2), ammo: this.shots.ammo }),
        shots: this.shots,
        playerHurt: this.playerHurt,
      };
    }

    // 快进到结束
    finish() { let n = 0; while (!this.done && n++ < 5000) { this.autoSkills(); this.step(0.1); } return this.result(); }
    // 自动结算时：火系异能的火球会自动扔向贴墙的尸群（烟酒做的燃烧瓶不会自动用）
    autoSkills() {
      if (this.fireballs <= 0) return;
      const near = this.zombies.filter(z => z.hp > 0 && z.x <= K.wallX + 10);
      if (near.length >= 4) this.molotov(near[0].x + 3, near[0].lane);
    }
  }

  Battle.auto = p => new Battle(p).finish();
  Battle.K = K;
  Battle.TYPES = TYPES;
  root.GameBattle = Battle;
})(typeof window !== 'undefined' ? window : globalThis);
