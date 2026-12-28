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
    story:     { name: 'Beginner', icon: '🌱', night: 0.7, threat: 0.75, loot: 1.3, ill: 0.4, score: 0.8, desc: 'Plenty of supplies, weak enemies. Recommended for your first game, and good for story and romance' },
    normal:    { name: 'Ordinary', icon: '⚖️', night: 1.45, threat: 1.2, loot: 0.75, ill: 1.5, score: 1, desc: 'The default difficulty' },
    hard:      { name: 'Hard', icon: '🔥', night: 1.85, threat: 1.5, loot: 0.6, ill: 2.2, score: 1.25, desc: 'Fewer supplies, stronger enemies, more illness and injury' },
    nightmare: { name: 'Nightmare', icon: '💀', night: 3.1, threat: 2.2, loot: 0.35, ill: 4, score: 1.5, desc: 'The harshest setting: die and your save is gone' },
  };
  // ======================= 疾病 =======================
  D.ILLS = {
    flu:      { name: 'Flu', icon: '🤧', hp: 3, days: [4, 6], med: 'coldmed', desc: 'Contagious' },
    diarrhea: { name: 'Diarrhea', icon: '🤢', hp: 4, days: [2, 4], med: null, desc: 'Poor hygiene' },
    frost:    { name: 'Frostbite', icon: '🥶', hp: 2, days: [4, 7], med: 'firstaid', desc: 'No heating in the deep winter' },
    sepsis:   { name: 'Infected wound', icon: '🩸', hp: 5, days: [5, 8], med: 'antibiotic', desc: 'Hurt and not kept clean' },
    fracture: { name: 'Broken bone', icon: '🦴', hp: 0, days: [6, 9], med: 'firstaid', desc: 'Can\'t work', noWork: true },
  };
  // ======================= 章节目标 =======================
  D.GOALS = {
    1: [{ t: 'Clear 2 threats on the map', c: (s) => (s.stats.cleared || 0) >= 2 }, { t: 'Upgrade the shelter to Level 2', c: (s, G) => G.shLv() >= 2 }, { t: 'Have 5 people on the team', c: s => s.team.length >= 5 }],
    2: [{ t: 'Be "Friendly" with a faction', c: (s, G) => G.facRepMax() >= 20 }, { t: 'Settle things with the Black Tiger Gang (destroy them or ally)', c: (s, G) => !G.facAlive('tiger') || G.fac('tiger').rep >= 60 }, { t: 'Find 4 collectibles', c: s => (s.docs || []).length >= 4 }],
    3: [{ t: 'Stock 10 charcoal for the winter', c: (s, G) => G.count('firewood') >= 10 }, { t: 'Upgrade the shelter to Level 4', c: (s, G) => G.shLv() >= 4 }, { t: 'Reach bond Rank 6 with someone Rank 6', c: (s, G) => Object.keys(D.BONDS).some(id => G.bondRank(id) >= 6) }],
    4: [{ t: 'Destroy the altar, or take out the Zombie King\'s outpost', c: s => !!(s.flags.altarDone || s.flags.vanguardDone) }, { t: 'Vaccine at 50%, or "Friendly" with the safe zone', c: (s, G) => (s.cure || 0) >= 50 || (G.fac('safe') && G.fac('safe').rep >= 20) }, { t: 'At least 6 people alive', c: s => s.team.length >= 6 }],
  };
  const GOAL_RW = { 1: [1, 2], 2: [2, 1], 3: [3, 1], 4: [3, 1] };
  // ======================= 新结局 =======================
  D.ENDINGS.together = { name: 'The Rest of Our Lives', icon: '💞', bonus: 300, kind: 'win', hint: 'Day 100: your partner is still at your side, and the shelter is Level 3 or higher.',
    text: s => `The evacuation helicopter circles overhead for a long time, then flies away.\n\nYou didn't get on. ${s._loverName || 'TA'} didn't either.\n\nYou stand at the door of the shelter you built with your own hands, watching the city come back to light bit by bit — someone fixing power lines, someone turning soil, someone teaching kids to read.\n\n"Any regrets?" ${s._loverName || 'TA'} asks.\n"None."\n\nThe apocalypse isn't over. But you have the rest of your lives.` };
  if (D.ENDING_ORDER.indexOf('together') < 0) D.ENDING_ORDER.splice(4, 0, 'together');

  Object.assign(P, {
    diff() { return D.DIFF[(this.s && this.s.diff) || 'normal'] || D.DIFF.normal; },
    actNum() { const n = this.s.sDay; return n >= 76 ? 4 : n >= 51 ? 3 : n >= 26 ? 2 : 1; },
    // ---------------- 丧尸进化 ----------------
    async evoMorning() {
      const s = this.s; const a = this.actNum();
      const intro = { 2: ['climb', '🧗 Climbers', 'Act 2. The zombies have learned to climb.\n\nThey crawl up through cracks and pipes and go around your defenses.\n\nCounters: a kill zone, a rooftop sniper post, people on lookout.'],
        3: ['acid', '🧪 Spitters', 'Act 3. A new kind of zombie has appeared: it spits acid.\n\nAfter every raid, your walls will be eaten away further.\n\nCounters: a concrete wall, people on fortify, lots of repairs.'],
        4: ['scream', '📢 Screamers', 'Act 4. The screamers are here.\n\nTheir shrieks pull in hordes from streets away.\n\nCounters: a rooftop sniper post to take them out early, or open the "Observatory" for early warning.'] }[a];
      if (intro && !s.flags['evo_' + intro[0]]) { s.flags['evo_' + intro[0]] = 1; await this.sys(`[Zombie evolution: ${intro[1]}]\n\n${intro[2]}`); }
    },
    evoNight() {
      const s = this.s; const t = s.today.night; if (t !== 'raid' && t !== 'tide') return; const a = this.actNum();
      if (a >= 2) { const counter = built(s, 'killzone') || built(s, 'sniper') || s.team.some(m => m.work === 'guard' && !m.away); s.tonight = Math.round(s.tonight * (counter ? 1.02 : 1.08)); if (!counter && Math.random() < 0.4) this.log('🧗 The radar shows climbers mixed in with the horde. (A kill zone, sniper post or people on lookout can handle them)', 'dim'); }
      if (a >= 4) { const counter = built(s, 'sniper') || (this.spaceLv && this.spaceLv('observatory') >= 1); s.tonight = Math.round(s.tonight * (counter ? 1.03 : 1.1)); }
    },
    evoAfter() {
      const s = this.s; const t = s.today.night; if ((t !== 'raid' && t !== 'tide') || this.actNum() < 3) return;
      const w = Math.round((built(s, 'wall') ? 2 : 5) + Math.random() * 3); s.shelter.wear += w;
      this.log(`🧪 The spitters ate into the walls (damage +${w}). ${built(s, 'wall') ? '' : 'A concrete wall would block most of it.'}`, 'dim');
    },
    // ---------------- 疾病 ----------------
    sick(m, k) {
      if (!m || m.ill || m.iso) return; const X = D.ILLS[k];
      m.ill = { k, d: rint(X.days[0], X.days[1]) };
      if (this._sick) { (this._sick[k] = this._sick[k] || []).push(m.name); return; }      // 早上一起说，别一个人刷一行
      this.log(`${X.icon} ${m.name} came down with ${X.name}${X.noWork ? ', and can\'t work for a few days' : ''}.`, 'bad');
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
          else if (winter && (s.today.weather === 'Deep freeze' || (this.disaster && this.disaster() === 'cold')) && !this.count('firewood') && r < 0.08 * mult) this.sick(m, 'frost');
          else if (m.hp < m.hpMax * 0.5 && hyg < 55 && r < 0.03 * mult) this.sick(m, 'sepsis');
          return;
        }
        const X = D.ILLS[m.ill.k];
        if (X.hp) m.hp = Math.max(m.ill.k === 'sepsis' || m.ill.k === 'flu' ? 0 : 1, m.hp - X.hp);
        if (m.ill.k === 'flu') s.team.forEach(o => { if (o !== m && !o.ill && Math.random() < 0.08 * mult) this.sick(o, 'flu'); });
        if (X.med && this.spare(X.med) > 0 && Math.random() < (medic ? 0.7 : 0.45)) { this.take(X.med, 1); m.ill = null; this.log(`💊 ${m.name} used ${D.ITEMS[X.med].name}; ${X.name} is cured.`, 'good'); return; }
        m.ill.d -= medic ? 2 : 1;
        if (m.ill.d <= 0) { m.ill = null; this.log(`🙂 ${m.name}'s ${X.name} cleared up.`, 'dim'); }
      });
      this._sick = null;
      Object.keys(sick).forEach(k => { const X = D.ILLS[k]; this.log(`${X.icon} ${sick[k].join(', ')} came down with ${X.name}${X.noWork ? ', and can\'t work for a few days' : ''}.`, 'bad'); });
    },
    // ---------------- 队员矛盾 ----------------
    async conflict() {
      const s = this.s; const L = s.team.filter(m => (m.stress || 0) >= 55 && !m.away && !m.iso);
      if (L.length < 2 || Math.random() > 0.08) return;
      const a = L[0], b = L[1];
      const i = await this.choose('A fight breaks out', `${a.icon} ${a.name} and ${b.icon} ${b.name} start arguing over something small. It gets louder and louder, and fists are about to fly.`, [
        { label: 'Pull them apart and get them talking', desc: `Easier with Empathy or Charm 3+ (you: Empathy ${this.socLv('empathy')}, Charm ${this.socLv('charm')})` },
        { label: `Take ${a.name}'s side`, desc: `${b.name} will hold it against you` },
        { label: 'Stay out of it', desc: 'Let them sort it out' }], '💢', '_quarrel');
      if (i === 0) {
        if (Math.random() < 0.35 + 0.12 * Math.max(this.socLv('empathy'), this.socLv('charm'))) { a.stress = Math.max(0, a.stress - 20); b.stress = Math.max(0, b.stress - 20); this.log(`You sit them both down and they talk it through. In the end, they shake hands.`, 'good'); this.socGain('empathy', 1); }
        else { this.log('You can\'t calm them down. Both storm off.', 'bad'); a.stress = Math.min(100, (a.stress || 0) + 5); b.stress = Math.min(100, (b.stress || 0) + 5); }
      } else if (i === 1) { this.loyal && this.loyal(a, 8); this.loyal && this.loyal(b, -15); b.stress = Math.min(100, b.stress + 15); }
      else { const v = pickOne([a, b]); v.hp = Math.max(1, v.hp - rint(6, 12)); a.stress = Math.min(100, a.stress + 8); b.stress = Math.min(100, b.stress + 8); this.log(`${a.name} and ${b.name} got into a fight; ${v.name} got hurt.`, 'bad'); }
    },
    // ---------------- 章节目标 ----------------
    goalState() { const s = this.s; const a = this.actNum(); return (D.GOALS[a] || []).map((g, i) => ({ t: g.t, done: !!(s.goals && s.goals[a + ':' + i]) })); },
    goalCheck() {
      const s = this.s; const a = this.actNum(); s.goals = s.goals || {};
      (D.GOALS[a] || []).forEach((g, i) => {
        const k = a + ':' + i; if (s.goals[k]) return;
        let ok = false; try { ok = g.c(s, this); } catch (e) { ok = false; }
        if (!ok) return; s.goals[k] = 1;
        this.log(`🎯 Chapter goal complete: ${g.t}`, 'big'); this.points(60, 'Chapter goal');
        const [tier, n] = GOAL_RW[a]; this.gainCores(n, 'chapter reward', tier);
      });
    },
    // ---------------- 结局尾声 ----------------
    epilogue() {
      const s = this.s; const out = [];
      const dd = this.diff(); out.push(`Difficulty: ${dd.icon}${dd.name}`);
      const lovers = this.lovers ? this.lovers() : [];
      lovers.forEach(id => { out.push(`💞 ${this.bondName(id)}: ${this.bondMember(id) || D.BONDS[id].kind === 'radio' ? 'stayed by your side until the very last day.' : 'didn\'t make it to the end with you.'}`); });
      Object.keys(D.BONDS || {}).filter(id => this.bondRank(id) >= 10 && lovers.indexOf(id) < 0).forEach(id => out.push(`🤝 ${this.bondName(id)}: your bond went as deep as it could.`));
      Object.keys(D.FACTIONS || {}).forEach(id => { const f = this.fac && this.fac(id); if (!f || !f.known) return; const F = D.FACTIONS[id];
        if (f.dead) out.push(`${F.icon} ${F.name}: wiped out.`); else if (f.rep >= 60) out.push(`${F.icon} ${F.name}: allied with you.`); else if (f.rep <= -50) out.push(`${F.icon} ${F.name}: your enemy to the end.`); });
      if (s.flags.altarDone) out.push('🕯️ You destroyed the cult\'s altar, and the Zombie King was weaker for it on the final night.');
      if (s.team.some(m => m.key === 'nightingale')) out.push('📻 You found Nightingale. Her radio has a second voice now.');
      if (s.flags.ironPact) out.push('🎖️ You and Huo Tie stood together against the cult.');
      if (s.team.some(m => m.key === 'wenlan')) out.push('💉 Wen Lan left the Iron Guard and opened a clinic in your shelter.');
      out.push(`📜 You found ${(s.docs || []).length}/${D.DOCS ? D.DOCS.length : 0} records. ${(s.docs || []).length >= (D.DOCS || []).length ? 'You know the whole truth of how this city fell.' : ''}`);
      out.push(`🏰 The shelter ended at Level ${this.shLv ? this.shLv() : 1}.`);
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
    if (d.score !== 1) { const add = Math.round(r.total * (d.score - 1)); r.parts.push([`Difficulty (${d.name})`, `×${d.score}`, add]); r.total += add; r.grade = this.gradeOf(r.total); }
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
      if (fd < 3) L.push({ t: `Food left for only ${Math.floor(fd)} ${(Math.floor(fd)) == 1 ? 'day' : 'days'}`, fix: 'Go scavenging, start a vegetable plot, or switch meals to "Economize"' });
      if (wd < 3) L.push({ t: `Water left for only ${Math.floor(wd)} ${(Math.floor(wd)) == 1 ? 'day' : 'days'}`, fix: 'Collect rain, scavenge, or switch water to "Save water"' });
      const nt = s.today && s.today.night;
      if ((nt === 'raid' || nt === 'tide') && s.tonight > this.defense() && (s.perks.radar || nt === 'tide')) L.push({ t: `Tonight may break you: zombies about ${s.tonight}, defense ${this.defense()}`, fix: 'Fortify, set up the night defenses, put people on lookout' });
      const inf = this.people().filter(p => p.infected && !(p.ref && p.ref.iso));
      if (inf.length && !this.count('antibiotic') && !this.count('serum')) L.push({ t: `${inf.map(p => p.name).join(', ')} infected, and there are no antibiotics`, fix: 'Scavenge a pharmacy or hospital, or put them in the isolation room' });
      const br = s.team.filter(m => (m.stress || 0) >= 80 && !m.away);
      if (br.length) L.push({ t: `${br.map(m => m.name).join(', ')} close to breaking down`, fix: 'Talk to them, spend time together, don\'t overwork them' });
      if (s.morale < 25) L.push({ t: `Morale is only ${s.morale}; any lower and the group falls apart`, fix: 'Cook a hot meal, sit everyone down to talk, raise the meal standard' });
      if (s.hp < s.hpMax * 0.3) L.push({ t: `Your health is down to ${s.hp}`, fix: 'Rest, use a first-aid kit, stay in today' });
      return L;
    },
    // 输了以后：这一局是怎么输的，下次可以怎么做
    review(id) {
      const s = this.s; const pe = s.prepEnd || {}; const n = (pe.team || 0) + 1; const out = [];
      const day = s.sDay;
      if (id === 'starve') {
        out.push(`Day ${day}, you ran out of food or water. At the end of the prep phase you had ${pe.food || 0} food, ${pe.water || 0} water; ${n} ${(n) == 1 ? 'person' : 'people'} need about this much food for a month: ${n * 30} ${(n * 30) == 1 ? 'portion' : 'portions'} of food.`);
        out.push('Next time: hoard cheap staples and instant food during prep; switch meals to "Economize" early after the outbreak; start a vegetable plot, fix up rain barrels and water purifiers.');
      } else if (id === 'frozen') {
        out.push(`Day ${day}, nobody could keep warm in the deep winter.`);
        out.push('Next time: stock charcoal and sleeping bags in prep (one bag covers two people), or keep 1 extra unit of power for cold nights.');
      } else if (id === 'overrun') {
        out.push(`Day ${day}, the line broke. That night there were about ${s.tonight} ${(s.tonight) == 1 ? 'zombie' : 'zombies'} against your defense of ${this.defense()}. In this run you lost ${s.stats.nightsLost || 0} ${(s.stats.nightsLost || 0) == 1 ? 'night' : 'nights'} in all.`);
        out.push('Next time: fortify more (boards, steel), string barbed wire, put people on lookout, clear hordes on the radar while they\'re small, and give everyone a weapon.');
      } else if (id === 'betrayed') {
        out.push('Someone on your team was a mole and opened the door to outsiders at night.');
        out.push('Next time: talk to everyone often, watch who slips up at meetings, use ID cards, and lock up anyone you catch.');
      } else if (id === 'turned') {
        out.push('The infection went untreated, and you became one of them.');
        out.push('Next time: stock more antibiotics and immune serum, wear a gas mask outside, and isolate anyone who\'s bitten.');
      } else if (id === 'collapse') {
        out.push(`Morale hit rock bottom three days in a row, and the group fell apart.`);
        out.push('Next time: cook hot meals and sit everyone down to talk; don\'t stay on tight rations for long; have enough beds; eat fresh food when you can.');
      }
      if (pe.def != null && day <= 10) out.push(`You lost on day ${day}. On the eve of the outbreak your defense was ${pe.def} with ${pe.team || 0} ${(pe.team || 0) == 1 ? 'teammate' : 'teammates'}. Recruit more people and fortify more in the first five days and your start will be much steadier.`);
      return out;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
