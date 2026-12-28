/* 势力：九股势力同时存在，各有声望、实力、对头、委托、交易。
 * 势力之间会互相冲突、此消彼长，甚至被打垮；你可以接委托、交易、送礼、进贡求和、袭击。
 * 和某个势力结成同盟时，对应的老盟友（教堂、农场、渔民……）也会加入。
 * 在 shelter.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const { ITEMS } = D;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = L => L[Math.floor(Math.random() * L.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // a / d：雷达上的方位
  D.FACTIONS = {
    raiders: { name: '流窜劫匪', icon: '🔪', from: 1, rep: -40, power: 30, leader: '刀疤', rivals: ['iron', 'tiger'], a: 230, d: 0.55,
      desc: '几个拿刀的亡命徒，专抢落单的人', trade: [], wants: [] },
    tiger: { name: '黑虎帮', icon: '🐯', from: 8, rep: -10, power: 55, leader: '虎爷', rivals: ['iron', 'dock', 'haven'], a: 200, d: 0.72,
      desc: '盘踞城南冷库的帮派，靠收保护费、倒卖物资过活', trade: [{ give: { food: 8 }, get: { ammo: 2 } }, { give: { cores: 2 }, get: { steel: 2 } }, { give: { gold: 1 }, get: { ammo: 4 } }], wants: ['deliver:food', 'strike:dock', 'strike:haven'] },
    iron: { name: '铁卫军', icon: '🎖️', from: 18, rep: 0, power: 70, leader: '霍铁', rivals: ['tiger', 'cult', 'raiders'], a: 10, d: 0.8,
      desc: '溃散的武装残部，纪律严明，握着燃料库和药品仓库', trade: [{ give: { food: 10 }, get: { diesel: 2 } }, { give: { food: 8, water: 6 }, get: { antibiotic: 1 } }, { give: { cores: 3 }, get: { ammo: 5 } }, { give: { scrap: 8 }, get: { steel: 2 } }], wants: ['deliver:food', 'clear', 'strike:tiger'] },
    cult: { name: '新纪元教团', icon: '🕯️', from: 45, rep: -20, power: 40, leader: '「白衣」', rivals: ['iron', 'haven'], a: 130, d: 0.5,
      desc: '崇拜尸王的觉醒者。他们说丧尸是「新人类」，暗中往别的势力里安插人', trade: [], wants: [] },
    ark: { name: '方舟商会', icon: '💰', from: 10, rep: 10, power: 35, leader: '方姐', rivals: [], a: 300, d: 0.6,
      desc: '黑市集市背后的商人。谁都做生意，最怕打仗', trade: [{ give: { cigarette: 2 }, get: { board: 3 } }, { give: { food: 8 }, get: { steel: 2 } }, { give: { cores: 2 }, get: { cement: 2 } }, { give: { water: 8 }, get: { parts: 2 } }, { give: { gold: 1 }, get: { cement: 3 } }], wants: ['escort', 'deliver:cigarette', 'clear'] },
    haven: { name: '圣心庇护所', icon: '⛪', from: 5, rep: 20, power: 30, leader: '秦修女', rivals: ['tiger', 'cult'], ally: 'church', a: 60, d: 0.45,
      desc: '教堂里收容难民的地方，一直被黑虎帮勒索', trade: [{ give: { food: 6 }, get: { firstaid: 1 } }, { give: { candy: 2 }, get: { coldmed: 2 } }, { give: { scrap: 6 }, get: { board: 2 } }], wants: ['deliver:food', 'deliver:firstaid', 'clear'] },
    farm: { name: '城郊农场联盟', icon: '🌾', from: 12, rep: 10, power: 35, leader: '老赵', rivals: ['iron'], ally: 'farmer', a: 100, d: 0.9,
      desc: '城郊几户农家联合起来种地，城里的粮食靠他们', trade: [{ give: { ammo: 2 }, get: { food: 10 } }, { give: { parts: 1 }, get: { seeds: 2 } }, { give: { firstaid: 1 }, get: { board: 3 } }, { give: { scrap: 6 }, get: { food: 6 } }], wants: ['deliver:firstaid', 'clear', 'escort'] },
    dock: { name: '码头渔民', icon: '⚓', from: 15, rep: 0, power: 30, leader: '渔老大', rivals: ['tiger'], ally: 'fisher', a: 160, d: 0.85,
      desc: '江边的渔民和船，一直和黑虎帮争码头', trade: [{ give: { scrap: 5 }, get: { food: 6 } }, { give: { parts: 2 }, get: { diesel: 1 } }, { give: { board: 2 }, get: { water: 8 } }], wants: ['deliver:board', 'strike:tiger'] },
    safe: { name: '城东安全区', icon: '🏛️', from: 30, rep: 0, power: 90, leader: '林医生', rivals: [], ally: 'safezone', a: 85, d: 0.97,
      desc: '官方的安全区，离得远，手里有撤离名额和疫苗', trade: [{ give: { cores: 3 }, get: { antibiotic: 2 } }, { give: { food: 12 }, get: { biscuit: 4 } }, { give: { scrap: 10 }, get: { cement: 2 } }], wants: ['deliver:food', 'clear'] },
  };

  // 正式露面之前的铺垫：先是痕迹、传单、电台、传闻、队友的议论，过几天才真的碰上。
  // d：第几天出现这条铺垫；{m} 换成一个队友的名字（没有队友就是路过的人）。铺垫全出完、隔一天以后才正式登场。
  D.FAC_HINTS = {
    raiders: [{ d: 1, t: '🩸 出门时你看见楼下那辆车的玻璃被砸了，座椅上全是血，地上扔着一把卷了刃的水果刀。不像是丧尸干的。' },
      { d: 2, t: '🗣️ 隔壁楼有人隔着窗户喊：「晚上把门顶好！有伙拿刀的人在这几条街上转，领头的脸上有道疤，专挑落单的下手！」' }],
    haven: [{ d: 1, t: '🔔 傍晚，城东的方向传来几声钟响。末日以后，这是你第一次听见钟声。' },
      { d: 3, t: '🗣️ {m}说，白天在路上碰到一个背着孩子的女人，她说教堂那边有个修女在收留人，「去了就有一口热粥」。' }],
    tiger: [{ d: 4, t: '🖌️ 回来的路上，你看见好几家店的卷帘门上被人用红漆刷了一个虎头。有一家门上的虎头被划花了——那家店烧得只剩个架子。' },
      { d: 6, t: '🗣️ {m}压低声音说：「我听人讲，城南冷库那边有伙人，管头儿的叫『虎爷』。冷库里囤着吃的，谁的地盘都要收『保护费』。」' }],
    ark: [{ d: 6, t: '📄 门缝里被人塞进了一张油印的小广告：「以物易物，童叟无欺。旧货运站，每天正午。」落款是一艘小船的图案。' },
      { d: 8, t: '🗣️ {m}说起黑市：「旧货运站那边有人在换东西，听说背后是个叫方姐的女人在撑场子，谁的生意都做。」' }],
    farm: [{ d: 8, t: '🥬 你在路边捡到半筐被丢下的青菜，叶子还是绿的。城里已经很久没见过新鲜菜了——一定有人在种地。' },
      { d: 10, t: '📻 收音机里有个口音很重的老汉在喊：「城郊的乡亲们，地还能种！缺人手，拿力气换粮食！」信号断断续续。' }],
    dock: [{ d: 11, t: '🐟 风从江边吹过来，带着一股鱼腥味和柴油味。有人在江上开船。' },
      { d: 13, t: '🗣️ {m}说，听见有人在为码头吵架：江边的渔民不肯给黑虎帮交鱼，两边已经动过刀了。' }],
    iron: [{ d: 14, t: '🚚 半夜，一队军用卡车从远处的高架上开过，车灯整整齐齐，引擎声闷闷的。这城里还有成建制的队伍？' },
      { d: 16, t: '📄 街口的电线杆上贴了一张盖着红章的告示：「燃料、药品一律统一管控，私藏者严惩。」落款：铁卫军指挥部 · 霍铁。' }],
    safe: [{ d: 26, t: '📻 收音机的杂音里，一个女人的声音一闪而过：「……城东……还在运转……疫苗……」然后又被沙沙声盖住了。' },
      { d: 28, t: '🗣️ {m}说，集市上有人信誓旦旦：城东有一片官方的安全区，有电，有医生，还有撤离名额。「真的假的啊……」' }],
    cult: [{ d: 35, t: '👁️ 你在一面墙上看到一个用白漆画的眼睛，睁得大大的。眼睛下面写着两个字：「新生」。' },
      { d: 40, t: '🕯️ 夜里，远处传来很多人一起低声念诵的声音，像在唱歌，又像在祈祷。尸群的吼声跟着它，一起一落。' },
      { d: 43, t: '🗣️ {m}脸色发白地回来：「我看见一群穿白衣服的人，在给丧尸……喂吃的。他们管丧尸叫『新人类』。」' }],
  };
  // 正式登场
  D.FAC_DEBUT = {
    raiders: '🔪 你们远远看见了那伙人：五六个拎着砍刀的男人在街口翻一具尸体的口袋，领头的脸上一道长疤。附近的人都叫他们「刀疤那伙人」。',
    haven: '⛪ 你们找到了钟声的来处：一座红砖教堂，门口挂着手写的牌子「圣心庇护所 · 难民请进」。秦修女隔着铁门朝你们点了点头。',
    tiger: '🐯 黑虎帮的人第一次出现在你们这条街上：三个胳膊上纹着黑虎的男人挨家挨户地看，在你们楼下也刷了一个红虎头。你们被记上了。',
    ark: '💰 旧货运站的月台上真的支起了摊子。管事的伙计说，这一片的买卖，都归「方舟商会」和方姐管。',
    farm: '🌾 城郊几户农家联合起来，打出了「农场联盟」的旗号。领头的老赵托人捎话：城里人要粮，拿东西来换。',
    dock: '⚓ 江边的渔民亮出了旗子：「码头渔民」，领头的叫渔老大。他们有船，有鱼，也有不少仇人。',
    iron: '🎖️ 铁卫军的巡逻车第一次开进了你们这一片。车上的人穿着旧军装，枪口朝下，看了你们一眼就开走了。全城的燃料和药，都在他们手里。',
    safe: '🏛️ 这一次信号清清楚楚：「这里是城东安全区，我是林医生。我们还在。」安全区真的存在。',
    cult: '🕯️ 画着眼睛的传单开始在城里到处飞：「新纪元已经开始，尸王是神的使者。」那群白衣人自称「新纪元教团」。',
  };
  const REP_LV = [[-50, '敌对', '#e06a6a'], [-10, '冷淡', '#d0a070'], [20, '中立', '#c8c8c8'], [60, '友好', '#8fd08f'], [999, '同盟', '#7fd3ff']];
  D.REP_LV = REP_LV;

  Object.assign(P, {
    fac(id) { const s = this.s; s.fac = s.fac || {}; return s.fac[id]; },
    facAlive(id) { const f = this.fac(id); return !!(f && f.known && !f.dead); },
    facKnown() { return Object.keys(D.FACTIONS).filter(id => { const f = this.fac(id); return f && f.known; }); },
    repLabel(r) { const x = REP_LV.find(l => r < l[0]); return { name: x[1], color: x[2] }; },
    facRepMax() { const L = this.facKnown().filter(id => this.facAlive(id)); return L.length ? Math.max(...L.map(id => this.fac(id).rep)) : -100; },
    facRep(id, n, why) {
      const f = this.fac(id); if (!f || !n) return;
      const before = this.repLabel(f.rep).name; f.rep = clamp(Math.round(f.rep + n), -100, 100);
      const after = this.repLabel(f.rep).name; const F = D.FACTIONS[id];
      if (after !== before) this.log(`${F.icon} ${F.name}对你的态度：${before} → ${after}${why ? `（${why}）` : ''}`, n > 0 ? 'good' : 'bad');
      if (f.rep >= 80 && F.ally && this.addAlly && !(this.s.allies && this.s.allies[F.ally])) this.addAlly(F.ally);
    },
    // 铺垫：每天最多一条；全部出完、隔一天以后才正式登场（老存档里还没登场的势力也会先补铺垫）
    facForeshadow(id, n) {
      const s = this.s; const F = D.FACTIONS[id]; const H = D.FAC_HINTS[id] || [];
      s.facHint = s.facHint || {}; const h = s.facHint[id] = s.facHint[id] || { n: 0, d: 0 };
      if (h.d >= n) return;
      if (h.n < H.length && n >= H[h.n].d) {
        const ms = (s.team || []).filter(m => !m.away && !m.iso);
        const who = ms.length ? pickOne(ms).name : '一个路过的幸存者';
        this.log(H[h.n].t.replace(/\{m\}/g, who), 'dim'); h.n++; h.d = n; return;
      }
      if (h.n >= H.length && n >= F.from) this.facMeet(id);
    },
    facHinted(id) { const f = this.fac(id); const h = (this.s.facHint || {})[id]; return !!((f && f.known) || (h && h.n > 0)); },
    // 正式登场（剧情事件里碰上了也算）
    facMeet(id, how) {
      const s = this.s; this.facInit(); const f = s.fac[id]; const F = D.FACTIONS[id]; if (!f || f.known) return;
      f.known = true; s.facHint = s.facHint || {}; s.facHint[id] = { n: (D.FAC_HINTS[id] || []).length, d: s.sDay };
      this.log(`${how || D.FAC_DEBUT[id] || ''}（${F.icon}${F.name}：${F.desc}。雷达上能找到他们，行动「势力往来」）`, 'event');
    },
    facInit() {
      const s = this.s; s.fac = s.fac || {};
      Object.keys(D.FACTIONS).forEach(id => { if (!s.fac[id]) { const F = D.FACTIONS[id]; s.fac[id] = { rep: F.rep, power: F.power, known: false }; } });
    },
    // ---------------- 每天早上 ----------------
    facMorning() {
      const s = this.s; this.facInit(); const n = s.sDay;
      Object.keys(D.FACTIONS).forEach(id => {
        const F = D.FACTIONS[id], f = s.fac[id]; if (f.dead) return;
        if (f.power <= 0) { this.facFall(id); return; }   // 实力打光了就垮
        // 流窜劫匪是亡命徒：休战期一过，关系每天往回掉，进贡一次管不了一辈子
        if (id === 'raiders' && (f.truce || 0) < n && f.rep > -45) f.rep = Math.max(-45, f.rep - 2);
        if (!f.known) this.facForeshadow(id, n);
        if (id === 'cult' && f.known) f.power = Math.min(120, f.power + 0.8);
        else f.power = Math.min(F.power * 1.3, f.power + 0.6);
        if (f.q && f.q.until < n) { this.log(`${F.icon} ${F.name}的委托过期了。他们有点失望。`, 'dim'); f.q = null; f.qcd = n + 2; this.facRep(id, -5); }
        if (f.known && !f.q && (f.qcd || 0) <= n && f.rep > -30 && F.wants.length && Math.random() < 0.35) this.facQuest(id);
      });
      // 势力之间的冲突
      const done = {};
      Object.keys(D.FACTIONS).forEach(a => D.FACTIONS[a].rivals.forEach(b => {
        const k = [a, b].sort().join('|'); if (done[k]) return; done[k] = 1;
        const fa = s.fac[a], fb = s.fac[b]; if (!fa || !fb || fa.dead || fb.dead || n < Math.max(D.FACTIONS[a].from, D.FACTIONS[b].from)) return;
        if (Math.random() > 0.06) return;
        const win = fa.power * Math.random() > fb.power * Math.random() ? a : b; const lose = win === a ? b : a;
        s.fac[lose].power = Math.max(0, s.fac[lose].power - rint(3, 8)); s.fac[win].power = Math.max(1, s.fac[win].power - rint(1, 3));
        const W = D.FACTIONS[win], L = D.FACTIONS[lose];
        if (s.fac[a].known || s.fac[b].known) this.log(`📻 ${W.icon}${W.name}和${L.icon}${L.name}${pickOne(['在加油站交火', '为一车柴油打了起来', '在码头械斗', '在旧商场里火并'])}，${W.name}占了上风。`, 'dim');
        if (s.fac[lose].power <= 0) this.facFall(lose, win);
      }));
      // 敌对势力来骚扰
      Object.keys(D.FACTIONS).forEach(id => {
        const f = s.fac[id], F = D.FACTIONS[id];
        if (!f.known || f.dead || f.rep > -30 || (f.truce || 0) > n || Math.random() > 0.07) return;
        if (this.defense() + this.guardBonus() * 2 > f.power * 3.2) { this.log(`${F.icon} ${F.name}的人半夜想摸进来，被守夜的人发现，骂骂咧咧地跑了。`, 'dim'); return; }
        this.loseSupplies(0.05, `${F.icon}${F.name}的人半夜摸进来，偷走了`); this.morale(-3);
      });
    },
    facFall(id, by) {
      const s = this.s; const f = s.fac[id], F = D.FACTIONS[id]; if (!f || f.dead) return;   // 已经垮过的不会再垮一次
      f.dead = true; f.q = null; f.power = 0;
      Object.keys(s.fac).forEach(k => { const q = s.fac[k] && s.fac[k].q; if (q && q.target === id) s.fac[k].q = null; });   // 针对它的委托作废
      if (s.today && s.today.raider === id && s.today.night === 'human') s.today.night = 'quiet';
      if (s.flags.humanRaid === id) s.flags.humanRaid = null;
      (s.hostages || []).filter(h => h.fid === id).forEach(h => { s.hostages = s.hostages.filter(x => x !== h); if (s.team.length < 10) s.team.push(h.m); else (s.reserve = s.reserve || []).push(h.m); this.log(`🔓 ${F.name}一垮，被他们扣着的${h.m.name}自己跑了回来。`, 'good'); });
      const W = by ? D.FACTIONS[by] : null;
      this.log(`📻 ${F.icon}${F.name}${W ? `被${W.icon}${W.name}打垮了` : '垮了'}。${F.leader ? `${F.leader}下落不明。` : ''}城里的格局变了。`, 'big');
      if (by && s.fac[by] && !s.fac[by].dead) s.fac[by].power += 12;
      if (id === 'tiger') { s.flags.gangDone = true; }
      if (Math.random() < 0.4 && this.recruit && D.SURVIVORS && D.SURVIVORS.length && s.team.length < 12) {
        const here = {}; this.allPeople().forEach(m => { here[m.name] = 1; if (m.key) { here[m.key] = 1; here[String(m.key).split('_')[0]] = 1; } }); (s.metSurvivors || []).forEach(n => { here[n] = 1; });
        const pool = D.SURVIVORS.filter(t => !here[t.name] && !here[t.key] && !here[t.id]);
        if (pool.length) { const t = pickOne(pool); this.log(`🚪 ${F.name}垮了以后，有个人找到了你们的门口。`, 'event'); (s.metSurvivors = s.metSurvivors || []).push(t.id || t.name); this.recruit(Object.assign({}, t, { key: (t.key || t.id || t.name) + '_' + id })); }
      }
    },
    // ---------------- 委托 ----------------
    facQuest(id) {
      const s = this.s; const F = D.FACTIONS[id]; const f = s.fac[id];
      const wants = F.wants.filter(w => !w.startsWith('strike:') || this.facAlive(w.split(':')[1]));
      if (!wants.length) return;
      const w = pickOne(wants); const [type, arg] = w.split(':');
      const rw = F.trade.length ? Object.assign({}, pickOne(F.trade).get) : { food: 8 };
      Object.keys(rw).forEach(k => { rw[k] = Math.ceil(rw[k] * 1.5); });
      const q = { type, until: s.sDay + 6, reward: rw, rep: 8 };
      if (type === 'deliver') { const amt = { food: rint(8, 12), firstaid: 2, cigarette: 3, board: 4 }[arg] || 3; q.need = { [arg]: amt }; }
      if (type === 'clear') { q.base = s.stats.cleared || 0; q.rep = 12; if (f.rep >= 20) q.core2 = 1; }
      if (type === 'escort') { q.rep = 8; q.danger = 30 + Math.round(s.sDay * 0.8); }
      if (type === 'strike') { q.target = arg; q.rep = 14; }
      f.q = q;
      this.log(`📜 ${F.icon}${F.name}派人送来一份委托：${this.questText(id)}`, 'event');
    },
    questText(id) {
      const f = this.fac(id); const q = f && f.q; if (!q) return '';
      const rw = this.goodsText ? this.mkText(q.reward) : '';
      const tail = `（第 ${q.until} 天前 · 报酬 ${rw}${q.core2 ? ' + 1 颗二阶晶核' : ''}）`;
      if (q.type === 'deliver') return `送去 ${this.mkText(q.need)}${tail}`;
      if (q.type === 'clear') return `帮忙清剿一个地图上的威胁${tail}`;
      if (q.type === 'escort') return `护送他们的人穿过尸群（1 行动点，危险度 ${q.danger}）${tail}`;
      if (q.type === 'strike') return `袭击${D.FACTIONS[q.target].icon}${D.FACTIONS[q.target].name}的补给线（2 行动点）${tail}`;
      return '';
    },
    mkText(o) { return Object.keys(o).map(k => k === 'food' ? `🍚食物 ${o[k]}` : k === 'water' ? `💧饮水 ${o[k]}` : k === 'cores' ? `⚪晶核 ${o[k]}` : ITEMS[k] ? `${ITEMS[k].icon}${ITEMS[k].name}×${o[k]}` : '').filter(Boolean).join(' + '); },
    facQuestDone(id) {
      const s = this.s; const f = this.fac(id); const q = f.q; const F = D.FACTIONS[id];
      const got = this.mkGet(q.reward); if (q.core2) this.gainCores(1, `${F.name}的谢礼`, 2);
      this.log(`📜 ${F.icon}${F.name}的委托完成了：${got}。`, 'good');
      this.facRep(id, q.rep, '完成委托'); this.points(20, '完成势力委托');
      F.rivals.forEach(r => { if (this.facAlive(r)) this.facRep(r, -3); });
      f.q = null; f.qcd = s.sDay + 3;
    },
    // ---------------- 打交道 ----------------
    async factionMenu(id) {
      const s = this.s; if (this.busy || !s || s.phase !== 'survival' || !this.facAlive(id)) return;
      const F = D.FACTIONS[id]; const f = this.fac(id); const RL = this.repLabel(f.rep);
      const opts = []; const acts = [];
      const q = f.q;
      if (q) {
        let why = null, label = `📜 委托：${this.questText(id)}`;
        if (q.type === 'deliver') why = this.mkCan(q.need) ? null : '东西不够';
        if (q.type === 'clear') why = (s.stats.cleared || 0) > q.base ? null : '还没清剿（雷达上的威胁点）';
        if (q.type === 'escort') why = s.ap < 1 ? '没有行动点' : s.stamina < 20 ? '体力不足' : null;
        if (q.type === 'strike') why = s.ap < 2 ? '需要 2 个行动点' : s.stamina < 30 ? '体力不足' : null;
        opts.push({ label, desc: q.type === 'deliver' || q.type === 'clear' ? '交付' : '出发', disabled: !!why, reason: why }); acts.push('quest');
      }
      const hostile = f.rep <= -30;
      if (F.trade.length) { const why = hostile ? '他们不跟你做生意' : f.tday === s.sDay ? '今天已经交易过了' : null; opts.push({ label: '💱 交易', desc: f.rep >= 60 ? '同盟价：多给一半' : '每天一次', disabled: !!why, reason: why }); acts.push('trade'); }
      if (!hostile) { const why = f.gday === s.sDay ? '今天送过了' : this.foodTotal() < 5 ? '食物不够' : null; opts.push({ label: '🎁 送礼', desc: f.rep >= 45 ? '5 份食物：送礼只能送到「友好」，要结盟得靠委托' : '5 份食物：关系 +5', disabled: !!why, reason: why }); acts.push('gift'); }
      else { const why = this.foodTotal() < 10 ? '食物不够' : null; opts.push({ label: '🕊️ 进贡求和', desc: '10 份食物：关系 +15，7 天内不来骚扰', disabled: !!why, reason: why }); acts.push('tribute'); }
      { const why = s.ap < 2 ? '需要 2 个行动点' : s.stamina < 30 ? '体力不足' : null; opts.push({ label: '⚔️ 袭击他们的据点', desc: `危险度 ${this.facDanger(id)} · 能抢到不少东西；关系大降，他们的对头会高兴`, disabled: !!why, reason: why }); acts.push('raid'); }
      opts.push({ label: '算了', desc: '' }); acts.push(null);
      const riv = F.rivals.filter(r => this.fac(r) && this.fac(r).known).map(r => D.FACTIONS[r].icon + D.FACTIONS[r].name).join('、');
      const i = await this.choose(`${F.icon} ${F.name}`, `${F.desc}。\n首领：${F.leader || '—'} · 实力 ${Math.round(f.power)} · 对你：${RL.name}（${f.rep}）${riv ? `\n对头：${riv}` : ''}`, opts, F.icon);
      const a = acts[i]; if (!a) return;
      if (a === 'quest') return this.doQuest(id);
      if (a === 'trade') return this.facTrade(id);
      if (a === 'gift') { this.useFood(5); f.gday = s.sDay; this.facRep(id, Math.max(0, Math.min(5, 45 - f.rep))); this.log(`🎁 你给${F.name}送去 5 份食物。`, 'dim'); this.refresh(); this.save(); return; }
      if (a === 'tribute') { this.useFood(10); f.truce = s.sDay + 7; this.facRep(id, 15, '进贡'); this.log(`🕊️ 你给${F.name}送去 10 份食物求和。他们答应这几天不来找麻烦。`, 'event'); this.refresh(); this.save(); return; }
      if (a === 'raid') return this.runCustom({ ap: 2, stamina: 30 }, () => this.facRaid(id));
    },
    facDanger(id) { return Math.round(this.fac(id).power * 1.4 + this.s.sDay * 0.6); },
    async facTrade(id) {
      const s = this.s; const F = D.FACTIONS[id]; const f = this.fac(id); const mul = f.rep >= 60 ? 1.5 : 1;
      const offers = F.trade.map(o => { const get = {}; Object.keys(o.get).forEach(k => { get[k] = Math.round(o.get[k] * mul); }); return { give: o.give, get }; });
      const opts = offers.map(o => ({ label: `${this.mkText(o.give)} → ${this.mkText(o.get)}`, desc: '', disabled: !this.mkCan(o.give), reason: '东西不够' }));
      opts.push({ label: '算了', desc: '' });
      const i = await this.choose(`${F.icon} ${F.name} · 交易`, '每天只能交易一次。关系到「同盟」，换到的东西多一半。', opts, '💱');
      if (i < 0 || i >= offers.length || opts[i].disabled) return;
      this.mkGive(offers[i].give); const got = this.mkGet(offers[i].get); f.tday = s.sDay;
      this.log(`💱 和${F.name}换到了 ${got}。`, 'good'); this.facRep(id, 1); this.refresh(); this.save();
    },
    async doQuest(id) {
      const s = this.s; const f = this.fac(id); const q = f.q; const F = D.FACTIONS[id]; if (!q) return;
      if (q.type === 'deliver') { if (!this.mkCan(q.need)) return; this.mkGive(q.need); this.facQuestDone(id); this.refresh(); this.save(); return; }
      if (q.type === 'clear') { if ((s.stats.cleared || 0) <= q.base) return; this.facQuestDone(id); this.refresh(); this.save(); return; }
      if (q.type === 'escort') return this.runCustom({ ap: 1, stamina: 20 }, async () => {
        const roll = this.scavPower() * (0.6 + Math.random() * 0.8);
        if (roll >= q.danger) { this.log(`🛡️ 你把${F.name}的人平安送到了地方。`, 'good'); this.facQuestDone(id); }
        else { const h = rint(10, 20); this.hurt('player', h, 'zombie'); this.log(`💥 护送途中被尸群冲散了（健康 -${h}）。人送到了，但丢了不少东西。`, 'bad'); this.facRep(id, 4); f.q = null; f.qcd = s.sDay + 3; }
        await this.checkDeath(); return { ap: 1 };
      });
      if (q.type === 'strike') return this.runCustom({ ap: 2, stamina: 30 }, async () => {
        const T = q.target; const TF = D.FACTIONS[T]; const ft = this.fac(T);
        const pw = this.squadPower(this.squadMembers().slice(0, 4)); const dg = Math.round(ft.power * 1.1 + s.sDay * 0.5);
        if (pw * (0.6 + Math.random() * 0.8) >= dg) {
          ft.power -= 12; this.log(`⚔️ 你们截下了${TF.icon}${TF.name}的一车补给。`, 'good'); this.mkGet({ food: rint(6, 10), scrap: rint(2, 5) });
          this.facRep(T, -25, '袭击了他们'); this.facQuestDone(id); if (ft.power <= 0) this.facFall(T, id);
        } else { const h = rint(12, 24); this.hurt('player', h, 'fight'); this.log(`💥 对方早有防备，你们挨了一顿枪子儿才撤回来（健康 -${h}）。`, 'bad'); this.facRep(T, -10); }
        await this.checkDeath(); return { ap: 2 };
      });
    },
    async facRaid(id) {
      const s = this.s; const F = D.FACTIONS[id]; const f = this.fac(id);
      const ms = this.squadMembers().slice(0, 4); const pw = this.squadPower(ms); const dg = this.facDanger(id);
      const i = await this.choose(`⚔️ 袭击${F.name}`, `带上${ms.length ? ms.map(m => m.name).join('、') : '你自己'}（小队战力 ${pw}），对方危险度 ${dg}。\n\n打下来能抢到不少东西，但${F.name}会恨你，他们的对头会对你有好感。`, [{ label: '动手', desc: pw >= dg ? '有把握' : '风险很大' }, { label: '算了', desc: '' }], '⚔️');
      if (i !== 0) return false;
      ms.forEach(m => { m.tired = Math.min(100, (m.tired || 0) + 25); });
      if (pw * (0.6 + Math.random() * 0.8) >= dg) {
        const loot = { food: rint(8, 14), water: rint(4, 8), scrap: rint(3, 6) };
        if (F.trade.length) Object.assign(loot, pickOne(F.trade).get);
        const got = this.mkGet(loot); f.power -= 18;
        this.log(`⚔️ 你们冲进了${F.icon}${F.name}的据点，抢回了 ${got}。`, 'good');
        if (id === 'cult') this.gainCores(1, '祭坛上的晶核', 3);
        this.facRep(id, -40, '你袭击了他们'); F.rivals.forEach(r => { if (this.facAlive(r)) this.facRep(r, 10, '你打了他们的对头'); });
        if (f.power <= 0) this.facFall(id, null);
      } else {
        const h = rint(15, 28); this.hurt('player', h, 'fight'); ms.forEach(m => { m.hp = Math.max(1, m.hp - rint(10, 22)); });
        this.log(`💥 对方人多枪多，你们被打了回来（你健康 -${h}）。`, 'bad'); this.facRep(id, -20); this.morale(-4);
      }
      await this.checkDeath(); return { ap: 2 };
    },
  });

  // ======================= 包装原有方法 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  wrap('ensureLong', function (o, a) { o.apply(this, a); if (this.s) this.facInit(); });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); if (this.s.phase === 'survival') this.facMorning(); return r; });
  wrap('radarData', function (o, a) {
    const R = o.apply(this, a); const s = this.s; if (!R || s.phase !== 'survival') return R;
    this.facKnown().forEach(id => {
      if (!this.facAlive(id)) return; const F = D.FACTIONS[id], f = this.fac(id); const RL = this.repLabel(f.rep);
      const rad = (F.a - 90) * Math.PI / 180; const dd = 0.2 + F.d * 0.78;
      R.blips.push({ id: 'fac:' + id, kind: 'faction', x: Math.cos(rad) * dd, y: Math.sin(rad) * dd, a: F.a, d: F.d, label: F.name, icon: F.icon,
        sub: [`对你：${RL.name}（${f.rep}）· 实力 ${Math.round(f.power)}`, f.q ? `📜 有委托：${this.questText(id)}` : F.desc],
        acts: [{ id: 'fac:' + id, label: '打交道', desc: '委托、交易、送礼、袭击' }] });
    });
    return R;
  });
  wrap('radarDo', async function (o, a) { const [k, v] = String(a[0]).split(':'); if (k === 'fac') return this.factionMenu(v); return o.apply(this, a); });
  // 黑虎帮的人直接找上门的事件：如果还没正式登场，这次就是登场
  const TIGER_EV = { robbers: 1, gang_tax: 1, tiger1: 1 };
  wrap('runEvent', async function (o, a) {
    const e = a[0]; if (e && TIGER_EV[e.id] && this.s && this.s.phase === 'survival') this.facMeet('tiger', '🐯 原来这就是传闻里的黑虎帮。');
    return o.apply(this, a);
  });
})(typeof window !== 'undefined' ? window : globalThis);
