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
    str:   { name: '力量系', icon: '💪', gi: 'muscle-up', color: '#ff7b5a', desc: ['自身战力 +5', '自身战力 +10', '自身战力 +16；冲出去砍不再受伤'] },
    spd:   { name: '速度系', icon: '⚡', gi: 'sprint', color: '#ffd36a', desc: ['搜刮战力 +6', '搜刮战力 +12，搜刮危险 -10%', '搜刮战力 +20，每天多 1 个行动点'] },
    heal:  { name: '治愈系', icon: '💚', gi: 'healing', color: '#5fd38a', desc: ['全队每天健康 +4', '全队每天健康 +7，每天治好 1 人的感染', '全队每天健康 +10，治好所有感染'] },
    mind:  { name: '精神系', icon: '🧠', gi: 'brain', color: '#b48cff', desc: ['雷达看得见尸群（等同二级雷达）', '看穿所有人的性格与忠诚', '精神威压：每晚丧尸强度 -10%'] },
    fire:  { name: '火系', icon: '🔥', gi: 'flame', color: '#ff5a3a', desc: ['夜战免费火球 ×2，防御 +4', '免费火球 ×3，防御 +8', '免费火球 ×4，防御 +14'] },
    space: { name: '空间系', icon: '🌀', gi: 'portal', color: '#3fb6ff', desc: ['仓库 +20 格', '仓库 +45 格', '仓库 +80 格'] },
  };
  D.ABILITY_COST = [3, 6, 10];
  const AB = {
    str: [0, 5, 10, 16], spd: [0, 6, 12, 20], heal: [0, 4, 7, 10], fire: [0, 4, 8, 14], fireballs: [0, 2, 3, 4], space: [0, 20, 45, 80],
  };

  // ======================= 天灾 =======================
  D.DISASTERS = {
    acid: { name: '酸雨', icon: '☣️', gi: 'acid', len: [2, 3], mult: 0.85,
      text: '天空落下的雨带着刺鼻的酸味，打在铁皮上滋滋作响。花草一夜之间全枯了。',
      effect: '◆ 接不到能喝的雨水，雨水桶失效\n◆ 外出搜刮会被灼伤（雨衣能护住）\n◆ 菜地减产一半\n◆ 丧尸躲进楼道：夜袭强度 -15%',
      omen: '傍晚的云层泛着一种诡异的黄绿色。空气里有股铁锈味。' },
    cold: { name: '极寒', icon: '❄️', gi: 'snowflake-1', len: [3, 4], mult: 0.8,
      text: '一夜之间气温跌到零下二十度。窗户上结了一层厚厚的冰，水管全冻裂了。',
      effect: '◆ 每晚必须取暖：木炭、额外 1 份电，或者人手一个睡袋\n◆ 净水器、水井、雨水桶产量减半\n◆ 丧尸被冻得迟缓：夜袭强度 -20%',
      omen: '北风刮了一整天，傍晚飘下了几粒冰碴子。' },
    heat: { name: '酷暑', icon: '🔥', gi: 'thermometer-hot', len: [3, 4], mult: 1.15,
      text: '气温飙到四十五度。柏油马路都化了，尸臭味熏得人睁不开眼。',
      effect: '◆ 每人每天多喝半份水\n◆ 开封的食物会馊掉（时间静止可以保鲜）\n◆ 士气每天 -1\n◆ 丧尸更加躁动：夜袭强度 +15%',
      omen: '晚上九点，气温还有三十八度。知了叫得像在尖叫。' },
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
      this.log(`🔎 你看清了${m.name}：${N.icon}${N.name}——${N.desc}`, m.nature === 'good' ? 'good' : 'event');
    },
    setNature(m, nat) { if (!m) return; m.nature = nat; m.knownAs = nat; if (nat !== 'spy') m.spyDay = 0; },
    questReady(key, loyal, days) {
      const m = this.mem(key); if (!m || m.quest) return null;
      if (m.loyal < loyal || this.joinedDays(m) < days || (m.questNext || 0) > this.s.sDay) return null;
      if (m.hp < m.hpMax * 0.3 || m.nature === 'spy') return null;
      return m;
    },
    questDone(m) { if (!m) return; m.quest = 'done'; this.loyal(m, 20); this.s.stats.quests = (this.s.stats.quests || 0) + 1; this.log(`💞 ${m.name}的心愿完成了（忠诚 +20，档案最后一页已解锁）`, 'good'); this.points(15, '完成队员心愿'); },
    questLater(m) { if (!m) return; m.questNext = this.s.sDay + 3; this.loyal(m, -3); },
    trial(diff) { return this.scavPower() * (0.6 + Math.random() * 0.8) >= diff; },
    async caughtThief(m) {
      const s = this.s;
      const i = await this.choose('人赃并获', `${m.name}低着头，一句话也不说。\n\n怎么处理？`, [
        { label: '赶 TA 走', desc: '追回被偷的东西' },
        { label: '再给 TA 一次机会', desc: 'TA 的忠诚 +15，以后看紧点' },
      ], '🦝');
      if (i === 0) { this.dropMember(m); this.addFood(Math.max(2, s.stolenFood || 0)); this.morale(3); this.log(`${m.name}背着自己的小包走了。你们从 TA 的铺盖里翻出了不少吃的。`, 'event'); }
      else { this.loyal(m, 15); this.log(`${m.name}哭着说再也不会了。`, 'dim'); }
      s.thefts = 0; s.thiefUid = null; s.stolenFood = 0;
    },
    steal(m, small) {
      const s = this.s; const n = small ? rint(1, 2) : rint(2, 4); let got;
      if (Math.random() < 0.65) { got = this.useFood(n); s.stolenFood = (s.stolenFood || 0) + got; if (got) this.log(`🕵️ 清点仓库时，发现少了 ${got} 份食物。没有人承认。`, 'bad'); }
      else { got = this.useWater(Math.max(1, n - 1)); if (got) this.log('🕵️ 储水桶里的水少了一截。没有人承认。', 'bad'); }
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
        if (this.radarLevel() >= 3) { s.today.spySignal = spy.uid; this.log('📡 雷达：昨夜凌晨三点，有一个信号从据点内部向外发送。', 'sys'); }
        else if (Math.random() < 0.3) this.log(`👀 ${this.pick(D.NATURE_TELLS.spy).replace(/TA/g, spy.name)}`, 'dim');
      }
      s.team.forEach(m => {
        if (m.nature === 'saint' && this.foodTotal() > 12 && Math.random() < 0.22) {
          const n = this.useFood(rint(2, 3)); this.morale(1);
          this.log(`😇 ${m.name}偷偷把 ${n} 份食物分给了楼下的流浪者。`, 'dim');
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
        if (s.sDay >= s.flags.protector) { s.flags.protector = 0; this.log('🔥 火系觉醒者伸了个懒腰：「五天到了，后会有期。」', 'dim'); }
        else if (this.foodTotal() >= 5) this.useFood(5);
        else { s.flags.protector = 0; s.shelter.wear += 10; this.log('🔥 付不起口粮，觉醒者一把火烧了你们的门，扬长而去。', 'bad'); }
      }
      if (!s.team.length) return;
      const fed = s._fed !== false;
      s.team.forEach(m => {
        let d = fed ? 1 : -4;
        if (s.morale >= 60) d += 1; else if (s.morale < 30) d -= 2;
        if (s.perks.leader) d += 2;
        d += this.rationOf().loyal || 0;
        if (m.nature === 'selfish' || m.nature === 'thief' || m.nature === 'spy') d -= 1;
        this.loyal(m, d);
      });
      const lock = s.flags.lockedStore ? 0.5 : 1;
      s.team.slice().forEach(m => {
        if (m.nature === 'thief') {
          if (m.loyal < 18) { this.dropMember(m); m.knownAs = 'thief'; this.loseSupplies(0.12, `${m.name}趁夜卷走了`); this.log(`🦝 ${m.name}跑了。原来 TA 一直是个惯偷。`, 'bad'); this.morale(-6); return; }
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
        await this.sys(`将计就计。\n\n深夜，${m.name}像约好的那样拉开了门闩——\n迎接黑虎帮的，是你们早就埋伏好的刀和弩。`);
        s.stats.kills += 6; this.add('ammo', 1); this.add('cigarette', 2); this.addFood(8); this.morale(10);
        s.flags.gangKnown = true; s.flags.gangWeak = s.sDay + 10; this.points(60, '将计就计');
        this.log(`🗡️ 埋伏成功！黑虎帮折了一半人手，${m.name}被你们绑起来扔出了门外。`, 'good');
        return 'ambush';
      }
      s.flags.insideJob = true; s._traitor = m.name;
      this.io.sfx('hit');
      await this.sys(`⚠ 警报 ⚠\n\n深夜，大门的门闩被人从里面拉开了。\n${m.name}站在门口，冲着黑暗里招手：\n\n「兄弟们，进来吧——吃的都在仓库！」`);
      this.log(`🗡️ ${m.name}是黑虎帮的内鬼！大门从里面被打开了，今晚的城墙只剩一半。`, 'big');
      return 'inside';
    },

    // ======================= 队员档案（给界面用） =======================
    profile(uid) {
      const s = this.s; const m = this.memUid(uid); if (!m) return null;
      const B = D.BIOS[m.key] || D.BIOS[m.name] || { tag: m.desc || '幸存者', pages: [`${m.desc || '末日里遇到的幸存者'}。TA 很少提起以前的事。`] };
      const known = m.knownAs ? D.NATURES[m.knownAs] : null;
      let open = 1;
      if (B.pages.length > 1 && (m.loyal >= 60 || m.talks >= 2)) open = 2;
      if (B.pages.length > 2 && (m.quest === 'done' || m.loyal >= 90)) open = 3;
      const today = s.today || {};
      const acts = [];
      const surv = s.phase === 'survival';
      acts.push({ id: 'talk', label: '谈心', gi: 'conversation', desc: '忠诚 +3（最多到 75），也许能听到 TA 的故事', disabled: !surv || today['talk_' + uid], reason: !surv ? '' : '今天已经聊过了' });
      const gift = ['candy', 'coffee', 'cigarette', 'tissue', 'honey', 'hotpot'].find(k => this.count(k));
      acts.push({ id: 'gift', label: gift ? `送礼（${ITEMS[gift].name}）` : '送礼', gi: 'present', desc: '忠诚 +12', disabled: !surv || !gift || today['gift_' + uid], reason: !gift ? '没有能送的东西' : today['gift_' + uid] ? '今天已经送过了' : '' });
      if (m.knownAs !== m.nature || !m.knownAs) acts.push({ id: 'appraise', label: `鉴定（剩 ${s.appraiseCards || 0} 张）`, gi: 'magnifying-glass', desc: '用一张人物鉴定卡看穿 TA', disabled: !(s.appraiseCards > 0), reason: '去系统商城兑换「人物鉴定卡」' });
      if (m.knownAs === 'spy' && m.nature === 'spy') {
        acts.push({ id: 'ambush', label: s.flags.ambush === m.uid ? '埋伏已布置' : '将计就计', gi: 'cloak-dagger', desc: '假装不知道，等黑虎帮上门时打伏击', disabled: s.flags.ambush === m.uid });
        acts.push({ id: 'interrogate', label: '审问', gi: 'lock-picking', desc: '逼问出黑虎帮的老窝，然后把 TA 赶走' });
      }
      acts.push({ id: 'expel', label: '请 TA 离开', gi: 'exit-door', desc: m.knownAs && m.knownAs !== 'good' && m.knownAs !== 'saint' ? '大家会松一口气' : '其他人会寒心', danger: true });
      return {
        m, bio: B, pages: B.pages.slice(0, open), locked: B.pages.length - open, wish: B.wish || '',
        nature: known, natureKey: m.knownAs, loyal: m.loyal, quest: m.quest === 'done', acts,
        hint: !m.knownAs ? '性格：？？？（谈心、观察，或用人物鉴定卡）' : '',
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
          else if (B && B.talk) line = `${m.name}：${this.pick(B.talk)}`;
          else line = `${m.name}：「${this.pick(['以前的事，好像上辈子一样。', '谢谢你收留我。', '你说，外面还有多少活人？', '今晚我来守前半夜吧。', '我梦见下雨了，雨是甜的。'])}」`;
          this.log(`💬 ${line}`, 'event');
          if (m.talks === 2 && B && B.pages.length > 1) this.log(`📖 你对${m.name}多了一些了解（档案第二页已解锁）。`, 'sys');
          if (m.nature === 'coward' && m.knownAs !== 'coward' && m.talks >= 3 && Math.random() < 0.5) this.reveal(m);
        } else if (id === 'gift') {
          const g = ['candy', 'coffee', 'cigarette', 'tissue', 'honey', 'hotpot'].find(k => this.count(k));
          if (!g || s.today['gift_' + uid]) return;
          s.today['gift_' + uid] = 1; this.take(g, 1); this.loyal(m, 12);
          this.log(`🎁 你把一${ITEMS[g].unit}${ITEMS[g].name}塞给了${m.name}。${m.nature === 'selfish' ? 'TA 收得理所当然。' : 'TA 愣了一下，眼圈红了。'}`, 'good');
        } else if (id === 'appraise') {
          if (!(s.appraiseCards > 0)) return;
          s.appraiseCards--; this.io.sfx('glitch');
          m.knownAs = m.nature; const N = D.NATURES[m.nature];
          await this.io.system(`【人物鉴定】${m.name}\n\n性格：${N.icon} ${N.name}\n${N.desc}\n\n忠诚度：${m.loyal}/100${m.nature === 'spy' ? '\n\n⚠ 警告：此人正在向外部团伙传递情报。' : ''}`);
        } else if (id === 'ambush') {
          s.flags.ambush = m.uid; m.spyDay = Math.max(m.spyDay || 0, s.sDay + 1);
          this.log(`🗡️ 你不动声色。等${m.name}下次开门的时候，你们会在门后等着。`, 'event');
        } else if (id === 'interrogate') {
          this.dropMember(m); s.flags.gangKnown = true; this.points(20, '揪出内鬼');
          this.log(`🗡️ ${m.name}全招了：黑虎帮的老窝在城南的旧冷库。你们把 TA 赶出了门。`, 'event');
          this.log('雷达上多了一个标记：🏴 黑虎帮据点。', 'sys');
        } else if (id === 'expel') {
          const i = await this.choose('请 TA 离开', `真的要让${m.name}离开吗？在末日里，这几乎等于让 TA 去死。`, [{ label: '让 TA 走' }, { label: '算了' }], '🚪');
          if (i !== 0) return;
          this.dropMember(m);
          const bad = m.knownAs && m.knownAs !== 'good' && m.knownAs !== 'saint';
          if (bad) { this.morale(3); this.log(`${m.name}收拾东西走了。没有人挽留。`, 'dim'); }
          else { this.morale(-8); this.loyalAll(-5); this.log(`${m.name}走的时候没有回头。剩下的人看你的眼神变了。`, 'bad'); }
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
        this.log(`${X.icon} 天灾降临：${X.name}（持续 ${q.len} 天）`, 'big');
        await this.sys(`【天灾降临 · ${X.name}】\n\n${X.text}\n\n${X.effect}\n\n预计持续 ${q.len} 天。`);
      } else if (!id && prev) this.log(`${D.DISASTERS[prev].icon} ${D.DISASTERS[prev].name}终于过去了。`, 'good');
      const next = this.disaster(s.sDay + 1);
      if (next && next !== id) {
        const q = this.disasterOn(s.sDay + 1);
        if (this.disasterKnown()) this.log(`[sys]⚠ 天灾预警：明天起将出现「${D.DISASTERS[next].name}」，持续 ${q.len} 天。`);
        else this.log(D.DISASTERS[next].omen, 'dim');
      }
      if (id === 'cold') s.flags.coldTonight = true;
      if (id === 'heat') {
        this.morale(-1);
        if (!s.perks.freeze && s.opened.food > 0) { const n = Math.ceil(s.opened.food * 0.3); s.opened.food -= n; if (n) this.log(`🤢 高温下，开封的食物馊了 ${n} 份。`, 'bad'); }
      }
    },

    // ======================= 晶核 & 异能 =======================
    gainCores(n, why) {
      const s = this.s; n = Math.max(0, Math.round(n || 0)); if (!n) return;
      s.cores = (s.cores || 0) + n; s.stats.cores = (s.stats.cores || 0) + n;
      if (!s.flags.coreSeen) { s.flags.coreSeen = true; s.flags.coreTip = true; }
      this.log(`💎 ${why ? why + '：' : ''}晶核 +${n}（共 ${s.cores} 颗）`, 'sys'); this.io.sfx('ding');
    },
    async coreTip() {
      const s = this.s; if (!s.flags.coreTip) return; s.flags.coreTip = false;
      await this.sys('检测到宿主获得【晶核】。\n\n晶核是丧尸脑中凝结的能量结晶，分四阶：⚪一阶、🔵二阶、🟣三阶、🟡四阶。越强的丧尸，晶核阶数越高。\n\n吸收 3 颗一阶晶核即可觉醒异能（系统商城 →「晶核」）；进阶要更高阶的晶核——雷达上的威胁点可以主动出击清剿。\n用不上的晶核，也可以兑换成积分。');
    },
    abilityLv(id) { const a = this.s && this.s.ability; return a && a.id === id ? a.lv : 0; },
    async awaken(id) {
      const s = this.s; if (this.busy || !s || !D.ABILITIES[id]) return;
      const cur = s.ability; const lv = cur ? cur.lv : 0;
      if (cur && cur.id !== id) { this.io.toast('一个人只能觉醒一种异能'); return; }
      if (lv >= 3) return;
      const cost = D.ABILITY_COST[lv];
      if ((s.cores || 0) < cost) { this.io.toast(`需要 ${cost} 颗晶核`); return; }
      this.busy = true;
      try {
        s.cores -= cost; s.ability = { id, lv: lv + 1 };
        const A = D.ABILITIES[id];
        if (id === 'mind' && lv + 1 >= 2) s.team.forEach(m => { m.knownAs = m.nature; });
        this.io.sfx('glitch');
        this.log(`${A.icon} ${lv === 0 ? '异能觉醒' : '异能进阶'}：${A.name} Lv${lv + 1}——${A.desc[lv]}`, 'sys');
        await this.io.system(lv === 0 ? `${cost} 颗晶核在掌心化开，一股冰凉的能量涌进血管……\n\n【异能觉醒：${A.name}】\n${A.desc[0]}` : `【异能进阶：${A.name} Lv${lv + 1}】\n\n${A.desc[lv]}`);
      } finally { this.busy = false; this.refresh(); this.save(); }
    },
    async coresToPoints(n) {
      const s = this.s; if (this.busy || !(s.cores > 0)) return;
      n = Math.max(1, Math.min(s.cores, Math.floor(n || 1)));
      s.cores -= n; this.points(8 * n, `晶核兑换 ×${n}`); this.refresh(); this.save();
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
      this.points(r.points, `签到 · 连续第 ${st.next} 天`);
      if (r.food) this.addFood(r.food);
      if (r.water) this.addWater(r.water);
      if (r.cores) this.gainCores(r.cores, '七日签到');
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
      if (r < 0.26) { this.add('biscuit', 1); got = '压缩饼干 ×1'; }
      else if (r < 0.42) { this.add('bucket', 2); got = '桶装水 ×2'; }
      else if (r < 0.54) { this.add('firstaid', 1); this.add('antibiotic', 1); got = '急救包 + 抗生素'; }
      else if (r < 0.64) { this.add('ammo', 1); got = '子弹 ×1 盒'; }
      else if (r < 0.72) { const k = pick(['gasmask', 'walkie', 'flashlight', 'raincoat', 'sleepbag', 'lantern']); this.add(k, 1); got = ITEMS[k].name; }
      else if (r < 0.8) { const k = pick(['machete', 'axe', 'spear']); this.add(k, 1); got = ITEMS[k].name; }
      else if (r < 0.87) { this.add('cigarette', 2); got = '烟酒 ×2'; }
      else if (r < 0.93) { this.gainCores(1, '盲盒'); got = '晶核 ×1'; }
      else if (r < 0.97) { this.add('gold', 1); got = '金条 ×1'; }
      else { this.add('shotgun', 1); this.add('ammo', 1); got = '霰弹枪 + 子弹（大奖！）'; }
      this.io.sfx(r >= 0.97 ? 'ssr' : 'ding');
      await this.io.system(`【物资盲盒】\n\n开出了：${got}`);
    },

    // ======================= 自定义行动（雷达、房间） =======================
    async runCustom(cost, fn) {
      const s = this.s; if (this.busy || !s) return;
      cost = cost || {};
      if (s.phase === 'survival' && (cost.ap || 0) > s.ap) { this.io.toast('今天没有行动点了'); return; }
      if (s.phase === 'prep' && (cost.slots || 0) > this.slotsLeft()) { this.io.toast('今天时间不够'); return; }
      if (cost.stamina && s.stamina < cost.stamina) { this.io.toast('体力不足'); return; }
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
      const opt = (id, label, desc) => { const a = ACT[id]; const why = a ? this.reason(a) : '现在不行'; return { id: 'act:' + id, label, desc, disabled: !!why, reason: why === 'hidden' ? '现在不行' : why }; };
      const surv = s.phase === 'survival';
      if (s.phase === 'prep' || s.phase === 'intro') {
        Object.keys(STORE_POS).forEach(k => {
          const st = STORES[k]; const [a, d] = STORE_POS[k];
          B({ id: 'store:' + k, kind: 'store', label: st.name, icon: st.icon, sub: [st.desc, `耗时 ${st.slots} 小时${st.stamina ? ` · 体力 ${st.stamina}` : ''}${st.mult ? ` · ${Math.round(st.mult * 10)} 折` : ''}`],
            acts: [opt('shop_' + k, '去采购', st.big ? '需要货车或皮卡' : '')] }, a, d);
        });
        const w = this.workInfo();
        if (s.job !== 'quit') {
          const acts = [opt('work', w.act, `${w.slots} 小时`)];
          if (s.job === 'employed') acts.push(opt('resign', '去辞职', ''));
          if (this.finance().receivable) acts.push(opt('collect', '讨工程款', this.fmt(this.finance().receivable)));
          B({ id: 'work', kind: 'poi', label: w.place, icon: this.jobCard() ? this.jobCard().icon : '🏢', sub: [w.desc, w.type === 'employee' ? `上司：${w.boss}` : '没有上司，自己说了算'], acts }, 305, 0.3);
        }
        B({ id: 'bank', kind: 'poi', label: '银行', icon: '🏦', sub: ['趁信用还在，能借多少借多少。'], acts: [opt('bank', '申请信用贷', this.finance().bank ? this.fmt(this.finance().bank) : ''), opt('loan', '借网贷', this.fmt(this.finance().online[1])), opt('credit', '刷爆信用卡', this.fmt(this.finance().credit))] }, 350, 0.22);
        const N = Object.keys(NPC_POS).filter(k => !(k === 'mom' && s.flags.noFamily)).map(k => {
          const keys = k === 'mom' ? ['mom', 'dad'] : [k];
          const acts = keys.filter(x => ACT['npc_' + x] && this.npcUseful(x)).map(x => opt('npc_' + x, `联系${NPCS[x].name}`, NPCS[x].rel));
          return { k, keys, acts };
        }).filter(o => o.acts.length);
        N.forEach(({ k, keys, acts }) => {
          const [a, d] = NPC_POS[k];
          B({ id: 'npc:' + k, kind: 'npc', label: keys.map(x => NPCS[x].name).join(' & '), icon: NPCS[k].icon, sub: keys.map(x => `${NPCS[x].icon} ${NPCS[x].name} · ${s.npcs[x].believed ? '已经相信你了' : '还不知道末日'}`), acts }, a, d);
        });
        Object.keys(SHELTER_POS).forEach(k => {
          if (s.shelter.id === k) return; const S = SHELTERS[k]; const [a, d] = SHELTER_POS[k];
          B({ id: 'move:' + k, kind: 'shelter', label: S.name, icon: S.icon, sub: [`${(D.PAY && D.PAY[S.pay]) || ''} ¥${S.cost.toLocaleString('en-US')} · 防御 ${S.def} · 仓库 ${S.cap} 格`, S.perk], acts: [opt('move_' + k, '搬过去', `耗时 ${S.slots} 小时`)] }, a, d);
        });
        const n = [0, 3, 6, 10, 16, 24][Math.min(5, s.day)] || 0;
        for (let i = 0; i < n; i++) { const a = 180 + (hash(i, 7) - 0.5) * 110; const d = clamp(1.02 - (s.day - 1) * 0.1 + (hash(i, 3) - 0.5) * 0.25, 0.5, 1); B({ id: 'inf:' + i, kind: 'infect', label: '疑似感染者', sub: ['南方传来的「狂犬病」……正在往这边扩散。'] }, a, d); }
        return { lv, phase: 'prep', blips, note: `准备期 · 第 ${s.day} 天 · 感染区正在从南边逼近` };
      }
      // ---- 生存期 ----
      const power = this.scavPower();
      Object.keys(SCAV).forEach(k => {
        const v = SCAV[k]; if (s.sDay < v.unlock || (v.needFlag && !s.flags[v.needFlag])) return;
        const pos = SITE_POS[k] || [hash(k.length, 3) * 360, 0.6]; const st = this.siteStock(k);
        const d = this.scavDanger(k); const risk = power >= d * 1.2 ? '安全' : power >= d ? '有风险' : power >= d * 0.7 ? '危险' : '极度危险';
        const why = v.ap > s.ap ? `需要 ${v.ap} 个行动点` : this.reason(ACT.scav);
        B({ id: 'site:' + k, kind: 'site', label: v.name, icon: v.icon, stock: st, sub: [`危险度 ${d}（${risk}）· 你的战力 ${power}`, `物资 ${Math.round(st * 100)}%${s.scavVisits[k] ? ` · 搜刮过 ${s.scavVisits[k]} 次` : ''}`, v.desc],
          acts: [{ id: 'scav:' + k, label: `去搜刮（${v.ap} 行动点）`, desc: '', disabled: !!why, reason: why === 'hidden' ? '现在不行' : why }] }, pos[0], pos[1]);
      });
      if (lv >= 2 && s.today.life && SITE_POS[s.today.life]) {
        const [a, d] = SITE_POS[s.today.life]; const v = SCAV[s.today.life]; const why = v.ap > s.ap ? '没有行动点' : this.reason(ACT.scav);
        B({ id: 'life:' + s.today.life, kind: 'life', label: '生命信号', icon: '💓', sub: [`${v.name}附近有活人的心跳信号。`, '去那里搜刮，一定能遇到幸存者（如果搜刮顺利）。'],
          acts: [{ id: 'rescue:' + s.today.life, label: '前往营救', desc: `${v.ap} 行动点`, disabled: !!why, reason: why === 'hidden' ? '现在不行' : why }] }, a + 6, d + 0.04);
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
        B({ id: 'horde:' + i, kind: 'horde', label: lv >= 2 ? (tide ? '尸潮' : '游荡尸群') : '未知目标', sub: lv >= 2 ? [`今晚的丧尸强度约 ${s.tonight}（你的防御 ${this.defense()}）`, tide ? '尸潮正朝这边涌来！' : '它们天黑后会往有光、有声音的地方聚集。'] : ['雷达等级不足，看不清是什么。', '（系统商城兑换「末日雷达」后可以识别尸群）'], drift: 0.004 + hash(i, 4) * 0.006 }, a, d);
      }
      if (lv < 2) for (let i = 0; i < 5; i++) B({ id: 'noise:' + i, kind: 'noise', label: '杂波' }, hash(i, s.sDay + 3) * 360, 0.45 + hash(i, 5) * 0.5);
      (s.caches || []).forEach(c => {
        if (c.taken || (c.kind === 'cache' && lv < 3)) return;
        B({ id: 'cache:' + c.id, kind: c.kind === 'drop' ? 'drop' : 'cache', label: c.kind === 'drop' ? '空投物资' : '隐藏物资点', icon: c.kind === 'drop' ? '🪂' : '📦',
          sub: c.kind === 'drop' ? ['一顶降落伞挂在楼顶。别人也看见了。', '两天内有效'] : ['全知雷达扫到了一个没人发现的储藏点。', '两天内有效'],
          acts: [{ id: 'cache:' + c.id, label: '前往回收（1 行动点）', desc: '体力 -20', disabled: s.ap < 1 || s.stamina < 20, reason: s.ap < 1 ? '没有行动点' : '体力不足' }] }, c.a, c.d);
      });
      if (s.flags.gangKnown && !s.flags.gangDone) B({ id: 'gang', kind: 'gang', label: '黑虎帮据点', icon: '🏴', sub: ['城南旧冷库。抢来的物资都堆在那里。', `对方战力约 ${this.gangPower()}，你们 ${this.teamPower()}`],
        acts: [{ id: 'raid', label: '突袭（2 行动点）', desc: '一整天、体力 -30；赢了能拿回很多东西', disabled: s.ap < 2 || s.stamina < 30, reason: s.ap < 2 ? '需要 2 个行动点' : '体力不足' }] }, 200, 0.7);
      if (s.flags.rescueKnown) B(s.sDay <= CONFIG.evacDay
        ? { id: 'rescue', kind: 'rescue', label: '救援点', icon: '🚁', sub: ['城东体育场：第一批撤离。', `第 ${CONFIG.evacDay} 天开放（还有 ${Math.max(0, CONFIG.evacDay - s.sDay)} 天）`] }
        : { id: 'rescue', kind: 'rescue', label: '最后撤离点', icon: '✈️', sub: ['国际机场：最后一班撤离。', `第 ${CONFIG.surviveDays} 天（还有 ${Math.max(0, CONFIG.surviveDays - s.sDay)} 天）`] }, 90, 0.92);
      if (lv >= 3 && s.today.spySignal) {
        const m = this.memUid(s.today.spySignal);
        if (m && m.knownAs !== 'spy') B({ id: 'spy', kind: 'spy', label: '可疑信号', icon: '📶', sub: ['凌晨三点，有人从据点内部向外发送信号。'], acts: [{ id: 'probe', label: '追查信号源', desc: '免费，每天一次', disabled: !!s.today.probed, reason: '今天已经查过了' }] }, 130, 0.07);
      }
      if (this.disasterKnown()) {
        for (let k = 1; k <= 3; k++) {
          const q = this.disasterOn(s.sDay + k);
          if (q && q.start === s.sDay + k) { const X = D.DISASTERS[q.id]; B({ id: 'front:' + q.id, kind: 'front', label: `${X.name}前锋`, icon: X.icon, sub: [`${k} 天后抵达，持续 ${q.len} 天。`, X.effect.split('\n')[0]] }, hash(q.start, 2) * 360, 0.98 - k * 0.04); break; }
        }
      }
      const dis = this.disaster();
      return { lv, phase: 'survival', blips, tide, dis, note: `末日第 ${s.sDay} 天 · 雷达 Lv${lv}${dis ? ` · ${D.DISASTERS[dis].icon}${D.DISASTERS[dis].name}中` : ''}${tide ? ' · ⚠ 尸潮夜' : ''}` };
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
        if (m && Math.random() < 0.6) { this.log(`📡 信号源定位到了……${m.name}的铺位。`, 'event'); this.reveal(m); }
        else this.log('📡 信号太弱，只能确定是在据点里面。', 'dim');
        this.refresh(); this.save();
      }
    },
    async doCache(id) {
      const s = this.s; const c = (s.caches || []).find(x => x.id === id && !x.taken); if (!c) return false;
      c.taken = true;
      this.log(c.kind === 'drop' ? '🪂 你们摸到了空投落下的地方。' : '📦 你们找到了雷达标记的储藏点。');
      if (this.trial(22 + s.sDay)) {
        if (c.kind === 'drop') { this.add('biscuit', 2); this.add('firstaid', 1); this.add(Math.random() < 0.5 ? 'ammo' : 'bolts', 1); this.addWater(4); this.log('压缩饼干、急救包、弹药、饮用水——军用标准的补给箱！', 'good'); }
        else { const pool = ['can', 'diesel', 'battery', 'antibiotic', 'tissue', 'cigarette', 'firewood', 'raincoat']; for (let i = 0; i < 3; i++) this.add(this.pick(pool), 1); this.addFood(4); this.log('一个被人遗忘的地下室，堆满了没开封的箱子。', 'good'); }
        this.points(10, '雷达寻宝');
      } else { this.hurt('player', rint(10, 20), 'zombie'); this.addFood(2); this.log('有人比你们先到，还引来了尸群。你们只抢到一点东西。', 'bad'); }
      return { ap: 1 };
    },
    async doRaid() {
      const s = this.s; const enemy = this.gangPower(); const me = this.teamPower() * (0.7 + Math.random() * 0.6) + this.scavPower() * 0.3;
      this.log('🏴 你们摸进了城南旧冷库……', 'event');
      if (me >= enemy) {
        s.flags.gangDone = true; s.flags.exposed = false; s.stats.kills += 8;
        if (this.facFall && s.fac && s.fac.tiger && !s.fac.tiger.dead) this.facFall('tiger');
        this.addFood(20); this.addWater(10); this.add('ammo', 2); this.add('cigarette', 3); this.add('gold', 1); this.gainCores(2, '黑虎帮的库存');
        this.points(80, '端掉黑虎帮'); this.morale(15);
        this.log('黑虎帮作鸟兽散。冷库里堆着他们这一个月抢来的东西——现在都是你们的了。', 'good');
      } else {
        this.hurt('all', rint(15, 28), 'fight'); this.morale(-12);
        this.log('他们人太多了。你们拖着伤员撤了回来。', 'bad');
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
          if (prep) { o('nap', '小睡一会儿', '1 小时 · 体力 +30', { act: 'nap' }); o('sleep', '结束今天', '直接进入夜晚', { act: 'sleep' }); }
          if (surv) { o('srest', '躺下休整', '1 行动 · 体力 +45、健康 +8、士气 +4', { act: 'srest' }); o('send', '结束白天', '进入夜晚', { act: 'send' }); }
          o('under', '翻翻床底', '只能翻一次', { once: 'game', used: once('under'), run: () => {
            if (prep) { this.raise(2000, '床底的旧红包'); this.log('一个压扁的红包，是去年过年舅妈塞给你的。'); }
            else { this.addFood(3); this.log('床底下压着两包过期的方便面和一包饼干。过期？末日里不存在过期。', 'good'); } } });
          break;
        case 'kitchen':
          if (prep) {
            o('cook', '给自己做顿饭', '1 小时 · 体力 +20', { cost: { slots: 1 }, daily: true, used: day('cook'), run: () => { this.stam(20); this.log('你给自己煮了一碗加蛋的面。这可能是最后一碗现做的面了。'); } });
            o('fill', '把锅碗瓢盆都装满水', '1 小时 · +4 份饮水', { cost: { slots: 1 }, once: 'game', used: once('fill'), run: () => { this.addWater(4); s.ds.water += 4; this.log('锅、盆、水壶、空饮料瓶……能装水的全装满了。', 'good'); } });
          }
          if (surv) {
            const why = this.foodTotal() < 3 ? '食物不够' : (s.dark && !this.count('stove')) ? '停电了，又没有卡式炉' : null;
            o('meal', '做一顿热饭', `消耗 3 份食物：士气 +6、全队健康 +4、忠诚 +1${this.hasSkill('cook') ? '（有厨师，士气再 +4）' : ''}`, { daily: true, used: day('meal'), why, run: () => {
              this.useFood(3); this.morale(6 + (this.hasSkill('cook') ? 4 : 0) + (F.feastRecipe ? 2 : 0)); this.healAll(4); this.loyalAllSoft(1);
              this.log(this.pick(['一锅热腾腾的杂烩汤。大家围着锅，谁也没说话，只听得见喝汤的声音。', '罐头肉炒米饭。香味飘满了整间屋子。', '你们用最后一点调料做了一锅麻辣烫。辣得所有人眼泪直流。']), 'good'); } });
          }
          break;
        case 'bath':
          if (prep) o('fill', '放满一浴缸水', '1 小时 · +6 份饮水（只能一次）', { cost: { slots: 1 }, once: 'game', used: once('fill'), run: () => { this.addWater(6); s.ds.water += 6; this.log('哗哗的水声里，你想起小说里写的：停水前的最后一缸水，能救命。', 'good'); } });
          if (surv) o('wash', '洗个澡', '消耗 2 份饮水：士气 +8、健康 +2（三天一次）', { why: this.waterTotal() < 2 ? '水不够' : (s.sDay - (F.lastBath || -9) < 3 ? '水太珍贵了，过两天再洗' : null), run: () => {
            F.lastBath = s.sDay; this.useWater(2); this.morale(this.disaster() === 'heat' ? 12 : 8); this.healAll(2);
            this.log('两份水，一块毛巾。末日里最奢侈的事，莫过于此。', 'good'); } });
          o('mirror', '照照镜子', '', { daily: true, used: day('mirror'), run: () => {
            const lines = s.hp < s.hpMax * 0.4 ? '镜子里的人脸色蜡黄，眼窝深陷。' : surv && s.sDay > 15 ? '胡子拉碴，眼神却比以前亮了。' : '镜子里的人还是那个普通的打工人。但只有你知道，五天后的世界是什么样子。';
            this.log(`🪞 ${lines}`); this.morale(1); } });
          break;
        case 'sofa':
          if (prep) o('phone', '刷刷手机', '看看外面的世界在发生什么', { daily: true, used: day('phone'), run: () => { this.log(`📱 ${this.newsLine()}`); this.stam(3); } });
          if (surv) o('chat', '大家坐下聊聊', team ? '全队忠诚 +2（最多到 75），士气 +3，可能听到某个人的故事' : '你一个人，跟谁聊？', { daily: true, used: day('chat'), why: team ? null : '只有你一个人', run: () => {
            this.loyalAllSoft(2); this.morale(3); const m = this.pick(s.team); m.talks++;
            const B = D.BIOS[m.key] || D.BIOS[m.name];
            const page = B && B.pages[Math.min(B.pages.length - 1, m.talks >= 2 && (m.loyal >= 60 || m.talks >= 2) ? 1 : 0)];
            this.log(`🛋️ 大家围坐在一起。${m.name}讲起了自己的事：`, 'event'); if (page) this.log(page, 'dim'); } });
          break;
        case 'desk':
          if (prep) {
            o('plan', '列一份囤货清单', '看看还缺什么', { daily: true, used: day('plan'), run: () => this.planAdvice() });
            o('read', '读《末日生存手册》', '2 小时 · 最多读两本', { cost: { slots: 2 }, why: (F.books || 0) >= 2 ? '书都读完了' : null, run: () => {
              F.books = (F.books || 0) + 1; s.ds.trained++;
              if (F.books === 1) { s.skills.firstaid++; this.log('📕 你读完了《野外急救》。急救 +1。', 'good'); }
              else { s.skills.combat++; this.log('📗 你读完了《城市生存与格斗》，还对着空气比划了一下午。格斗 +1。', 'good'); } } });
          }
          if (surv) o('diary', '写日记', '士气 +2', { daily: true, used: day('diary'), run: () => { this.morale(2); this.log(`📓 ${this.diaryLine()}`, 'dim'); } });
          o('photo', '看看全家福', '', { daily: true, used: day('photo'), run: () => {
            const fam = this.mem('mom') || this.mem('dad');
            if (fam) this.log('🖼️ 全家福上的人都在身边。你把相框擦了擦，放回桌上。', 'good');
            else if (F.parentsLost) this.log('🖼️ 照片上，爸妈笑得很开心。你把相框扣了过去。', 'dim');
            else this.log('🖼️ 去年春节拍的。你答应过他们，今年一定回家过年。');
            if (surv) this.morale(fam ? 3 : 1); else this.stam(5); } });
          break;
        case 'table':
          if (surv) {
            const R = this.rationOf();
            o('ration', `伙食标准（现在：${R.name}）`, '敞开吃、吃饱、节省、紧缩、断粮保命', { run: () => this.chooseRation() });
            o('meeting', '召开家庭会议', team ? '士气 +2、全队忠诚 +1；有人心里有鬼的话，也许会露出马脚' : '只有你一个人', { daily: true, used: day('meeting'), why: team ? null : '只有你一个人', run: () => {
              this.morale(2); this.loyalAllSoft(1);
              const sus = s.team.filter(m => m.nature !== 'good' && m.knownAs !== m.nature && D.NATURE_TELLS[m.nature]);
              if (sus.length && Math.random() < 0.5) { const m = this.pick(sus); this.log(`🗒️ 开会时，${this.pick(D.NATURE_TELLS[m.nature]).replace(/TA/g, m.name)}`, 'event'); }
              else this.log('🗒️ 你们分配了守夜班次，清点了物资。大家心里踏实了一点。', 'good'); } });
          } else o('dinner', '一个人吃晚饭', '', { daily: true, used: day('dinner'), run: () => { this.log('一个人，一副碗筷。再过几天，这张桌子会坐满人的——希望如此。', 'dim'); this.stam(5); } });
          break;
        case 'plant':
          o('water', '浇浇花', '', { daily: true, used: day('water'), run: () => {
            if (surv && this.disaster() === 'heat') this.log('🪴 叶子都卷起来了。你把洗脸水倒了进去。');
            else this.log(surv ? '🪴 这盆绿萝居然还活着。真好。' : '🪴 你给绿萝浇了点水。它不知道五天后会发生什么。');
            if (surv) this.morale(1); } });
          break;
        case 'cabinet':
          o('search', '翻翻柜子', '只能翻一次', { once: 'game', used: once('search'), run: () => { this.add('battery', 1); this.add('coldmed', 1); this.log('抽屉最里面有一块蓄电池和一盒感冒药。', 'good'); } });
          break;
        case 'tv':
          if (prep) o('news', '看新闻', '', { daily: true, used: day('news'), run: () => this.log(`📺 ${this.tvLine()}`) });
          else o('snow', '拍一拍电视', '', { daily: true, used: day('snow'), run: () => {
            if (!s.dark && this.hasSkill('tech') && !F.tvBroadcast) { F.tvBroadcast = true; s.radio += 1; this.log('📺 技术宅鼓捣了半天，雪花屏突然跳出一行字：「应急广播 · 第一批救援将在第 30 天抵达」。', 'good'); }
            else this.log('📺 雪花，沙沙沙。'); } });
          break;
        case 'window':
          if (prep) o('look', '看看窗外', '', { daily: true, used: day('look'), run: () => this.log(`🪟 ${this.windowLine()}`) });
          if (surv) o('scope', '用望远镜观察', '估算今晚的尸群规模，也许能发现点什么', { daily: true, used: day('scope'), run: () => {
            const est = Math.round(s.tonight * (0.85 + Math.random() * 0.3) / 5) * 5;
            this.log(`🔭 你数了数街上的丧尸。今晚的尸群规模大约 ${est}（你的防御 ${this.defense()}）。`, 'event');
            if (!s.today.life && Math.random() < 0.3) { this.rollLife(); if (s.today.life) this.log(`🔭 远处${SCAV[s.today.life].name}的楼顶上，有人在挥衣服！（雷达上会显示生命信号）`, 'good'); } } });
          break;
        case 'door':
          if (surv) { o('sfort', '加固防御', '1 行动', { act: 'sfort' }); o('guard', '布置夜间防线', '1 行动 · 今晚防御 +12', { act: 'guard' }); }
          o('peek', '从猫眼往外看', '', { daily: true, used: day('peek'), run: () => {
            if (surv) this.log(F.exposed ? '👁️ 楼道里有人鬼鬼祟祟地往这边张望，看见猫眼一暗，转身就跑。' : this.pick(['👁️ 楼道里空荡荡的，只有一只苍蝇在飞。', '👁️ 一只丧尸在楼道尽头原地打转。', '👁️ 对门的门开着一条缝，里面黑漆漆的。']), F.exposed ? 'bad' : 'dim');
            else this.log(this.pick(['👁️ 快递小哥正在楼道里堆箱子。', '👁️ 对门周叔拎着菜回来了。', '👁️ 楼下的王大妈正在跟人说你的闲话。'])); } });
          break;
        case 'store':
          o('stock', '盘点仓库', '看看每样东西还能撑几天', { ui: 'stock' });
          o('tidy', '整理货架', `${prep ? '1 小时' : '体力 -15'} · 仓库 +2 格（最多 +10）`, { cost: prep ? { slots: 1 } : { stamina: 15 }, daily: true, used: day('tidy'), why: (s.shelter.tidy || 0) >= 10 ? '已经整理得不能再整齐了' : null, run: () => {
            s.shelter.tidy = (s.shelter.tidy || 0) + 2; s.shelter.bonusCap = (s.shelter.bonusCap || 0) + 2;
            this.log('你把箱子重新码了一遍，大的在下，小的在上。仓库 +2 格。', 'good'); } });
          break;
        case 'gen':
          o('check', '检查发电机', '', { run: () => { this.log(`⚙️ 柴油 ${this.count('diesel')} 桶，算上蓄电池还能供电约 ${this.powerDays()} 天。${this.count('solar') ? '太阳能板每天稳定供电。' : ''}`); } });
          break;
        case 'radio':
          if (surv && this.count('radio')) o('radio', '电台联络', '1 行动', { act: 'radio' });
          if (prep) o('listen', '调频听听', '', { daily: true, used: day('listen'), run: () => this.log(`📻 ${this.radioLine()}`) });
          break;
        case 'weapons':
          if (surv) o('oil', '保养武器', '体力 -10 · 今晚防御 +4', { cost: { stamina: 10 }, daily: true, used: day('oil'), run: () => { s.today.oiled = 1; this.log('你把每一把刀都磨了一遍，弩弦上了油。', 'good'); } });
          else o('look', '看看装备', '', { run: () => this.log(`🗡️ 武器 ${this.weaponObjs().length} 件，弩箭 ${this.ammoPool('bolts')} 支，子弹 ${this.ammoPool('ammo')} 发。`) });
          break;
        case 'farm':
          if (surv && s.farm) o('water', '浇水施肥', '消耗 1 份饮水：成熟了多收 2 份，没熟就长得快一点', { daily: true, used: day('water'), why: this.waterTotal() < 1 ? '没有水' : null, run: () => {
            this.useWater(1);
            if (s.sDay >= s.farmDay + 5) { this.addFood(2); this.log('🥬 浇过水的菜叶子格外精神。多收了 2 份。', 'good'); }
            else { s.farmDay--; this.log('🌱 菜苗喝饱了水，好像又长高了一点。', 'good'); } } });
          else o('look', '看看菜地', '', { run: () => this.log(s.farm ? '菜地在长。' : '一片空地。生存期用种子开垦（行动「开垦菜地」）。') });
          break;
        case 'hens':
          o('feed', '喂鸡捡蛋', '', { daily: true, used: day('feed'), run: () => {
            if (surv && SHELTERS[s.shelter.id].yard) { this.addFood(1); this.log('🥚 鸡窝里还藏着一个热乎的蛋。', 'good'); }
            else this.log('🐔 母鸡咯咯叫着，在你脚边转圈。'); } });
          break;
        case 'pet':
          if (F.cat || F.dog) o('pet', F.cat ? '撸猫' : '摸摸狗', '', { daily: true, used: day('pet'), run: () => { this.log(F.cat ? '🐈 囤囤翻出肚皮，呼噜呼噜的。' : '🐕 末末把头搁在你膝盖上，尾巴拍得地板啪啪响。', 'good'); if (surv) this.morale(3); else this.stam(5); } });
          break;
        case 'calendar':
          o('cal', '查看日程', '尸潮、天灾、救援日', { ui: 'calendar' });
          break;
        case 'clock':
          o('time', '看看时间', '', { run: () => this.log(surv ? '⏰ 钟停在了末日那天早上 8 点。你没有去修它。' : `⏰ ${8 + s.slot}:00。距离末日还有 ${Math.max(0, (6 - s.day) * 24 - s.slot)} 小时。`) });
          break;
        case 'well':
          if (surv) o('draw', '打一桶井水', '体力 -10', { cost: { stamina: 10 }, daily: true, used: day('draw'), run: () => { const n = this.disaster() === 'cold' ? 1 : 2; this.addWater(n); this.log(n === 1 ? '井口结了冰，你砸了半天才打上来半桶。' : '井水还是那么凉。+2 份饮水。', 'good'); } });
          else o('look', '看看水井', '', { run: () => this.log('祖屋的老井，爷爷那辈挖的，从来没干过。') });
          break;
        case 'net':
          if (surv) o('haul', '收网', '体力 -10', { cost: { stamina: 10 }, daily: true, used: day('haul'), run: () => { if (Math.random() < 0.6) { this.addFood(2); this.log('网里有两条大鲤鱼！', 'good'); } else this.log('网里只有水草和一只塑料袋。', 'dim'); } });
          break;
        case 'helipad':
          if (surv) o('sos', '画一个巨大的 SOS', '1 行动 · 救援更容易找到你们', { cost: { ap: 1 }, once: 'game', used: once('sos'), run: () => { F.sosSign = s.sDay; this.morale(5); this.points(10, 'SOS'); this.log('你们用油漆在停机坪上画了一个十米宽的 SOS。', 'good'); } });
          break;
        default:
          break;
      }
      opts.forEach(x => {
        if (x.used) { x.disabled = true; x.reason = x.once === 'game' ? '已经做过了' : '今天已经做过了'; }
        else if (x.why) { x.disabled = true; x.reason = x.why; }
        else if (x.act && ACT[x.act]) { const r = this.reason(ACT[x.act]); if (r) { x.disabled = true; x.reason = r === 'hidden' ? '现在不行' : r; } }
        else if (x.cost && x.cost.slots && prep && x.cost.slots > this.slotsLeft()) { x.disabled = true; x.reason = '今天时间不够'; }
        else if (x.cost && x.cost.ap && surv && x.cost.ap > s.ap) { x.disabled = true; x.reason = '没有行动点了'; }
        else if (x.cost && x.cost.stamina && s.stamina < x.cost.stamina) { x.disabled = true; x.reason = '体力不足'; }
      });
      return opts;
    },
    async roomDo(hot, key) {
      if (this.busy || !this.s) return null;
      const op = this.roomOpts(hot).find(x => x.key === key); if (!op) return null;
      if (op.disabled) { this.io.toast(op.reason || '现在不行'); return null; }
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
    // 伙食标准：厨房桌子上也能改（界面上的「🍽️ 伙食」按钮打开的是同一套选项）
    async chooseRation() {
      const s = this.s; const ppl = 1 + s.team.filter(m => !m.away).length; const f = this.foodTotal();
      const L = D.RATION_ORDER.map(k => { const R = D.RATIONS[k]; const per = Math.max(1, Math.round(ppl * R.rate * 10) / 10); return { k, label: `${R.icon} ${R.name}${s.ration === k || (!s.ration && k === 'normal') ? '（现在）' : ''}`, desc: `每天约 ${per} 份，够 ${Math.floor(f / per)} 天。${R.desc}` }; });
      const i = await this.choose('伙食标准', `现在有 ${f} 份食物，${ppl} 个人在家吃饭。`, L.concat([{ label: '不改了' }]), '🍽️');
      if (i >= 0 && i < L.length) this.setRation(L[i].k);
    },
    planAdvice() {
      const s = this.s; const ppl = 1 + s.team.length + Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker).length;
      const need = [];
      const days = 30; const f = this.foodTotal(), w = this.waterTotal();
      if (f < ppl * days * 0.7) need.push(`食物：${ppl} 人撑过第一个月要约 ${ppl * days} 份，现在 ${f} 份（之后靠搜刮、种地、集市）`);
      if (w < ppl * days * 0.5) need.push(`饮水：现在 ${w} 份，最好有净水器或雨水桶`);
      if (!this.count('generator') && !this.count('solar')) need.push('电：没有发电机或太阳能板，晚上会一片漆黑');
      if (this.weaponObjs().length < ppl) need.push(`武器：${ppl} 个人只有 ${this.weaponObjs().length} 件武器`);
      if (this.count('firstaid') + this.count('antibiotic') < 4) need.push('药品：急救包、抗生素太少');
      if (!this.count('firewood') && !this.count('sleepbag')) need.push('取暖：小说里每次都会有极寒天，木炭和睡袋要备一点');
      if (!this.count('raincoat') && !this.count('gasmask')) need.push('雨衣：酸雨天出门会被灼伤');
      this.log(need.length ? `📝 囤货清单：\n· ${need.join('\n· ')}` : '📝 清单上的东西都齐了。剩下的，交给运气。', need.length ? 'event' : 'good');
    },
    newsLine() {
      const d = this.s.day;
      return ['热搜第一：某顶流明星离婚。热搜第四十七：南方某市出现狂犬病伤人事件。', '#南方狂犬病# 话题阅读量破亿，又被删了。评论区有人说「眼睛是灰白色的」。', '业主群：「楼下超市大米涨价了！」「囤点吧，听说要封城。」「别传谣！」', '朋友圈全是抢购的照片。有人在晒满满一后备箱的矿泉水。', '所有 App 都在推送同一条辟谣。越辟谣，越没人信。'][Math.min(4, d - 1)];
    },
    tvLine() {
      const d = this.s.day;
      return ['主持人笑着说：「近期网传的所谓怪病纯属谣言，请市民不信谣、不传谣。」', '新闻里，专家说「目前疫情可防可控」。他身后的医院走廊里，有人在被抬着跑。', '电视台临时插播：「请市民减少外出，非必要不聚集。」然后又接着放综艺。', '本地新闻：「我市部分超市出现抢购现象，物资供应充足，请勿恐慌。」', '所有频道都在播同一段辟谣视频。播到一半，信号断了几秒。'][Math.min(4, d - 1)];
    },
    windowLine() {
      const d = this.s.day;
      return ['楼下早餐摊排着长队，送孩子上学的电动车堵成一串。一切都和往常一样。', '救护车的鸣笛声比平时多了一些。', '对面楼有人在往家里搬矿泉水，一箱又一箱。', '街上的人都戴着口罩，走得很快。超市门口排起了长龙。', '天空是灰黄色的。远处有黑烟升起，没有人去救火。'][Math.min(4, d - 1)];
    },
    radioLine() {
      const d = this.s.day;
      return ['交通台：「早高峰，东三环拥堵……」', '音乐台在放情歌。一个业余电台在说：「南方已经封城了，没人告诉你们吗？」', '新闻台：「专家提醒，近期请勿食用来源不明的肉类。」', '一个频道里只有急促的摩斯码。', '所有电台都在循环播放同一条通知：「请市民居家，请勿外出。」'][Math.min(4, d - 1)];
    },
    diaryLine() {
      const s = this.s; const ppl = 1 + s.team.length; const days = Math.floor(Math.min(this.foodTotal(), this.waterTotal()) / ppl);
      const last = s.stats.nightsLost && s.lastWin === false ? '昨晚防线被冲破了。' : '昨晚守住了。';
      return `末日第 ${s.sDay} 天。${last}我们一共 ${ppl} 个人，吃的喝的还能撑 ${days} 天。${s.morale < 30 ? '大家都快撑不住了。' : s.morale > 70 ? '大家都还有说有笑的。' : ''}${this.disaster() ? `外面是${D.DISASTERS[this.disaster()].name}。` : ''}离救援还有 ${Math.max(0, CONFIG.surviveDays - s.sDay)} 天。`;
    },
    calendarData() {
      const s = this.s; const list = [];
      if (s.phase === 'prep') {
        for (let d = s.day; d <= CONFIG.prepDays; d++) list.push({ day: `第 ${d} 天`, text: d === CONFIG.prepDays ? '最后一天。超市限购，快递停运。' : d === 3 ? '物价开始上涨。' : d === 4 ? '可能停电。网购之后会延误。' : '准备期', kind: d === CONFIG.prepDays ? 'warn' : '' });
        list.push({ day: '第 6 天 08:00', text: '末日降临。', kind: 'danger' });
        return list;
      }
      const known = this.disasterKnown();
      for (let d = s.sDay; d <= Math.min(CONFIG.surviveDays, s.sDay + 9); d++) {
        const items = [];
        if (d % 7 === 0) items.push('🧟 尸潮夜');
        const q = this.disasterOn(d);
        if (q && (known || d <= s.sDay)) items.push(`${D.DISASTERS[q.id].icon} ${D.DISASTERS[q.id].name}${d === q.start ? '开始' : ''}`);
        if (s.sTask && s.sTask.deadline === d) items.push(`📜 任务截止：${s.sTask.text}`);
        if (s.flags.protector && s.flags.protector === d) items.push('🔥 觉醒者的保护到期');
        if (d === CONFIG.evacDay) items.push('🛫 第一批撤离（城东体育场）');
        if (D.ACTS) { const A = D.ACTS.find(a => a.from === d && a.n > 1); if (A) items.push(`🎭 第${'一二三四'[A.n - 1]}幕「${A.name}」`); }
        if (d === CONFIG.surviveDays) items.push('✈️ 最后一班撤离 · 👑 尸王总攻');
        list.push({ day: `末日第 ${d} 天${d === s.sDay ? '（今天）' : ''}`, text: items.join(' · ') || '—', kind: d % 7 === 0 ? 'danger' : q ? 'warn' : '' });
      }
      if (!known) list.push({ day: '', text: '（系统商城的「天灾预报」能提前看到天灾的日子）', kind: 'dim' });
      return list;
    },
    stockData() {
      const s = this.s; const ppl = 1 + s.team.length;
      const rows = Object.keys(s.inv).map(k => ({ k, I: ITEMS[k], n: s.inv[k] }));
      return { ppl, food: this.foodTotal(), water: this.waterTotal(), power: this.powerDays(), solar: Math.min(2, this.count('solar')), bolts: this.ammoPool('bolts'), ammo: this.ammoPool('ammo'), rows, used: this.used(), cap: this.cap(), cores: s.cores || 0, ration: s.ration || 'normal' };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
