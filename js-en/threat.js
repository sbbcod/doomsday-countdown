/* 威胁与资源：晶核分四阶、夜晚节奏（平静夜 / 零星骚扰 / 夜袭 / 尸潮）、
 * 地图上的威胁（游荡尸群、尸窝、变异巢穴、尸王前哨）和主动清剿、
 * 废料与拆解废墟、废料加工、回收、建材堆放区、「去哪找」提示。
 * 在 work.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const { ITEMS, SCAV, CONFIG } = D;
  const LAST = CONFIG.surviveDays;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = L => L[Math.floor(Math.random() * L.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const built = (s, k) => !!(s.builds && s.builds[k]);
  const names = L => L.map(m => m.name).join(', ');

  // ======================= 晶核分四阶 =======================
  D.CORE_TIERS = [null,
    { name: 'Tier 1 core', icon: '⚪', pts: 8 },
    { name: 'Tier 2 core', icon: '🔵', pts: 30 },
    { name: 'Tier 3 core', icon: '🟣', pts: 100 },
    { name: 'Tier 4 core', icon: '🟡', pts: 300 }];
  D.ABILITY_COST = [3, 3, 2];      // 觉醒 / Lv2 / Lv3 要几颗
  D.ABILITY_TIER = [1, 2, 3];      // 分别要几阶的

  // ======================= 地图威胁 =======================
  D.THREATS = {
    horde:    { name: 'Wandering horde', icon: '🧟', base: 20, per: 0.6, ap: 1, desc: 'Slowly heading for your base. Leave it alone and it arrives as a night raid' },
    den:      { name: 'Zombie den', icon: '🕳️', base: 40, per: 0.8, ap: 1, desc: 'A nest where zombies gather. It keeps growing and sends out a new horde every few days' },
    lair:     { name: 'Mutant lair', icon: '🧬', base: 75, per: 1.0, ap: 2, desc: 'Mutants hatch here. As long as it stands, raids will include mutants' },
    vanguard: { name: 'Zombie King outpost', icon: '👑', base: 130, per: 1.1, ap: 2, desc: 'The Zombie King\'s vanguard. Take it out and the King will be much weaker on the final night' },
  };
  D.MATERIALS = ['board', 'steel', 'scrap', 'wire'];   // 放在建材堆放区、不占仓库的东西
  // 废料加工：[没有工坊, 有工坊] 几堆废料换 1 份
  D.SCRAP_RECIPES = { board: [4, 3], steel: [7, 5], parts: [5, 4] };

  Object.assign(P, {
    // ---------------- 晶核 ----------------
    coreCount(t) { const s = this.s; if (!s) return 0; return (t || 1) === 1 ? (s.cores || 0) : (s['cores' + t] || 0); },
    addCoreN(t, n) { const s = this.s; if ((t || 1) === 1) s.cores = (s.cores || 0) + n; else s['cores' + t] = (s['cores' + t] || 0) + n; },
    coreText() { return [1, 2, 3, 4].filter(t => this.coreCount(t)).map(t => `${D.CORE_TIERS[t].icon} ${this.coreCount(t)}`).join(' ') || '0'; },
    coreAny() { return [1, 2, 3, 4].some(t => this.coreCount(t) > 0); },
    // 高阶拆成 3 颗低一阶的
    breakCore(t) {
      const s = this.s; if (this.busy || t < 2 || this.coreCount(t) < 1) return;
      this.addCoreN(t, -1); this.addCoreN(t - 1, 3);
      this.log(`💎 A ${D.CORE_TIERS[t].name} shattered into 3 ${D.CORE_TIERS[t - 1].name}.`, 'sys'); this.refresh(); this.save();
    },

    // ---------------- 夜晚 ----------------
    nightLabel() {
      const s = this.s; const t = (s.today && s.today.night) || 'raid';
      return { quiet: '😴 Quiet', harass: '🧟 A few stragglers', raid: '⚠️ Raid', tide: '🌊 Horde tide' }[t];
    },
    planNight() {
      const s = this.s; const n = s.sDay;
      const arrive = (s.threats || []).filter(t => t.kind === 'horde' && t.eta <= 0);
      let type;
      if (n % 7 === 0 || n >= LAST) type = 'tide';
      else if (arrive.length) type = 'raid';
      else {
        const nz = this.noise ? this.noise() : 0, sm = this.smell ? this.smell() : 0;
        const dens = (s.threats || []).filter(t => t.kind !== 'horde').length;
        const pr = Math.min(0.4, 0.12 + Math.max(0, nz - 2) * 0.05 + (sm >= 4 ? 0.04 : 0) + n * 0.001 + dens * 0.03);
        const r = Math.random();
        type = r < pr ? 'raid' : r < pr + 0.42 ? 'harass' : 'quiet';
      }
      s.today.night = type;
      if (type === 'raid') {
        const add = arrive.reduce((a, t) => a + t.size, 0);
        if (arrive.length) s.today.hordeBase = s.tonight;   // 白天把这群清掉的话，今晚按这个数重算
        s.tonight = Math.round(s.tonight * (1.15 + Math.min(0.5, add * 0.12)));
        arrive.forEach(t => { t.hit = 1; });
        if (arrive.length) this.log(`⚠️ The horde on the radar (size ${add}) has reached the end of the street. Tonight will be a hard fight.`, 'bad');
      }
      if ((type === 'raid' || type === 'tide') && (s.threats || []).some(t => t.kind === 'lair')) s.flags.mutantTonight = true;
      if ((s.threats || []).some(t => t.kind === 'vanguard') && type !== 'quiet') s.tonight = Math.round(s.tonight * 1.1);
    },
    async quietNight(type) {
      const s = this.s;
      s.guard = 0; s.flags.mutantTonight = false; s.flags.insideJob = false;
      if (type === 'quiet') {
        this.log(pickOne(['😴 A rare quiet night. A few groans in the distance, but nothing comes close.', '😴 The wind is strong tonight and scatters the zombies\' noise. Everyone gets a full night\'s sleep.', '😴 The moon is bright. The night watch says they didn\'t see so much as a rat all night.']), 'dim');
        this.healAll(2); this.morale(1);
        s.team.forEach(m => { m.tired = Math.max(0, (m.tired || 0) - 10); });
        s.stats.quietNights = (s.stats.quietNights || 0) + 1; s.streak = (s.streak || 0) + 1;
        return;
      }
      // 零星骚扰：自动结算
      const str = Math.round(s.tonight * 0.3); const def = this.defense(); const k = rint(2, 6);
      s.stats.kills += k;
      if (def >= str) {
        const w = rint(0, 2); s.shelter.wear += w; s.streak = (s.streak || 0) + 1;
        this.log(`🧟 A few zombies wandered around outside and the night watch took care of them (killed ${k}). ${w ? `The door has a few new claw marks (damage +${w}).` : ''}`, 'dim');
      } else {
        const w = rint(3, 6); s.shelter.wear += w; s.streak = 0; const p = pickOne(this.people()); const h = rint(4, 10);
        this.hurt(p.isPlayer ? 'player' : p.ref.uid, h, 'zombie');
        this.log(`🧟 A small group of zombies broke a window; ${p.name} got hurt (health -${h}, damage +${w}). Killed ${k}.`, 'bad');
      }
      if (Math.random() < 0.08) this.gainCores(1, 'a brute at the door', 1);
    },

    // ---------------- 地图威胁 ----------------
    threatDanger(t) { const T = D.THREATS[t.kind]; return Math.round((T.base + this.s.sDay * T.per) * (1 + (t.size - 1) * 0.2)); },
    threatLv(t) { return t.kind === 'horde' ? (t.size >= 3 ? 2 : 1) : t.kind === 'den' ? (t.size >= 4 ? 3 : 2) : t.kind === 'lair' ? 3 : 4; },
    spawnThreat(kind, o) {
      const s = this.s; s.threats = s.threats || [];
      const t = Object.assign({ id: s.uid++, kind, size: 1, a: rint(0, 359), d: 0.6 + Math.random() * 0.3, born: s.sDay }, o || {});
      if (kind === 'horde' && t.eta == null) t.eta = rint(3, 5);
      if (kind === 'horde') t.d = clamp(0.22 + t.eta * 0.15, 0.25, 0.97);
      s.threats.push(t); return t;
    },
    threatMorning() {
      const s = this.s; const n = s.sDay; s.threats = s.threats || [];
      s.threats = s.threats.filter(t => !t.hit);
      const act = n >= 76 ? 4 : n >= 51 ? 3 : n >= 26 ? 2 : 1;
      s.threats.forEach(t => {
        if (t.kind === 'horde') { t.eta--; t.d = clamp(0.22 + t.eta * 0.15, 0.12, 0.97); }
        else if (t.kind === 'den') {
          if ((n - t.born) % 5 === 4 && t.size < 5) t.size++;
          if ((n - t.born) % 6 === 5 && s.threats.filter(x => x.kind === 'horde').length < 3) { const h = this.spawnThreat('horde', { size: Math.min(4, t.size), eta: 3, a: t.a + rint(-15, 15) }); h.from = t.id; this.log(`🕳️ Radar: another horde poured out of the ${D.THREATS.den.name} (size ${h.size}) and is heading this way.`, 'bad'); }
        } else if (t.kind === 'lair' && (n - t.born) % 7 === 6 && s.threats.filter(x => x.kind === 'horde').length < 3) this.spawnThreat('horde', { size: 3, eta: 3, a: t.a });
      });
      const hordes = s.threats.filter(t => t.kind === 'horde').length;
      if (n >= 2 && hordes < 2 + (act >= 3 ? 1 : 0) && Math.random() < 0.18 + act * 0.04) {
        const t = this.spawnThreat('horde', { size: clamp(rint(1, 2) + Math.floor((act - 1) / 2), 1, 4) });
        if (this.radarLevel && this.radarLevel() >= 2) this.log(`📡 Radar: a wandering horde (size ${t.size}) has appeared ${t.eta} ${(t.eta) == 1 ? 'day' : 'days'} away.`, 'sys');
      }
      if (n >= 15 && s.threats.filter(t => t.kind === 'den').length < (act >= 3 ? 2 : 1) && Math.random() < 0.04 + act * 0.01) { this.spawnThreat('den'); this.log('🕳️ A new zombie den showed up on the radar. Take it out early, or it will keep growing.', 'bad'); }
      if (n >= 45 && !s.threats.some(t => t.kind === 'lair') && !(s.flags.lairsCleared >= 2) && Math.random() < 0.05) { this.spawnThreat('lair', { d: 0.75 }); this.log('🧬 A mutant lair has formed in the west of the city. From now on, raids will include mutants.', 'bad'); }
      if (n >= 80 && !s.flags.vanguardDone && !s.threats.some(t => t.kind === 'vanguard')) { this.spawnThreat('vanguard', { d: 0.85, size: 2 }); this.log('👑 The Zombie King\'s outpost has appeared in the north. They are clearing the way for the final night.', 'big'); }
      // 废墟慢慢会多出能拆的东西
      s.ruins = Math.min(1, this.ruins() + 0.01);
      // 据点每两天自然老化一点（寒冬更快）
      if (n % 2 === 0) s.shelter.wear += n >= 51 && n < 76 ? 2 : 1;
    },
    squadMembers() { return this.s.team.filter(m => this.canWork(m) && m.hp >= m.hpMax * 0.5 && !m.infected).sort((a, b) => (b.combat || 0) - (a.combat || 0)); },
    squadPower(L) {
      const s = this.s; const keep = s.team; let p;
      s.team = []; try { p = this.scavPower(); } finally { s.team = keep; }
      const w = this.weaponObjs().slice(1);   // 你拿最好的那把，剩下的分给队员
      return Math.round(p + L.reduce((a, m, i) => a + ((m.combat || 0) * 5 + 8 + (m.skill === 'soldier' ? 5 : 0) + (w[i] ? w[i].v : 0)) * ((m.tired || 0) >= 60 ? 0.8 : 1), 0));
    },
    async doClear(id) {
      const s = this.s; const t = (s.threats || []).find(x => x.id === id); if (!t) return false;
      const T = D.THREATS[t.kind]; const dg = this.threatDanger(t);
      const ms = this.squadMembers(); const opts = []; const squads = [];
      for (let k = 0; k <= Math.min(4, ms.length); k++) {
        const L = ms.slice(0, k); const pw = this.squadPower(L);
        const risk = pw >= dg * 1.2 ? 'easy win' : pw >= dg ? 'should win' : pw >= dg * 0.75 ? 'Risky' : 'suicidal';
        squads.push(L);
        opts.push({ label: k ? `Bring ${names(L)}` : 'Just you', desc: `Squad strength ${pw} / Danger ${dg} (${risk})` });
      }
      opts.push({ label: 'Never mind', desc: 'Costs no action' });
      const i = await this.choose(`Clear · Lv${this.threatLv(t)} ${T.name}`, `${T.icon} ${T.desc}.\nSize ${t.size}${t.kind === 'horde' ? ` · about ${Math.max(0, t.eta)} ${(Math.max(0, t.eta)) == 1 ? 'day' : 'days'} from your door` : ''}.\n\nThe more people you bring, the safer it is, but they'll get tired and may get hurt. A win gets you cores (stronger enemies drop higher tiers), scrap, and new ruins to salvage.`, opts, '⚔️');
      if (i < 0 || i >= squads.length) return false;
      const L = squads[i]; const pw = this.squadPower(L); const roll = pw * (0.6 + Math.random() * 0.8);
      const lv = this.threatLv(t);
      const top = this.weaponObjs()[0]; if (top && top.ranged) this.useAmmo(top.ranged, top.ranged === 'bolts' ? 3 : 5);
      if (top && this.wearItem) this.wearItem(top.key, 2.5);
      L.forEach(m => { m.tired = Math.min(100, (m.tired || 0) + 20); });
      const hurtAll = (a, b, inf) => {
        const h = rint(a, b); this.hurt('player', h, 'zombie');
        L.forEach(m => { m.hp = Math.max(1, m.hp - rint(a, b)); if (inf && Math.random() < inf) { m.infected = Math.max(1, m.infected || 0); this.log(`🩸 ${m.name} got bitten.`, 'bad'); } });
        if (inf && Math.random() < inf * (this.count('gasmask') ? 0.5 : 1)) { s.pInfected = 1; this.log('🩸 You got scratched and the wound is turning black...', 'bad'); }
        return h;
      };
      const who = L.length ? `You and ${names(L)}` : 'You';
      this.log(`⚔️ ${who} move in on the ${T.icon}${T.name} (danger ${dg}, squad strength ${pw}).`, 'event');
      let won = false;
      if (roll >= dg) {
        won = true; const h = roll < dg * 1.2 ? hurtAll(3, 8, 0) : 0;
        this.log(`✅ Cleared the ${T.name} cleanly. ${h ? ` (your health -${h})` : ''}`, 'good');
      } else if (roll >= dg * 0.7) {
        const h = hurtAll(8, 16, 0.1);
        if (t.size > 1) { t.size--; this.log(`⚠️ A brutal fight (your health -${h}). ${T.name} was partly scattered; size down to ${t.size}.`, 'bad'); }
        else { won = true; this.log(`⚠️ A costly win (your health -${h}); ${T.name} is cleared.`, 'good'); }
      } else {
        const h = hurtAll(14, 26, 0.2); this.morale(-3);
        this.log(`💥 You got surrounded and had to retreat (your health -${h}). ${T.name} is still there.`, 'bad');
      }
      const k = rint(4, 9) * t.size * lv; s.stats.kills += k;
      if (won) {
        s.threats = s.threats.filter(x => x !== t);
        if (t.hit && s.today.hordeBase && s.today.night === 'raid') {
          const left = s.threats.filter(x => x.kind === 'horde' && x.hit); const add2 = left.reduce((a, x) => a + x.size, 0);
          if (left.length) s.tonight = Math.round(s.today.hordeBase * (1.15 + Math.min(0.5, add2 * 0.12)));
          else { s.tonight = s.today.hordeBase; s.today.night = 'harass'; delete s.today.hordeBase; this.log('✅ You cut off the horde that was due tonight. Only a few stragglers are left.', 'good'); }
        }
        s.stats.cleared = (s.stats.cleared || 0) + 1;
        s.ruins = Math.min(1, this.ruins() + 0.15);
        const sc = rint(1, 3) * lv; this.add('scrap', sc);
        const c = { horde: lv >= 2 ? [[1, 1], [2, Math.random() < 0.45 ? 1 : 0]] : [[1, t.size >= 2 ? 1 : rint(0, 1)]],
          den: lv >= 3 ? [[3, 1], [2, 1], [1, 2]] : [[2, rint(1, 2)], [1, 2]],
          lair: [[3, 1 + (Math.random() < 0.3 ? 1 : 0)], [2, 1]],
          vanguard: [[4, 1], [3, 1]] }[t.kind];
        c.forEach(([tier, n]) => { if (n > 0) this.gainCores(n, `${T.name} dug out of the`, tier); });
        this.points(10 * lv * t.size, `Cleared ${T.name}`);
        this.log(`Killed ${k}; loot: ♻️scrap ×${sc}. More ruins to salvage nearby now.`, 'dim');
        if (t.kind === 'lair') s.flags.lairsCleared = (s.flags.lairsCleared || 0) + 1;
        if (t.kind === 'vanguard') { s.flags.vanguardDone = 1; s.flags.kingWeak = 1; this.log('👑 The Zombie King\'s outpost is gone. On the final night, the King will have far fewer guards.', 'big'); }
        if (t.kind === 'den') s.threats = s.threats.filter(x => x.from !== t.id || x.eta > 1);
      }
      await this.checkDeath();
      return { ap: T.ap };
    },

    // ---------------- 废料 & 拆解 ----------------
    ruins() { const v = this.s.ruins; return v == null ? 1 : v; },
    yardCap() {
      const s = this.s; if (!s) return 0;
      const base = { boat: 12, bunker: 30, tower: 20 }[s.shelter.id] || (D.SHELTERS[s.shelter.id].yard ? 40 : 24);
      return base;
    },
    // 建材堆放区还空着多少（只有建材能放）；仓库超载时先抵掉超出的部分
    yardRoom(id) { if (D.MATERIALS.indexOf(id) < 0) return 0; return Math.max(0, this.yardCap() - this.yardUsed()); },
    yardUsed() { const s = this.s; return D.MATERIALS.reduce((a, k) => a + (s.inv[k] || 0) * (ITEMS[k] ? ITEMS[k].space : 0), 0); },
    async doSalvage() {
      const s = this.s; const r = this.ruins(); const got = [];
      const handy = this.hasSkill('handy') ? 1 : 0;
      const give = (id, n) => { if (n > 0) { const g = this.add(id, n); if (g) got.push(`${ITEMS[id].icon}${ITEMS[id].name}×${g}`); } };
      give('scrap', Math.max(1, Math.round((rint(2, 4) + handy) * r)));
      if (Math.random() < 0.55 * r + 0.1) give('board', rint(1, 2));
      if (Math.random() < 0.3 * r) give('steel', 1);
      if (Math.random() < 0.3 * r) give('parts', 1);
      if (Math.random() < 0.15 * r) give('wire', 1);
      s.ruins = Math.max(0.1, r - 0.12);
      this.log(`🏚️ You stripped a few empty houses and two wrecked cars: ${got.length ? got.join(', ') : 'nothing came off (the warehouse is full)'}. ${r < 0.35 ? 'There\'s less and less left to salvage nearby — clearing threats opens up new ruins.' : ''}`, got.length ? 'good' : 'dim');
      if (Math.random() < 0.12) { const h = rint(5, 12); this.hurt('player', h, 'fight'); this.log(`🧱 A wall came down and hit you (health -${h}).`, 'bad'); }
    },
    scrapRate(k) { const R = D.SCRAP_RECIPES[k]; return R ? R[built(this.s, 'workshop') ? 1 : 0] : 0; },
    processScrap(k, times) {
      const s = this.s; const n = this.scrapRate(k); if (!n || this.busy) return;
      times = Math.max(1, Math.min(times || 1, Math.floor(this.spare('scrap') / n)));
      if (times < 1 || this.spare('scrap') < n) { this.io.toast(`Needs ${n} piles of scrap`); return; }
      this.take('scrap', n * times); const g = this.add(k, times);
      this.log(`♻️ Hammered ${n * times} piles of scrap together into ${ITEMS[k].name}×${g}.`, 'good'); this.refresh(); this.save();
    },
    canRecycle(id) { const I = ITEMS[id]; return !!I && id !== 'scrap' && (['build', 'tool', 'weapon'].indexOf(I.cat) >= 0 || !!(D.DURABLE && D.DURABLE[id])); },
    // 回收能拿到什么：设备按最破那件的耐久拆零件
    recycleGet(id) {
      if (D.DURABLE && D.DURABLE[id]) { const a = this.durArr(id); const d = a.length ? a[a.length - 1] : 0; return { scrap: 1, parts: Math.floor(d / 40) }; }
      return { scrap: Math.max(1, Math.round(ITEMS[id].price / 150)) };
    },
    recycle(id) {
      if (!this.canRecycle(id) || !this.count(id) || this.busy) return;
      const g = this.recycleGet(id);
      this.take(id, 1); Object.keys(g).forEach(k => { if (g[k] > 0) this.add(k, g[k]); });
      this.log(`♻️ Broke down 1 ${ITEMS[id].unit} ${ITEMS[id].name}: ${this.goodsText(Object.keys(g).reduce((o, k) => { if (g[k] > 0) o[k] = g[k]; return o; }, {}))}.`, 'dim'); this.refresh(); this.save();
    },
    // ---------------- 拆除返还 ----------------
    dismReturn(k) {
      const F = D.BUILDS[k]; const r = { scrap: 1 };
      Object.keys(F.cost).forEach(x => { r[x] = (r[x] || 0) + Math.max(1, Math.floor(F.cost[x] * 0.4)); });
      return r;
    },
    upReturn(k) {
      const U = D.UPGRADES[k]; const r = { scrap: Math.max(1, Math.round((U.cost || 2000) / 2000)) };
      if ((U.def || 0) >= 10) r.steel = 1;
      if (['camera', 'efence', 'searchlight', 'turret'].indexOf(k) >= 0) r.parts = 1;
      return r;
    },
    dismWhy(k, up) {
      const s = this.s;
      if (s.phase !== 'survival') return 'Can only dismantle after doomsday';
      if (up) { if (!s.shelter.upgrades[k]) return 'Not installed'; const U = D.UPGRADES[k]; if (U.cap && this.free() < U.cap) return `First free up ${U.cap} warehouse slots`; }
      else { if (!built(s, k)) return 'Not built yet'; if (D.BUILDS[k].only) return 'Shelter-specific builds can\'t be dismantled'; }
      if (s.ap < 1) return 'No action points left';
      return null;
    },
    async dismantle(k, up) {
      const why = this.dismWhy(k, up); if (why) { this.io.toast(why); return; }
      const s = this.s; const X = up ? D.UPGRADES[k] : D.BUILDS[k]; const ret = up ? this.upReturn(k) : this.dismReturn(k);
      const gt = this.goodsText(ret);
      await this.runCustom({ ap: 1 }, async () => {
        if (!up && k === 'stash' && this.stashUsed && this.stashUsed() > this.free()) { this.io.toast('The warehouse can\'t hold what\'s in the stash; make room before dismantling it'); return false; }
        const lv0 = this.baseLevel ? this.baseLevel().lv : 0;
        const extra = up ? (X.def ? `Defense -${X.def}.` : X.cap ? `Warehouse -${X.cap} ${(X.cap) == 1 ? 'slot' : 'slots'}.` : '') : k === 'stash' ? 'Everything in the hidden stash goes back to the warehouse.' : k === 'prison' ? 'Anyone locked up will be let go.' : k === 'isolation' ? 'Anyone in isolation will be let out.' : '';
        const i = await this.choose(`Dismantle · ${X.name}`, `You'll recover: ${gt}\n${extra}\n\nCosts 1 action point. You can build it again later ${up ? ' (though upgrades can only be bought during the prep phase)' : ''}.`, [{ label: 'Dismantle', desc: gt }, { label: 'Never mind', desc: 'Costs no action' }], '🔨');
        if (i !== 0) return false;
        if (up) delete s.shelter.upgrades[k];
        else {
          delete s.builds[k]; if (s.fdur) delete s.fdur[k];
          if (k === 'warcar') s.flags.warCar = false;
          if (k === 'stash' && s.stash) { Object.keys(s.stash).forEach(id => { if (s.stash[id]) this.add(id, s.stash[id]); }); s.stash = {}; }
          if (k === 'prison' && (s.prisoners || []).length) { this.log(`⛓️ The cells are gone; ${s.prisoners.map(p => p.name).join(', ')} were let go.`, 'dim'); s.prisoners = []; }
          if (k === 'isolation') s.team.forEach(m => { if (m.iso) { m.iso = 0; m.hide = 0; } });
        }
        Object.keys(ret).forEach(x => this.add(x, ret[x]));
        this.log(`🔨 Dismantled the ${X.icon || ''}${X.name} and recovered ${gt}.`, 'event');
        if (this.baseLevel && this.baseLevel().lv < lv0) this.log(`🏰 Fewer facilities: the base drops back to "${this.baseLevel().name}".`, 'bad');
        return { ap: 1 };
      });
    },
    // 一样东西能从哪儿弄到
    whereToGet(id) {
      const s = this.s; const out = [];
      const sites = Object.keys(SCAV).filter(k => SCAV[k].loot.some(x => x[0] === id)).map(k => SCAV[k].icon + SCAV[k].name);
      if (sites.length) out.push(`🎒 Scavenge: ${sites.slice(0, 5).join(', ')}`);
      if (s.phase === 'prep') { const st = Object.keys(D.STORES || {}).filter(k => (D.STORES[k].items || []).indexOf(id) >= 0).map(k => D.STORES[k].name); if (st.length) out.push(`🛒 Still for sale now: ${st.join(', ')}`); }
      if (['board', 'steel', 'parts', 'wire', 'scrap'].indexOf(id) >= 0) out.push(`🏚️ Action "Salvage ruins" ${id === 'scrap' ? ', the "Salvage" job, clearing threats' : ''}`);
      if (D.SCRAP_RECIPES[id]) out.push(`♻️ Process ${this.scrapRate(id)} piles of scrap (cheaper with a workshop)`);
      if (['board', 'parts', 'wire', 'steel', 'battery', 'tissue', 'seeds', 'firewood', 'scrap'].indexOf(id) >= 0) out.push('🎒 Teammates on "Forage nearby" sometimes bring it back');
      const mk = (D.MARKET || []).filter(m => m.get && m.get[id]).length; if (mk) out.push('⚖️ Tradeable at the black market');
      return out;
    },
  });

  // ======================= 包装原有方法 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  // 早上的事件说「今晚尸群更多 / 会有变异体」：夜晚类型早就定了，这里把平静夜改成真的夜袭
  wrap('runEvent', async function (o, a) {
    const s = this.s; const t0 = s.tonight, m0 = !!s.flags.mutantTonight, surv = s.phase === 'survival';
    const r = await o.apply(this, a);
    if (surv && this.s.phase === 'survival' && s.today && (s.today.night === 'quiet' || s.today.night === 'harass') && (s.tonight > t0 || (s.flags.mutantTonight && !m0))) s.today.night = 'raid';
    return r;
  });
  wrap('ensureLong', function (o, a) {
    o.apply(this, a); const s = this.s; if (!s) return;
    s.threats = s.threats || []; if (s.ruins == null) s.ruins = 1;
    ['cores2', 'cores3', 'cores4'].forEach(k => { s[k] = s[k] || 0; });
  });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); if (this.s.phase === 'survival') { this.threatMorning(); this.planNight(); } return r; });
  wrap('nightAttack', async function (o, a) {
    const s = this.s; const t = s.today && s.today.night;
    if (s.flags.ambush && !s.team.some(m => m.uid === s.flags.ambush)) s.flags.ambush = 0;   // 内鬼已经不在队里了，埋伏作废
    if ((t === 'quiet' || t === 'harass') && !s.flags.ambush && !s.flags.insideJob) return this.quietNight(t);
    return o.apply(this, a);
  });
  wrap('nightStrength', function (o, a) { const v = o.apply(this, a); return a[0] >= LAST && this.s.flags.kingWeak ? Math.round(v * 0.8) : v; });
  // 晶核：第三个参数是阶数（默认一阶）
  wrap('gainCores', function (o, a) {
    const [n0, why, tier] = a; const t = tier || 1;
    if (t === 1) return o.apply(this, a);
    const s = this.s; const n = Math.max(0, Math.round(n0 || 0)); if (!n) return;
    this.addCoreN(t, n); s.stats.cores = (s.stats.cores || 0) + n;
    if (!s.flags.coreSeen) { s.flags.coreSeen = true; s.flags.coreTip = true; }
    this.log(`💎 ${why ? why + ':' : ''}${D.CORE_TIERS[t].icon}${D.CORE_TIERS[t].name} +${n} (now ${this.coreCount(t)})`, 'sys'); this.io.sfx('ding');
  });
  P.awaken = async function (id) {
    const s = this.s; if (this.busy || !s || !D.ABILITIES[id]) return;
    const cur = s.ability; const lv = cur ? cur.lv : 0;
    if (cur && cur.id !== id) { this.io.toast('A person can only awaken one ability'); return; }
    if (lv >= 3) return;
    const cost = D.ABILITY_COST[lv], tier = D.ABILITY_TIER[lv], TN = D.CORE_TIERS[tier].name;
    if (this.coreCount(tier) < cost) { this.io.toast(`Needs ${cost} ${TN}`); return; }
    this.busy = true;
    try {
      this.addCoreN(tier, -cost); s.ability = { id, lv: lv + 1 };
      const A = D.ABILITIES[id];
      if (id === 'mind' && lv + 1 >= 2) s.team.forEach(m => { m.knownAs = m.nature; });
      this.io.sfx('glitch');
      this.log(`${A.icon} ${lv === 0 ? 'Ability awakened' : 'Ability advanced'}: ${A.name} Lv${lv + 1}—${A.desc[lv]}`, 'sys');
      await this.io.system(lv === 0 ? `${cost} ${TN} melted in your palm, and a cold energy surged into your veins...\n\n[Ability awakened: ${A.name}]\n${A.desc[0]}` : `[Ability advanced: ${A.name} Lv${lv + 1}]\n\n${cost} ${TN} turned to light.\n\n${A.desc[lv]}`);
    } finally { this.busy = false; this.refresh(); this.save(); }
  };
  P.coresToPoints = async function (n, tier) {
    const s = this.s; const t = tier || 1; if (this.busy || this.coreCount(t) < 1) return;
    n = Math.max(1, Math.min(this.coreCount(t), Math.floor(n || 1)));
    this.addCoreN(t, -n); this.points(D.CORE_TIERS[t].pts * n, `${D.CORE_TIERS[t].name} traded ×${n}`); this.refresh(); this.save();
  };
  // 仓库：建材放在堆放区，不占仓库格子（超出堆放区的部分照算）
  wrap('used', function (o, a) { const u = o.apply(this, a); return this.s && this.s.shelter ? u - Math.min(this.yardUsed(), this.yardCap()) : u; });
  // 搜刮顺手带回废料
  wrap('doScavenge', async function (o, a) {
    const r = await o.apply(this, a);
    if (r !== false && this.s.phase === 'survival') { const n = rint(0, 2); if (n) { const g = this.add('scrap', n); if (g) this.log(`♻️ Picked up ${g} piles of scrap along the way.`, 'dim'); } }
    return r;
  });
  wrap('radarDo', async function (o, a) {
    const [k, v] = String(a[0]).split(':');
    if (k === 'clear') return this.runCustom({ ap: D.THREATS[((this.s.threats || []).find(x => x.id === +v) || {}).kind || 'horde'].ap, stamina: 25 }, () => this.doClear(+v));
    return o.apply(this, a);
  });
  wrap('radarData', function (o, a) {
    const R = o.apply(this, a); const s = this.s; if (!R || s.phase !== 'survival') return R;
    const t = (s.today && s.today.night) || 'raid';
    if (t === 'quiet' || t === 'harass') { let n = 0; R.blips = R.blips.filter(b => b.kind !== 'horde' || n++ < (t === 'quiet' ? 1 : 3)); }
    const power = this.squadPower(this.squadMembers().slice(0, 4));
    (s.threats || []).forEach(th => {
      const T = D.THREATS[th.kind]; const dg = this.threatDanger(th); const lv = this.threatLv(th);
      const rad = (th.a - 90) * Math.PI / 180; const dd = 0.2 + th.d * 0.78; const why = T.ap > s.ap ? `Needs ${T.ap} AP` : s.stamina < 25 ? 'Not enough stamina' : null;
      R.blips.push({ id: 'threat:' + th.id, kind: 'threat', x: Math.cos(rad) * dd, y: Math.sin(rad) * dd, a: th.a, d: th.d, label: `Lv${lv} ${T.name}`, icon: T.icon,
        sub: [`Danger ${dg} · your squad of 4 is about ${power}`, th.kind === 'horde' ? `Size ${th.size} · ${th.eta <= 0 ? 'Arriving tonight!' : `About ${th.eta} ${(th.eta) == 1 ? 'day' : 'days'} from your door`}` : `Size ${th.size}`, T.desc],
        acts: [{ id: 'clear:' + th.id, label: `Attack (${T.ap} AP)`, desc: 'Stamina -25', disabled: !!why, reason: why }] });
    });
    R.note = `${R.note} · tonight: ${this.nightLabel()}`;
    return R;
  });
})(typeof window !== 'undefined' ? window : globalThis);
