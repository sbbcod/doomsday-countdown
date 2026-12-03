/* 引擎扩展（不碰 DOM）：人物性格与忠诚、天灾、晶核异能、签到与特惠、雷达数据、房间互动
 * 用 Object.assign 挂到 GameEngine.prototype 上，sim.js 也会加载这个文件。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const { ITEMS, SCAV, STORES, SHELTERS, NPCS, SHOP, CONFIG, ACTIONS } = D;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickW = w => { let t = 0; for (const k in w) t += w[k]; let r = Math.random() * t; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };
  const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ACT = {}; ACTIONS.forEach(a => { ACT[a.id] = a; });

  // ======================= 异能 =======================
  D.ABILITIES = {
    str:   { name: 'Strength', icon: '💪', gi: 'muscle-up', color: '#ff7b5a', desc: ['Your own combat +5', 'Your own combat +10', 'Your own combat +16; charging out no longer hurts you'] },
    spd:   { name: 'Speed', icon: '⚡', gi: 'sprint', color: '#ffd36a', desc: ['Scavenging power +6', 'Scavenging power +12, scavenging danger -10%', 'Scavenging power +20, 1 extra action point a day'] },
    heal:  { name: 'Healing', icon: '💚', gi: 'healing', color: '#5fd38a', desc: ['Whole team health per day +4', 'Whole team health +7 a day, cures 1 person\'s infection per day', 'Whole team health +10 a day, cures every infection'] },
    mind:  { name: 'Mind', icon: '🧠', gi: 'brain', color: '#b48cff', desc: ['Radar sees hordes (same as a level 2 radar)', 'See through everyone\'s nature and loyalty', 'Psychic pressure: zombie strength every night -10%'] },
    fire:  { name: 'Fire', icon: '🔥', gi: 'flame', color: '#ff5a3a', desc: ['2 free fireballs per night fight, defense +4', '3 free fireballs, defense +8', '4 free fireballs, defense +14'] },
    space: { name: 'Space', icon: '🌀', gi: 'portal', color: '#3fb6ff', desc: ['Warehouse +20 slots', 'Warehouse +45 slots', 'Warehouse +80 slots'] },
  };
  D.ABILITY_COST = [3, 6, 10];
  const AB = {
    str: [0, 5, 10, 16], spd: [0, 6, 12, 20], heal: [0, 4, 7, 10], fire: [0, 4, 8, 14], fireballs: [0, 2, 3, 4], space: [0, 20, 45, 80],
  };

  // ======================= 天灾 =======================
  D.DISASTERS = {
    acid: { name: 'Acid rain', icon: '☣️', gi: 'acid', len: [2, 3], mult: 0.85,
      text: 'The rain that falls carries a sharp, sour smell and sizzles on the tin roofs. The plants all wither overnight.',
      effect: '◆ No drinkable rainwater; rain barrels are useless\n◆ Scavenging burns your skin (a raincoat protects you)\n◆ Vegetable plot yields halved\n◆ Zombies shelter in stairwells: night attack strength -15%',
      omen: 'The evening clouds have an eerie yellow-green tint. The air smells of rust.' },
    cold: { name: 'Deep freeze', icon: '❄️', gi: 'snowflake-1', len: [3, 4], mult: 0.8,
      text: 'Overnight the temperature drops to -20°C. Thick ice coats the windows and every pipe has burst.',
      effect: '◆ You must heat every night: charcoal, 1 extra power, or a sleeping bag for everyone\n◆ Purifiers, wells and rain barrels make half as much\n◆ The cold makes zombies sluggish: night attack strength -20%',
      omen: 'The north wind blows all day; at dusk a few ice pellets fall.' },
    heat: { name: 'Heatwave', icon: '🔥', gi: 'thermometer-hot', len: [3, 4], mult: 1.15,
      text: 'The temperature soars to 45°C. The asphalt is melting, and the stench of the dead makes your eyes water.',
      effect: '◆ Everyone drinks half a portion more water a day\n◆ Opened food goes bad (time stasis keeps it fresh)\n◆ Morale per day -1\n◆ Zombies get more agitated: night attack strength +15%',
      omen: 'It\'s 9 p.m. and still 38°C. The cicadas sound like they\'re screaming.' },
  };

  // ======================= 雷达坐标（角度：0 = 正北，顺时针；距离 0-1） =======================
  const SITE_POS = { shop: [35, 0.16], estate: [215, 0.2], pharmacy: [110, 0.23], super: [325, 0.36], hardware: [250, 0.38], school: [160, 0.33], restaurant: [75, 0.31], clinic: [18, 0.44],
    gas: [290, 0.5], outdoorshop: [132, 0.54], waterplant: [58, 0.6], police: [185, 0.67], warehouse: [232, 0.77], farmland: [268, 0.88], mall: [345, 0.72], hospital: [8, 0.8],
    checkpoint: [100, 0.9], lab: [0, 0.95], site: [196, 0.5], firest: [82, 0.63], seedbank: [282, 0.84] };
  const STORE_POS = { market: [40, 0.14], pharmacy: [112, 0.22], hardware: [250, 0.38], outdoor: [135, 0.52], wholesale: [230, 0.8], military: [170, 0.44], farm: [268, 0.86], digital: [330, 0.4], gold: [12, 0.3] };
  const NPC_POS = { mom: [272, 0.56], ajie: [200, 0.42], linxiao: [8, 0.8], zhou: [92, 0.06], uncle: [150, 0.62], zhangwei: [305, 0.3] };
  const SHELTER_POS = { villa: [240, 0.68], bunker: [60, 0.48], farmhouse: [282, 0.97], factory: [208, 0.74], boat: [120, 0.78], tower: [328, 0.28] };
  D.RADAR_POS = { SITE_POS, STORE_POS, NPC_POS, SHELTER_POS };
  // 离中心太近的点会挤在一起：整体往外推一点（对门的周叔除外）
  const polar = (a, d) => { const r = (a - 90) * Math.PI / 180; const dd = d < 0.1 ? d * 2 : 0.2 + d * 0.78; return { x: Math.cos(r) * dd, y: Math.sin(r) * dd }; };

  Object.assign(P, {
    // ======================= 队员 =======================
    natureRoll(t, key) {
      if (typeof t.nature === 'string') return t.nature;
      if (D.NPC_NATURE[key]) return D.NPC_NATURE[key];
      const byName = D.NAME_NATURE[key] || D.NAME_NATURE[t.name];
      if (byName) return byName;
      if ((t.combat || 0) === 0 && (t.hp || 100) <= 60) return 'good';
      return pickW(t.nature && typeof t.nature === 'object' ? t.nature : { good: 80, selfish: 8, thief: 6, coward: 6 });
    },
    initMember(m, t) {
      const s = this.s; t = t || {};
      m.key = m.key || t.key || t.id || m.npc || m.name;
      if (!m.nature) m.nature = this.natureRoll(t, m.key);
      if (m.loyal == null) m.loyal = D.LOYAL_START[m.key] != null ? D.LOYAL_START[m.key] : (m.combat === 0 ? 70 : 50);
      if (m.join == null) m.join = s.sDay || 0;
      m.talks = m.talks || 0;
      if (m.knownAs === undefined) m.knownAs = null;
      if (s.perks.mind || this.abilityLv('mind') >= 2) m.knownAs = m.nature;
      if (m.key === 'uncle' && s.flags.pastLife) m.knownAs = 'selfish';
      if (m.nature === 'spy' && !m.spyDay) m.spyDay = (s.sDay || 1) + rint(4, 7);
    },
    ensureMembers() { (this.s.team || []).forEach(m => { if (!m.key || !m.nature) this.initMember(m, m); }); },
    mem(key) { return this.s.team.find(m => m.key === key) || null; },
    memUid(uid) { return uid == null ? null : this.s.team.find(m => m.uid === uid) || null; },
    loyal(m, n) { if (m) m.loyal = clamp(Math.round((m.loyal || 0) + n), 0, 100); },
    loyalAll(n) { this.s.team.forEach(m => this.loyal(m, n)); },
    // 谈心、聊天、做饭这些不花行动点的日常，最多把忠诚拉到 75；再往上要靠心愿、礼物和共度时光
    loyalSoft(m, n) { if (m && n > 0 && (m.loyal || 0) < 75) this.loyal(m, Math.min(n, 75 - (m.loyal || 0))); else if (n < 0) this.loyal(m, n); },
    loyalAllSoft(n) { this.s.team.forEach(m => this.loyalSoft(m, n)); },
    joinedDays(m) { return (this.s.sDay || 0) - (m.join || 0); },
    spy() { return this.s.team.find(m => m.nature === 'spy') || null; },
    dropMember(m) { this.s.team = this.s.team.filter(x => x !== m); },
    reveal(m) {
      if (!m || m.knownAs === m.nature) return;
      m.knownAs = m.nature; const N = D.NATURES[m.nature];
      this.log(`🔎 You see clearly into ${m.name}: ${N.icon}${N.name}—${N.desc}`, m.nature === 'good' ? 'good' : 'event');
    },
    setNature(m, nat) { if (!m) return; m.nature = nat; m.knownAs = nat; if (nat !== 'spy') m.spyDay = 0; },
    questReady(key, loyal, days) {
      const m = this.mem(key); if (!m || m.quest) return null;
      if (m.loyal < loyal || this.joinedDays(m) < days || (m.questNext || 0) > this.s.sDay) return null;
      if (m.hp < m.hpMax * 0.3 || m.nature === 'spy') return null;
      return m;
    },
    questDone(m) { if (!m) return; m.quest = 'done'; this.loyal(m, 20); this.s.stats.quests = (this.s.stats.quests || 0) + 1; this.log(`💞 ${m.name}'s wish came true (loyalty +20, last page of their profile unlocked)`, 'good'); this.points(15, 'Teammate wish fulfilled'); },
    questLater(m) { if (!m) return; m.questNext = this.s.sDay + 3; this.loyal(m, -3); },
    trial(diff) { return this.scavPower() * (0.6 + Math.random() * 0.8) >= diff; },
    async caughtThief(m) {
      const s = this.s;
      const i = await this.choose('Caught red-handed', `${m.name} keeps their head down and says nothing.\n\nWhat do you do?`, [
        { label: 'Throw them out', desc: 'Get back what they stole' },
        { label: 'Give them another chance', desc: 'Their loyalty +15; keep a closer eye on them' },
      ], '🦝');
      if (i === 0) { this.dropMember(m); this.addFood(Math.max(2, s.stolenFood || 0)); this.morale(3); this.log(`${m.name} leaves with their little bag. You find plenty of food stashed in their bedding.`, 'event'); }
      else { this.loyal(m, 15); this.log(`${m.name} cries and swears it'll never happen again.`, 'dim'); }
      s.thefts = 0; s.thiefUid = null; s.stolenFood = 0;
    },
    steal(m, small) {
      const s = this.s; const n = small ? rint(1, 2) : rint(2, 4); let got;
      if (Math.random() < 0.65) { got = this.useFood(n); s.stolenFood = (s.stolenFood || 0) + got; if (got) this.log(`🕵️ Taking stock, you find ${got} ${(got) == 1 ? 'portion' : 'portions'} of food missing. Nobody admits to it.`, 'bad'); }
      else { got = this.useWater(Math.max(1, n - 1)); if (got) this.log('🕵️ The water in the storage buckets is down a good bit. Nobody admits to it.', 'bad'); }
      if (!got) return;
      s.thefts = (s.thefts || 0) + 1; s.thiefUid = m.uid; this.morale(-1);
    },
    // 早上：内鬼的线索、圣母接济外人、二舅变节
    socialMorning() {
      const s = this.s;
      const uncle = this.mem('uncle');
      if (uncle && uncle.nature === 'selfish' && uncle.loyal < 25 && this.joinedDays(uncle) >= 5 && !uncle.turned) { uncle.turned = true; uncle.nature = 'spy'; uncle.spyDay = s.sDay + rint(2, 3); }
      const spy = this.spy();
      if (spy && spy.knownAs !== 'spy' && spy.spyDay && s.sDay < spy.spyDay) {
        if (this.radarLevel() >= 3) { s.today.spySignal = spy.uid; this.log('📡 Radar: at 3 a.m. last night, a signal was sent from inside the base.', 'sys'); }
        else if (Math.random() < 0.3) this.log(`👀 ${this.pick(D.NATURE_TELLS.spy).replace(/TA/g, spy.name)}`, 'dim');
      }
      s.team.forEach(m => {
        if (m.nature === 'saint' && this.foodTotal() > 12 && Math.random() < 0.22) {
          const n = this.useFood(rint(2, 3)); this.morale(1);
          this.log(`😇 ${m.name} secretly gave ${n} ${(n) == 1 ? 'portion' : 'portions'} of food to a homeless person downstairs.`, 'dim');
          if (m.knownAs !== 'saint' && Math.random() < 0.5) this.reveal(m);
        }
      });
      if (s.perks.mind || this.abilityLv('mind') >= 2) s.team.forEach(m => { m.knownAs = m.nature; });
    },
    // 夜里：忠诚变化、偷窃、跑路
    socialNight() {
      const s = this.s;
      // 觉醒者保镖：没有队友时也要付口粮、到期走人
      if (s.flags.protector) {
        if (s.sDay >= s.flags.protector) { s.flags.protector = 0; this.log('🔥 The fire-awakened stretches: "Five days are up. See you around."', 'dim'); }
        else if (this.foodTotal() >= 5) this.useFood(5);
        else { s.flags.protector = 0; s.shelter.wear += 10; this.log('🔥 You can\'t pay the rations; the Awakened one sets your door on fire and walks off.', 'bad'); }
      }
      if (!s.team.length) return;
      const fed = s._fed !== false;
      s.team.forEach(m => {
        let d = fed ? 1 : -4;
        if (s.morale >= 60) d += 1; else if (s.morale < 30) d -= 2;
        if (s.perks.leader) d += 2;
        if (s.ration === 'half') d -= 1; else if (s.ration === 'feast') d += 1;
        if (m.nature === 'selfish' || m.nature === 'thief' || m.nature === 'spy') d -= 1;
        this.loyal(m, d);
      });
      const lock = s.flags.lockedStore ? 0.5 : 1;
      s.team.slice().forEach(m => {
        if (m.nature === 'thief') {
          if (m.loyal < 18) { this.dropMember(m); m.knownAs = 'thief'; this.loseSupplies(0.12, `${m.name} made off in the night with`); this.log(`🦝 ${m.name} ran away. Turns out they were a thief all along.`, 'bad'); this.morale(-6); return; }
          if (m.loyal < 75 && Math.random() < 0.3 * lock) this.steal(m);
        } else if (m.nature === 'selfish' && m.loyal < 45 && Math.random() < 0.15 * lock) this.steal(m, true);
      });
      if (s.flags.uncleKeeper && this.mem('uncle')) s.uncleStash = (s.uncleStash || 0) + this.useFood(1);
      if (s.flags.sunShare && this.mem('sun')) this.useFood(1);
    },
    // 夜袭前：胆小的人可能躲起来
    cowardsHide() {
      const s = this.s; const danger = s.sDay % 7 === 0 || s.tonight > this.defense() * 0.85;
      if (!danger) return [];
      return s.team.filter(m => m.nature === 'coward' && m.hp > 0 && !m.away && !m.iso && Math.random() < (m.loyal >= 70 ? 0.35 : 0.7)).map(m => { m.hide = s.sDay; return m; });
    },
    // 夜袭前：内鬼动手 / 被将计就计
    async spyNight() {
      const s = this.s; const m = this.spy();
      if (!m || !m.spyDay || s.sDay < m.spyDay || m.away || m.iso) return null;   // 人不在屋里，开不了门
      this.dropMember(m); m.knownAs = 'spy';
      if (s.flags.ambush === m.uid) {
        s.flags.ambush = 0;
        await this.sys(`You played along.\n\nLate at night, ${m.name} lifted the bolt just as arranged —\nand the Black Tiger Gang was met by the blades and crossbows you had waiting.`);
        s.stats.kills += 6; this.add('ammo', 1); this.add('cigarette', 2); this.addFood(8); this.morale(10);
        s.flags.gangKnown = true; s.flags.gangWeak = s.sDay + 10; this.points(60, 'Played them');
        this.log(`🗡️ The ambush worked! The gang lost half its men, and ${m.name} was tied up and thrown out the door.`, 'good');
        return 'ambush';
      }
      s.flags.insideJob = true; s._traitor = m.name;
      this.io.sfx('hit');
      await this.sys(`⚠ ALARM ⚠\n\nLate at night, someone lifts the bolt on the front door from the inside.\n${m.name} stands in the doorway, beckoning into the dark:\n\n"Come on in, boys — the food's all in the storeroom!"`);
      this.log(`🗡️ ${m.name} is a Black Tiger Gang mole! The front door was opened from inside; tonight your walls are only half as strong.`, 'big');
      return 'inside';
    },

    // ======================= 队员档案（给界面用） =======================
    profile(uid) {
      const s = this.s; const m = this.memUid(uid); if (!m) return null;
      const B = D.BIOS[m.key] || D.BIOS[m.name] || { tag: m.desc || 'Survivor', pages: [`${m.desc || 'A survivor you met after the end'}. They rarely talk about the past.`] };
      const known = m.knownAs ? D.NATURES[m.knownAs] : null;
      let open = 1;
      if (B.pages.length > 1 && (m.loyal >= 60 || m.talks >= 2)) open = 2;
      if (B.pages.length > 2 && (m.quest === 'done' || m.loyal >= 90)) open = 3;
      const today = s.today || {};
      const acts = [];
      const surv = s.phase === 'survival';
      acts.push({ id: 'talk', label: 'Talk', gi: 'conversation', desc: 'Loyalty +3 (up to 75); you might hear their story', disabled: !surv || today['talk_' + uid], reason: !surv ? '' : 'Already talked today' });
      const gift = ['candy', 'coffee', 'cigarette', 'tissue', 'honey', 'hotpot'].find(k => this.count(k));
      acts.push({ id: 'gift', label: gift ? `Gift (${ITEMS[gift].name})` : 'Gift', gi: 'present', desc: 'Loyalty +12', disabled: !surv || !gift || today['gift_' + uid], reason: !gift ? 'Nothing to give' : today['gift_' + uid] ? 'Already gave a gift today' : '' });
      if (m.knownAs !== m.nature || !m.knownAs) acts.push({ id: 'appraise', label: `Appraise ( ${s.appraiseCards || 0} left)`, gi: 'magnifying-glass', desc: 'Use a character appraisal card to see through them', disabled: !(s.appraiseCards > 0), reason: 'Get a "Character appraisal card" from the System Shop' });
      if (m.knownAs === 'spy' && m.nature === 'spy') {
        acts.push({ id: 'ambush', label: s.flags.ambush === m.uid ? 'Ambush set' : 'Played them', gi: 'cloak-dagger', desc: 'Pretend you don\'t know and ambush the gang when they come', disabled: s.flags.ambush === m.uid });
        acts.push({ id: 'interrogate', label: 'Interrogate', gi: 'lock-picking', desc: 'Force them to reveal the gang\'s hideout, then throw them out' });
      }
      acts.push({ id: 'expel', label: 'Ask them to leave', gi: 'exit-door', desc: m.knownAs && m.knownAs !== 'good' && m.knownAs !== 'saint' ? 'Everyone will breathe a sigh of relief' : 'The others will lose heart', danger: true });
      return {
        m, bio: B, pages: B.pages.slice(0, open), locked: B.pages.length - open, wish: B.wish || '',
        nature: known, natureKey: m.knownAs, loyal: m.loyal, quest: m.quest === 'done', acts,
        hint: !m.knownAs ? 'Nature: ??? (talk, observe, or use a character appraisal card)' : '',
      };
    },
    async memberAct(uid, id) {
      const s = this.s; const m = this.memUid(uid); if (!m || this.busy) return;
      this.busy = true;
      try {
        if (id === 'talk') {
          if (s.today['talk_' + uid] || s.phase !== 'survival') return;
          s.today['talk_' + uid] = 1; m.talks++; this.loyalSoft(m, 3 + (s.morale >= 60 ? 1 : 0));
          const B = D.BIOS[m.key] || D.BIOS[m.name];
          const bad = m.nature !== 'good' && m.knownAs !== m.nature && D.NATURE_TELLS[m.nature];
          let line;
          if (bad && Math.random() < 0.45) line = this.pick(D.NATURE_TELLS[m.nature]).replace(/TA/g, m.name);
          else if (B && B.talk) line = `${m.name}: ${this.pick(B.talk)}`;
          else line = `${m.name}: "${this.pick(['The past feels like a past life.', 'Thank you for taking me in.', 'How many people do you think are still alive out there?', 'I\'ll take the first half of the watch tonight.', 'I dreamed it rained, and the rain was sweet.'])}"`;
          this.log(`💬 ${line}`, 'event');
          if (m.talks === 2 && B && B.pages.length > 1) this.log(`📖 You understand ${m.name} a little better (page two of their profile unlocked).`, 'sys');
          if (m.nature === 'coward' && m.knownAs !== 'coward' && m.talks >= 3 && Math.random() < 0.5) this.reveal(m);
        } else if (id === 'gift') {
          const g = ['candy', 'coffee', 'cigarette', 'tissue', 'honey', 'hotpot'].find(k => this.count(k));
          if (!g || s.today['gift_' + uid]) return;
          s.today['gift_' + uid] = 1; this.take(g, 1); this.loyal(m, 12);
          this.log(`🎁 You gave ${ITEMS[g].unit === 'unit' ? (/^[AEIOU]/.test(ITEMS[g].name) ? 'an' : 'a') : 'a ' + ITEMS[g].unit + ' of'} ${ITEMS[g].name} to ${m.name}. ${m.nature === 'selfish' ? 'They take it like it\'s owed to them.' : 'They freeze for a moment, eyes going red.'}`, 'good');
        } else if (id === 'appraise') {
          if (!(s.appraiseCards > 0)) return;
          s.appraiseCards--; this.io.sfx('glitch');
          m.knownAs = m.nature; const N = D.NATURES[m.nature];
          await this.io.system(`[Character appraisal]${m.name}\n\nNature: ${N.icon} ${N.name}\n${N.desc}\n\nLoyalty: ${m.loyal}/100${m.nature === 'spy' ? '\n\n⚠ Warning: this person is passing information to an outside gang.' : ''}`);
        } else if (id === 'ambush') {
          s.flags.ambush = m.uid; m.spyDay = Math.max(m.spyDay || 0, s.sDay + 1);
          this.log(`🗡️ You don't let on. The next time ${m.name} opens the door, you'll be waiting behind it.`, 'event');
        } else if (id === 'interrogate') {
          this.dropMember(m); s.flags.gangKnown = true; this.points(20, 'Unmasked the mole');
          this.log(`🗡️ ${m.name} confessed everything: the gang's hideout is the old cold-storage plant in the south. You threw them out the door.`, 'event');
          this.log('A new marker on the radar: 🏴 Black Tiger Gang hideout.', 'sys');
        } else if (id === 'expel') {
          const i = await this.choose('Ask them to leave', `Really make ${m.name} leave? At the end of the world, that's almost a death sentence.`, [{ label: 'Let them go' }, { label: 'Never mind' }], '🚪');
          if (i !== 0) return;
          this.dropMember(m);
          const bad = m.knownAs && m.knownAs !== 'good' && m.knownAs !== 'saint';
          if (bad) { this.morale(3); this.log(`${m.name} packed up and left. Nobody asked them to stay.`, 'dim'); }
          else { this.morale(-8); this.loyalAll(-5); this.log(`${m.name} didn't look back. The others look at you differently now.`, 'bad'); }
          if (m.nature === 'spy') s.flags.gangKnown = s.flags.gangKnown || false;
        }
      } finally { this.busy = false; this.refresh(); this.save(); }
    },

    // ======================= 天灾 =======================
    scheduleDisasters() {
      const s = this.s; if (s.disasters) return;
      const ids = ['acid', 'cold', 'heat'].sort(() => Math.random() - 0.5);
      const starts = [rint(8, 10), rint(15, 17), rint(22, 24)];
      s.disasters = ids.map((id, i) => ({ id, start: starts[i], len: rint(D.DISASTERS[id].len[0], D.DISASTERS[id].len[1]) }));
    },
    disasterOn(day) { const s = this.s; if (!s || !s.disasters) return null; return s.disasters.find(q => day >= q.start && day < q.start + q.len) || null; },
    disaster(day) { const s = this.s; if (!s || s.phase !== 'survival') return null; const x = this.disasterOn(day == null ? s.sDay : day); return x ? x.id : null; },
    disasterKnown() { return !!(this.s.perks.forecast || this.radarLevel() >= 3); },
    async disasterMorning() {
      const s = this.s; const id = this.disaster(); const prev = s.sDay > 1 ? this.disaster(s.sDay - 1) : null;
      if (id && id !== prev) {
        const X = D.DISASTERS[id]; const q = this.disasterOn(s.sDay);
        this.io.sfx('outbreak');
        this.log(`${X.icon} Disaster strikes: ${X.name} (lasts ${q.len} ${(q.len) == 1 ? 'day' : 'days'})`, 'big');
        await this.sys(`[Disaster strikes · ${X.name}]\n\n${X.text}\n\n${X.effect}\n\nExpected to last ${q.len} ${(q.len) == 1 ? 'day' : 'days'}.`);
      } else if (!id && prev) this.log(`${D.DISASTERS[prev].icon} ${D.DISASTERS[prev].name} has finally passed.`, 'good');
      const next = this.disaster(s.sDay + 1);
      if (next && next !== id) {
        const q = this.disasterOn(s.sDay + 1);
        if (this.disasterKnown()) this.log(`[sys]⚠ Disaster warning: starting tomorrow, "${D.DISASTERS[next].name}", lasting ${q.len} ${(q.len) == 1 ? 'day' : 'days'}.`);
        else this.log(D.DISASTERS[next].omen, 'dim');
      }
      if (id === 'cold') s.flags.coldTonight = true;
      if (id === 'heat') {
        this.morale(-1);
        if (!s.perks.freeze && s.opened.food > 0) { const n = Math.ceil(s.opened.food * 0.3); s.opened.food -= n; if (n) this.log(`🤢 In the heat, opened food went bad: ${n} ${(n) == 1 ? 'portion' : 'portions'}.`, 'bad'); }
      }
    },

    // ======================= 晶核 & 异能 =======================
    gainCores(n, why) {
      const s = this.s; n = Math.max(0, Math.round(n || 0)); if (!n) return;
      s.cores = (s.cores || 0) + n; s.stats.cores = (s.stats.cores || 0) + n;
      if (!s.flags.coreSeen) { s.flags.coreSeen = true; s.flags.coreTip = true; }
      this.log(`💎 ${why ? why + ':' : ''} Cores +${n} (total ${s.cores})`, 'sys'); this.io.sfx('ding');
    },
    async coreTip() {
      const s = this.s; if (!s.flags.coreTip) return; s.flags.coreTip = false;
      await this.sys('The Host has obtained [cores].\n\nCores are crystallized energy formed in zombie brains, in four tiers: ⚪Tier 1, 🔵Tier 2, 🟣Tier 3, 🟡Tier 4. The stronger the zombie, the higher the tier.\n\nAbsorb 3 Tier 1 cores to awaken an ability (System Shop → "Cores"); advancing it needs higher-tier cores — go out and clear the threats on the radar.\nCores you don\'t need can also be traded for points.');
    },
    abilityLv(id) { const a = this.s && this.s.ability; return a && a.id === id ? a.lv : 0; },
    async awaken(id) {
      const s = this.s; if (this.busy || !s || !D.ABILITIES[id]) return;
      const cur = s.ability; const lv = cur ? cur.lv : 0;
      if (cur && cur.id !== id) { this.io.toast('A person can only awaken one ability'); return; }
      if (lv >= 3) return;
      const cost = D.ABILITY_COST[lv];
      if ((s.cores || 0) < cost) { this.io.toast(`Needs ${cost} ${(cost) == 1 ? 'core' : 'cores'}`); return; }
      this.busy = true;
      try {
        s.cores -= cost; s.ability = { id, lv: lv + 1 };
        const A = D.ABILITIES[id];
        if (id === 'mind' && lv + 1 >= 2) s.team.forEach(m => { m.knownAs = m.nature; });
        this.io.sfx('glitch');
        this.log(`${A.icon} ${lv === 0 ? 'Ability awakened' : 'Ability advanced'}: ${A.name} Lv${lv + 1}—${A.desc[lv]}`, 'sys');
        await this.io.system(lv === 0 ? `${cost} ${(cost) == 1 ? 'core' : 'cores'} melt in your palm, and an icy energy floods your veins...\n\n[Ability awakened: ${A.name}]\n${A.desc[0]}` : `[Ability advanced: ${A.name} Lv${lv + 1}]\n\n${A.desc[lv]}`);
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    async coresToPoints(n) {
      const s = this.s; if (this.busy || !(s.cores > 0)) return;
      n = Math.max(1, Math.min(s.cores, Math.floor(n || 1)));
      s.cores -= n; this.points(8 * n, `Cores traded ×${n}`); this.refresh(); this.save();
    },
    abilityBonus(kind) {
      const a = this.s && this.s.ability; if (!a) return 0;
      if (kind === 'fireballs') return a.id === 'fire' ? AB.fireballs[a.lv] : 0;
      return a.id === kind && AB[kind] ? AB[kind][a.lv] : 0;
    },

    // ======================= 签到 & 特惠 =======================
    dayKey() { const s = this.s; return s.phase === 'prep' ? 'p' + s.day : 's' + s.sDay; },
    signinState() {
      const s = this.s; const si = s.signin || { last: null, streak: 0 };
      const ok = (s.phase === 'prep' || s.phase === 'survival') && si.last !== this.dayKey();
      const prevKey = s.phase === 'prep' ? 'p' + (s.day - 1) : (s.sDay === 1 ? 'p' + CONFIG.prepDays : 's' + (s.sDay - 1));
      const next = ok ? (si.last === prevKey ? si.streak + 1 : 1) : si.streak;
      return { can: ok, streak: si.streak, next, reward: this.signinReward(next) };
    },
    signinReward(n) {
      const r = { points: 8 + Math.min(n, 7) * 2 };
      if (n % 3 === 0) { r.food = 5; r.water = 5; }
      if (n % 7 === 0) { r.cores = 1; r.points += 20; }
      return r;
    },
    async signIn() {
      const s = this.s; if (this.busy || !s) return null;
      const st = this.signinState(); if (!st.can) return null;
      s.signin = { last: this.dayKey(), streak: st.next };
      const r = st.reward;
      this.points(r.points, `Check-in · streak day ${st.next} `);
      if (r.food) this.addFood(r.food);
      if (r.water) this.addWater(r.water);
      if (r.cores) this.gainCores(r.cores, '7-day check-in');
      this.refresh(); this.save();
      return r;
    },
    shopAllowed(it) {
      const s = this.s;
      if ((s.shopBought[it.id] || 0) >= it.limit) return false;
      if (it.prepOnly && s.phase !== 'prep') return false;
      if (it.survOnly && s.phase !== 'survival') return false;
      if (it.need && !s.perks[it.need]) return false;
      return it.id !== 'truth';
    },
    todayDeals() {
      const s = this.s; const key = this.dayKey();
      if (!s.deals || s.deals.key !== key) {
        const pool = SHOP.filter(it => this.shopAllowed(it)).map(it => it.id).sort(() => Math.random() - 0.5);
        s.deals = { key, ids: pool.slice(0, 2) };
      }
      return s.deals.ids;
    },
    isDeal(id) { const s = this.s; return !!(s && s.deals && s.deals.key === this.dayKey() && s.deals.ids.indexOf(id) >= 0); },
    async openBox() {
      const r = Math.random(); let got;
      const pick = a => a[Math.floor(Math.random() * a.length)];
      if (r < 0.26) { this.add('biscuit', 1); got = 'Compressed biscuits ×1'; }
      else if (r < 0.42) { this.add('bucket', 2); got = 'Water jug ×2'; }
      else if (r < 0.54) { this.add('firstaid', 1); this.add('antibiotic', 1); got = 'First-aid kit + antibiotics'; }
      else if (r < 0.64) { this.add('ammo', 1); got = 'Ammo ×1 box'; }
      else if (r < 0.72) { const k = pick(['gasmask', 'walkie', 'flashlight', 'raincoat', 'sleepbag', 'lantern']); this.add(k, 1); got = ITEMS[k].name; }
      else if (r < 0.8) { const k = pick(['machete', 'axe', 'spear']); this.add(k, 1); got = ITEMS[k].name; }
      else if (r < 0.87) { this.add('cigarette', 2); got = 'Liquor & cigarettes ×2'; }
      else if (r < 0.93) { this.gainCores(1, 'Mystery box'); got = 'Core ×1'; }
      else if (r < 0.97) { this.add('gold', 1); got = 'Gold bar ×1'; }
      else { this.add('shotgun', 1); this.add('ammo', 1); got = 'Shotgun + ammo (jackpot!)'; }
      this.io.sfx(r >= 0.97 ? 'ssr' : 'ding');
      await this.io.system(`[Mystery box]\n\nInside: ${got}`);
    },

    // ======================= 自定义行动（雷达、房间） =======================
    async runCustom(cost, fn) {
      const s = this.s; if (this.busy || !s) return;
      cost = cost || {};
      if (s.phase === 'survival' && (cost.ap || 0) > s.ap) { this.io.toast('No action points left today'); return; }
      if (s.phase === 'prep' && (cost.slots || 0) > this.slotsLeft()) { this.io.toast('Not enough time today'); return; }
      if (cost.stamina && s.stamina < cost.stamina) { this.io.toast('Not enough stamina'); return; }
      this.busy = true;
      try {
        const phase = s.phase;
        const r = await fn();
        if (r !== false && s.phase === phase) {
          if (phase === 'survival') s.ap = Math.max(0, s.ap - (r && r.ap != null ? r.ap : (cost.ap || 0)));
          else this.useSlots(r && r.slots != null ? r.slots : (cost.slots || 0));
          if (cost.stamina) this.stam(-cost.stamina);
        }
        this.refresh();
        if (r !== false && (cost.ap || cost.slots)) await this.after({ id: 'custom', noEvent: !cost.slots }, phase);
        else if (r !== false && phase === 'survival') await this.checkDeath();
      } finally {
        this.busy = false;
        if (this.s && this.s.phase !== 'ending') this.save();
        if (this.s) this.refresh();
      }
    },
    actScav(k, opts) { this._scavTarget = { k, opts: opts || {} }; return this.act('scav').finally(() => { this._scavTarget = null; }); },

    // ======================= 雷达 =======================
    radarLevel() { const s = this.s; if (!s) return 1; if (s.perks.radar3) return 3; if (s.perks.radar || this.abilityLv('mind') >= 1) return 2; return 1; },
    rollRadarDay() {
      const s = this.s; const lv = this.radarLevel();
      s.caches = (s.caches || []).filter(c => s.sDay - c.day < 2 && !c.taken);
      if (s.sDay >= 6 && Math.random() < 0.18) s.caches.push({ id: s.uid++, kind: 'drop', a: rint(0, 359), d: 0.35 + Math.random() * 0.5, day: s.sDay });
      if (lv >= 3 && Math.random() < 0.45) s.caches.push({ id: s.uid++, kind: 'cache', a: rint(0, 359), d: 0.25 + Math.random() * 0.6, day: s.sDay });
      const sites = Object.keys(SCAV).filter(k => s.sDay >= SCAV[k].unlock && (!SCAV[k].needFlag || s.flags[SCAV[k].needFlag]) && SCAV[k].ap <= 1);
      if (Math.random() < 0.35 && sites.length) s.today.life = this.pick(sites);
    },
    radarData() {
      const s = this.s; const lv = this.radarLevel(); const blips = [];
      const B = (o, a, d) => { const p = polar(a, d); blips.push(Object.assign({ x: p.x, y: p.y, a, d }, o)); };
      const opt = (id, label, desc) => { const a = ACT[id]; const why = a ? this.reason(a) : 'Not now'; return { id: 'act:' + id, label, desc, disabled: !!why, reason: why === 'hidden' ? 'Not now' : why }; };
      const surv = s.phase === 'survival';
      if (s.phase === 'prep' || s.phase === 'intro') {
        Object.keys(STORE_POS).forEach(k => {
          const st = STORES[k]; const [a, d] = STORE_POS[k];
          B({ id: 'store:' + k, kind: 'store', label: st.name, icon: st.icon, sub: [st.desc, `Takes ${st.slots} h ${st.stamina ? ` · stamina ${st.stamina}` : ''}${st.mult ? ` · ${Math.round(st.mult * 10)} % price` : ''}`],
            acts: [opt('shop_' + k, 'Go shopping', st.big ? 'Needs a truck or pickup' : '')] }, a, d);
        });
        const w = this.workInfo();
        if (s.job !== 'quit') {
          const acts = [opt('work', w.act, `${w.slots} h`)];
          if (s.job === 'employed') acts.push(opt('resign', 'Go resign', ''));
          if (this.finance().receivable) acts.push(opt('collect', 'Collect payment', this.fmt(this.finance().receivable)));
          B({ id: 'work', kind: 'poi', label: w.place, icon: this.jobCard() ? this.jobCard().icon : '🏢', sub: [w.desc, w.type === 'employee' ? `Boss: ${w.boss}` : 'No boss, you call the shots'], acts }, 305, 0.3);
        }
        B({ id: 'bank', kind: 'poi', label: 'Bank', icon: '🏦', sub: ['Borrow as much as you can while your credit is still good.'], acts: [opt('bank', 'Apply for a credit loan', this.finance().bank ? this.fmt(this.finance().bank) : ''), opt('loan', 'Online loans', this.fmt(this.finance().online[1])), opt('credit', 'Max out credit cards', this.fmt(this.finance().credit))] }, 350, 0.22);
        const N = Object.keys(NPC_POS).filter(k => !(k === 'mom' && s.flags.noFamily)).map(k => {
          const keys = k === 'mom' ? ['mom', 'dad'] : [k];
          const acts = keys.filter(x => ACT['npc_' + x] && this.npcUseful(x)).map(x => opt('npc_' + x, `Contact ${NPCS[x].name}`, NPCS[x].rel));
          return { k, keys, acts };
        }).filter(o => o.acts.length);
        N.forEach(({ k, keys, acts }) => {
          const [a, d] = NPC_POS[k];
          B({ id: 'npc:' + k, kind: 'npc', label: keys.map(x => NPCS[x].name).join(' & '), icon: NPCS[k].icon, sub: keys.map(x => `${NPCS[x].icon} ${NPCS[x].name} · ${s.npcs[x].believed ? 'already believes you' : 'doesn\'t know about the end yet'}`), acts }, a, d);
        });
        Object.keys(SHELTER_POS).forEach(k => {
          if (s.shelter.id === k) return; const S = SHELTERS[k]; const [a, d] = SHELTER_POS[k];
          B({ id: 'move:' + k, kind: 'shelter', label: S.name, icon: S.icon, sub: [`${(D.PAY && D.PAY[S.pay]) || ''} ¥${S.cost.toLocaleString('en-US')} · defense ${S.def} · warehouse ${S.cap} ${(S.cap) == 1 ? 'slot' : 'slots'}`, S.perk], acts: [opt('move_' + k, 'Move there', `Takes ${S.slots} h`)] }, a, d);
        });
        const n = [0, 3, 6, 10, 16, 24][Math.min(5, s.day)] || 0;
        for (let i = 0; i < n; i++) { const a = 180 + (hash(i, 7) - 0.5) * 110; const d = clamp(1.02 - (s.day - 1) * 0.1 + (hash(i, 3) - 0.5) * 0.25, 0.5, 1); B({ id: 'inf:' + i, kind: 'infect', label: 'Possibly infected', sub: ['The "rabies" from the south... is spreading this way.'] }, a, d); }
        return { lv, phase: 'prep', blips, note: `Prep · day ${s.day} · the infected zone is closing in from the south` };
      }
      // ---- 生存期 ----
      const power = this.scavPower();
      Object.keys(SCAV).forEach(k => {
        const v = SCAV[k]; if (s.sDay < v.unlock || (v.needFlag && !s.flags[v.needFlag])) return;
        const pos = SITE_POS[k] || [hash(k.length, 3) * 360, 0.6]; const st = this.siteStock(k);
        const d = this.scavDanger(k); const risk = power >= d * 1.2 ? 'Safe' : power >= d ? 'Risky' : power >= d * 0.7 ? 'Dangerous' : 'Deadly';
        const why = v.ap > s.ap ? `Needs ${v.ap} AP` : this.reason(ACT.scav);
        B({ id: 'site:' + k, kind: 'site', label: v.name, icon: v.icon, stock: st, sub: [`Danger ${d} (${risk}) · your power ${power}`, `Supplies ${Math.round(st * 100)}%${s.scavVisits[k] ? ` · scavenged ${s.scavVisits[k]} ${(s.scavVisits[k]) == 1 ? 'time' : 'times'}` : ''}`, v.desc],
          acts: [{ id: 'scav:' + k, label: `Go scavenge (${v.ap} AP)`, desc: '', disabled: !!why, reason: why === 'hidden' ? 'Not now' : why }] }, pos[0], pos[1]);
      });
      if (lv >= 2 && s.today.life && SITE_POS[s.today.life]) {
        const [a, d] = SITE_POS[s.today.life]; const v = SCAV[s.today.life]; const why = v.ap > s.ap ? 'No action points' : this.reason(ACT.scav);
        B({ id: 'life:' + s.today.life, kind: 'life', label: 'Life signal', icon: '💓', sub: [`${v.name} A living heartbeat signal nearby.`, 'Scavenge there and you\'re sure to meet a survivor (if the run goes well).'],
          acts: [{ id: 'rescue:' + s.today.life, label: 'Go rescue', desc: `${v.ap} action point`, disabled: !!why, reason: why === 'hidden' ? 'Not now' : why }] }, a + 6, d + 0.04);
      }
      // 尸群
      const prog = (CONFIG.survivalAP - s.ap) / CONFIG.survivalAP;
      const tide = s.sDay % 7 === 0;
      const nh = clamp(Math.round(s.tonight / 9), 3, 18) * (tide ? 2 : 1);
      const base = hash(s.sDay, 1) * 360;
      for (let i = 0; i < nh; i++) {
        const a = base + (tide ? (hash(i, 2) - 0.5) * 70 : hash(i, s.sDay) * 360);
        let d = (0.3 + hash(i, s.sDay + 9) * 0.65) * (1 - 0.35 * prog);
        if (lv < 2 && d > 0.32) continue;
        B({ id: 'horde:' + i, kind: 'horde', label: lv >= 2 ? (tide ? 'Horde' : 'Wandering horde') : 'Unknown target', sub: lv >= 2 ? [`Tonight's zombie strength is about ${s.tonight} (your defense ${this.defense()})`, tide ? 'A horde is surging this way!' : 'After dark they gather wherever there\'s light and noise.'] : ['Radar level too low to tell what it is.', ' (Get the "Doomsday Radar" in the System Shop to identify hordes)'], drift: 0.004 + hash(i, 4) * 0.006 }, a, d);
      }
      if (lv < 2) for (let i = 0; i < 5; i++) B({ id: 'noise:' + i, kind: 'noise', label: 'Static' }, hash(i, s.sDay + 3) * 360, 0.45 + hash(i, 5) * 0.5);
      (s.caches || []).forEach(c => {
        if (c.taken || (c.kind === 'cache' && lv < 3)) return;
        B({ id: 'cache:' + c.id, kind: c.kind === 'drop' ? 'drop' : 'cache', label: c.kind === 'drop' ? 'Airdrop' : 'Hidden cache', icon: c.kind === 'drop' ? '🪂' : '📦',
          sub: c.kind === 'drop' ? ['A parachute is snagged on a rooftop. Others have seen it too.', 'Good for two days'] : ['The omniscient radar picked up a cache no one has found.', 'Good for two days'],
          acts: [{ id: 'cache:' + c.id, label: 'Go retrieve it (1 AP)', desc: 'Stamina -20', disabled: s.ap < 1 || s.stamina < 20, reason: s.ap < 1 ? 'No action points' : 'Not enough stamina' }] }, c.a, c.d);
      });
      if (s.flags.gangKnown && !s.flags.gangDone) B({ id: 'gang', kind: 'gang', label: 'Black Tiger Gang hideout', icon: '🏴', sub: ['The old cold-storage plant in the south of the city. Everything they\'ve stolen is piled up there.', `Their strength about ${this.gangPower()}, yours ${this.teamPower()}`],
        acts: [{ id: 'raid', label: 'Raid (2 AP)', desc: 'A whole day, stamina -30; win and you take back a lot', disabled: s.ap < 2 || s.stamina < 30, reason: s.ap < 2 ? 'Needs 2 action points' : 'Not enough stamina' }] }, 200, 0.7);
      if (s.flags.rescueKnown) B(s.sDay <= CONFIG.evacDay
        ? { id: 'rescue', kind: 'rescue', label: 'Rescue point', icon: '🚁', sub: ['City East Stadium: first evacuation.', `Day ${CONFIG.evacDay} (in ${Math.max(0, CONFIG.evacDay - s.sDay)} ${(Math.max(0, CONFIG.evacDay - s.sDay)) == 1 ? 'day' : 'days'} left)`] }
        : { id: 'rescue', kind: 'rescue', label: 'Last evacuation point', icon: '✈️', sub: ['International airport: last evacuation.', `Day ${CONFIG.surviveDays} (in ${Math.max(0, CONFIG.surviveDays - s.sDay)} ${(Math.max(0, CONFIG.surviveDays - s.sDay)) == 1 ? 'day' : 'days'} left)`] }, 90, 0.92);
      if (lv >= 3 && s.today.spySignal) {
        const m = this.memUid(s.today.spySignal);
        if (m && m.knownAs !== 'spy') B({ id: 'spy', kind: 'spy', label: 'Suspicious signal', icon: '📶', sub: ['At 3 a.m., someone sent a signal from inside the base.'], acts: [{ id: 'probe', label: 'Trace the signal', desc: 'Free, once a day', disabled: !!s.today.probed, reason: 'Already traced today' }] }, 130, 0.07);
      }
      if (this.disasterKnown()) {
        for (let k = 1; k <= 3; k++) {
          const q = this.disasterOn(s.sDay + k);
          if (q && q.start === s.sDay + k) { const X = D.DISASTERS[q.id]; B({ id: 'front:' + q.id, kind: 'front', label: `${X.name} front`, icon: X.icon, sub: [`${k} arrives in days, lasting ${q.len} ${(q.len) == 1 ? 'day' : 'days'}.`, X.effect.split('\n')[0]] }, hash(q.start, 2) * 360, 0.98 - k * 0.04); break; }
        }
      }
      const dis = this.disaster();
      return { lv, phase: 'survival', blips, tide, dis, note: `Day ${s.sDay} · Radar Lv${lv}${dis ? ` · ${D.DISASTERS[dis].icon}${D.DISASTERS[dis].name} ongoing` : ''}${tide ? ' · ⚠ Horde night' : ''}` };
    },
    gangPower() { const s = this.s; return Math.round((60 + s.sDay * 2) * (s.flags.gangWeak && s.sDay <= s.flags.gangWeak ? 0.6 : 1)); },
    async radarDo(act) {
      const s = this.s; if (!s || this.busy) return;
      const [k, v] = act.split(':');
      if (k === 'act') return this.act(v);
      if (k === 'scav') return this.actScav(v);
      if (k === 'rescue') return this.actScav(v, { life: true });
      if (k === 'cache') return this.runCustom({ ap: 1, stamina: 20 }, () => this.doCache(+v));
      if (k === 'raid') return this.runCustom({ ap: 2, stamina: 30 }, () => this.doRaid());
      if (k === 'probe') {
        if (s.today.probed) return; s.today.probed = 1;
        const m = this.memUid(s.today.spySignal);
        if (m && Math.random() < 0.6) { this.log(`📡 Signal source traced to... ${m.name}'s bunk.`, 'event'); this.reveal(m); }
        else this.log('📡 The signal is too weak; all you know is it\'s inside the base.', 'dim');
        this.refresh(); this.save();
      }
    },
    async doCache(id) {
      const s = this.s; const c = (s.caches || []).find(x => x.id === id && !x.taken); if (!c) return false;
      c.taken = true;
      this.log(c.kind === 'drop' ? '🪂 You make your way to where the airdrop came down.' : '📦 You find the cache the radar marked.');
      if (this.trial(22 + s.sDay)) {
        if (c.kind === 'drop') { this.add('biscuit', 2); this.add('firstaid', 1); this.add(Math.random() < 0.5 ? 'ammo' : 'bolts', 1); this.addWater(4); this.log('Compressed biscuits, first-aid kits, ammo, drinking water — a military-standard supply crate!', 'good'); }
        else { const pool = ['can', 'diesel', 'battery', 'antibiotic', 'tissue', 'cigarette', 'firewood', 'raincoat']; for (let i = 0; i < 3; i++) this.add(this.pick(pool), 1); this.addFood(4); this.log('A forgotten basement, stacked with unopened boxes.', 'good'); }
        this.points(10, 'Radar treasure hunt');
      } else { this.hurt('player', rint(10, 20), 'zombie'); this.addFood(2); this.log('Someone got there first and drew a horde. You only grabbed a little.', 'bad'); }
      return { ap: 1 };
    },
    async doRaid() {
      const s = this.s; const enemy = this.gangPower(); const me = this.teamPower() * (0.7 + Math.random() * 0.6) + this.scavPower() * 0.3;
      this.log('🏴 You slip into the old cold-storage plant in the south...', 'event');
      if (me >= enemy) {
        s.flags.gangDone = true; s.flags.exposed = false; s.stats.kills += 8;
        if (this.facFall && s.fac && s.fac.tiger && !s.fac.tiger.dead) this.facFall('tiger');
        this.addFood(20); this.addWater(10); this.add('ammo', 2); this.add('cigarette', 3); this.add('gold', 1); this.gainCores(2, 'The gang\'s stockpile');
        this.points(80, 'Took down the Black Tiger Gang'); this.morale(15);
        this.log('The Black Tiger Gang scatters. The cold storage is piled with everything they stole this month — and now it\'s yours.', 'good');
      } else {
        this.hurt('all', rint(15, 28), 'fight'); this.morale(-12);
        this.log('There are too many of them. You drag your wounded back home.', 'bad');
      }
      return { ap: 2 };
    },

    // ======================= 房间互动 =======================
    roomOpts(hot) {
      const s = this.s; const surv = s.phase === 'survival'; const prep = s.phase === 'prep';
      const T = s.today || {}; const F = s.flags;
      const opts = [];
      const day = k => !!T['r_' + hot + '_' + k];
      const once = k => !!F['r_' + hot + '_' + k];
      const o = (key, label, desc, x) => opts.push(Object.assign({ key, label, desc: desc || '' }, x || {}));
      const team = s.team.length;
      switch (hot) {
        case 'bed':
          if (prep) { o('nap', 'Take a nap', '1 h · stamina +30', { act: 'nap' }); o('sleep', 'End the day', 'Go straight to night', { act: 'sleep' }); }
          if (surv) { o('srest', 'Lie down and rest', '1 action · stamina +45, health +8, morale +4', { act: 'srest' }); o('send', 'End the day', 'Go to night', { act: 'send' }); }
          o('under', 'Look under the bed', 'Only once', { once: 'game', used: once('under'), run: () => {
            if (prep) { this.raise(2000, 'An old red envelope under the bed'); this.log('A squashed red envelope your aunt slipped you last New Year.'); }
            else { this.addFood(3); this.log('Under the bed: two packs of expired instant noodles and a pack of biscuits. Expired? There\'s no such thing at the end of the world.', 'good'); } } });
          break;
        case 'kitchen':
          if (prep) {
            o('cook', 'Cook yourself a meal', '1 h · stamina +20', { cost: { slots: 1 }, daily: true, used: day('cook'), run: () => { this.stam(20); this.log('You make yourself a bowl of noodles with an egg. It might be the last freshly cooked bowl you ever have.'); } });
            o('fill', 'Fill every pot and pan with water', '1 h · +4 water', { cost: { slots: 1 }, once: 'game', used: once('fill'), run: () => { this.addWater(4); s.ds.water += 4; this.log('Pots, basins, kettles, empty bottles... everything that holds water is full.', 'good'); } });
          }
          if (surv) {
            const why = this.foodTotal() < 3 ? 'Not enough food' : (s.dark && !this.count('stove')) ? 'No power and no camping stove' : null;
            o('meal', 'Cook a hot meal', `Uses 3 food: morale +6, team health +4, loyalty +1${this.hasSkill('cook') ? ' (with a cook, morale +4 more)' : ''}`, { daily: true, used: day('meal'), why, run: () => {
              this.useFood(3); this.morale(6 + (this.hasSkill('cook') ? 4 : 0) + (F.feastRecipe ? 2 : 0)); this.healAll(4); this.loyalAllSoft(1);
              this.log(this.pick(['A steaming pot of stew. Everyone gathers around it; nobody talks, there\'s only the sound of slurping.', 'Fried rice with canned meat. The smell fills the whole flat.', 'You make a pot of spicy hotpot with the last of the seasoning. It\'s so hot everyone\'s eyes are streaming.']), 'good'); } });
          }
          break;
        case 'bath':
          if (prep) o('fill', 'Fill the bathtub', '1 h · +6 water (once only)', { cost: { slots: 1 }, once: 'game', used: once('fill'), run: () => { this.addWater(6); s.ds.water += 6; this.log('Over the rush of water you remember what the novels say: the last tub of water before the taps run dry can save your life.', 'good'); } });
          if (surv) o('wash', 'Take a bath', 'Uses 2 water: morale +8, health +2 (once every three days)', { why: this.waterTotal() < 2 ? 'Not enough water' : (s.sDay - (F.lastBath || -9) < 3 ? 'Water\'s too precious; wait a couple of days' : null), run: () => {
            F.lastBath = s.sDay; this.useWater(2); this.morale(this.disaster() === 'heat' ? 12 : 8); this.healAll(2);
            this.log('Two portions of water and a towel. There\'s no greater luxury at the end of the world.', 'good'); } });
          o('mirror', 'Look in the mirror', '', { daily: true, used: day('mirror'), run: () => {
            const lines = s.hp < s.hpMax * 0.4 ? 'The face in the mirror is sallow, eyes sunken.' : surv && s.sDay > 15 ? 'Stubble everywhere, but your eyes are brighter than before.' : 'The person in the mirror is still just an ordinary office worker. But only you know what the world will look like in five days.';
            this.log(`🪞 ${lines}`); this.morale(1); } });
          break;
        case 'sofa':
          if (prep) o('phone', 'Scroll your phone', 'See what\'s going on in the world', { daily: true, used: day('phone'), run: () => { this.log(`📱 ${this.newsLine()}`); this.stam(3); } });
          if (surv) o('chat', 'Sit down and talk', team ? 'Whole team loyalty +2 (up to 75), morale +3; you might hear someone\'s story' : 'You\'re alone; who would you talk to?', { daily: true, used: day('chat'), why: team ? null : 'It\'s just you', run: () => {
            this.loyalAllSoft(2); this.morale(3); const m = this.pick(s.team); m.talks++;
            const B = D.BIOS[m.key] || D.BIOS[m.name];
            const page = B && B.pages[Math.min(B.pages.length - 1, m.talks >= 2 && (m.loyal >= 60 || m.talks >= 2) ? 1 : 0)];
            this.log(`🛋️ Everyone sits around together. ${m.name} tells their story:`, 'event'); if (page) this.log(page, 'dim'); } });
          break;
        case 'desk':
          if (prep) {
            o('plan', 'Make a hoarding list', 'See what\'s still missing', { daily: true, used: day('plan'), run: () => this.planAdvice() });
            o('read', 'Read "The Doomsday Survival Handbook"', '2 h · up to two books', { cost: { slots: 2 }, why: (F.books || 0) >= 2 ? 'You\'ve read all the books' : null, run: () => {
              F.books = (F.books || 0) + 1; s.ds.trained++;
              if (F.books === 1) { s.skills.firstaid++; this.log('📕 You finish "Wilderness First Aid". First aid +1.', 'good'); }
              else { s.skills.combat++; this.log('📗 You finish "Urban Survival and Combat" and spend the afternoon sparring with the air. Fighting +1.', 'good'); } } });
          }
          if (surv) o('diary', 'Write in your diary', 'Morale +2', { daily: true, used: day('diary'), run: () => { this.morale(2); this.log(`📓 ${this.diaryLine()}`, 'dim'); } });
          o('photo', 'Look at the family photo', '', { daily: true, used: day('photo'), run: () => {
            const fam = this.mem('mom') || this.mem('dad');
            if (fam) this.log('🖼️ Everyone in the family photo is right here with you. You wipe the frame and put it back on the desk.', 'good');
            else if (F.parentsLost) this.log('🖼️ In the photo, Mom and Dad are smiling. You turn the frame face down.', 'dim');
            else this.log('🖼️ Taken last Spring Festival. You promised them you\'d be home for New Year this year.');
            if (surv) this.morale(fam ? 3 : 1); else this.stam(5); } });
          break;
        case 'table':
          if (surv) {
            const label = { normal: 'Normal', half: 'Half', feast: 'Feast' }[s.ration || 'normal'];
            o('ration', `Rationing (now: ${label})`, 'Half saves 40% food but hurts morale; feast is the opposite', { run: () => this.chooseRation() });
            o('meeting', 'Hold a family meeting', team ? 'Morale +2, team loyalty +1; if someone\'s hiding something, they might slip up' : 'It\'s just you', { daily: true, used: day('meeting'), why: team ? null : 'It\'s just you', run: () => {
              this.morale(2); this.loyalAllSoft(1);
              const sus = s.team.filter(m => m.nature !== 'good' && m.knownAs !== m.nature && D.NATURE_TELLS[m.nature]);
              if (sus.length && Math.random() < 0.5) { const m = this.pick(sus); this.log(`🗒️ During the meeting, ${this.pick(D.NATURE_TELLS[m.nature]).replace(/TA/g, m.name)}`, 'event'); }
              else this.log('🗒️ You assign watch shifts and count the supplies. Everyone feels a little steadier.', 'good'); } });
          } else o('dinner', 'Eat dinner alone', '', { daily: true, used: day('dinner'), run: () => { this.log('One person, one set of bowls. In a few days this table will be full — hopefully.', 'dim'); this.stam(5); } });
          break;
        case 'plant':
          o('water', 'Water the plant', '', { daily: true, used: day('water'), run: () => {
            if (surv && this.disaster() === 'heat') this.log('🪴 The leaves have curled up. You pour your washing water into the pot.');
            else this.log(surv ? '🪴 The pothos is somehow still alive. That\'s nice.' : '🪴 You water the pothos. It has no idea what\'s coming in five days.');
            if (surv) this.morale(1); } });
          break;
        case 'cabinet':
          o('search', 'Search the cabinet', 'Only once', { once: 'game', used: once('search'), run: () => { this.add('battery', 1); this.add('coldmed', 1); this.log('At the very back of the drawer: a car battery and a box of cold medicine.', 'good'); } });
          break;
        case 'tv':
          if (prep) o('news', 'Watch the news', '', { daily: true, used: day('news'), run: () => this.log(`📺 ${this.tvLine()}`) });
          else o('snow', 'Smack the TV', '', { daily: true, used: day('snow'), run: () => {
            if (!s.dark && this.hasSkill('tech') && !F.tvBroadcast) { F.tvBroadcast = true; s.radio += 1; this.log('📺 The tech whiz fiddles with it for ages, and suddenly a line appears on the static: "Emergency broadcast · First rescue arrives on day 30".', 'good'); }
            else this.log('📺 Static, hissing.'); } });
          break;
        case 'window':
          if (prep) o('look', 'Look out the window', '', { daily: true, used: day('look'), run: () => this.log(`🪟 ${this.windowLine()}`) });
          if (surv) o('scope', 'Watch with binoculars', 'Estimate tonight\'s horde; you might spot something', { daily: true, used: day('scope'), run: () => {
            const est = Math.round(s.tonight * (0.85 + Math.random() * 0.3) / 5) * 5;
            this.log(`🔭 You count the zombies in the street. Tonight's horde is about ${est} (your defense ${this.defense()}).`, 'event');
            if (!s.today.life && Math.random() < 0.3) { this.rollLife(); if (s.today.life) this.log(`🔭 On a distant ${SCAV[s.today.life].name} rooftop, someone is waving clothes! (A life signal will show on the radar)`, 'good'); } } });
          break;
        case 'door':
          if (surv) { o('sfort', 'Fortify', '1 action', { act: 'sfort' }); o('guard', 'Set up night defenses', '1 action · defense tonight +12', { act: 'guard' }); }
          o('peek', 'Look through the peephole', '', { daily: true, used: day('peek'), run: () => {
            if (surv) this.log(F.exposed ? '👁️ Someone is lurking in the stairwell, peering this way; when the peephole goes dark, they turn and run.' : this.pick(['👁️ The stairwell is empty except for a fly.', '👁️ A zombie is turning in circles at the end of the stairwell.', '👁️ The door across the hall is open a crack; it\'s pitch black inside.']), F.exposed ? 'bad' : 'dim');
            else this.log(this.pick(['👁️ A courier is stacking boxes in the stairwell.', '👁️ Uncle Zhou across the hall is coming back with groceries.', '👁️ Auntie Wang downstairs is gossiping about you.'])); } });
          break;
        case 'store':
          o('stock', 'Take stock', 'See how many days each thing will last', { ui: 'stock' });
          o('tidy', 'Organize the shelves', `${prep ? '1 h' : 'Stamina -15'} · warehouse +2 slots (up to +10)`, { cost: prep ? { slots: 1 } : { stamina: 15 }, daily: true, used: day('tidy'), why: (s.shelter.tidy || 0) >= 10 ? 'It\'s as tidy as it can get' : null, run: () => {
            s.shelter.tidy = (s.shelter.tidy || 0) + 2; s.shelter.bonusCap = (s.shelter.bonusCap || 0) + 2;
            this.log('You restack every box, big on the bottom, small on top. Warehouse +2 slots.', 'good'); } });
          break;
        case 'gen':
          o('check', 'Check the generator', '', { run: () => { this.log(`⚙️ Diesel ${this.count('diesel')} ${(this.count('diesel')) == 1 ? 'barrel' : 'barrels'}; with the batteries, power lasts about ${this.powerDays()} ${(this.powerDays()) == 1 ? 'day' : 'days'}. ${this.count('solar') ? 'The solar panels give steady power every day.' : ''}`); } });
          break;
        case 'radio':
          if (surv && this.count('radio')) o('radio', 'Radio contact', '1 action', { act: 'radio' });
          if (prep) o('listen', 'Scan the frequencies', '', { daily: true, used: day('listen'), run: () => this.log(`📻 ${this.radioLine()}`) });
          break;
        case 'weapons':
          if (surv) o('oil', 'Maintain weapons', 'Stamina -10 · defense tonight +4', { cost: { stamina: 10 }, daily: true, used: day('oil'), run: () => { s.today.oiled = 1; this.log('You sharpen every blade and oil the crossbow strings.', 'good'); } });
          else o('look', 'Check the gear', '', { run: () => this.log(`🗡️ Weapons: ${this.weaponObjs().length}, bolts: ${this.ammoPool('bolts')}, ammo: ${this.ammoPool('ammo')}.`) });
          break;
        case 'farm':
          if (surv && s.farm) o('water', 'Water and fertilize', 'Uses 1 water: 2 more food if it\'s ripe, faster growth if not', { daily: true, used: day('water'), why: this.waterTotal() < 1 ? 'No water' : null, run: () => {
            this.useWater(1);
            if (s.sDay >= s.farmDay + 5) { this.addFood(2); this.log('🥬 The watered leaves look extra lively. 2 more portions harvested.', 'good'); }
            else { s.farmDay--; this.log('🌱 The seedlings drank their fill and seem a bit taller.', 'good'); } } });
          else o('look', 'Look at the plot', '', { run: () => this.log(s.farm ? 'The plot is growing.' : 'An empty patch. Dig it with seeds after the outbreak ("Dig a vegetable plot").') });
          break;
        case 'hens':
          o('feed', 'Feed the hens and collect eggs', '', { daily: true, used: day('feed'), run: () => {
            if (surv && SHELTERS[s.shelter.id].yard) { this.addFood(1); this.log('🥚 There\'s still a warm egg hidden in the nest.', 'good'); }
            else this.log('🐔 The hens cluck and circle your feet.'); } });
          break;
        case 'pet':
          if (F.cat || F.dog) o('pet', F.cat ? 'Pet the cat' : 'Pet the dog', '', { daily: true, used: day('pet'), run: () => { this.log(F.cat ? '🐈 Tuntun rolls over and purrs.' : '🐕 Momo rests his head on your knee, tail thumping on the floor.', 'good'); if (surv) this.morale(3); else this.stam(5); } });
          break;
        case 'calendar':
          o('cal', 'Check the schedule', 'Hordes, disasters, rescue day', { ui: 'calendar' });
          break;
        case 'clock':
          o('time', 'Check the time', '', { run: () => this.log(surv ? '⏰ The clock stopped at 8 a.m. on the morning of the end. You haven\'t fixed it.' : `⏰ ${8 + s.slot}:00. Doomsday in ${Math.max(0, (6 - s.day) * 24 - s.slot)} ${(Math.max(0, (6 - s.day) * 24 - s.slot)) == 1 ? 'hour' : 'hours'}.`) });
          break;
        case 'well':
          if (surv) o('draw', 'Draw a bucket from the well', 'Stamina -10', { cost: { stamina: 10 }, daily: true, used: day('draw'), run: () => { const n = this.disaster() === 'cold' ? 1 : 2; this.addWater(n); this.log(n === 1 ? 'The well\'s mouth is frozen; you hack at it for ages to get half a bucket.' : 'The well water is as cold as ever. +2 water.', 'good'); } });
          else o('look', 'Look at the well', '', { run: () => this.log('The old well at the family house, dug in Grandpa\'s day. It has never run dry.') });
          break;
        case 'net':
          if (surv) o('haul', 'Haul in the net', 'Stamina -10', { cost: { stamina: 10 }, daily: true, used: day('haul'), run: () => { if (Math.random() < 0.6) { this.addFood(2); this.log('Two big carp in the net!', 'good'); } else this.log('Just weeds and a plastic bag in the net.', 'dim'); } });
          break;
        case 'helipad':
          if (surv) o('sos', 'Paint a giant SOS', '1 action · rescuers will find you more easily', { cost: { ap: 1 }, once: 'game', used: once('sos'), run: () => { F.sosSign = s.sDay; this.morale(5); this.points(10, 'SOS'); this.log('You paint a ten-meter SOS on the helipad.', 'good'); } });
          break;
        default:
          break;
      }
      opts.forEach(x => {
        if (x.used) { x.disabled = true; x.reason = x.once === 'game' ? 'Already done' : 'Already done today'; }
        else if (x.why) { x.disabled = true; x.reason = x.why; }
        else if (x.act && ACT[x.act]) { const r = this.reason(ACT[x.act]); if (r) { x.disabled = true; x.reason = r === 'hidden' ? 'Not now' : r; } }
        else if (x.cost && x.cost.slots && prep && x.cost.slots > this.slotsLeft()) { x.disabled = true; x.reason = 'Not enough time today'; }
        else if (x.cost && x.cost.ap && surv && x.cost.ap > s.ap) { x.disabled = true; x.reason = 'No action points left'; }
        else if (x.cost && x.cost.stamina && s.stamina < x.cost.stamina) { x.disabled = true; x.reason = 'Not enough stamina'; }
      });
      return opts;
    },
    async roomDo(hot, key) {
      if (this.busy || !this.s) return null;
      const op = this.roomOpts(hot).find(x => x.key === key); if (!op) return null;
      if (op.disabled) { this.io.toast(op.reason || 'Not now'); return null; }
      if (op.act) { await this.act(op.act); return null; }
      if (op.ui) return { ui: op.ui };
      const s = this.s;
      await this.runCustom(op.cost || {}, async () => {
        const r = await op.run();
        if (r === false) return false;
        if (op.once === 'game') s.flags['r_' + hot + '_' + key] = 1;
        else if (op.daily) s.today['r_' + hot + '_' + key] = 1;
        return r;
      });
      return null;
    },
    rollLife() {
      const s = this.s;
      const sites = Object.keys(SCAV).filter(k => s.sDay >= SCAV[k].unlock && (!SCAV[k].needFlag || s.flags[SCAV[k].needFlag]) && SCAV[k].ap <= 1);
      if (sites.length) s.today.life = this.pick(sites);
    },
    async chooseRation() {
      const s = this.s;
      const i = await this.choose('Rationing', `Right now you eat ${1 + s.team.length} food a day. Food lasts ${Math.floor(this.foodTotal() / Math.max(1, 1 + s.team.length))} ${(Math.floor(this.foodTotal() / Math.max(1, 1 + s.team.length))) == 1 ? 'day' : 'days'}.`, [
        { label: 'Normal', desc: 'One portion per person per day' },
        { label: 'Half', desc: 'Saves 40% food; morale -4 and team loyalty -1 per day, but no one starves' },
        { label: 'Feast', desc: 'Eat 30% more; morale +3 a day, team loyalty +1' },
      ], '🍽️');
      s.ration = ['normal', 'half', 'feast'][i] || 'normal';
      this.log(`🍽️ Rationing set to: ${['Normal', 'Half', 'Feast'][i] || 'Normal'}.`, s.ration === 'half' ? 'bad' : 'good');
    },
    planAdvice() {
      const s = this.s; const ppl = 1 + s.team.length + Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker).length;
      const need = [];
      const days = 30; const f = this.foodTotal(), w = this.waterTotal();
      if (f < ppl * days * 0.7) need.push(`Food: ${ppl} ${(ppl) == 1 ? 'person' : 'people'} need about ${ppl * days} ${(ppl * days) == 1 ? 'portion' : 'portions'} to get through the first month; you have ${f} (after that: scavenging, farming, the market)`);
      if (w < ppl * days * 0.5) need.push(`Water: you have ${w} ${(w) == 1 ? 'portion' : 'portions'}; a purifier or rain barrel would help`);
      if (!this.count('generator') && !this.count('solar')) need.push('Power: no generator or solar panel, nights will be pitch black');
      if (this.weaponObjs().length < ppl) need.push(`Weapons: ${ppl} ${(ppl) == 1 ? 'person' : 'people'}, only ${this.weaponObjs().length} ${(this.weaponObjs().length) == 1 ? 'weapon' : 'weapons'}`);
      if (this.count('firstaid') + this.count('antibiotic') < 4) need.push('Medicine: too few first-aid kits and antibiotics');
      if (!this.count('firewood') && !this.count('sleepbag')) need.push('Heating: the novels always have a deep freeze; stock some charcoal and sleeping bags');
      if (!this.count('raincoat') && !this.count('gasmask')) need.push('Raincoats: acid rain burns you if you go out');
      this.log(need.length ? `📝 Hoarding list:\n· ${need.join('\n· ')}` : '📝 Everything on the list is covered. The rest is up to luck.', need.length ? 'event' : 'good');
    },
    newsLine() {
      const d = this.s.day;
      return ['Top trending: a superstar\'s divorce. Trending #47: rabies attacks in a southern city.', '##SouthernRabies passes 100 million views, then gets deleted again. Someone in the comments says "their eyes were grey-white".', 'Residents\' group: "Rice went up at the supermarket downstairs!" "Stock up, I hear there\'ll be a lockdown." "Stop spreading rumors!"', 'Your feed is all panic-buying photos. Someone is showing off a car trunk full of bottled water.', 'Every app is pushing the same rumor denial. The more they deny it, the less anyone believes them.'][Math.min(4, d - 1)];
    },
    tvLine() {
      const d = this.s.day;
      return ['The anchor smiles: "The so-called strange illness going around online is pure rumor. Please don\'t believe or spread rumors."', 'On the news, an expert says "the outbreak is preventable and controllable". In the hospital corridor behind him, someone is being rushed by on a stretcher.', 'A TV channel cuts in: "Residents should reduce outings and avoid non-essential gatherings." Then it goes back to the variety show.', 'Local news: "Some supermarkets in our city have seen panic buying. Supplies are ample; please don\'t panic."', 'Every channel is playing the same rumor-denial video. Halfway through, the signal cuts out for a few seconds.'][Math.min(4, d - 1)];
    },
    windowLine() {
      const d = this.s.day;
      return ['A long line at the breakfast stall downstairs; e-bikes taking kids to school jammed in a row. Everything\'s the same as always.', 'There are a few more ambulance sirens than usual.', 'Someone in the building across is carrying bottled water inside, case after case.', 'Everyone in the street wears a mask and walks fast. There\'s a long line outside the supermarket.', 'The sky is a greyish yellow. Black smoke rises in the distance; nobody goes to put out the fire.'][Math.min(4, d - 1)];
    },
    radioLine() {
      const d = this.s.day;
      return ['Traffic radio: "Morning rush, the East Third Ring Road is jammed..."', 'The music station plays a love song. An amateur station says: "The south is already locked down. Hasn\'t anyone told you?"', 'News radio: "Experts advise against eating meat of unknown origin for now."', 'One channel is nothing but hurried Morse code.', 'Every station is looping the same notice: "Residents, please stay home. Do not go outside."'][Math.min(4, d - 1)];
    },
    diaryLine() {
      const s = this.s; const ppl = 1 + s.team.length; const days = Math.floor(Math.min(this.foodTotal(), this.waterTotal()) / ppl);
      const last = s.stats.nightsLost && s.lastWin === false ? 'The line broke last night.' : 'We held last night.';
      return `Day ${s.sDay}. ${last} There are ${ppl} of us, and food and water for ${days} ${(days) == 1 ? 'day' : 'days'}. ${s.morale < 30 ? 'Everyone\'s about to break.' : s.morale > 70 ? 'Everyone\'s still laughing and joking.' : ''}${this.disaster() ? `Outside it's ${D.DISASTERS[this.disaster()].name}.` : ''} Rescue in ${Math.max(0, CONFIG.surviveDays - s.sDay)} ${(Math.max(0, CONFIG.surviveDays - s.sDay)) == 1 ? 'day' : 'days'} to go.`;
    },
    calendarData() {
      const s = this.s; const list = [];
      if (s.phase === 'prep') {
        for (let d = s.day; d <= CONFIG.prepDays; d++) list.push({ day: `Day ${d} `, text: d === CONFIG.prepDays ? 'The last day. Supermarket limits, deliveries stopped.' : d === 3 ? 'Prices start going up.' : d === 4 ? 'Possible blackouts. Online orders will be delayed.' : 'Prep phase', kind: d === CONFIG.prepDays ? 'warn' : '' });
        list.push({ day: 'Day 6 08:00', text: 'The end begins.', kind: 'danger' });
        return list;
      }
      const known = this.disasterKnown();
      for (let d = s.sDay; d <= Math.min(CONFIG.surviveDays, s.sDay + 9); d++) {
        const items = [];
        if (d % 7 === 0) items.push('🧟 Horde night');
        const q = this.disasterOn(d);
        if (q && (known || d <= s.sDay)) items.push(`${D.DISASTERS[q.id].icon} ${D.DISASTERS[q.id].name}${d === q.start ? 'starts' : ''}`);
        if (s.sTask && s.sTask.deadline === d) items.push(`📜 Quest deadline: ${s.sTask.text}`);
        if (s.flags.protector && s.flags.protector === d) items.push('🔥 The Awakened\'s protection ends');
        if (d === CONFIG.evacDay) items.push('🛫 First evacuation (City East Stadium)');
        if (D.ACTS) { const A = D.ACTS.find(a => a.from === d && a.n > 1); if (A) items.push(`🎭 Act ${'1234'[A.n - 1]} "${A.name}"`); }
        if (d === CONFIG.surviveDays) items.push('✈️ Last evacuation · 👑 Zombie King\'s assault');
        list.push({ day: `Day ${d} ${d === s.sDay ? ' (today)' : ''}`, text: items.join(' · ') || '—', kind: d % 7 === 0 ? 'danger' : q ? 'warn' : '' });
      }
      if (!known) list.push({ day: '', text: ' (The System Shop\'s "Disaster forecast" shows disaster dates in advance)', kind: 'dim' });
      return list;
    },
    stockData() {
      const s = this.s; const ppl = 1 + s.team.length;
      const rows = Object.keys(s.inv).map(k => ({ k, I: ITEMS[k], n: s.inv[k] }));
      return { ppl, food: this.foodTotal(), water: this.waterTotal(), power: this.powerDays(), solar: Math.min(2, this.count('solar')), bolts: this.ammoPool('bolts'), ammo: this.ammoPool('ammo'), rows, used: this.used(), cap: this.cap(), cores: s.cores || 0, ration: s.ration || 'normal' };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
