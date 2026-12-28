/* 收尾：四档难度、丧尸逐幕进化（爬墙者、吐酸者、尖啸者）、疾病和伤病、队员矛盾、
 * 每一幕的章节目标、结局尾声、新结局「末日余生」。
 * 在 bond2.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const LAST = D.CONFIG.surviveDays;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = L => L[Math.floor(Math.random() * L.length)];
  const built = (s, k) => !!(s.builds && s.builds[k]);

  // ======================= 难度 =======================
  D.DIFF = {
    story:     { name: '新手', icon: '🌱', night: 0.7, threat: 0.75, loot: 1.3, ill: 0.4, score: 0.8, desc: '资源充足、敌人弱，第一次玩推荐，也适合看剧情谈恋爱' },
    normal:    { name: '普通', icon: '⚖️', night: 1.45, threat: 1.2, loot: 0.75, ill: 1.5, score: 1, desc: '默认难度' },
    hard:      { name: '困难', icon: '🔥', night: 1.85, threat: 1.5, loot: 0.6, ill: 2.2, score: 1.25, desc: '物资更少、敌人更强、伤病更多' },
    nightmare: { name: '噩梦', icon: '💀', night: 3.1, threat: 2.2, loot: 0.35, ill: 4, score: 1.5, desc: '最狠的一档：死了存档就没了' },
  };
  // ======================= 疾病 =======================
  D.ILLS = {
    flu:      { name: '流感', icon: '🤧', hp: 3, days: [4, 6], med: 'coldmed', desc: '会传染' },
    diarrhea: { name: '腹泻', icon: '🤢', hp: 4, days: [2, 4], med: null, desc: '卫生太差' },
    frost:    { name: '冻伤', icon: '🥶', hp: 2, days: [4, 7], med: 'firstaid', desc: '寒冬里没有取暖' },
    sepsis:   { name: '伤口化脓', icon: '🩸', hp: 5, days: [5, 8], med: 'antibiotic', desc: '受了伤又不干净' },
    fracture: { name: '骨折', icon: '🦴', hp: 0, days: [6, 9], med: 'firstaid', desc: '干不了活', noWork: true },
  };
  // ======================= 章节目标 =======================
  D.GOALS = {
    1: [{ t: '清剿 2 个地图威胁', c: (s) => (s.stats.cleared || 0) >= 2 }, { t: '把避难所升到 Level 2', c: (s, G) => G.shLv() >= 2 }, { t: '队伍里有 5 个人', c: s => s.team.length >= 5 }],
    2: [{ t: '和一个势力关系「友好」', c: (s, G) => G.facRepMax() >= 20 }, { t: '了结黑虎帮的事（端掉或结盟）', c: (s, G) => !G.facAlive('tiger') || G.fac('tiger').rep >= 60 }, { t: '找到 4 份收集品', c: s => (s.docs || []).length >= 4 }],
    3: [{ t: '囤够 10 份木炭过冬', c: (s, G) => G.count('firewood') >= 10 }, { t: '把避难所升到 Level 4', c: (s, G) => G.shLv() >= 4 }, { t: '和一个人的羁绊到 Rank 6', c: (s, G) => Object.keys(D.BONDS).some(id => G.bondRank(id) >= 6) }],
    4: [{ t: '摧毁祭坛，或拔掉尸王前哨', c: s => !!(s.flags.altarDone || s.flags.vanguardDone) }, { t: '疫苗进度 50%，或和安全区关系「友好」', c: (s, G) => (s.cure || 0) >= 50 || (G.fac('safe') && G.fac('safe').rep >= 20) }, { t: '至少 6 个人活着', c: s => s.team.length >= 6 }],
  };
  const GOAL_RW = { 1: [1, 2], 2: [2, 1], 3: [3, 1], 4: [3, 1] };
  // ======================= 新结局 =======================
  D.ENDINGS.together = { name: '末日余生', icon: '💞', bonus: 300, kind: 'win', hint: '第 100 天：恋人还在你身边，避难所 Level 3 以上。',
    text: s => `撤离的直升机在头顶盘旋了很久，最后飞走了。\n\n你没有上去。${s._loverName || 'TA'}也没有。\n\n你们站在亲手扩建的避难所门口，看着城市一点点亮起来——有人在修电线，有人在翻地，有人在教孩子认字。\n\n「后悔吗？」${s._loverName || 'TA'}问。\n「不后悔。」\n\n末日没有结束。可你们有了余生。` };
  if (D.ENDING_ORDER.indexOf('together') < 0) D.ENDING_ORDER.splice(4, 0, 'together');

  Object.assign(P, {
    diff() { return D.DIFF[(this.s && this.s.diff) || 'normal'] || D.DIFF.normal; },
    actNum() { const n = this.s.sDay; return n >= 76 ? 4 : n >= 51 ? 3 : n >= 26 ? 2 : 1; },
    // ---------------- 丧尸进化 ----------------
    async evoMorning() {
      const s = this.s; const a = this.actNum();
      const intro = { 2: ['climb', '🧗 爬墙者', '第二幕。丧尸学会了爬墙。\n\n它们会顺着墙缝和管道往上爬，绕过你的工事。\n\n对策：杀戮区、屋顶狙击位、放哨的人。'],
        3: ['acid', '🧪 吐酸者', '第三幕。一种新的丧尸出现了：它们会吐强酸。\n\n每次夜袭之后，你的墙都会被腐蚀得更厉害。\n\n对策：混凝土墙、派人加固、多修补。'],
        4: ['scream', '📢 尖啸者', '第四幕。尖啸者出现了。\n\n它们的叫声能把几条街外的尸群都引过来。\n\n对策：屋顶狙击位提前干掉它们，或者开辟「观测台」提前预警。'] }[a];
      if (intro && !s.flags['evo_' + intro[0]]) { s.flags['evo_' + intro[0]] = 1; await this.sys(`【丧尸进化：${intro[1]}】\n\n${intro[2]}`); }
    },
    evoNight() {
      const s = this.s; const t = s.today.night; if (t !== 'raid' && t !== 'tide') return; const a = this.actNum();
      if (a >= 2) { const counter = built(s, 'killzone') || built(s, 'sniper') || s.team.some(m => m.work === 'guard' && !m.away); s.tonight = Math.round(s.tonight * (counter ? 1.02 : 1.08)); if (!counter && Math.random() < 0.4) this.log('🧗 雷达显示：有爬墙者混在尸群里。（杀戮区、狙击位或放哨的人能对付它们）', 'dim'); }
      if (a >= 4) { const counter = built(s, 'sniper') || (this.spaceLv && this.spaceLv('observatory') >= 1); s.tonight = Math.round(s.tonight * (counter ? 1.03 : 1.1)); }
    },
    evoAfter() {
      const s = this.s; const t = s.today.night; if ((t !== 'raid' && t !== 'tide') || this.actNum() < 3) return;
      const w = Math.round((built(s, 'wall') ? 2 : 5) + Math.random() * 3); s.shelter.wear += w;
      this.log(`🧪 吐酸者腐蚀了墙体（破损 +${w}）。${built(s, 'wall') ? '' : '混凝土墙能挡住大半。'}`, 'dim');
    },
    // ---------------- 疾病 ----------------
    sick(m, k) {
      if (!m || m.ill || m.iso) return; const X = D.ILLS[k];
      m.ill = { k, d: rint(X.days[0], X.days[1]) };
      if (this._sick) { (this._sick[k] = this._sick[k] || []).push(m.name); return; }      // 早上一起说，别一个人刷一行
      this.log(`${X.icon} ${m.name}得了${X.name}${X.noWork ? '，这几天干不了活' : ''}。`, 'bad');
    },
    illMorning() {
      const s = this.s; const mult = this.diff().ill; const winter = this.actNum() === 3; const hyg = s.hyg == null ? 80 : s.hyg;
      const medic = s.team.some(m => m.skill === 'medic' && !m.ill); const sick = this._sick = {};
      s.team.forEach(m => {
        if (m.iso || m.away) return;
        if (!m.ill) {
          const r = Math.random();
          if (r < 0.006 * mult * (winter ? 2 : 1)) this.sick(m, 'flu');
          else if (hyg < 40 && r < 0.03 * mult) this.sick(m, 'diarrhea');
          else if (winter && (s.today.weather === '极寒' || (this.disaster && this.disaster() === 'cold')) && !this.count('firewood') && r < 0.08 * mult) this.sick(m, 'frost');
          else if (m.hp < m.hpMax * 0.5 && hyg < 55 && r < 0.03 * mult) this.sick(m, 'sepsis');
          return;
        }
        const X = D.ILLS[m.ill.k];
        if (X.hp) m.hp = Math.max(m.ill.k === 'sepsis' || m.ill.k === 'flu' ? 0 : 1, m.hp - X.hp);
        if (m.ill.k === 'flu') s.team.forEach(o => { if (o !== m && !o.ill && Math.random() < 0.08 * mult) this.sick(o, 'flu'); });
        if (X.med && this.spare(X.med) > 0 && Math.random() < (medic ? 0.7 : 0.45)) { this.take(X.med, 1); m.ill = null; this.log(`💊 ${m.name}用了${D.ITEMS[X.med].name}，${X.name}好了。`, 'good'); return; }
        m.ill.d -= medic ? 2 : 1;
        if (m.ill.d <= 0) { m.ill = null; this.log(`🙂 ${m.name}的${X.name}好了。`, 'dim'); }
      });
      this._sick = null;
      Object.keys(sick).forEach(k => { const X = D.ILLS[k]; this.log(`${X.icon} ${sick[k].join('、')}得了${X.name}${X.noWork ? '，这几天干不了活' : ''}。`, 'bad'); });
    },
    // ---------------- 队员矛盾 ----------------
    async conflict() {
      const s = this.s; const L = s.team.filter(m => (m.stress || 0) >= 55 && !m.away && !m.iso);
      if (L.length < 2 || Math.random() > 0.08) return;
      const a = L[0], b = L[1];
      const i = await this.choose('吵起来了', `${a.icon} ${a.name}和${b.icon} ${b.name}为了一点小事吵了起来，越吵越凶，眼看就要动手。`, [
        { label: '把两个人拉开，好好谈', desc: `同理心或口才 3 以上更容易成功（你：同理心 ${this.socLv('empathy')}，口才 ${this.socLv('charm')}）` },
        { label: `站在${a.name}这边`, desc: `${b.name}会记恨你` },
        { label: '不管', desc: '让他们自己解决' }], '💢', '_quarrel');
      if (i === 0) {
        if (Math.random() < 0.35 + 0.12 * Math.max(this.socLv('empathy'), this.socLv('charm'))) { a.stress = Math.max(0, a.stress - 20); b.stress = Math.max(0, b.stress - 20); this.log(`你让两个人坐下来，把话说开了。最后他们握了握手。`, 'good'); this.socGain('empathy', 1); }
        else { this.log('劝不住。两个人都摔门走了。', 'bad'); a.stress = Math.min(100, (a.stress || 0) + 5); b.stress = Math.min(100, (b.stress || 0) + 5); }
      } else if (i === 1) { this.loyal && this.loyal(a, 8); this.loyal && this.loyal(b, -15); b.stress = Math.min(100, b.stress + 15); }
      else { const v = pickOne([a, b]); v.hp = Math.max(1, v.hp - rint(6, 12)); a.stress = Math.min(100, a.stress + 8); b.stress = Math.min(100, b.stress + 8); this.log(`${a.name}和${b.name}打了一架，${v.name}挂了彩。`, 'bad'); }
    },
    // ---------------- 章节目标 ----------------
    goalState() { const s = this.s; const a = this.actNum(); return (D.GOALS[a] || []).map((g, i) => ({ t: g.t, done: !!(s.goals && s.goals[a + ':' + i]) })); },
    goalCheck() {
      const s = this.s; const a = this.actNum(); s.goals = s.goals || {};
      (D.GOALS[a] || []).forEach((g, i) => {
        const k = a + ':' + i; if (s.goals[k]) return;
        let ok = false; try { ok = g.c(s, this); } catch (e) { ok = false; }
        if (!ok) return; s.goals[k] = 1;
        this.log(`🎯 章节目标完成：${g.t}`, 'big'); this.points(60, '章节目标');
        const [tier, n] = GOAL_RW[a]; this.gainCores(n, '章节奖励', tier);
      });
    },
    // ---------------- 结局尾声 ----------------
    epilogue() {
      const s = this.s; const out = [];
      const dd = this.diff(); out.push(`难度：${dd.icon}${dd.name}`);
      const lovers = this.lovers ? this.lovers() : [];
      lovers.forEach(id => { out.push(`💞 ${this.bondName(id)}：${this.bondMember(id) || D.BONDS[id].kind === 'radio' ? '一直陪在你身边，到最后一天。' : '没能和你走到最后。'}`); });
      Object.keys(D.BONDS || {}).filter(id => this.bondRank(id) >= 10 && lovers.indexOf(id) < 0).forEach(id => out.push(`🤝 ${this.bondName(id)}：你们的羁绊走到了最深处。`));
      Object.keys(D.FACTIONS || {}).forEach(id => { const f = this.fac && this.fac(id); if (!f || !f.known) return; const F = D.FACTIONS[id];
        if (f.dead) out.push(`${F.icon} ${F.name}：已经覆灭。`); else if (f.rep >= 60) out.push(`${F.icon} ${F.name}：和你结成了同盟。`); else if (f.rep <= -50) out.push(`${F.icon} ${F.name}：到最后都是你的敌人。`); });
      if (s.flags.altarDone) out.push('🕯️ 你摧毁了教团的祭坛，最后一夜的尸王因此虚弱。');
      if (s.team.some(m => m.key === 'nightingale')) out.push('📻 你找到了夜莺。她的电台从此有了第二个声音。');
      if (s.flags.ironPact) out.push('🎖️ 你和霍铁联手对抗过教团。');
      if (s.team.some(m => m.key === 'wenlan')) out.push('💉 温岚离开了铁卫军，在你的避难所里开了诊所。');
      out.push(`📜 你找到了 ${(s.docs || []).length}/${D.DOCS ? D.DOCS.length : 0} 份记录。${(s.docs || []).length >= (D.DOCS || []).length ? '这座城沦陷的真相，你全都知道了。' : ''}`);
      out.push(`🏰 避难所最后是 Level ${this.shLv ? this.shLv() : 1}。`);
      return out;
    },
  });

  // ======================= 包装 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  wrap('ensureLong', function (o, a) { o.apply(this, a); const s = this.s; if (!s) return; s.diff = s.diff || 'normal'; s.goals = s.goals || {}; });
  wrap('nightStrength', function (o, a) { return Math.round(o.apply(this, a) * this.diff().night); });
  wrap('threatDanger', function (o, a) { return Math.round(o.apply(this, a) * this.diff().threat); });
  wrap('siteStock', function (o, a) { return Math.min(1, o.apply(this, a) * this.diff().loot); });
  wrap('planNight', function (o, a) { o.apply(this, a); this.evoNight(); });
  wrap('nightAttack', async function (o, a) { const r = await o.apply(this, a); if (this.s && this.s.phase === 'survival') this.evoAfter(); return r; });
  // 过夜时的小事（净水器出水、谁病好了……）交给界面折叠起来：work 白天的活 / night 夜里 / morning 早上。事件里的话不折叠
  wrap('endSurvivalDay', async function (o, a) { this._fold = 'work'; try { return await o.apply(this, a); } finally { this._fold = null; } });
  wrap('runEvent', async function (o, a) { const f = this._fold; this._fold = null; try { return await o.apply(this, a); } finally { this._fold = f; } });
  wrap('canWork', function (o, a) { const m = a[0]; if (m && m.ill && D.ILLS[m.ill.k].noWork) return false; return o.apply(this, a); });
  wrap('workRate', function (o, a) { const m = a[0]; const r = o.apply(this, a); return m && m.ill ? Math.round(r * 7) / 10 : r; });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); if (this.s.phase === 'survival') { this.illMorning(); this.goalCheck(); } return r; });
  const _ssd = P.startSurvivalDay;
  P.startSurvivalDay = async function () { await _ssd.apply(this, arguments); const s = this.s; if (!s || s.phase !== 'survival') return; await this.evoMorning(); if (s.phase === 'survival') await this.conflict(); if (s.phase === 'survival') await this.checkDeath(); };
  // 清剿失败可能骨折
  wrap('doClear', async function (o, a) {
    const s = this.s; const hp0 = {}; s.team.forEach(m => { hp0[m.uid] = m.hp; });
    const r = await o.apply(this, a);
    s.team.forEach(m => { if (hp0[m.uid] != null && hp0[m.uid] - m.hp >= 12 && Math.random() < 0.25) this.sick(m, 'fracture'); });
    return r;
  });
  // 评分：难度倍率；新结局
  wrap('score', function (o, a) {
    const r = o.apply(this, a); const d = this.diff();
    if (d.score !== 1) { const add = Math.round(r.total * (d.score - 1)); r.parts.push([`难度（${d.name}）`, `×${d.score}`, add]); r.total += add; r.grade = this.gradeOf(r.total); }
    return r;
  });
  wrap('endingOptions', function (o, a) {
    const L = o.apply(this, a); const s = this.s;
    const lv = (this.lovers ? this.lovers() : []).filter(id => this.bondMember(id) || s.team.some(m => m.key === id));
    if (lv.length && this.shLv() >= 3) { s._loverName = this.bondName(lv[0]); L.unshift('together'); }
    return L;
  });

  // ======================= 新手：危险预警 + 死后复盘 =======================
  // 末日前夜记下准备期的成果，复盘时用
  wrap('outbreak', async function (o, a) {
    const s = this.s; s.prepEnd = { food: this.foodTotal(), water: this.waterTotal(), def: this.defense(), team: s.team.length, money: s.money };
    return o.apply(this, a);
  });
  Object.assign(P, {
    // 现在最要紧的几件事：每条是 { t: 问题, fix: 怎么办 }
    dangers() {
      const s = this.s; const L = []; if (!s || s.phase !== 'survival') return L;
      const ppl = 1 + s.team.filter(m => !m.away).length; const R = this.rationOf ? this.rationOf() : { rate: 1 };
      const fd = this.foodTotal() / Math.max(0.5, ppl * R.rate), wd = this.waterTotal() / Math.max(1, ppl);
      if (fd < 3) L.push({ t: `粮食只够 ${Math.floor(fd)} 天`, fix: '去搜刮、开菜地，或者把伙食标准调到「节省」' });
      if (wd < 3) L.push({ t: `饮水只够 ${Math.floor(wd)} 天`, fix: '下雨天接水、搜刮，或者把用水调到「节水」' });
      const nt = s.today && s.today.night;
      if ((nt === 'raid' || nt === 'tide') && s.tonight > this.defense() && (s.perks.radar || nt === 'tide')) L.push({ t: `今晚可能守不住：丧尸约 ${s.tonight}，防御 ${this.defense()}`, fix: '加固防御、布置夜间防线、派人放哨' });
      const inf = this.people().filter(p => p.infected && !(p.ref && p.ref.iso));
      if (inf.length && !this.count('antibiotic') && !this.count('serum')) L.push({ t: `${inf.map(p => p.name).join('、')}被感染了，家里没有抗生素`, fix: '去药店、医院搜刮，或者关进隔离室观察' });
      const br = s.team.filter(m => (m.stress || 0) >= 80 && !m.away);
      if (br.length) L.push({ t: `${br.map(m => m.name).join('、')}快崩溃了`, fix: '谈心、共度时光，别让 TA 太累' });
      if (s.morale < 25) L.push({ t: `士气只有 ${s.morale}，再低下去大家会散`, fix: '做一顿热饭、大家坐下聊聊、提高伙食标准' });
      if (s.hp < s.hpMax * 0.3) L.push({ t: `你的健康只剩 ${s.hp}`, fix: '休整、用急救包，今天别出门' });
      return L;
    },
    // 输了以后：这一局是怎么输的，下次可以怎么做
    review(id) {
      const s = this.s; const pe = s.prepEnd || {}; const n = (pe.team || 0) + 1; const out = [];
      const day = s.sDay;
      if (id === 'starve') {
        out.push(`第 ${day} 天，食物或饮水吃完了。准备期结束时你有 ${pe.food || 0} 份食物、${pe.water || 0} 份水，${n} 个人撑一个月大约要 ${n * 30} 份食物。`);
        out.push('下次可以：准备期多囤便宜的主粮和速食；末日后早点把伙食调到「节省」；开菜地、修雨水桶和净水器。');
      } else if (id === 'frozen') {
        out.push(`第 ${day} 天，寒冬里没有取暖，人冻坏了。`);
        out.push('下次可以：准备期备木炭和睡袋（一个睡袋护两个人），或者保证寒潮夜里有多 1 份电。');
      } else if (id === 'overrun') {
        out.push(`第 ${day} 天，防线被突破。那天夜里丧尸约 ${s.tonight}，你的防御 ${this.defense()}。这一局一共失守了 ${s.stats.nightsLost || 0} 个夜晚。`);
        out.push('下次可以：多加固（木板、钢板）、拉铁丝网；派人放哨；雷达上的尸群趁它们还小就去清掉；每个人都要有武器。');
      } else if (id === 'betrayed') {
        out.push('队伍里有内鬼，半夜给外人开了门。');
        out.push('下次可以：多和每个人谈心，留意开会时谁说话不对劲；用鉴定卡；发现了就关进囚室。');
      } else if (id === 'turned') {
        out.push('感染没有及时处理，你变成了它们中的一员。');
        out.push('下次可以：多备抗生素和免疫血清；外出戴防毒面具；被咬的人先关进隔离室。');
      } else if (id === 'collapse') {
        out.push(`士气连着三天跌到谷底，队伍散了。`);
        out.push('下次可以：常做热饭、大家坐下聊聊；别长期「紧缩」伙食；床位要够，别让人打地铺；有新鲜食物就吃。');
      }
      if (pe.def != null && day <= 10) out.push(`你在第 ${day} 天就输了。末日前夜你的防御是 ${pe.def}，队友 ${pe.team || 0} 个——前五天多拉几个人、多加固，开局会稳很多。`);
      return out;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
