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
    raiders: { name: 'Drifter raiders', icon: '🔪', from: 1, rep: -40, power: 30, leader: 'Scar', rivals: ['iron', 'tiger'], a: 230, d: 0.55,
      desc: 'A few desperadoes with knives who prey on anyone alone', trade: [], wants: [] },
    tiger: { name: 'Black Tiger Gang', icon: '🐯', from: 8, rep: -10, power: 55, leader: 'Boss Tiger', rivals: ['iron', 'dock', 'haven'], a: 200, d: 0.72,
      desc: 'A gang holed up in the cold-storage warehouse in the south, living off protection money and stolen supplies', trade: [{ give: { food: 8 }, get: { ammo: 2 } }, { give: { cores: 2 }, get: { steel: 2 } }, { give: { gold: 1 }, get: { ammo: 4 } }], wants: ['deliver:food', 'strike:dock', 'strike:haven'] },
    iron: { name: 'Iron Guard', icon: '🎖️', from: 18, rep: 0, power: 70, leader: 'Huo Tie', rivals: ['tiger', 'cult', 'raiders'], a: 10, d: 0.8,
      desc: 'What\'s left of a broken military unit: disciplined, and in control of the fuel depot and the medicine warehouse', trade: [{ give: { food: 10 }, get: { diesel: 2 } }, { give: { food: 8, water: 6 }, get: { antibiotic: 1 } }, { give: { cores: 3 }, get: { ammo: 5 } }, { give: { scrap: 8 }, get: { steel: 2 } }], wants: ['deliver:food', 'clear', 'strike:tiger'] },
    cult: { name: 'New Era Cult', icon: '🕯️', from: 45, rep: -20, power: 40, leader: '"White Robe"', rivals: ['iron', 'haven'], a: 130, d: 0.5,
      desc: 'Awakened who worship the Zombie King. They call zombies "the new humans" and plant their people inside other factions', trade: [], wants: [] },
    ark: { name: 'Ark Traders', icon: '💰', from: 10, rep: 10, power: 35, leader: 'Sister Fang', rivals: [], a: 300, d: 0.6,
      desc: 'The merchants behind the black market. They trade with everyone and fear nothing more than war', trade: [{ give: { cigarette: 2 }, get: { board: 3 } }, { give: { food: 8 }, get: { steel: 2 } }, { give: { cores: 2 }, get: { cement: 2 } }, { give: { water: 8 }, get: { parts: 2 } }, { give: { gold: 1 }, get: { cement: 3 } }], wants: ['escort', 'deliver:cigarette', 'clear'] },
    haven: { name: 'Sacred Heart Refuge', icon: '⛪', from: 5, rep: 20, power: 30, leader: 'Sister Qin', rivals: ['tiger', 'cult'], ally: 'church', a: 60, d: 0.45,
      desc: 'A church that takes in refugees, forever being squeezed by the Black Tiger Gang', trade: [{ give: { food: 6 }, get: { firstaid: 1 } }, { give: { candy: 2 }, get: { coldmed: 2 } }, { give: { scrap: 6 }, get: { board: 2 } }], wants: ['deliver:food', 'deliver:firstaid', 'clear'] },
    farm: { name: 'Outskirts Farm League', icon: '🌾', from: 12, rep: 10, power: 35, leader: 'Old Zhao', rivals: ['iron'], ally: 'farmer', a: 100, d: 0.9,
      desc: 'A few farm families on the outskirts who joined forces; the city\'s grain depends on them', trade: [{ give: { ammo: 2 }, get: { food: 10 } }, { give: { parts: 1 }, get: { seeds: 2 } }, { give: { firstaid: 1 }, get: { board: 3 } }, { give: { scrap: 6 }, get: { food: 6 } }], wants: ['deliver:firstaid', 'clear', 'escort'] },
    dock: { name: 'Dock fishermen', icon: '⚓', from: 15, rep: 0, power: 30, leader: 'Old Yu', rivals: ['tiger'], ally: 'fisher', a: 160, d: 0.85,
      desc: 'The fishermen and boats by the river, always fighting the Black Tiger Gang for the docks', trade: [{ give: { scrap: 5 }, get: { food: 6 } }, { give: { parts: 2 }, get: { diesel: 1 } }, { give: { board: 2 }, get: { water: 8 } }], wants: ['deliver:board', 'strike:tiger'] },
    safe: { name: 'City East Safe Zone', icon: '🏛️', from: 30, rep: 0, power: 90, leader: 'Dr. Lin', rivals: [], ally: 'safezone', a: 85, d: 0.97,
      desc: 'The official safe zone: far away, with evacuation places and a vaccine program', trade: [{ give: { cores: 3 }, get: { antibiotic: 2 } }, { give: { food: 12 }, get: { biscuit: 4 } }, { give: { scrap: 10 }, get: { cement: 2 } }], wants: ['deliver:food', 'clear'] },
  };

  // 正式露面之前的铺垫：先是痕迹、传单、电台、传闻、队友的议论，过几天才真的碰上。
  // d：第几天出现这条铺垫；{m} 换成一个队友的名字（没有队友就是路过的人）。铺垫全出完、隔一天以后才正式登场。
  D.FAC_HINTS = {
    raiders: [{ d: 1, t: '🩸 On your way out you see the car downstairs has its windows smashed. The seats are soaked in blood, and a fruit knife with a bent blade lies on the ground. Zombies didn\'t do this.' },
      { d: 2, t: '🗣️ Someone in the next building shouts from a window: "Brace your doors at night! There\'s a gang with knives roaming these streets. The leader has a scar on his face, and they go after people who are alone!"' }],
    haven: [{ d: 1, t: '🔔 At dusk, a few bell tolls drift over from the east side of the city. It\'s the first time you\'ve heard a bell since the end began.' },
      { d: 3, t: '🗣️ {m} says that on the road today they ran into a woman carrying a child. She said a nun at the church is taking people in: "Go there and you\'ll get a bowl of hot porridge."' }],
    tiger: [{ d: 4, t: '🖌️ On the way back you notice tiger heads painted in red on the shutters of several shops. On one door the tiger head had been scratched out. That shop was burned down to its frame.' },
      { d: 6, t: '🗣️ {m} lowers their voice: "I heard there\'s a crew at the old cold-storage plant in the south. The boss is called \'Lord Tiger\'. They\'ve got food stockpiled in there, and they make every block pay \'protection\'."' }],
    ark: [{ d: 6, t: '📄 Someone slipped a mimeographed flyer under the door: "Fair barter, no cheating. Old freight station, every day at noon." It\'s signed with a drawing of a little boat.' },
      { d: 8, t: '🗣️ {m} brings up the black market: "People are trading at the old freight station. Word is a woman called Sister Fang runs the place, and she\'ll deal with anyone."' }],
    farm: [{ d: 8, t: '🥬 By the roadside you find half a basket of abandoned greens, the leaves still green. Nobody in the city has seen fresh vegetables in ages. Someone must be farming.' },
      { d: 10, t: '📻 An old man with a thick country accent is shouting on the radio: "Folks out in the suburbs, the land can still be farmed! We need hands. Work for grain!" The signal keeps cutting out.' }],
    dock: [{ d: 11, t: '🐟 The wind blows in from the river, smelling of fish and diesel. Someone is running boats out there.' },
      { d: 13, t: '🗣️ {m} says they overheard a fight over the docks: the river fishermen won\'t hand their catch over to the Black Tiger Gang, and the two sides have already drawn knives.' }],
    iron: [{ d: 14, t: '🚚 In the middle of the night, a column of army trucks rolls along a distant overpass, headlights in perfect formation, engines low and muffled. There\'s still an organised unit in this city?' },
      { d: 16, t: '📄 A notice with a red seal is pasted on the telephone pole at the corner: "All fuel and medicine are under unified control. Hoarders will be severely punished." Signed: Iron Guard Command, Huo Tie.' }],
    safe: [{ d: 26, t: '📻 Through the static on the radio, a woman\'s voice flickers in for a moment: "...east side... still running... vaccine..." Then the hiss swallows it again.' },
      { d: 28, t: '🗣️ {m} says someone at the market swore it was true: there\'s an official safe zone on the east side, with power, doctors and evacuation places. "Can that be real...?"' }],
    cult: [{ d: 35, t: '👁️ On a wall you see an eye painted in white, wide open. Beneath it are two words: "BE REBORN".' },
      { d: 40, t: '🕯️ At night, from far away, comes the sound of many people chanting together, half song, half prayer. The roars of the horde rise and fall along with it.' },
      { d: 43, t: '🗣️ {m} comes back pale: "I saw a group of people in white... feeding the zombies. They call them \'the new humans\'."' }],
  };
  // 正式登场
  D.FAC_DEBUT = {
    raiders: '🔪 You spot that crew from a distance: five or six men with machetes going through a corpse\'s pockets at the street corner. Their leader has a long scar across his face. Everyone around here calls them "Scar\'s lot".',
    haven: '⛪ You find where the bells came from: a red-brick church with a hand-written sign on the door, "Sacred Heart Shelter · Refugees welcome". Sister Qin nods to you through the iron gate.',
    tiger: '🐯 Black Tiger men show up on your street for the first time: three guys with black tigers tattooed on their arms, sizing up every building. They paint a red tiger head under yours too. You\'ve been marked.',
    ark: '💰 Stalls really have gone up on the platform of the old freight station. The man in charge says all the trade around here belongs to the Ark Trading Company and Sister Fang.',
    farm: '🌾 A few farming families in the suburbs have banded together under the banner of the "Farm Alliance". Their leader, Old Zhao, sends word: if city folk want grain, bring something to trade.',
    dock: '⚓ The river fishermen have raised a flag: "Dock Fishermen", led by the man they call Boss Yu. They have boats, fish, and plenty of enemies.',
    iron: '🎖️ An Iron Guard patrol truck drives through your area for the first time. The men in the back wear old army uniforms, guns pointed down. They give you one look and drive on. They hold all the fuel and medicine in the city.',
    safe: '🏛️ This time the signal is crystal clear: "This is the East Side Safe Zone. I\'m Dr. Lin. We\'re still here." The safe zone is real.',
    cult: '🕯️ Leaflets with the painted eye are flying all over the city: "The New Era has begun. The Corpse King is God\'s messenger." The people in white call themselves the New Era Cult.',
  };
  const REP_LV = [[-50, 'Hostile', '#e06a6a'], [-10, 'Cold', '#d0a070'], [20, 'Neutral', '#c8c8c8'], [60, 'Friendly', '#8fd08f'], [999, 'Allied', '#7fd3ff']];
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
      if (after !== before) this.log(`${F.icon} ${F.name}'s attitude toward you: ${before} → ${after}${why ? ` (${why})` : ''}`, n > 0 ? 'good' : 'bad');
      if (f.rep >= 80 && F.ally && this.addAlly && !(this.s.allies && this.s.allies[F.ally])) this.addAlly(F.ally);
    },
    // 铺垫：每天最多一条；全部出完、隔一天以后才正式登场（老存档里还没登场的势力也会先补铺垫）
    facForeshadow(id, n) {
      const s = this.s; const F = D.FACTIONS[id]; const H = D.FAC_HINTS[id] || [];
      s.facHint = s.facHint || {}; const h = s.facHint[id] = s.facHint[id] || { n: 0, d: 0 };
      if (h.d >= n) return;
      if (h.n < H.length && n >= H[h.n].d) {
        const ms = (s.team || []).filter(m => !m.away && !m.iso);
        const who = ms.length ? pickOne(ms).name : 'A passing survivor';
        this.log(H[h.n].t.replace(/\{m\}/g, who), 'dim'); h.n++; h.d = n; return;
      }
      if (h.n >= H.length && n >= F.from) this.facMeet(id);
    },
    facHinted(id) { const f = this.fac(id); const h = (this.s.facHint || {})[id]; return !!((f && f.known) || (h && h.n > 0)); },
    // 正式登场（剧情事件里碰上了也算）
    facMeet(id, how) {
      const s = this.s; this.facInit(); const f = s.fac[id]; const F = D.FACTIONS[id]; if (!f || f.known) return;
      f.known = true; s.facHint = s.facHint || {}; s.facHint[id] = { n: (D.FAC_HINTS[id] || []).length, d: s.sDay };
      this.log(`${how || D.FAC_DEBUT[id] || ''} (${F.icon}${F.name}: ${F.desc}. Find them on the radar; action "Factions")`, 'event');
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
        if (f.q && f.q.until < n) { this.log(`${F.icon} ${F.name}'s quest expired. They're a little disappointed.`, 'dim'); f.q = null; f.qcd = n + 2; this.facRep(id, -5); }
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
        if (s.fac[a].known || s.fac[b].known) this.log(`📻 ${W.icon}${W.name} and ${L.icon}${L.name}${pickOne([' exchanged fire at the gas station', ' fought over a truckload of diesel', ' brawled at the docks', ' shot it out in the old mall'])}; ${W.name} came out on top.`, 'dim');
        if (s.fac[lose].power <= 0) this.facFall(lose, win);
      }));
      // 敌对势力来骚扰
      Object.keys(D.FACTIONS).forEach(id => {
        const f = s.fac[id], F = D.FACTIONS[id];
        if (!f.known || f.dead || f.rep > -30 || (f.truce || 0) > n || Math.random() > 0.07) return;
        if (this.defense() + this.guardBonus() * 2 > f.power * 3.2) { this.log(`${F.icon} ${F.name}'s people tried to sneak in at night, were spotted by the watch and ran off cursing.`, 'dim'); return; }
        this.loseSupplies(0.05, `${F.icon}${F.name}'s people snuck in at night and stole`); this.morale(-3);
      });
    },
    facFall(id, by) {
      const s = this.s; const f = s.fac[id], F = D.FACTIONS[id]; if (!f || f.dead) return;   // 已经垮过的不会再垮一次
      f.dead = true; f.q = null; f.power = 0;
      Object.keys(s.fac).forEach(k => { const q = s.fac[k] && s.fac[k].q; if (q && q.target === id) s.fac[k].q = null; });   // 针对它的委托作废
      if (s.today && s.today.raider === id && s.today.night === 'human') s.today.night = 'quiet';
      if (s.flags.humanRaid === id) s.flags.humanRaid = null;
      (s.hostages || []).filter(h => h.fid === id).forEach(h => { s.hostages = s.hostages.filter(x => x !== h); if (s.team.length < 10) s.team.push(h.m); else (s.reserve = s.reserve || []).push(h.m); this.log(`🔓 ${F.name} has collapsed, and ${h.m.name}, whom they were holding, made it back on their own.`, 'good'); });
      const W = by ? D.FACTIONS[by] : null;
      this.log(`📻 ${F.icon}${F.name}${W ? ` was crushed by ${W.icon}${W.name}` : ' has fallen'}. ${F.leader ? `${F.leader}'s whereabouts are unknown.` : ''} The balance of power in the city has changed.`, 'big');
      if (by && s.fac[by] && !s.fac[by].dead) s.fac[by].power += 12;
      if (id === 'tiger') { s.flags.gangDone = true; }
      if (Math.random() < 0.4 && this.recruit && D.SURVIVORS && D.SURVIVORS.length && s.team.length < 12) {
        const here = {}; this.allPeople().forEach(m => { here[m.name] = 1; if (m.key) { here[m.key] = 1; here[String(m.key).split('_')[0]] = 1; } }); (s.metSurvivors || []).forEach(n => { here[n] = 1; });
        const pool = D.SURVIVORS.filter(t => !here[t.name] && !here[t.key] && !here[t.id]);
        if (pool.length) { const t = pickOne(pool); this.log(`🚪 ${F.name} fell, and someone turned up at your door.`, 'event'); (s.metSurvivors = s.metSurvivors || []).push(t.id || t.name); this.recruit(Object.assign({}, t, { key: (t.key || t.id || t.name) + '_' + id })); }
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
      this.log(`📜 ${F.icon}${F.name} sent you a quest: ${this.questText(id)}`, 'event');
    },
    questText(id) {
      const f = this.fac(id); const q = f && f.q; if (!q) return '';
      const rw = this.goodsText ? this.mkText(q.reward) : '';
      const tail = ` (before day ${q.until} · reward ${rw}${q.core2 ? ' + 1 Tier 2 core' : ''})`;
      if (q.type === 'deliver') return `Deliver ${this.mkText(q.need)}${tail}`;
      if (q.type === 'clear') return `Help clear a threat on the map ${tail}`;
      if (q.type === 'escort') return `Escort their people through the hordes (1 action point, danger ${q.danger}) ${tail}`;
      if (q.type === 'strike') return `Raid the ${D.FACTIONS[q.target].icon}${D.FACTIONS[q.target].name}'s supply line (2 action points) ${tail}`;
      return '';
    },
    mkText(o) { return Object.keys(o).map(k => k === 'food' ? `🍚Food ${o[k]}` : k === 'water' ? `💧Water ${o[k]}` : k === 'cores' ? `⚪Cores ${o[k]}` : ITEMS[k] ? `${ITEMS[k].icon}${ITEMS[k].name}×${o[k]}` : '').filter(Boolean).join(' + '); },
    facQuestDone(id) {
      const s = this.s; const f = this.fac(id); const q = f.q; const F = D.FACTIONS[id];
      const got = this.mkGet(q.reward); if (q.core2) this.gainCores(1, `${F.name}'s thanks`, 2);
      this.log(`📜 ${F.icon}${F.name}'s quest is done: ${got}.`, 'good');
      this.facRep(id, q.rep, 'quest completed'); this.points(20, 'Faction quest completed');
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
        let why = null, label = `📜 Quest: ${this.questText(id)}`;
        if (q.type === 'deliver') why = this.mkCan(q.need) ? null : 'Not enough';
        if (q.type === 'clear') why = (s.stats.cleared || 0) > q.base ? null : 'Not cleared yet (threats on the radar)';
        if (q.type === 'escort') why = s.ap < 1 ? 'No action points' : s.stamina < 20 ? 'Not enough stamina' : null;
        if (q.type === 'strike') why = s.ap < 2 ? 'Needs 2 action points' : s.stamina < 30 ? 'Not enough stamina' : null;
        opts.push({ label, desc: q.type === 'deliver' || q.type === 'clear' ? 'Hand over' : 'Set out', disabled: !!why, reason: why }); acts.push('quest');
      }
      const hostile = f.rep <= -30;
      if (F.trade.length) { const why = hostile ? 'They won\'t trade with you' : f.tday === s.sDay ? 'Already traded today' : null; opts.push({ label: '💱 Trade', desc: f.rep >= 60 ? 'Ally prices: half as much again' : 'Once a day', disabled: !!why, reason: why }); acts.push('trade'); }
      if (!hostile) { const why = f.gday === s.sDay ? 'Already gave a gift today' : this.foodTotal() < 5 ? 'Not enough food' : null; opts.push({ label: '🎁 Gift', desc: f.rep >= 45 ? '5 portions of food: gifts only get you to "Friendly"; an alliance takes quests' : '5 portions of food: relations +5', disabled: !!why, reason: why }); acts.push('gift'); }
      else { const why = this.foodTotal() < 10 ? 'Not enough food' : null; opts.push({ label: '🕊️ Pay tribute', desc: '10 portions of food: relations +15, and they leave you alone for 7 days', disabled: !!why, reason: why }); acts.push('tribute'); }
      { const why = s.ap < 2 ? 'Needs 2 action points' : s.stamina < 30 ? 'Not enough stamina' : null; opts.push({ label: '⚔️ Raid their base', desc: `Danger ${this.facDanger(id)} · plenty to grab; relations drop sharply and their rivals will be pleased`, disabled: !!why, reason: why }); acts.push('raid'); }
      opts.push({ label: 'Never mind', desc: '' }); acts.push(null);
      const riv = F.rivals.filter(r => this.fac(r) && this.fac(r).known).map(r => D.FACTIONS[r].icon + D.FACTIONS[r].name).join(', ');
      const i = await this.choose(`${F.icon} ${F.name}`, `${F.desc}.\nLeader: ${F.leader || '—'} · strength ${Math.round(f.power)} · toward you: ${RL.name} (${f.rep}) ${riv ? `\nRivals: ${riv}` : ''}`, opts, F.icon);
      const a = acts[i]; if (!a) return;
      if (a === 'quest') return this.doQuest(id);
      if (a === 'trade') return this.facTrade(id);
      if (a === 'gift') { this.useFood(5); f.gday = s.sDay; this.facRep(id, Math.max(0, Math.min(5, 45 - f.rep))); this.log(`🎁 You sent ${F.name} 5 portions of food.`, 'dim'); this.refresh(); this.save(); return; }
      if (a === 'tribute') { this.useFood(10); f.truce = s.sDay + 7; this.facRep(id, 15, 'tribute'); this.log(`🕊️ You sent ${F.name} 10 portions of food for peace. They agreed to leave you alone for a while.`, 'event'); this.refresh(); this.save(); return; }
      if (a === 'raid') return this.runCustom({ ap: 2, stamina: 30 }, () => this.facRaid(id));
    },
    facDanger(id) { return Math.round(this.fac(id).power * 1.4 + this.s.sDay * 0.6); },
    async facTrade(id) {
      const s = this.s; const F = D.FACTIONS[id]; const f = this.fac(id); const mul = f.rep >= 60 ? 1.5 : 1;
      const offers = F.trade.map(o => { const get = {}; Object.keys(o.get).forEach(k => { get[k] = Math.round(o.get[k] * mul); }); return { give: o.give, get }; });
      const opts = offers.map(o => ({ label: `${this.mkText(o.give)} → ${this.mkText(o.get)}`, desc: '', disabled: !this.mkCan(o.give), reason: 'Not enough' }));
      opts.push({ label: 'Never mind', desc: '' });
      const i = await this.choose(`${F.icon} ${F.name} · Trade`, 'Only one trade a day. At "Allied", you get half as much again.', opts, '💱');
      if (i < 0 || i >= offers.length || opts[i].disabled) return;
      this.mkGive(offers[i].give); const got = this.mkGet(offers[i].get); f.tday = s.sDay;
      this.log(`💱 Traded with ${F.name} for ${got}.`, 'good'); this.facRep(id, 1); this.refresh(); this.save();
    },
    async doQuest(id) {
      const s = this.s; const f = this.fac(id); const q = f.q; const F = D.FACTIONS[id]; if (!q) return;
      if (q.type === 'deliver') { if (!this.mkCan(q.need)) return; this.mkGive(q.need); this.facQuestDone(id); this.refresh(); this.save(); return; }
      if (q.type === 'clear') { if ((s.stats.cleared || 0) <= q.base) return; this.facQuestDone(id); this.refresh(); this.save(); return; }
      if (q.type === 'escort') return this.runCustom({ ap: 1, stamina: 20 }, async () => {
        const roll = this.scavPower() * (0.6 + Math.random() * 0.8);
        if (roll >= q.danger) { this.log(`🛡️ You got ${F.name}'s people there safely.`, 'good'); this.facQuestDone(id); }
        else { const h = rint(10, 20); this.hurt('player', h, 'zombie'); this.log(`💥 The horde broke up the escort (health -${h}). The people made it, but a lot of goods were lost.`, 'bad'); this.facRep(id, 4); f.q = null; f.qcd = s.sDay + 3; }
        await this.checkDeath(); return { ap: 1 };
      });
      if (q.type === 'strike') return this.runCustom({ ap: 2, stamina: 30 }, async () => {
        const T = q.target; const TF = D.FACTIONS[T]; const ft = this.fac(T);
        const pw = this.squadPower(this.squadMembers().slice(0, 4)); const dg = Math.round(ft.power * 1.1 + s.sDay * 0.5);
        if (pw * (0.6 + Math.random() * 0.8) >= dg) {
          ft.power -= 12; this.log(`⚔️ You intercepted a truckload of ${TF.icon}${TF.name} supplies.`, 'good'); this.mkGet({ food: rint(6, 10), scrap: rint(2, 5) });
          this.facRep(T, -25, 'you attacked them'); this.facQuestDone(id); if (ft.power <= 0) this.facFall(T, id);
        } else { const h = rint(12, 24); this.hurt('player', h, 'fight'); this.log(`💥 They were ready for you; you took a hail of bullets before pulling back (health -${h}).`, 'bad'); this.facRep(T, -10); }
        await this.checkDeath(); return { ap: 2 };
      });
    },
    async facRaid(id) {
      const s = this.s; const F = D.FACTIONS[id]; const f = this.fac(id);
      const ms = this.squadMembers().slice(0, 4); const pw = this.squadPower(ms); const dg = this.facDanger(id);
      const i = await this.choose(`⚔️ Raid ${F.name}`, `Take ${ms.length ? ms.map(m => m.name).join(', ') : 'just yourself'} (squad strength ${pw}); their danger is ${dg}.\n\nThere's plenty to grab, but ${F.name} will hate you, and their rivals will warm to you.`, [{ label: 'Do it', desc: pw >= dg ? 'should win' : 'Very risky' }, { label: 'Never mind', desc: '' }], '⚔️');
      if (i !== 0) return false;
      ms.forEach(m => { m.tired = Math.min(100, (m.tired || 0) + 25); });
      if (pw * (0.6 + Math.random() * 0.8) >= dg) {
        const loot = { food: rint(8, 14), water: rint(4, 8), scrap: rint(3, 6) };
        if (F.trade.length) Object.assign(loot, pickOne(F.trade).get);
        const got = this.mkGet(loot); f.power -= 18;
        this.log(`⚔️ You stormed ${F.icon}${F.name}'s base and carried off ${got}.`, 'good');
        if (id === 'cult') this.gainCores(1, 'a core on the altar', 3);
        this.facRep(id, -40, 'you raided them'); F.rivals.forEach(r => { if (this.facAlive(r)) this.facRep(r, 10, 'you hit their rival'); });
        if (f.power <= 0) this.facFall(id, null);
      } else {
        const h = rint(15, 28); this.hurt('player', h, 'fight'); ms.forEach(m => { m.hp = Math.max(1, m.hp - rint(10, 22)); });
        this.log(`💥 They had more people and more guns, and beat you back (your health -${h}).`, 'bad'); this.facRep(id, -20); this.morale(-4);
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
        sub: [`Toward you: ${RL.name} (${f.rep}) · strength ${Math.round(f.power)}`, f.q ? `📜 Quest: ${this.questText(id)}` : F.desc],
        acts: [{ id: 'fac:' + id, label: 'Deal with them', desc: 'Quests, trade, gifts, raids' }] });
    });
    return R;
  });
  wrap('radarDo', async function (o, a) { const [k, v] = String(a[0]).split(':'); if (k === 'fac') return this.factionMenu(v); return o.apply(this, a); });
  // 黑虎帮的人直接找上门的事件：如果还没正式登场，这次就是登场
  const TIGER_EV = { robbers: 1, gang_tax: 1, tiger1: 1 };
  wrap('runEvent', async function (o, a) {
    const e = a[0]; if (e && TIGER_EV[e.id] && this.s && this.s.phase === 'survival') this.facMeet('tiger', '🐯 So this is the Black Tiger Gang everyone\'s been whispering about.');
    return o.apply(this, a);
  });
})(typeof window !== 'undefined' ? window : globalThis);
