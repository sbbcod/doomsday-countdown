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
  const names = L => L.map(m => m.name).join('、');

  // ======================= 数据 =======================
  D.JOBS = {
    build:  { name: '盖房子', icon: '🏗️', tired: 20, desc: '在据点页的设施上点「派人建」开工：材料先付，几个人一起盖更快' },
    shup:   { name: '协助扩建', icon: '🏰', tired: 22, desc: '帮系统扩建避难所：每人每天让工期快半天' },
    farm:   { name: '种地', icon: '🌱', tired: 12, desc: '菜苗提前长成；长成以后每人每天多收 1 份菜（农夫 2 份）。菜地每级最多 2 个人' },
    forage: { name: '附近拾荒', icon: '🎒', tired: 25, desc: '在周围几条街翻找：带回一点食物、水或建材。可能受伤；翻得越多，附近剩的越少' },
    trip:   { name: '远征', icon: '🚶', tired: 30, desc: '去远处的搜刮点待两天，每人带 2 份干粮：收获比你自己去多得多，但这两晚 TA 不在家守夜' },
    salvage: { name: '拆解回收', icon: '♻️', tired: 20, desc: '在附近拆空房子和废车：每天带回废料（工匠多拆一些），附近能拆的会越来越少' },
    fort:   { name: '加固', icon: '🔨', tired: 15, desc: '每天用 1 套木板加固（先修破损）；没有木板就徒手修补' },
    fix:    { name: '维修', icon: '🔧', tired: 10, desc: '每天用 1 盒零件，修好耐久最低的那件设备' },
    clean:  { name: '打扫', icon: '🧹', tired: 10, desc: '卫生 +8（第二个人起 +4）' },
    guard:  { name: '放哨', icon: '🔭', tired: 18, desc: '今晚防御加成（前 3 个人全算，再多减半）' },
    rest:   { name: '休息', icon: '🛏️', tired: -30, desc: '健康 +4，疲劳 -30' },
  };
  const ORDER = ['build', 'shup', 'farm', 'forage', 'salvage', 'trip', 'fort', 'fix', 'clean', 'guard', 'rest'];
  D.SKILL_NAMES = { cook: '厨师', handy: '工匠', mechanic: '机修工', medic: '医生', soldier: '老兵', tech: '技术员', farmer: '农夫' };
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
      if (m.away) return `🚶 远征：${SCAV[m.trip] ? SCAV[m.trip].name : '?'}（第 ${m.away} 天回来）`;
      const j = this.jobOf(m); const J = D.JOBS[j];
      if (j === 'build' && m.proj && B[m.proj]) return `${J.icon} 盖${B[m.proj].name}`;
      if (j === 'trip' && SCAV[m.trip]) return `${J.icon} 远征：${SCAV[m.trip].name}（今晚出发）`;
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
    skillNames(L) { return L.map(x => D.SKILL_NAMES[x]).join('或'); },
    // 这座设施缺不缺懂行的人（看全队）
    crewWhy(k) {
      const F = B[k]; const need = F && F.skill; if (!need) return null;
      if (need.indexOf(this.playerSkill()) >= 0) return null;
      if (this.s.team.some(m => need.indexOf(m.skill) >= 0 && this.canWork(m))) return null;
      return `需要${this.skillNames(need)}`;
    },

    // ---------------- 能不能干 ----------------
    jobWhy(m, j) {
      const s = this.s;
      if (s.phase !== 'survival') return '末日后才能分工';
      if (m.away) return '远征还没回来';
      if (m.iso) return '在隔离室里';
      if (j === 'rest') return null;
      if (m.hp < m.hpMax * 0.25) return '伤太重，只能休息';
      if (j === 'build' && !Object.keys(s.projects || {}).length) return '先在据点页的设施上点「派人建」';
      if (j === 'shup' && !s.shBuild) return '现在没有扩建工程（据点页「避难所」申请）';
      if (j === 'farm' && !s.farm) return '还没有菜地（行动「开垦菜地」）';
      if ((j === 'forage' || j === 'trip') && m.infected) return '伤口感染了，不能出门';
      if ((j === 'forage' || j === 'trip') && !(m.combat > 0)) return '太弱了，出去就是送死';
      if (j === 'trip' && m.hp < m.hpMax * 0.5) return '伤还没好，走不了远路';
      if (j === 'fix' && !this.fixTarget()) return '没有要修的设备';
      if (j === 'fix' && this.spare('parts') <= 0) return '没有零件';
      return null;
    },
    jobDesc(m, j) {
      const J = D.JOBS[j];
      if (j === 'forage') return `${J.desc}。顺利的把握约 ${Math.round(this.forageOdds(m) * 100)}% · 附近还剩 ${Math.round(this.nearby() * 100)}%`;
      if (j === 'guard') return `今晚防御 +${this.guardOf(m)}`;
      if (j === 'fort') return `${J.desc}（木板 ${this.spare('board')} 套）`;
      if (j === 'fix') { const t = this.fixTarget(); return t ? `${J.desc}：现在最旧的是${(D.FAC_DUR[t] ? B[t] : ITEMS[t]).name}` : J.desc; }
      if (j === 'rest') return `${J.desc}（现在疲劳 ${this.tired(m)}）`;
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
      this.io.toast(`${m.icon} ${m.name}：${this.jobLabel(m)}`);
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
      if (s.phase !== 'survival') return '末日后才能建';
      if (built(s, k)) return '已建成';
      if (!this.facAllowed(k)) return '这个据点盖不了';
      if (!this.projOf(k)) {
        if (F.lv && this.baseLevel().lv < F.lv) return `据点要升到「${D.BASE_LEVELS[F.lv - 1][1]}」`;
        const n = F.need && F.need(s, this); if (n) return n;
        const c = this.crewWhy(k); if (c) return c;
        const p = this.payWhy(F.cost); if (p) return p;
      }
      if (!s.team.some(m => this.canWork(m) && !(m.work === 'build' && m.proj === k))) return s.team.length ? '没有能干活的队员' : '还没有队员';
      return null;
    },
    startProject(k) {
      const s = this.s; const F = B[k]; if (this.projOf(k) || this.assignWhy(k)) return false;
      const need = this.projNeed(k);
      this.pay(F.cost); s.projects = s.projects || {}; s.projects[k] = { done: 0, need, day: s.sDay };
      this.log(`🚧 ${F.icon}${F.name}开工了（大约 ${need} 人·天）。材料已经用掉：${this.goodsText(F.cost)}。`, 'event');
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
        return { label: `${m.icon} ${m.name}${sk.indexOf(m.skill) >= 0 ? ` ✔${D.SKILL_NAMES[m.skill]}` : m.skill === 'handy' ? '（工匠，干得快）' : ''}`,
          desc: `现在：${this.jobLabel(m)} · 速度 ×${this.workRate(m)} · 疲劳 ${this.tired(m)}`, disabled: on, reason: '已经在盖了' };
      });
      opts.push({ label: '算了', desc: '' });
      const crew = sk.length ? `\n要有${this.skillNames(sk)}在工地上才有进度${sk.indexOf(this.playerSkill()) >= 0 ? '（你自己就懂，可以晚上指点）' : ''}。` : '';
      this.busy = true;
      try {
        const i = await this.choose(proj ? `加派人手 · ${F.name}` : `派人建 · ${F.name}`,
          (proj ? `进度 ${r1(proj.done)}/${proj.need} 人·天。人越多越快。` : `材料现在就付：${this.goodsText(F.cost)}\n大约要 ${need} 人·天：一个人干 ${need} 天，两个人减半。\n干活的人天黑前结算进度；你也可以随时「亲自完工」（◆1）。`) + crew, opts, '👷');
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
      this.log(`🚧 ${F.name}停工了，材料拆下来放回了仓库。`, 'dim');
      this.refresh(); this.save();
    },

    // ---------------- 选分工 ----------------
    tripSites() { const s = this.s; return Object.keys(SCAV).filter(k => { const v = SCAV[k]; return s.sDay >= v.unlock && (!v.needFlag || s.flags[v.needFlag]); }); },
    tripPower(L) { return Math.round(L.reduce((a, m) => a + ((m.combat || 0) * 4 + 8 + (m.skill === 'soldier' ? 4 : 0)) * ((m.tired || 0) >= 60 ? 0.8 : 1) * (m.hp < m.hpMax * 0.5 ? 0.6 : 1), 0) + (L.length - 1) * 4); },
    async pickJob(uid) {
      const s = this.s; const m = this.memUid(uid); if (!m || this.busy || !s || s.phase !== 'survival') return;
      if (m.away) { this.io.toast(`${m.name}远征去了，第 ${m.away} 天回来`); return; }
      const keys = [], opts = []; const cur = this.jobOf(m);
      Object.keys(s.projects || {}).forEach(k => {
        const p = s.projects[k]; const ws = this.projWorkers(k); const on = cur === 'build' && m.proj === k; const why = this.jobWhy(m, 'build');
        keys.push(['build', k]);
        opts.push({ label: `🏗️ 盖${B[k].name}（${r1(p.done)}/${p.need}）${on ? ' ✓' : ''}`, desc: (ws.length ? `在干的：${names(ws)}` : '停工中，还没人干') + (B[k].skill ? ` · 要${this.skillNames(B[k].skill)}` : ''), disabled: on || !!why, reason: on ? '现在就在干这个' : why });
      });
      ORDER.forEach(j => {
        if (j === 'build' && keys.length) return;
        const J = D.JOBS[j]; const why = this.jobWhy(m, j); const on = cur === j && j !== 'build';
        keys.push([j]);
        opts.push({ label: `${J.icon} ${J.name}${on ? ' ✓' : ''}`, desc: this.jobDesc(m, j), disabled: !!why || (on && j !== 'trip'), reason: on ? '现在就在干这个' : why });
      });
      opts.push({ label: '算了', desc: '' });
      this.busy = true; let pick = null;
      try {
        const i = await this.choose(`${m.icon} ${m.name} · 分工`, `现在：${this.jobLabel(m)}\n健康 ${Math.max(0, Math.round(m.hp))}/${m.hpMax} · 战斗力 ${m.combat || 0} · 疲劳 ${this.tired(m)}${m.skill ? ` · ${D.SKILL_ICONS[m.skill]}${D.SKILL_NAMES[m.skill]}` : ''}\n\n队员的活在天黑前结算，不占你的行动点。疲劳到 60 干活变慢，到 90 会累垮躺一天。`, opts, '👷');
        if (i < 0 || i >= keys.length || opts[i].disabled) return;
        pick = keys[i];
        if (pick[0] === 'trip') {
          const sites = this.tripSites();
          const party = s.team.filter(x => x.work === 'trip' && !x.away && x !== m);
          const so = sites.map(k => {
            const v = SCAV[k]; const L = party.filter(x => x.trip === k).concat([m]); const pw = this.tripPower(L); const d = this.scavDanger(k); const st = this.siteStock(k);
            const risk = pw >= d * 1.2 ? '安全' : pw >= d ? '有风险' : pw >= d * 0.7 ? '危险' : '极度危险';
            return { pic: 'scav:' + k, label: `${v.icon} ${v.name}${L.length > 1 ? `（和${names(L.slice(0, -1))}一起）` : ''}`, desc: `队伍战力 ${pw} / 危险度 ${d}（${risk}）· 物资 ${Math.round(st * 100)}% · ${v.desc}` };
          });
          so.push({ label: '算了', desc: '' });
          const j = await this.choose(`${m.name} · 远征去哪`, '今晚出发，后天早上回来。这两晚 TA 不在家守夜。\n派同一个地方的人会一起走：人多更安全。', so, '🚶');
          if (j < 0 || j >= sites.length) return;
          this.setJob(m, 'trip', sites[j]);
        } else this.setJob(m, pick[0], pick[1]);
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    doOversee() {
      const s = this.s; s.today.oversee = 1;
      const ws = s.team.filter(m => m.work && m.work !== 'trip' && this.canWork(m));
      ws.forEach(m => this.loyal && this.loyal(m, 1));
      this.log(`📋 你拿着本子在据点里转了一天，哪儿慢了就搭把手。${ws.length ? `${names(ws)}今天干得格外起劲。` : ''}`, 'event');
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
        if ((m.tired || 0) >= 90) { m._down = 1; this.log(`🥱 ${m.name}累垮了，今天躺了一整天。（疲劳太高要轮休）`, 'bad'); this.morale(-1); return false; }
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
        if (!this.projCrewOK(k, L)) { this.log(`🏗️ ${names(L)}守着${F.name}的工地干等：没有${this.skillNames(F.skill)}，不知道怎么往下盖。`, 'bad'); return; }
        p.done = r1(p.done + L.reduce((a, m) => a + this.workRate(m), 0));
        if (p.done >= p.need) { this.log(`🏗️ ${names(L)}把${F.name}盖完了。`, 'good'); this.finishBuild(k); }
        else this.log(`🏗️ ${names(L)}在盖${F.name}（${p.done}/${p.need}）。`, 'dim');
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
            this.log(`🌱 ${names(use)}给菜苗浇水松土：菜地提前一天长成。`, 'dim');
          } else {
            const dis = this.disaster ? this.disaster() : null;
            let f = use.reduce((a, m) => a + (m.skill === 'farmer' ? 2 : 1), 0) * (this.farmMult ? this.farmMult() : 1) * (ov ? 1.5 : 1);
            if (dis === 'acid') f /= 2;
            f = Math.max(1, Math.round(f)); this.addFresh(f);
            this.log(`🌱 ${names(use)}照看菜地：新鲜蔬菜 +${f}。${L.length > use.length ? `（菜地太小，${L.length - use.length} 个人没活干）` : ''}`, 'dim');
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
            this.log(`🎒 ${m.name}在外面待了一天，说什么都没找到。TA 的背包看起来鼓鼓的。`, 'dim'); return;
          }
          for (let r = 0; r < rolls; r++) {
            if (Math.random() > this.nearby()) continue;
            s.nearby = Math.max(0.15, this.nearby() - 0.05);
            const it = pickW(FORAGE); const n = rint(it[2], it[3]);
            if (it[0] === 'food') { this.addFood(n); got.push(`🍞食物 ${n} 份`); }
            else if (it[0] === 'water') { this.addWater(n); got.push(`💧饮水 ${n} 份`); }
            else { const g = this.add(it[0], n); if (g) got.push(`${ITEMS[it[0]].icon}${ITEMS[it[0]].name}×${g}`); }
          }
          this.log(`🎒 ${m.name}在附近拾荒：${got.length ? got.join('、') : this.nearby() < 0.5 ? '附近几条街快被翻遍了，什么也没找到' : '仓库满了，什么也没拿回来'}。`, got.length ? 'good' : 'dim');
        } else if (Math.random() < 0.5) this.log(`🎒 ${m.name}在外面转了一圈，空手回来了。`, 'dim');
        else {
          const h = rint(8, 16); m.hp = Math.max(1, m.hp - h);
          const inf = Math.random() < 0.08 * (this.count('gasmask') ? 0.5 : 1);
          if (inf) m.infected = Math.max(1, m.infected || 0);
          this.log(`🎒 ${m.name}拾荒时被丧尸追了两条街（健康 -${h}）。${inf ? '伤口发黑了——感染了！' : ''}`, 'bad');
        }
      });
      // 拆解回收
      W('salvage').forEach(m => {
        if (!ready(m)) return;
        const r = this.ruins ? this.ruins() : 1; const n = Math.max(1, Math.round((rint(1, 2) + (m.skill === 'handy' ? 1 : 0)) * (0.4 + r * 0.8) * (ov ? 1.5 : 1)));
        const g = this.add('scrap', n); s.ruins = Math.max(0.1, r - 0.04);
        const b = Math.random() < 0.2 * r ? this.add('board', 1) : 0;
        this.log(`♻️ ${m.name}拆了一天：废料 +${g}${b ? '，还拆下一套木板' : ''}。`, 'dim');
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
          this.log(`🔨 ${m.name}用掉 1 套木板：${rep ? `修复破损 ${rep} 点，` : ''}防御 +${add}。`, 'dim');
        } else if (wear > 0) {
          const r = Math.min(wear, Math.round(3 * mult)); s.shelter.wear -= r;
          this.log(`🔨 ${m.name}拆了些旧家具，把破损补上了 ${r} 点。`, 'dim');
        } else this.log(`🔨 ${m.name}没有木板，也没什么可修的。`, 'dim');
      });
      // 维修
      W('fix').forEach(m => {
        if (!ready(m)) return;
        const t = this.fixTarget();
        if (!t) { this.log(`🔧 ${m.name}检查了一圈，设备都还好。`, 'dim'); return; }
        const nm = (D.FAC_DUR[t] ? B[t] : ITEMS[t]).name;
        if (this.spare('parts') <= 0) { this.log(`🔧 ${m.name}想修${nm}，可是没有零件了。`, 'dim'); return; }
        const amt = this.repairAmt() * (['mechanic', 'handy', 'tech'].indexOf(m.skill) >= 0 ? 1 : 0.75);
        this.take('parts', 1); let v;
        if (D.FAC_DUR[t]) { s.fdur[t] = Math.min(100, (s.fdur[t] || 0) + amt); v = s.fdur[t]; }
        else { const a = this.durArr(t); const i = a.length - 1; a[i] = Math.min(100, a[i] + amt); v = a[i]; a.sort((x, y) => y - x); }
        this.log(`🔧 ${m.name}用 1 盒零件修好了${nm}（${Math.round(v)}%）。`, 'dim');
      });
      // 打扫
      const cl = W('clean').filter(ready);
      if (cl.length) {
        const h0 = s.hyg == null ? 80 : s.hyg; s.hyg = Math.min(100, h0 + cl.reduce((a, m, i) => a + (i === 0 ? 8 : 4), 0) * (ov ? 1.25 : 1));
        this.log(`🧹 ${names(cl)}打扫了一整天：卫生 +${Math.round(s.hyg - h0)}。`, 'dim');
      }
      // 放哨（加成在 defenseParts 里算）
      const gd = W('guard').filter(ready);
      if (gd.length) this.log(`🔭 ${names(gd)}今晚放哨：防御 +${this.guardBonus()}。`, 'dim');
      // 远征出发
      const go = {};
      W('trip').forEach(m => {
        if (!SCAV[m.trip] || this.jobWhy(m, 'trip')) { m.work = null; m.trip = null; return; }
        if (ready(m)) (go[m.trip] = go[m.trip] || []).push(m);
      });
      Object.keys(go).forEach(k => {
        const L = go[k]; L.forEach(m => { m.away = s.sDay + 2; m.hide = s.sDay; });
        const fd = this.useFood(L.length * 2);
        this.log(`🚶 ${names(L)}背上 ${fd} 份干粮出发去${SCAV[k].name}了，第 ${s.sDay + 2} 天早上回来。今晚家里少了 ${L.length} 个人守夜。`, 'event');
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
      if (hurtIdle.length) this.log(`🛏️ ${names(hurtIdle)}伤得太重，今天干不了活，在休息。`, 'dim');
      // 干活的人饭量大：每人每天多吃半份
      s.workEat = (s.workEat || 0) + worked.size * 0.5;
      const ex = Math.floor(s.workEat);
      if (ex > 0) { s.workEat -= ex; const e = this.useFood(ex); if (e) this.log(`🍚 干了一天活，大家饭量见长：多吃了 ${e} 份食物。`, 'dim'); }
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
        const fd = Math.round(rint(v.food[0], v.food[1]) * mult); if (fd) { this.addFood(fd); got.push(`🍞食物 ${fd} 份`); }
        const wt = Math.round(rint(v.water[0], v.water[1]) * mult); if (wt) { this.addWater(wt); got.push(`💧饮水 ${wt} 份`); }
        v.loot.forEach(([id, a, b]) => { if (!ITEMS[id]) return; const n = rr(rint(a, b) * mult); if (n > 0) { const g = this.add(id, n); if (g) got.push(`${ITEMS[id].icon}${ITEMS[id].name}×${g}`); } });
        const how = mult >= 1.3 * dep ? '一路顺利' : mult >= 0.9 * dep ? '路上遇到了尸群，挂了彩' : '被尸群围住，丢下大半东西才逃回来';
        this.log(`🚶 ${names(L)}从${v.icon}${v.name}远征回来了：${how}。${got.length ? `带回 ${got.join('、')}。` : '什么也没带回来。'}`, mult >= 0.9 * dep ? 'good' : 'bad');
        if (hurt[1]) L.forEach(m => {
          const h = rint(hurt[0], hurt[1]); m.hp = Math.max(1, m.hp - h);
          if (Math.random() < inf * (this.count('gasmask') ? 0.5 : 1)) { m.infected = Math.max(1, m.infected || 0); this.log(`🩸 ${m.name}被咬了一口，伤口在发黑。`, 'bad'); }
        });
        if (dep < 0.25) this.log(`${v.name}已经被翻得差不多了，下次换个地方。`, 'dim');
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
      await this.sys('【分工】\n\n队员不用整天跟着你转了。每个人可以领一份活，各干各的：\n🏗️ 盖房子　🌱 种地　🎒 附近拾荒　🚶 远征\n🔨 加固　🔧 维修　🧹 打扫　🔭 放哨　🛏️ 休息\n\n· 据点页 →「👷 分工」给每个人派活，点队员头像也行\n· 设施上点「派人建」：材料先付，几个人一起盖，几天后完工\n· 有些设施要懂行的人：医务室要医生，工坊要工匠或机修工……\n· 干活会累，疲劳高了要轮休；远征的人两晚不在家守夜\n· 行动「督工」：花你 1 个行动点，让今天所有人干得更快\n\n队员的活在天黑前结算，不占你的行动点。');
    }
    return r;
  });
  // 档案里加「分工」
  wrap('profile', function (o, a) {
    const R = o.apply(this, a); if (!R || this.s.phase !== 'survival' || R.m.iso) return R;
    const m = R.m; const i = R.acts.findIndex(x => x.id === 'expel');
    R.acts.splice(i < 0 ? R.acts.length : i, 0, { id: 'job', label: `分工：${this.jobLabel(m)}`, gi: 'hammer-nails', desc: `疲劳 ${this.tired(m)} · 派 TA 去盖房子、种地、拾荒、放哨……`, disabled: !!m.away, reason: '远征还没回来' });
    return R;
  });
  wrap('memberAct', async function (o, a) { if (a[1] === 'job') return this.pickJob(a[0]); return o.apply(this, a); });
})(typeof window !== 'undefined' ? window : globalThis);
