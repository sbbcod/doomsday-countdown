/* 分工：队员白天各干各的——盖房子、种地、附近拾荒、远征、加固、维修、打扫、放哨、休息。
 * 你自己的行动点照常用，队员的活在天黑前结算。干活会累，累了要轮休；远征的人两晚不在家。
 * 部分设施要有懂行的人（医生、机修工、技术员……）才盖得了。
 * 在 base.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const { ITEMS, SHELTERS, SCAV } = D;
  const B = D.BUILDS;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const built = (s, k) => !!(s.builds && s.builds[k]);
  const r1 = n => Math.round(n * 10) / 10;
  const rr = x => Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0);
  const names = L => L.map(m => m.name).join(', ');

  // ======================= 数据 =======================
  D.JOBS = {
    build:  { name: 'Construction', icon: '🏗️', tired: 20, desc: 'Tap "Assign" on a facility in the Base page to start: materials are paid up front, more hands build faster' },
    shup:   { name: 'Help expand', icon: '🏰', tired: 22, desc: 'Help the System expand the shelter: each person shortens the job by half a day per day' },
    farm:   { name: 'Farming', icon: '🌱', tired: 12, desc: 'Seedlings ripen sooner; once ripe, each worker brings in 1 more vegetable a day (a Farmer 2). Up to 2 people per farm level' },
    forage: { name: 'Forage nearby', icon: '🎒', tired: 25, desc: 'Search the surrounding streets: bring back a little food, water or building material. They may get hurt, and the more you search, the less is left nearby' },
    trip:   { name: 'Expedition', icon: '🚶', tired: 30, desc: 'Spend two days at a faraway scavenge site, carrying 2 rations each: far more loot than your own trips, but they\'re not home to defend those two nights' },
    salvage: { name: 'Salvage', icon: '♻️', tired: 20, desc: 'Strip empty houses and wrecked cars nearby: brings back scrap every day (a Handyman gets more); there\'s less to salvage over time' },
    fort:   { name: 'Fortify', icon: '🔨', tired: 15, desc: 'Use 1 set of planks a day to fortify (repairs damage first); with no planks, patch things up by hand' },
    fix:    { name: 'Repairs', icon: '🔧', tired: 10, desc: 'Use 1 box of parts a day to fix the most worn device' },
    clean:  { name: 'Cleaning', icon: '🧹', tired: 10, desc: 'Hygiene +8 (+4 from the second person on)' },
    guard:  { name: 'Lookout', icon: '🔭', tired: 18, desc: 'Defense bonus tonight (the first 3 count fully, any more count half)' },
    rest:   { name: 'Rest', icon: '🛏️', tired: -30, desc: 'Health +4, fatigue -30' },
  };
  const ORDER = ['build', 'shup', 'farm', 'forage', 'salvage', 'trip', 'fort', 'fix', 'clean', 'guard', 'rest'];
  D.SKILL_NAMES = { cook: 'Cook', handy: 'Handyman', mechanic: 'Mechanic', medic: 'Medic', soldier: 'Veteran', tech: 'Technician', farmer: 'Farmer' };
  D.SKILL_ICONS = { cook: '🍳', handy: '🔨', mechanic: '🔧', medic: '🩺', soldier: '🎖️', tech: '📡', farmer: '🌾' };
  // 你自己的职业也算懂行
  D.JOB_SKILL = { coder: 'tech', nurse: 'medic', chef: 'cook', electrician: 'mechanic', veteran: 'soldier', foreman: 'handy', expert: 'farmer' };
  // 这些设施要有懂行的人才盖得了（列出的任意一种都行）
  D.FAC_SKILL = {
    workshop: ['handy', 'mechanic'], infirmary: ['medic'], antenna: ['tech', 'mechanic'], greenhouse: ['farmer', 'handy'],
    windmill: ['mechanic', 'tech'], nuke: ['tech', 'mechanic'], flamer: ['mechanic', 'handy'], warcar: ['mechanic', 'handy'],
    airfilter: ['mechanic', 'tech'], rooftower: ['tech'], sniper: ['soldier'], tunnel: ['handy', 'mechanic'],
    helipad: ['handy', 'mechanic'], smokehouse: ['cook'], fishpond: ['farmer', 'cook'], beehive: ['farmer'], biogas: ['farmer', 'mechanic'],
  };
  Object.keys(D.FAC_SKILL).forEach(k => { if (B[k]) B[k].skill = D.FAC_SKILL[k]; });
  // 拾荒能翻到的：[物品, 权重, 最少, 最多]
  const FORAGE = [['food', 30, 1, 2], ['water', 22, 1, 2], ['scrap', 16, 1, 2], ['board', 14, 1, 1], ['parts', 8, 1, 1], ['tissue', 6, 1, 1], ['battery', 5, 1, 1], ['wire', 5, 1, 1], ['firewood', 4, 1, 1], ['steel', 3, 1, 1], ['seeds', 3, 1, 1]]
    .filter(x => x[0] === 'food' || x[0] === 'water' || ITEMS[x[0]]);
  const pickW = L => { let t = L.reduce((a, x) => a + x[1], 0) * Math.random(); for (const x of L) { t -= x[1]; if (t <= 0) return x; } return L[0]; };

  Object.assign(P, {
    // ---------------- 基本 ----------------
    jobOf(m) { return m && m.work && D.JOBS[m.work] ? m.work : 'rest'; },
    jobLabel(m) {
      if (m.away) return `🚶 Expedition: ${SCAV[m.trip] ? SCAV[m.trip].name : '?'} (back on day ${m.away})`;
      const j = this.jobOf(m); const J = D.JOBS[j];
      if (j === 'build' && m.proj && B[m.proj]) return `${J.icon} Build ${B[m.proj].name}`;
      if (j === 'trip' && SCAV[m.trip]) return `${J.icon} Expedition: ${SCAV[m.trip].name} (leaves tonight)`;
      return `${J.icon} ${J.name}`;
    },
    canWork(m) { return !!m && !m.iso && !m.away && m.hp >= m.hpMax * 0.25; },
    tired(m) { return Math.round(m.tired || 0); },
    workRate(m) {
      let r = 1;
      if (m.skill === 'handy') r *= 1.5;
      if (m.hp < m.hpMax * 0.5) r *= 0.6;
      if ((m.tired || 0) >= 60) r *= 0.75;
      if (m.loyal != null && m.loyal < 25) r *= 0.5;
      if (this.s.morale < 20) r *= 0.7;
      if (this.s.today && this.s.today.oversee) r *= 1.5;
      return r1(r);
    },
    playerSkill() { const j = this.jobCard ? this.jobCard() : null; return j ? D.JOB_SKILL[j.id] || null : null; },
    skillNames(L) { return L.map(x => D.SKILL_NAMES[x]).join(' or '); },
    // 这座设施缺不缺懂行的人（看全队）
    crewWhy(k) {
      const F = B[k]; const need = F && F.skill; if (!need) return null;
      if (need.indexOf(this.playerSkill()) >= 0) return null;
      if (this.s.team.some(m => need.indexOf(m.skill) >= 0 && this.canWork(m))) return null;
      return `Requires ${this.skillNames(need)}`;
    },

    // ---------------- 能不能干 ----------------
    jobWhy(m, j) {
      const s = this.s;
      if (s.phase !== 'survival') return 'Jobs start after doomsday';
      if (m.away) return 'Still away on an expedition';
      if (m.iso) return 'In isolation';
      if (j === 'rest') return null;
      if (m.hp < m.hpMax * 0.25) return 'Too badly hurt — can only rest';
      if (j === 'build' && !Object.keys(s.projects || {}).length) return 'First tap "Assign" on a facility in the Base page';
      if (j === 'shup' && !s.shBuild) return 'No expansion under way (apply on the Base page under "Shelter")';
      if (j === 'farm' && !s.farm) return 'No farm yet (action "Clear a vegetable patch")';
      if ((j === 'forage' || j === 'trip') && m.infected) return 'Infected wound — can\'t go out';
      if ((j === 'forage' || j === 'trip') && !(m.combat > 0)) return 'Too weak — going out would be suicide';
      if (j === 'trip' && m.hp < m.hpMax * 0.5) return 'Not healed enough for a long trip';
      if (j === 'fix' && !this.fixTarget()) return 'Nothing needs fixing';
      if (j === 'fix' && this.spare('parts') <= 0) return 'No parts';
      return null;
    },
    jobDesc(m, j) {
      const J = D.JOBS[j];
      if (j === 'forage') return `${J.desc}. Chance it goes well: about ${Math.round(this.forageOdds(m) * 100)}% · left nearby: ${Math.round(this.nearby() * 100)}%`;
      if (j === 'guard') return `Defense tonight +${this.guardOf(m)}`;
      if (j === 'fort') return `${J.desc} (planks: ${this.spare('board')})`;
      if (j === 'fix') { const t = this.fixTarget(); return t ? `${J.desc}: the most worn right now is the ${(D.FAC_DUR[t] ? B[t] : ITEMS[t]).name}` : J.desc; }
      if (j === 'rest') return `${J.desc} (fatigue now ${this.tired(m)})`;
      return J.desc;
    },
    forageOdds(m) { return Math.max(0.3, Math.min(0.92, 0.55 + (m.combat || 0) * 0.08 - this.s.sDay * 0.003 + (m.skill === 'soldier' ? 0.05 : 0) - ((m.tired || 0) >= 60 ? 0.1 : 0))); },
    nearby() { const v = this.s.nearby; return v == null ? 1 : v; },
    guardOf(m) { return 3 + (m.combat || 0) + (m.skill === 'soldier' ? 3 : 0); },
    guardBonus() {
      const s = this.s; if (!s || s.phase !== 'survival') return 0;
      const g = s.team.filter(m => m.work === 'guard' && this.canWork(m)).map(m => this.guardOf(m)).sort((a, b) => b - a);
      return g.reduce((a, v, i) => a + (i < 3 ? v : Math.round(v / 2)), 0);
    },
    fixTarget() {
      const s = this.s; let best = null, low = 90;
      Object.keys(D.DURABLE).forEach(id => { if (this.count(id)) { const a = this.durArr(id); const d = a[a.length - 1]; if (d < low) { low = d; best = id; } } });
      Object.keys(D.FAC_DUR).forEach(k => { if (built(s, k) && s.fdur && s.fdur[k] != null && s.fdur[k] < low) { low = s.fdur[k]; best = k; } });
      return best;
    },
    setJob(m, j, k) {
      m.work = j === 'rest' ? null : j;
      m.proj = j === 'build' ? k : null;
      m.trip = j === 'trip' ? k : null;
      this.io.toast(`${m.icon} ${m.name}: ${this.jobLabel(m)}`);
    },

    // ---------------- 工程 ----------------
    projOf(k) { return (this.s.projects || {})[k] || null; },
    projNeed(k) {
      const F = B[k]; const n = Object.keys(F.cost).reduce((a, x) => a + F.cost[x], 0);
      return 2 + Math.floor(n / 3) + ((F.ap || 1) > 1 ? 1 : 0) + ((F.lv || 1) >= 3 ? 1 : 0) + (F.skill ? 1 : 0);
    },
    projWorkers(k) { return this.s.team.filter(m => m.work === 'build' && m.proj === k && !m.away); },
    // 工地上有没有懂行的人（你自己懂也行：晚上回来指点）
    projCrewOK(k, list) {
      const need = B[k].skill; if (!need) return true;
      if (need.indexOf(this.playerSkill()) >= 0) return true;
      return (list || this.projWorkers(k)).some(m => need.indexOf(m.skill) >= 0);
    },
    assignWhy(k) {
      const s = this.s; const F = B[k];
      if (s.phase !== 'survival') return 'Only after the outbreak';
      if (built(s, k)) return 'Built';
      if (!this.facAllowed(k)) return 'Can\'t build this at this base';
      if (!this.projOf(k)) {
        if (F.lv && this.baseLevel().lv < F.lv) return `Base must reach "${D.BASE_LEVELS[F.lv - 1][1]}"`;
        const n = F.need && F.need(s, this); if (n) return n;
        const c = this.crewWhy(k); if (c) return c;
        const p = this.payWhy(F.cost); if (p) return p;
      }
      if (!s.team.some(m => this.canWork(m) && !(m.work === 'build' && m.proj === k))) return s.team.length ? 'No teammate can work' : 'No teammates yet';
      return null;
    },
    startProject(k) {
      const s = this.s; const F = B[k]; if (this.projOf(k) || this.assignWhy(k)) return false;
      const need = this.projNeed(k);
      this.pay(F.cost); s.projects = s.projects || {}; s.projects[k] = { done: 0, need, day: s.sDay };
      this.log(`🚧 ${F.icon}${F.name} work has started (about ${need} worker-days). Materials used: ${this.goodsText(F.cost)}.`, 'event');
      return true;
    },
    async assignBuild(k) {
      const s = this.s; if (this.busy || !s) return; const F = B[k];
      const why = this.assignWhy(k); if (why) { this.io.toast(why); return; }
      const proj = this.projOf(k); const need = proj ? proj.need : this.projNeed(k);
      const ms = s.team.filter(m => this.canWork(m));
      const sk = F.skill || [];
      const opts = ms.map(m => {
        const on = m.work === 'build' && m.proj === k;
        return { label: `${m.icon} ${m.name}${sk.indexOf(m.skill) >= 0 ? ` ✔${D.SKILL_NAMES[m.skill]}` : m.skill === 'handy' ? ' (Handyman, works fast)' : ''}`,
          desc: `Now: ${this.jobLabel(m)} · speed ×${this.workRate(m)} · fatigue ${this.tired(m)}`, disabled: on, reason: 'Already building it' };
      });
      opts.push({ label: 'Never mind', desc: '' });
      const crew = sk.length ? `\nA ${this.skillNames(sk)} has to be on site for any progress ${sk.indexOf(this.playerSkill()) >= 0 ? ' (you know the trade yourself, so you can advise in the evenings)' : ''}.` : '';
      this.busy = true;
      try {
        const i = await this.choose(proj ? `Add workers · ${F.name}` : `Assign builders · ${F.name}`,
          (proj ? `Progress ${r1(proj.done)}/${proj.need} worker-days. More hands go faster.` : `Materials are paid now: ${this.goodsText(F.cost)}\nAbout ${need} worker-days: one person takes ${need} ${(need) == 1 ? 'day' : 'days'}, two people half that.\nWorkers' progress is settled before nightfall; you can also "Finish" it yourself any time (◆1).`) + crew, opts, '👷');
        if (i < 0 || i >= ms.length || opts[i].disabled) return;
        if (!this.projOf(k) && !this.startProject(k)) return;
        this.setJob(ms[i], 'build', k);
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    cancelProject(k) {
      const s = this.s; const p = this.projOf(k); if (!p || this.busy) return;
      const F = B[k]; delete s.projects[k];
      Object.keys(F.cost).forEach(x => { this.add(x, F.cost[x]); });
      s.team.forEach(m => { if (m.work === 'build' && m.proj === k) { m.work = null; m.proj = null; } });
      this.log(`🚧 ${F.name} work stopped; the materials were taken down and put back in the warehouse.`, 'dim');
      this.refresh(); this.save();
    },

    // ---------------- 选分工 ----------------
    tripSites() { const s = this.s; return Object.keys(SCAV).filter(k => { const v = SCAV[k]; return s.sDay >= v.unlock && (!v.needFlag || s.flags[v.needFlag]); }); },
    tripPower(L) { return Math.round(L.reduce((a, m) => a + ((m.combat || 0) * 4 + 8 + (m.skill === 'soldier' ? 4 : 0)) * ((m.tired || 0) >= 60 ? 0.8 : 1) * (m.hp < m.hpMax * 0.5 ? 0.6 : 1), 0) + (L.length - 1) * 4); },
    async pickJob(uid) {
      const s = this.s; const m = this.memUid(uid); if (!m || this.busy || !s || s.phase !== 'survival') return;
      if (m.away) { this.io.toast(`${m.name} is away on an expedition, back on day ${m.away} `); return; }
      const keys = [], opts = []; const cur = this.jobOf(m);
      Object.keys(s.projects || {}).forEach(k => {
        const p = s.projects[k]; const ws = this.projWorkers(k); const on = cur === 'build' && m.proj === k; const why = this.jobWhy(m, 'build');
        keys.push(['build', k]);
        opts.push({ label: `🏗️ Build ${B[k].name} (${r1(p.done)}/${p.need}) ${on ? ' ✓' : ''}`, desc: (ws.length ? `Working: ${names(ws)}` : 'Stalled, nobody on it yet') + (B[k].skill ? ` · needs ${this.skillNames(B[k].skill)}` : ''), disabled: on || !!why, reason: on ? 'Already doing this' : why });
      });
      ORDER.forEach(j => {
        if (j === 'build' && keys.length) return;
        const J = D.JOBS[j]; const why = this.jobWhy(m, j); const on = cur === j && j !== 'build';
        keys.push([j]);
        opts.push({ label: `${J.icon} ${J.name}${on ? ' ✓' : ''}`, desc: this.jobDesc(m, j), disabled: !!why || (on && j !== 'trip'), reason: on ? 'Already doing this' : why });
      });
      opts.push({ label: 'Never mind', desc: '' });
      this.busy = true; let pick = null;
      try {
        const i = await this.choose(`${m.icon} ${m.name} · Job`, `Now: ${this.jobLabel(m)}\nHealth ${Math.max(0, Math.round(m.hp))}/${m.hpMax} · Combat ${m.combat || 0} · Fatigue ${this.tired(m)}${m.skill ? ` · ${D.SKILL_ICONS[m.skill]}${D.SKILL_NAMES[m.skill]}` : ''}\n\nTeammates' work is settled before nightfall and costs none of your action points. At fatigue 60 they slow down; at 90 they collapse for a day.`, opts, '👷');
        if (i < 0 || i >= keys.length || opts[i].disabled) return;
        pick = keys[i];
        if (pick[0] === 'trip') {
          const sites = this.tripSites();
          const party = s.team.filter(x => x.work === 'trip' && !x.away && x !== m);
          const so = sites.map(k => {
            const v = SCAV[k]; const L = party.filter(x => x.trip === k).concat([m]); const pw = this.tripPower(L); const d = this.scavDanger(k); const st = this.siteStock(k);
            const risk = pw >= d * 1.2 ? 'Safe' : pw >= d ? 'Risky' : pw >= d * 0.7 ? 'Dangerous' : 'Deadly';
            return { pic: 'scav:' + k, label: `${v.icon} ${v.name}${L.length > 1 ? ` (with ${names(L.slice(0, -1))})` : ''}`, desc: `Party strength ${pw} / Danger ${d} (${risk}) · supplies ${Math.round(st * 100)}% · ${v.desc}` };
          });
          so.push({ label: 'Never mind', desc: '' });
          const j = await this.choose(`${m.name} · Where to go`, 'They leave tonight and come back the morning after next. They won\'t be home to defend for those two nights.\nPeople sent to the same place travel together: safer in numbers.', so, '🚶');
          if (j < 0 || j >= sites.length) return;
          this.setJob(m, 'trip', sites[j]);
        } else this.setJob(m, pick[0], pick[1]);
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    doOversee() {
      const s = this.s; s.today.oversee = 1;
      const ws = s.team.filter(m => m.work && m.work !== 'trip' && this.canWork(m));
      ws.forEach(m => this.loyal && this.loyal(m, 1));
      this.log(`📋 You spent the day walking the base with a notebook, lending a hand wherever things were slow. ${ws.length ? `${names(ws)} worked extra hard today.` : ''}`, 'event');
      return true;
    },

    // ---------------- 天黑前结算 ----------------
    workDay() {
      const s = this.s; if (!s || s.phase !== 'survival' || !s.team.length) return;
      s.projects = s.projects || {};
      const team = s.team.slice(); const ov = !!(s.today && s.today.oversee);
      const worked = new Set(); const hurtIdle = [];
      // 累垮的先躺下
      const ready = m => {
        if (!this.canWork(m)) { if (!m.iso && !m.away && m.work) hurtIdle.push(m); return false; }
        if ((m.tired || 0) >= 90) { m._down = 1; this.log(`🥱 ${m.name} collapsed from exhaustion and stayed in bed all day. (Rotate people when fatigue gets high)`, 'bad'); this.morale(-1); return false; }
        worked.add(m); return true;
      };
      const W = j => team.filter(m => this.jobOf(m) === j && !m.away);
      // 盖房子
      const prog = {};
      W('build').forEach(m => {
        if (!m.proj || !s.projects[m.proj] || built(s, m.proj)) { m.work = null; m.proj = null; return; }
        if (ready(m)) (prog[m.proj] = prog[m.proj] || []).push(m);
      });
      Object.keys(prog).forEach(k => {
        const p = s.projects[k]; const L = prog[k]; const F = B[k];
        if (!this.projCrewOK(k, L)) { this.log(`🏗️ ${names(L)} stood around the ${F.name} site waiting: with no ${this.skillNames(F.skill)}, nobody knows how to go on.`, 'bad'); return; }
        p.done = r1(p.done + L.reduce((a, m) => a + this.workRate(m), 0));
        if (p.done >= p.need) { this.log(`🏗️ ${names(L)} finished the ${F.name}.`, 'good'); this.finishBuild(k); }
        else this.log(`🏗️ ${names(L)} worked on the ${F.name} (${p.done}/${p.need}).`, 'dim');
      });
      // 协助扩建（进度在早上结算）
      W('shup').forEach(m => { if (!s.shBuild) { m.work = null; return; } ready(m); });
      // 种地
      const fm = W('farm');
      if (fm.length && !s.farm) fm.forEach(m => { m.work = null; });
      else if (fm.length) {
        const L = fm.filter(ready); const use = L.slice(0, s.farm * 2);
        if (use.length) {
          if (s.sDay < (s.farmDay || 0) + 5) {
            s.farmDay = Math.max(s.sDay - 5, s.farmDay - 1);
            this.log(`🌱 ${names(use)} watered and loosened the soil: the vegetables will ripen a day sooner.`, 'dim');
          } else {
            const dis = this.disaster ? this.disaster() : null;
            let f = use.reduce((a, m) => a + (m.skill === 'farmer' ? 2 : 1), 0) * (this.farmMult ? this.farmMult() : 1) * (ov ? 1.5 : 1);
            if (dis === 'acid') f /= 2;
            f = Math.max(1, Math.round(f)); this.addFresh(f);
            this.log(`🌱 ${names(use)} tended the farm: fresh vegetables +${f}. ${L.length > use.length ? ` (the farm is too small; ${L.length - use.length} had nothing to do)` : ''}`, 'dim');
          }
        }
      }
      // 附近拾荒
      W('forage').forEach(m => {
        if (m.infected || !(m.combat > 0)) { m.work = null; return; }
        if (!ready(m)) return;
        if (Math.random() < this.forageOdds(m)) {
          const got = []; const coward = m.nature === 'coward';
          const rolls = coward ? 1 : 1 + (Math.random() < 0.5 ? 1 : 0) + (ov ? 1 : 0);
          if (m.nature === 'thief' && m.knownAs !== 'thief' && Math.random() < 0.3) {
            s.stolenFood = (s.stolenFood || 0) + 1;
            this.log(`🎒 ${m.name} was out all day and says they found nothing. Their backpack looks rather full.`, 'dim'); return;
          }
          for (let r = 0; r < rolls; r++) {
            if (Math.random() > this.nearby()) continue;
            s.nearby = Math.max(0.15, this.nearby() - 0.05);
            const it = pickW(FORAGE); const n = rint(it[2], it[3]);
            if (it[0] === 'food') { this.addFood(n); got.push(`🍞Food ${n} ${(n) == 1 ? 'portion' : 'portions'}`); }
            else if (it[0] === 'water') { this.addWater(n); got.push(`💧Water ${n} ${(n) == 1 ? 'portion' : 'portions'}`); }
            else { const g = this.add(it[0], n); if (g) got.push(`${ITEMS[it[0]].icon}${ITEMS[it[0]].name}×${g}`); }
          }
          this.log(`🎒 ${m.name} foraged nearby: ${got.length ? got.join(', ') : this.nearby() < 0.5 ? 'the nearby streets are nearly picked clean; found nothing' : 'the warehouse is full, so they brought nothing back'}.`, got.length ? 'good' : 'dim');
        } else if (Math.random() < 0.5) this.log(`🎒 ${m.name} looked around outside and came back empty-handed.`, 'dim');
        else {
          const h = rint(8, 16); m.hp = Math.max(1, m.hp - h);
          const inf = Math.random() < 0.08 * (this.count('gasmask') ? 0.5 : 1);
          if (inf) m.infected = Math.max(1, m.infected || 0);
          this.log(`🎒 ${m.name} was chased two blocks by zombies while foraging (health -${h}). ${inf ? 'The wound turned black — infected!' : ''}`, 'bad');
        }
      });
      // 拆解回收
      W('salvage').forEach(m => {
        if (!ready(m)) return;
        const r = this.ruins ? this.ruins() : 1; const n = Math.max(1, Math.round((rint(1, 2) + (m.skill === 'handy' ? 1 : 0)) * (0.4 + r * 0.8) * (ov ? 1.5 : 1)));
        const g = this.add('scrap', n); s.ruins = Math.max(0.1, r - 0.04);
        const b = Math.random() < 0.2 * r ? this.add('board', 1) : 0;
        this.log(`♻️ ${m.name} salvaged all day: scrap +${g}${b ? ', plus a set of planks' : ''}.`, 'dim');
      });
      // 加固
      W('fort').forEach(m => {
        if (!ready(m)) return;
        const mult = (m.skill === 'handy' ? 1.5 : 1) * (SHELTERS[s.shelter.id].fortMult || 1) * (ov ? 1.25 : 1);
        const wear = Math.min(s.shelter.wear, this.structTotal());
        const cap = this.fortCap ? this.fortCap() : D.CONFIG.fortCap;
        if (this.spare('board') > 0 && (wear > 0 || s.shelter.fort < cap)) {
          this.take('board', 1); s.shelter.mats = s.shelter.mats || {}; s.shelter.mats.board = (s.shelter.mats.board || 0) + 1;
          const v = Math.round(6 * mult); const rep = Math.min(wear, v); s.shelter.wear -= rep;
          const add = Math.max(0, Math.min(v - rep, cap - s.shelter.fort)); s.shelter.fort += add;
          this.log(`🔨 ${m.name} used 1 set of planks: ${rep ? `Repair ${rep},` : ''} defense +${add}.`, 'dim');
        } else if (wear > 0) {
          const r = Math.min(wear, Math.round(3 * mult)); s.shelter.wear -= r;
          this.log(`🔨 ${m.name} took apart some old furniture and patched ${r} ${(r) == 1 ? 'point' : 'points'} of damage.`, 'dim');
        } else this.log(`🔨 ${m.name} has no planks and nothing to repair.`, 'dim');
      });
      // 维修
      W('fix').forEach(m => {
        if (!ready(m)) return;
        const t = this.fixTarget();
        if (!t) { this.log(`🔧 ${m.name} checked everything; the devices are fine.`, 'dim'); return; }
        const nm = (D.FAC_DUR[t] ? B[t] : ITEMS[t]).name;
        if (this.spare('parts') <= 0) { this.log(`🔧 ${m.name} wanted to fix the ${nm}, but there are no parts left.`, 'dim'); return; }
        const amt = this.repairAmt() * (['mechanic', 'handy', 'tech'].indexOf(m.skill) >= 0 ? 1 : 0.75);
        this.take('parts', 1); let v;
        if (D.FAC_DUR[t]) { s.fdur[t] = Math.min(100, (s.fdur[t] || 0) + amt); v = s.fdur[t]; }
        else { const a = this.durArr(t); const i = a.length - 1; a[i] = Math.min(100, a[i] + amt); v = a[i]; a.sort((x, y) => y - x); }
        this.log(`🔧 ${m.name} used 1 box of parts to fix the ${nm} (${Math.round(v)}%).`, 'dim');
      });
      // 打扫
      const cl = W('clean').filter(ready);
      if (cl.length) {
        const h0 = s.hyg == null ? 80 : s.hyg; s.hyg = Math.min(100, h0 + cl.reduce((a, m, i) => a + (i === 0 ? 8 : 4), 0) * (ov ? 1.25 : 1));
        this.log(`🧹 ${names(cl)} cleaned all day: hygiene +${Math.round(s.hyg - h0)}.`, 'dim');
      }
      // 放哨（加成在 defenseParts 里算）
      const gd = W('guard').filter(ready);
      if (gd.length) this.log(`🔭 ${names(gd)}: on lookout tonight — defense +${this.guardBonus()}.`, 'dim');
      // 远征出发
      const go = {};
      W('trip').forEach(m => {
        if (!SCAV[m.trip] || this.jobWhy(m, 'trip')) { m.work = null; m.trip = null; return; }
        if (ready(m)) (go[m.trip] = go[m.trip] || []).push(m);
      });
      Object.keys(go).forEach(k => {
        const L = go[k]; L.forEach(m => { m.away = s.sDay + 2; m.hide = s.sDay; });
        const fd = this.useFood(L.length * 2);
        this.log(`🚶 ${names(L)} packed ${fd} rations and set off for the ${SCAV[k].name}, back on the morning of day ${s.sDay + 2}. Tonight the house is ${L.length} defender(s) short.`, 'event');
      });
      // 疲劳
      const tiredF = ov ? 0.5 : 1;
      team.forEach(m => {
        if (m.away && !go[m.trip]) return;
        if (worked.has(m)) m.tired = Math.max(0, Math.min(100, (m.tired || 0) + D.JOBS[this.jobOf(m)].tired * tiredF));
        else {
          m.tired = Math.max(0, (m.tired || 0) - (m.iso ? 20 : 30));
          if (!m.iso && !m.away && (this.jobOf(m) === 'rest' || m._down || hurtIdle.indexOf(m) >= 0)) m.hp = Math.min(m.hpMax, m.hp + 4);
        }
        delete m._down;
      });
      if (hurtIdle.length) this.log(`🛏️ ${names(hurtIdle)}: too badly hurt to work today, resting.`, 'dim');
      // 干活的人饭量大：每人每天多吃半份
      s.workEat = (s.workEat || 0) + worked.size * 0.5;
      const ex = Math.floor(s.workEat);
      if (ex > 0) { s.workEat -= ex; const e = this.useFood(ex); if (e) this.log(`🍚 A day of hard work made everyone hungrier: they ate ${e} ${(e) == 1 ? 'portion' : 'portions'} of food.`, 'dim'); }
      // 附近的东西会慢慢有人丢下、有风刮来
      s.nearby = Math.min(1, this.nearby() + 0.03);
    },
    // 远征回来（早上）
    tripReturn() {
      const s = this.s; const back = {};
      s.team.forEach(m => {
        if (!m.away) return;
        if (s.sDay >= m.away) (back[m.trip] = back[m.trip] || []).push(m);
        else m.hide = s.sDay;
      });
      Object.keys(back).forEach(k => {
        const L = back[k]; const v = SCAV[k];
        L.forEach(m => { m.away = 0; m.hide = 0; m.work = null; m.trip = null; });
        if (!v) return;
        const pw = this.tripPower(L); const danger = this.scavDanger(k); const roll = pw * (0.6 + Math.random() * 0.8);
        let mult, hurt = [0, 0], inf = 0;
        if (roll >= danger) { mult = 1.3 + Math.random() * 0.2; }
        else if (roll >= danger * 0.6) { mult = 0.9; hurt = [6, 14]; inf = 0.08; }
        else { mult = 0.35; hurt = [15, 28]; inf = 0.2; }
        const dep = this.siteStock(k);
        s.scavStock[k] = Math.max(0.03, this.rawStock(k) - (mult >= 1.3 ? 0.35 : mult >= 0.9 ? 0.2 : 0.08));
        s.scavVisits[k] = (s.scavVisits[k] || 0) + 1;
        mult *= dep;
        const got = [];
        const fd = Math.round(rint(v.food[0], v.food[1]) * mult); if (fd) { this.addFood(fd); got.push(`🍞Food ${fd} ${(fd) == 1 ? 'portion' : 'portions'}`); }
        const wt = Math.round(rint(v.water[0], v.water[1]) * mult); if (wt) { this.addWater(wt); got.push(`💧Water ${wt} ${(wt) == 1 ? 'portion' : 'portions'}`); }
        v.loot.forEach(([id, a, b]) => { if (!ITEMS[id]) return; const n = rr(rint(a, b) * mult); if (n > 0) { const g = this.add(id, n); if (g) got.push(`${ITEMS[id].icon}${ITEMS[id].name}×${g}`); } });
        const how = mult >= 1.3 * dep ? 'it went smoothly' : mult >= 0.9 * dep ? 'they ran into a horde on the way and got hurt' : 'they were surrounded and dropped most of their haul to escape';
        this.log(`🚶 ${names(L)} came back from ${v.icon}${v.name}: ${how}. ${got.length ? `Brought back ${got.join(', ')}.` : 'They brought nothing back.'}`, mult >= 0.9 * dep ? 'good' : 'bad');
        if (hurt[1]) L.forEach(m => {
          const h = rint(hurt[0], hurt[1]); m.hp = Math.max(1, m.hp - h);
          if (Math.random() < inf * (this.count('gasmask') ? 0.5 : 1)) { m.infected = Math.max(1, m.infected || 0); this.log(`🩸 ${m.name} got bitten; the wound is turning black.`, 'bad'); }
        });
        if (dep < 0.25) this.log(`${v.name} is nearly picked clean; try somewhere else next time.`, 'dim');
      });
    },
  });

  // ======================= 包装原有方法 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  wrap('ensureLong', function (o, a) { o.apply(this, a); if (this.s) this.s.projects = this.s.projects || {}; });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); this.tripReturn(); return r; });
  wrap('endSurvivalDay', async function (o, a) { if (this.s && this.s.phase === 'survival') this.workDay(); return o.apply(this, a); });
  wrap('defenseParts', function (o, a) { const p = o.apply(this, a); p.extra += this.guardBonus(); return p; });
  // 第一次有队员的生存日：讲一下分工
  wrap('startSurvivalDay', async function (o, a) {
    const r = await o.apply(this, a); const s = this.s;
    if (s && s.phase === 'survival' && s.team.length && !s.flags.workHint) {
      s.flags.workHint = 1;
      await this.sys('[Jobs]\n\nYour teammates don\'t have to follow you around all day any more. Each person can take a job of their own:\n🏗️ Construction 🌱 Farming 🎒 Forage nearby 🚶 Expedition\n🔨 Fortify 🔧 Repairs 🧹 Cleaning 🔭 Lookout 🛏️ Rest\n\n· Base page → "👷 Jobs" to give everyone a job; tapping a teammate works too\n· Tap "Assign" on a facility: materials are paid up front, a few people build it together and it\'s done in a few days\n· Some facilities need someone who knows the trade: the infirmary needs a Medic, the workshop a Handyman or Mechanic…\n· Work is tiring — rotate people when fatigue is high. Expedition members are away from home for two nights\n· Action "Supervise": spend 1 of your action points to make everyone work faster today\n\nTeammates\' work is settled before nightfall and costs none of your action points.');
    }
    return r;
  });
  // 档案里加「分工」
  wrap('profile', function (o, a) {
    const R = o.apply(this, a); if (!R || this.s.phase !== 'survival' || R.m.iso) return R;
    const m = R.m; const i = R.acts.findIndex(x => x.id === 'expel');
    R.acts.splice(i < 0 ? R.acts.length : i, 0, { id: 'job', label: `Job: ${this.jobLabel(m)}`, gi: 'hammer-nails', desc: `Fatigue ${this.tired(m)} · send them to build, farm, forage, keep lookout…`, disabled: !!m.away, reason: 'Still away on an expedition' });
    return R;
  });
  wrap('memberAct', async function (o, a) { if (a[1] === 'job') return this.pickJob(a[0]); return o.apply(this, a); });
})(typeof window !== 'undefined' ? window : globalThis);
