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
  const names = L => L.map(m => m.name).join('、');

  // ======================= 晶核分四阶 =======================
  D.CORE_TIERS = [null,
    { name: '一阶晶核', icon: '⚪', pts: 8 },
    { name: '二阶晶核', icon: '🔵', pts: 30 },
    { name: '三阶晶核', icon: '🟣', pts: 100 },
    { name: '四阶晶核', icon: '🟡', pts: 300 }];
  D.ABILITY_COST = [3, 3, 2];      // 觉醒 / Lv2 / Lv3 要几颗
  D.ABILITY_TIER = [1, 2, 3];      // 分别要几阶的

  // ======================= 地图威胁 =======================
  D.THREATS = {
    horde:    { name: '游荡尸群', icon: '🧟', base: 20, per: 0.6, ap: 1, desc: '正慢慢朝你的据点移动。不管它，到了就是一场夜袭' },
    den:      { name: '尸窝', icon: '🕳️', base: 40, per: 0.8, ap: 1, desc: '丧尸聚集的老窝，会越长越大，隔几天就放出一群尸群' },
    lair:     { name: '变异巢穴', icon: '🧬', base: 75, per: 1.0, ap: 2, desc: '变异体在这里孵化。它在一天，夜袭里就会混进变异体' },
    vanguard: { name: '尸王前哨', icon: '👑', base: 130, per: 1.1, ap: 2, desc: '尸王的先头部队。拔掉它，最后一夜的尸王会弱很多' },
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
      this.log(`💎 一颗${D.CORE_TIERS[t].name}碎成了 3 颗${D.CORE_TIERS[t - 1].name}。`, 'sys'); this.refresh(); this.save();
    },

    // ---------------- 夜晚 ----------------
    nightLabel() {
      const s = this.s; const t = (s.today && s.today.night) || 'raid';
      return { quiet: '😴 平静', harass: '🧟 零星骚扰', raid: '⚠️ 夜袭', tide: '🌊 尸潮' }[t];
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
        if (arrive.length) this.log(`⚠️ 雷达上的尸群（规模 ${add}）已经到了街口。今晚是一场硬仗。`, 'bad');
      }
      if ((type === 'raid' || type === 'tide') && (s.threats || []).some(t => t.kind === 'lair')) s.flags.mutantTonight = true;
      if ((s.threats || []).some(t => t.kind === 'vanguard') && type !== 'quiet') s.tonight = Math.round(s.tonight * 1.1);
    },
    async quietNight(type) {
      const s = this.s;
      s.guard = 0; s.flags.mutantTonight = false; s.flags.insideJob = false;
      if (type === 'quiet') {
        this.log(pickOne(['😴 一个难得安静的夜晚。远处偶尔传来几声嘶吼，但没有靠近。', '😴 今晚风很大，丧尸的声音都被吹散了。大家睡了个整觉。', '😴 月亮很亮。守夜的人说，一整晚连只老鼠都没看见。']), 'dim');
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
        this.log(`🧟 几只丧尸在门外转悠，被守夜的人收拾掉了（击杀 ${k}）。${w ? `门板上多了几道抓痕（破损 +${w}）。` : ''}`, 'dim');
      } else {
        const w = rint(3, 6); s.shelter.wear += w; s.streak = 0; const p = pickOne(this.people()); const h = rint(4, 10);
        this.hurt(p.isPlayer ? 'player' : p.ref.uid, h, 'zombie');
        this.log(`🧟 一小群丧尸撞开了窗户，${p.name}挂了彩（健康 -${h}，破损 +${w}）。击杀 ${k} 只。`, 'bad');
      }
      if (Math.random() < 0.08) this.gainCores(1, '门口的巨尸', 1);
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
          if ((n - t.born) % 6 === 5 && s.threats.filter(x => x.kind === 'horde').length < 3) { const h = this.spawnThreat('horde', { size: Math.min(4, t.size), eta: 3, a: t.a + rint(-15, 15) }); h.from = t.id; this.log(`🕳️ 雷达：${D.THREATS.den.name}里又涌出了一群丧尸（规模 ${h.size}），正往这边来。`, 'bad'); }
        } else if (t.kind === 'lair' && (n - t.born) % 7 === 6 && s.threats.filter(x => x.kind === 'horde').length < 3) this.spawnThreat('horde', { size: 3, eta: 3, a: t.a });
      });
      const hordes = s.threats.filter(t => t.kind === 'horde').length;
      if (n >= 2 && hordes < 2 + (act >= 3 ? 1 : 0) && Math.random() < 0.18 + act * 0.04) {
        const t = this.spawnThreat('horde', { size: clamp(rint(1, 2) + Math.floor((act - 1) / 2), 1, 4) });
        if (this.radarLevel && this.radarLevel() >= 2) this.log(`📡 雷达：一群游荡尸群（规模 ${t.size}）出现在 ${t.eta} 天路程外。`, 'sys');
      }
      if (n >= 15 && s.threats.filter(t => t.kind === 'den').length < (act >= 3 ? 2 : 1) && Math.random() < 0.04 + act * 0.01) { this.spawnThreat('den'); this.log('🕳️ 雷达上出现了一个新的尸窝。不早点端掉，它会越长越大。', 'bad'); }
      if (n >= 45 && !s.threats.some(t => t.kind === 'lair') && !(s.flags.lairsCleared >= 2) && Math.random() < 0.05) { this.spawnThreat('lair', { d: 0.75 }); this.log('🧬 一个变异巢穴在城西成形了。从今天起，夜袭里会混进变异体。', 'bad'); }
      if (n >= 80 && !s.flags.vanguardDone && !s.threats.some(t => t.kind === 'vanguard')) { this.spawnThreat('vanguard', { d: 0.85, size: 2 }); this.log('👑 尸王的前哨出现在城北。它们在为最后一夜开路。', 'big'); }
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
        const risk = pw >= dg * 1.2 ? '稳赢' : pw >= dg ? '有把握' : pw >= dg * 0.75 ? '有风险' : '九死一生';
        squads.push(L);
        opts.push({ label: k ? `带上${names(L)}` : '只有你自己', desc: `小队战力 ${pw} / 危险度 ${dg}（${risk}）` });
      }
      opts.push({ label: '算了', desc: '不消耗行动' });
      const i = await this.choose(`清剿 · Lv${this.threatLv(t)} ${T.name}`, `${T.icon} ${T.desc}。\n规模 ${t.size}${t.kind === 'horde' ? ` · 约 ${Math.max(0, t.eta)} 天后到你家门口` : ''}。\n\n带的人越多越稳，但他们会累，也可能受伤。打赢能拿到晶核（越强的敌人掉越高阶的）、废料，还会多出能拆的废墟。`, opts, '⚔️');
      if (i < 0 || i >= squads.length) return false;
      const L = squads[i]; const pw = this.squadPower(L); const roll = pw * (0.6 + Math.random() * 0.8);
      const lv = this.threatLv(t);
      const top = this.weaponObjs()[0]; if (top && top.ranged) this.useAmmo(top.ranged, top.ranged === 'bolts' ? 3 : 5);
      if (top && this.wearItem) this.wearItem(top.key, 2.5);
      L.forEach(m => { m.tired = Math.min(100, (m.tired || 0) + 20); });
      const hurtAll = (a, b, inf) => {
        const h = rint(a, b); this.hurt('player', h, 'zombie');
        L.forEach(m => { m.hp = Math.max(1, m.hp - rint(a, b)); if (inf && Math.random() < inf) { m.infected = Math.max(1, m.infected || 0); this.log(`🩸 ${m.name}被咬伤了。`, 'bad'); } });
        if (inf && Math.random() < inf * (this.count('gasmask') ? 0.5 : 1)) { s.pInfected = 1; this.log('🩸 你被抓伤了，伤口在发黑……', 'bad'); }
        return h;
      };
      const who = L.length ? `你和${names(L)}` : '你';
      this.log(`⚔️ ${who}摸向${T.icon}${T.name}（危险度 ${dg}，小队战力 ${pw}）。`, 'event');
      let won = false;
      if (roll >= dg) {
        won = true; const h = roll < dg * 1.2 ? hurtAll(3, 8, 0) : 0;
        this.log(`✅ 干净利落地清剿了${T.name}。${h ? `（你健康 -${h}）` : ''}`, 'good');
      } else if (roll >= dg * 0.7) {
        const h = hurtAll(8, 16, 0.1);
        if (t.size > 1) { t.size--; this.log(`⚠️ 打得很苦（你健康 -${h}）。${T.name}被打散了一部分，规模降到 ${t.size}。`, 'bad'); }
        else { won = true; this.log(`⚠️ 惨胜（你健康 -${h}），${T.name}被清掉了。`, 'good'); }
      } else {
        const h = hurtAll(14, 26, 0.2); this.morale(-3);
        this.log(`💥 被反包围了，只能撤退（你健康 -${h}）。${T.name}还在那里。`, 'bad');
      }
      const k = rint(4, 9) * t.size * lv; s.stats.kills += k;
      if (won) {
        s.threats = s.threats.filter(x => x !== t);
        if (t.hit && s.today.hordeBase && s.today.night === 'raid') {
          const left = s.threats.filter(x => x.kind === 'horde' && x.hit); const add2 = left.reduce((a, x) => a + x.size, 0);
          if (left.length) s.tonight = Math.round(s.today.hordeBase * (1.15 + Math.min(0.5, add2 * 0.12)));
          else { s.tonight = s.today.hordeBase; s.today.night = 'harass'; delete s.today.hordeBase; this.log('✅ 本来今晚要到的尸群被你们截在了半路。今晚只剩些零星的丧尸。', 'good'); }
        }
        s.stats.cleared = (s.stats.cleared || 0) + 1;
        s.ruins = Math.min(1, this.ruins() + 0.15);
        const sc = rint(1, 3) * lv; this.add('scrap', sc);
        const c = { horde: lv >= 2 ? [[1, 1], [2, Math.random() < 0.45 ? 1 : 0]] : [[1, t.size >= 2 ? 1 : rint(0, 1)]],
          den: lv >= 3 ? [[3, 1], [2, 1], [1, 2]] : [[2, rint(1, 2)], [1, 2]],
          lair: [[3, 1 + (Math.random() < 0.3 ? 1 : 0)], [2, 1]],
          vanguard: [[4, 1], [3, 1]] }[t.kind];
        c.forEach(([tier, n]) => { if (n > 0) this.gainCores(n, `${T.name}里挖出`, tier); });
        this.points(10 * lv * t.size, `清剿${T.name}`);
        this.log(`击杀 ${k} 只；收获 ♻️废料 ×${sc}。附近又多了些能拆的废墟。`, 'dim');
        if (t.kind === 'lair') s.flags.lairsCleared = (s.flags.lairsCleared || 0) + 1;
        if (t.kind === 'vanguard') { s.flags.vanguardDone = 1; s.flags.kingWeak = 1; this.log('👑 尸王前哨被拔掉了。最后一夜，尸王身边会少很多护卫。', 'big'); }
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
      this.log(`🏚️ 你们拆了几间空房子和两辆烂车：${got.length ? got.join('、') : '什么也没拆下来（仓库满了）'}。${r < 0.35 ? '附近能拆的越来越少了——清剿威胁会多出新的废墟。' : ''}`, got.length ? 'good' : 'dim');
      if (Math.random() < 0.12) { const h = rint(5, 12); this.hurt('player', h, 'fight'); this.log(`🧱 一面墙塌了下来，你被砸了一下（健康 -${h}）。`, 'bad'); }
    },
    scrapRate(k) { const R = D.SCRAP_RECIPES[k]; return R ? R[built(this.s, 'workshop') ? 1 : 0] : 0; },
    processScrap(k, times) {
      const s = this.s; const n = this.scrapRate(k); if (!n || this.busy) return;
      times = Math.max(1, Math.min(times || 1, Math.floor(this.spare('scrap') / n)));
      if (times < 1 || this.spare('scrap') < n) { this.io.toast(`需要 ${n} 堆废料`); return; }
      this.take('scrap', n * times); const g = this.add(k, times);
      this.log(`♻️ 把 ${n * times} 堆废料敲敲打打，拼出了 ${ITEMS[k].name}×${g}。`, 'good'); this.refresh(); this.save();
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
      this.log(`♻️ 把 1 ${ITEMS[id].unit}${ITEMS[id].name}拆了：${this.goodsText(Object.keys(g).reduce((o, k) => { if (g[k] > 0) o[k] = g[k]; return o; }, {}))}。`, 'dim'); this.refresh(); this.save();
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
      if (s.phase !== 'survival') return '末日后才能拆';
      if (up) { if (!s.shelter.upgrades[k]) return '没有这个改造'; const U = D.UPGRADES[k]; if (U.cap && this.free() < U.cap) return `先腾出 ${U.cap} 格仓库`; }
      else { if (!built(s, k)) return '还没建'; if (D.BUILDS[k].only) return '专属改造不能拆'; }
      if (s.ap < 1) return '没有行动点了';
      return null;
    },
    async dismantle(k, up) {
      const why = this.dismWhy(k, up); if (why) { this.io.toast(why); return; }
      const s = this.s; const X = up ? D.UPGRADES[k] : D.BUILDS[k]; const ret = up ? this.upReturn(k) : this.dismReturn(k);
      const gt = this.goodsText(ret);
      await this.runCustom({ ap: 1 }, async () => {
        if (!up && k === 'stash' && this.stashUsed && this.stashUsed() > this.free()) { this.io.toast('仓库放不下密室里的东西，先腾出位置再拆'); return false; }
        const lv0 = this.baseLevel ? this.baseLevel().lv : 0;
        const extra = up ? (X.def ? `防御 -${X.def}。` : X.cap ? `仓库 -${X.cap} 格。` : '') : k === 'stash' ? '密室里的东西会搬回仓库。' : k === 'prison' ? '关着的人会被放走。' : k === 'isolation' ? '隔离的人会被放出来。' : '';
        const i = await this.choose(`拆除 · ${X.name}`, `拆下来能回收：${gt}\n${extra}\n\n花 1 个行动点。拆了以后还能再建${up ? '（但改造只能准备期花钱装）' : ''}。`, [{ label: '拆', desc: gt }, { label: '算了', desc: '不消耗行动' }], '🔨');
        if (i !== 0) return false;
        if (up) delete s.shelter.upgrades[k];
        else {
          delete s.builds[k]; if (s.fdur) delete s.fdur[k];
          if (k === 'warcar') s.flags.warCar = false;
          if (k === 'stash' && s.stash) { Object.keys(s.stash).forEach(id => { if (s.stash[id]) this.add(id, s.stash[id]); }); s.stash = {}; }
          if (k === 'prison' && (s.prisoners || []).length) { this.log(`⛓️ 囚室拆了，${s.prisoners.map(p => p.name).join('、')}被放走了。`, 'dim'); s.prisoners = []; }
          if (k === 'isolation') s.team.forEach(m => { if (m.iso) { m.iso = 0; m.hide = 0; } });
        }
        Object.keys(ret).forEach(x => this.add(x, ret[x]));
        this.log(`🔨 拆掉了${X.icon || ''}${X.name}，回收 ${gt}。`, 'event');
        if (this.baseLevel && this.baseLevel().lv < lv0) this.log(`🏰 设施少了，据点降回「${this.baseLevel().name}」。`, 'bad');
        return { ap: 1 };
      });
    },
    // 一样东西能从哪儿弄到
    whereToGet(id) {
      const s = this.s; const out = [];
      const sites = Object.keys(SCAV).filter(k => SCAV[k].loot.some(x => x[0] === id)).map(k => SCAV[k].icon + SCAV[k].name);
      if (sites.length) out.push(`🎒 搜刮：${sites.slice(0, 5).join('、')}`);
      if (s.phase === 'prep') { const st = Object.keys(D.STORES || {}).filter(k => (D.STORES[k].items || []).indexOf(id) >= 0).map(k => D.STORES[k].name); if (st.length) out.push(`🛒 现在还能买：${st.join('、')}`); }
      if (['board', 'steel', 'parts', 'wire', 'scrap'].indexOf(id) >= 0) out.push(`🏚️ 行动「拆解废墟」${id === 'scrap' ? '、队员分工「拆解回收」、清剿威胁' : ''}`);
      if (D.SCRAP_RECIPES[id]) out.push(`♻️ 用 ${this.scrapRate(id)} 堆废料加工（有工坊更省）`);
      if (['board', 'parts', 'wire', 'steel', 'battery', 'tissue', 'seeds', 'firewood', 'scrap'].indexOf(id) >= 0) out.push('🎒 队员分工「附近拾荒」偶尔带回来');
      const mk = (D.MARKET || []).filter(m => m.get && m.get[id]).length; if (mk) out.push('⚖️ 黑市集市能换到');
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
    this.log(`💎 ${why ? why + '：' : ''}${D.CORE_TIERS[t].icon}${D.CORE_TIERS[t].name} +${n}（共 ${this.coreCount(t)} 颗）`, 'sys'); this.io.sfx('ding');
  });
  P.awaken = async function (id) {
    const s = this.s; if (this.busy || !s || !D.ABILITIES[id]) return;
    const cur = s.ability; const lv = cur ? cur.lv : 0;
    if (cur && cur.id !== id) { this.io.toast('一个人只能觉醒一种异能'); return; }
    if (lv >= 3) return;
    const cost = D.ABILITY_COST[lv], tier = D.ABILITY_TIER[lv], TN = D.CORE_TIERS[tier].name;
    if (this.coreCount(tier) < cost) { this.io.toast(`需要 ${cost} 颗${TN}`); return; }
    this.busy = true;
    try {
      this.addCoreN(tier, -cost); s.ability = { id, lv: lv + 1 };
      const A = D.ABILITIES[id];
      if (id === 'mind' && lv + 1 >= 2) s.team.forEach(m => { m.knownAs = m.nature; });
      this.io.sfx('glitch');
      this.log(`${A.icon} ${lv === 0 ? '异能觉醒' : '异能进阶'}：${A.name} Lv${lv + 1}——${A.desc[lv]}`, 'sys');
      await this.io.system(lv === 0 ? `${cost} 颗${TN}在掌心化开，一股冰凉的能量涌进血管……\n\n【异能觉醒：${A.name}】\n${A.desc[0]}` : `【异能进阶：${A.name} Lv${lv + 1}】\n\n${cost} 颗${TN}化成了光。\n\n${A.desc[lv]}`);
    } finally { this.busy = false; this.refresh(); this.save(); }
  };
  P.coresToPoints = async function (n, tier) {
    const s = this.s; const t = tier || 1; if (this.busy || this.coreCount(t) < 1) return;
    n = Math.max(1, Math.min(this.coreCount(t), Math.floor(n || 1)));
    this.addCoreN(t, -n); this.points(D.CORE_TIERS[t].pts * n, `${D.CORE_TIERS[t].name}兑换 ×${n}`); this.refresh(); this.save();
  };
  // 仓库：建材放在堆放区，不占仓库格子（超出堆放区的部分照算）
  wrap('used', function (o, a) { const u = o.apply(this, a); return this.s && this.s.shelter ? u - Math.min(this.yardUsed(), this.yardCap()) : u; });
  // 搜刮顺手带回废料
  wrap('doScavenge', async function (o, a) {
    const r = await o.apply(this, a);
    if (r !== false && this.s.phase === 'survival') { const n = rint(0, 2); if (n) { const g = this.add('scrap', n); if (g) this.log(`♻️ 顺手捡了 ${g} 堆废料。`, 'dim'); } }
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
      const rad = (th.a - 90) * Math.PI / 180; const dd = 0.2 + th.d * 0.78; const why = T.ap > s.ap ? `需要 ${T.ap} 个行动点` : s.stamina < 25 ? '体力不足' : null;
      R.blips.push({ id: 'threat:' + th.id, kind: 'threat', x: Math.cos(rad) * dd, y: Math.sin(rad) * dd, a: th.a, d: th.d, label: `Lv${lv} ${T.name}`, icon: T.icon,
        sub: [`危险度 ${dg} · 你带 4 人的小队战力约 ${power}`, th.kind === 'horde' ? `规模 ${th.size} · ${th.eta <= 0 ? '今晚就到！' : `约 ${th.eta} 天后到你家门口`}` : `规模 ${th.size}`, T.desc],
        acts: [{ id: 'clear:' + th.id, label: `出击清剿（${T.ap} 行动点）`, desc: '体力 -25', disabled: !!why, reason: why }] });
    });
    R.note = `${R.note} · 今晚：${this.nightLabel()}`;
    return R;
  });
})(typeof window !== 'undefined' ? window : globalThis);
