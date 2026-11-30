/* 开局抽卡：职业 / 家境 / 天赋
 * mods 是持续效果（引擎用 G.mod('key') 求和读取）：
 *   salary 日薪+  carry 搬运+  scav 搜刮战力+  persuade 说服%+  price 全部商品价格倍率+  marketPrice 超市价格倍率+
 *   points 积分获取倍率+  shopDisc 商城折扣  slots 每天小时+  cap 仓库格+  combat 自身战力+  nightDef 夜间防御+
 *   fortMult 加固效果倍率+  diesel 每桶柴油多发几天电  morale 生存期每天士气+  foodSave 自己口粮节省比例
 *   credit 信用卡额度+  radio 电台联络进度+
 * start(s, G) 是开局一次性效果
 */
(function (root) {
  'use strict';

  const RARITY = {
    N:   { weight: 55, name: 'N',   color: '#9aa3ad' },
    R:   { weight: 28, name: 'R',   color: '#3fb6ff' },
    SR:  { weight: 13, name: 'SR',  color: '#c77dff' },
    SSR: { weight: 4,  name: 'SSR', color: '#ffc83d' },
  };

  // ---------- 职业 ----------
  // fin：存款 savings / 信用卡额度 credit / 银行贷款 bank（0 = 银行不批）/ 网贷 online [家数, 每家额度] / 车 car（null = 没车，ebike = 电动车）
  // work：type employee（有上司，可以辞职）/ self（自己当老板）/ freelance（自由职业）/ idle（不用上班）
  //       boss 上司称呼；place 上班的地方；act 干活的行动名；pay 一次挣多少；lines 干活时的描写
  const JOB = [
    { id: 'coder', name: 'Programmer', icon: '💻', rarity: 'N', mods: { salary: 200, radio: 1 },
      intro: 'You\'re a programmer at a big tech company. 996 is a "blessing"; your hairline is the price.', desc: '¥25k a month, banks will lend to you; radio contact progress doubled after the outbreak',
      morning: ['The alarm goes off for the third time. You lie limp in bed, counting how many times the project manager will chase you for updates today.', 'The mortgage, the credit app, the weekly report you haven\'t finished... a worker\'s day, no different from the thousand before it.'],
      fin: { savings: 80000, credit: 80000, bank: 300000, bankName: 'Big-tech employee credit loan', online: [3, 50000], car: { name: 'Used sedan', value: 80000, carry: 16 } },
      work: { type: 'employee', boss: 'project manager "The Skinflint"', place: 'Company', group: '🏢 Company', act: 'Slack off at work', slots: 4, stamina: 15, pay: 900, desc: '¥25k a month, paid by the day + overtime',
        lines: ['At your desk, you watch your coworkers argue red-faced over a PowerPoint, and it all feels absurd.', 'The project manager spends half an hour promising the moon in a meeting; you write a full page of hoarding lists in your notebook.', 'While fixing requirements, you print a copy of "The Doomsday Survival Handbook" on the office printer.'] } },
    { id: 'rider', name: 'Delivery rider', icon: '🛵', rarity: 'N', mods: { carry: 4, scav: 5 },
      intro: 'You deliver takeout; you could ride every alley in this city with your eyes closed.', desc: 'No boss, paid per delivery; haul +4 slots, scavenging power +5, fitness +1',
      morning: ['The order chime on your phone wakes you. The morning rush has the most orders; every minute late is a yuan lost.', 'The e-bike battery, the bad reviews, this month\'s rent... a rider\'s day is always the same.'],
      start: s => { s.skills.fitness += 1; s.staminaMax += 10; s.hpMax += 10; s.hp += 10; },
      fin: { savings: 10000, credit: 10000, bank: 0, bankWhy: 'Gig work, no payroll record: the bank says no', online: [3, 10000], ebike: true },
      work: { type: 'freelance', place: 'Streets', group: '🛵 Deliveries', act: 'Deliver takeout', slots: 3, stamina: 25, pay: 300, tips: 200, desc: 'Three hours of riding, paid per order, tips if you\'re lucky',
        lines: ['You deliver eleven orders straight. A security guard won\'t let you into one estate, so you climb the fence.', 'Rates double in the downpour. You\'re soaked through, and your screen is full of "Delivered on time".', 'While waiting for an order you glance at the supermarket shelves — the instant noodles are already half gone.'] } },
    { id: 'clerk', name: 'Convenience store clerk', icon: '🏪', rarity: 'N', mods: { marketPrice: -0.15 },
      intro: 'You work night shifts at a 24-hour convenience store; you\'ve seen what this city looks like at 4 a.m.', desc: '15% off at the supermarket; start with 2 boxes of noodles and 2 boxes of water',
      morning: ['You just got off the night shift; your eyes feel like sandpaper. The checkout beeps are still ringing in your head.', '¥23 an hour, a little over ¥4,000 a month. You\'ve thought about switching jobs, but never did.'],
      start: (s, G) => { G.add('noodle', 2); G.add('water', 2); },
      fin: { savings: 6000, credit: 8000, bank: 30000, bankName: 'Small salary loan', online: [3, 8000], ebike: true },
      work: { type: 'employee', boss: 'store manager', place: 'Convenience store', group: '🏪 Convenience store', act: 'Work the night shift', slots: 4, stamina: 15, pay: 200, desc: '¥23 an hour, sometimes you get to take expiring food', bonus: 'noodle',
        lines: ['At 2 a.m. a drunk buys twenty packs of cigarettes. You don\'t ask.', 'You log the expiring bread and noodles as waste — and slip them into your own bag.', 'The night counter is quiet; only the freezers hum.'] } },
    { id: 'sales', name: 'Real estate agent', icon: '📈', rarity: 'N', mods: { persuade: 15 },
      intro: 'You sell apartments; your mouth is your livelihood.', desc: 'Persuasion +15%; showing clients around might land you a commission',
      morning: ['A client\'s message wakes you: "Can we see the place again this afternoon?"', 'Two more sales to hit this month\'s target. You practice your smile in the mirror three times.'],
      fin: { savings: 30000, credit: 50000, bank: 150000, bankName: 'Salary credit loan', online: [3, 30000], car: { name: 'Sedan', value: 60000, carry: 16 } },
      work: { type: 'employee', boss: 'sales director', place: 'Sales office', group: '🏢 Sales office', act: 'Show clients around', slots: 3, stamina: 10, pay: 450, deal: [0.2, 20000], desc: 'Base pay + commission; with luck you close a sale',
        lines: ['A client strokes the wall of the show flat and asks: "Can we live here for the rest of our lives?" You smile and say of course.', 'You show a young couple five apartments. They say they\'ll think about it.', 'On the sales office\'s model, the whole city is brightly lit.'] } },
    { id: 'nurse', name: 'ER nurse', icon: '💉', rarity: 'R', mods: {},
      intro: 'You\'re a nurse in the ER of the No. 2 City Hospital, a colleague of Lin Xiao. Lately, the ER patients have been getting stranger.', desc: 'First aid level 2; start with first-aid kit ×2, antibiotics ×1; Lin Xiao trusts you more',
      morning: ['You just finished a 24-hour shift and collapsed on the bed still in your scrubs.', 'More and more patients in the ER lately, with stranger and stranger symptoms. You try not to think about it.'],
      start: (s, G) => { s.skills.firstaid = 2; G.add('firstaid', 2); G.add('antibiotic', 1); s.npcs.linxiao.trust += 25; },
      fin: { savings: 40000, credit: 40000, bank: 200000, bankName: 'Medical staff loan', online: [3, 30000], car: { name: 'Compact car', value: 50000, carry: 16 } },
      work: { type: 'employee', boss: 'head nurse', place: 'Hospital', group: '🏥 Hospital', act: 'Back to the hospital for a shift', slots: 4, stamina: 20, pay: 450, desc: 'Shift pay, and sometimes you can "borrow" some medicine', bonus: 'firstaid',
        lines: ['The ER lobby is packed with feverish patients. When you take an old man\'s temperature, his eyes are grey-white.', 'You\'re writing handover notes at the nurses\' station; you look up and a patient at the end of the hall is banging his head against the wall.', 'The head nurse tells you not to ask questions. You slip a box of first-aid kits into your locker.'] } },
    { id: 'chef', name: 'Sichuan head chef', icon: '👨‍🍳', rarity: 'R', mods: { morale: 3, combat: 2 },
      intro: 'You\'re the head chef of a Sichuan restaurant; nobody\'s wok arm is steadier, nobody\'s cleaver is faster.', desc: 'Morale +3 a day after the outbreak; with a cleaver in hand, combat +2',
      morning: ['You went to the market at 4 a.m.; you\'ve had barely two hours of sleep since.', 'The kitchen smoke, the owner\'s complaints, the apprentice ruining the radish again... another day at the wok begins.'],
      fin: { savings: 40000, credit: 30000, bank: 100000, bankName: 'Salary credit loan', online: [3, 20000], car: { name: 'Delivery van', value: 30000, carry: 22 } },
      work: { type: 'employee', boss: 'restaurant owner', place: 'Kitchen', group: '🔪 Kitchen', act: 'Work in the kitchen', slots: 4, stamina: 20, pay: 550, desc: 'Paid daily, and you can take some cured meat home', bonus: 'meat',
        lines: ['Half the usual customers today. The owner grumbles that some "rabies" thing scared them off.', 'You cook a hundred and twenty plates of twice-cooked pork; your wrists ache.', 'At closing, the owner shoves the nearly expired cured meat from the freezer into your arms: "Take it home."'] } },
    { id: 'electrician', name: 'Building electrician', icon: '🔌', rarity: 'R', mods: { diesel: 1 },
      intro: 'You\'re the electrician for your housing estate; you can wire any circuit and fix any appliance.', desc: 'Each barrel of diesel makes 1 more day of power; start with car battery ×2; you have a little Wuling van',
      morning: ['Someone tags you in the estate group chat first thing: "Building 3 tripped the breaker again!"', 'Changing bulbs, unclogging drains, smiling at residents. Your toolbag is fatter than your wallet.'],
      start: (s, G) => { G.add('battery', 2); },
      fin: { savings: 20000, credit: 20000, bank: 50000, bankName: 'Salary credit loan', online: [3, 15000], car: { name: 'Wuling van', value: 25000, carry: 22 } },
      work: { type: 'employee', boss: 'property manager', place: 'Property office', group: '🔧 Property office', act: 'Property office shift', slots: 3, stamina: 15, pay: 280, desc: 'Odd jobs, and nobody counts the batteries in the storeroom', bonus: 'battery',
        lines: ['You change a bulb for the old lady on the 6th floor; she insists on giving you two apples.', 'In the power room you look at the meters for the whole estate and think: in a few days, all of this goes dark.', 'The property manager makes you write a self-criticism for saying "better stock up on water" in the residents\' group.'] } },
    { id: 'coach', name: 'Fitness trainer', icon: '🏋️', rarity: 'R', mods: {},
      intro: 'You\'re a personal trainer; your job is lifting iron and yelling "one more set".', desc: 'Fitness 2, fighting 1; higher max stamina and health',
      morning: ['You were up at six and ran five kilometers on an empty stomach. Four personal training sessions today.', 'Missed the membership renewal target again. The manager says one more miss and your commission gets docked.'],
      start: s => { s.skills.fitness = 2; s.skills.combat = 1; s.staminaMax += 20; s.stamina += 20; s.hpMax += 20; s.hp += 20; },
      fin: { savings: 25000, credit: 30000, bank: 80000, bankName: 'Salary credit loan', online: [3, 20000], car: { name: 'Sedan', value: 70000, carry: 16 } },
      work: { type: 'employee', boss: 'gym manager', place: 'Gym', group: '🏋️ Gym', act: 'Teach personal training', slots: 3, stamina: 25, pay: 500, desc: 'Paid per session',
        lines: ['A client asks what all that muscle is for. You say: "Running fast."', 'You yell "one more set" all afternoon; your voice is hoarse.', 'The TV in front of the treadmills plays a rumor-denial report. Everyone\'s looking down at their phones.'] } },
    { id: 'veteran', name: 'Army veteran', icon: '🎖️', rarity: 'SR', mods: { nightDef: 8 },
      intro: 'You were a scout for five years; after discharge you became an office building security guard. Your body still remembers everything.', desc: 'Fighting 3; night defense +8; Uncle Zhou treats you like a comrade; you have severance pay and can get a veterans\' loan',
      morning: ['Out of habit you open your eyes at 5:59 and fold your blanket, just like in the army.', 'An office building guard, ¥3,800 a month. Sometimes you think back to the days you held a rifle.'],
      start: s => { s.skills.combat = 3; s.skills.fitness = 1; s.staminaMax += 10; s.stamina += 10; s.npcs.zhou.trust += 25; },
      fin: { savings: 60000, credit: 20000, bank: 100000, bankName: 'Veterans\' loan', online: [3, 15000], car: { name: 'Used SUV', value: 60000, carry: 18 } },
      work: { type: 'employee', boss: 'security chief', place: 'Office building', group: '🛡️ Office building', act: 'Office building guard', slots: 4, stamina: 10, pay: 200, desc: 'Stand guard for a day',
        lines: ['You stand in the lobby all day. More and more of the people coming and going are coughing.', 'The security chief asks you to escort a drunk troublemaker out. You only need one hand.', 'On a security monitor, a figure in the underground garage has been standing completely still for three hours.'] } },
    { id: 'writer', name: 'Web novelist', icon: '✍️', rarity: 'SR', mods: { points: 0.3, persuade: 10 },
      intro: 'You write web novels that flop; you\'ve written three doomsday-hoarding novels and none took off. Now you\'re the protagonist.', desc: '"I know how this goes": points +30%, persuasion +10%; freelancer, banks won\'t lend to you',
      morning: ['You don\'t wake until 1 p.m. You wrote until 4 a.m. last night, and you still have only seventeen subscribers.', 'Comments begging for updates, messages from your editor, three months of unpaid rent... a flop writer\'s daily life.'],
      fin: { savings: 5000, credit: 20000, bank: 0, bankWhy: 'Freelancer, unsteady income: the bank says no', online: [3, 15000], car: null },
      work: { type: 'freelance', place: 'At the desk', group: '✍️ Writing', act: 'Write an update', slots: 3, stamina: 10, pay: 100, points: 3, desc: 'Attendance bonus + tips, better than nothing; writing also helps you think things through',
        lines: ['You write six thousand words. A reader comments: "The protagonist didn\'t hoard nearly enough, it\'s unrealistic."', 'You turn your plan for these five days into an outline. Your editor says: "Nice opening."', 'You reach the chapter where the protagonist is backstabbed by a relative, and stop to think for a long time.'] } },
    { id: 'foreman', name: 'Construction contractor', icon: '👷', rarity: 'SR', mods: { fortMult: 0.5 },
      intro: 'You\'re a construction contractor with twenty-odd workers under you; you can get any material on a site.', desc: 'Your own boss: fortifying +50%; start with boards ×2; you can go collect from your client',
      morning: ['The site calls before dawn: "Boss, the rebar\'s here, unload it or not?"', 'The client is six months late paying, and the workers\' wages are due at the end of the month. A contractor looks flush, but it\'s all cash flow.'],
      start: (s, G) => { G.add('board', 2); },
      fin: { savings: 150000, credit: 100000, bank: 500000, bankName: 'Small business loan', online: [3, 50000], car: { name: 'Site pickup', value: 80000, carry: 30, pickup: true }, receivable: 300000 },
      work: { type: 'self', place: 'Site', group: '🏗️ Site', act: 'Supervise the site', slots: 3, stamina: 15, pay: 3000, desc: 'Collect a progress payment and haul some materials off the site', bonus: 'board',
        lines: ['You walk the site and have the workers stack the leftover rebar neatly — you\'ll be needing it.', 'The inspector is nitpicking again. You hand him a cigarette and the problem goes away.', 'From the scaffolding you look into the distance: behind the city skyline, there\'s a thread of black smoke.'] } },
    { id: 'heir', name: 'Rich kid', icon: '💎', rarity: 'SSR', mods: {},
      intro: 'You\'re the only son of the richest man in the city; your biggest worry is not having enough sports car colors.', desc: 'More money than you can spend; but pampered: max stamina -20, and the supercar trunk only fits one box of noodles',
      morning: ['You wake up in a three-meter-wide bed. The butler says softly outside the door that breakfast and today\'s three new cars are ready.', 'Last night\'s party, today\'s yacht, next week\'s auction... your life has never lacked anything except meaning.'],
      start: s => { s.staminaMax -= 20; s.stamina = s.staminaMax; },
      fin: { savings: 1000000, credit: 1000000, bank: 3000000, bankName: 'Private bank credit line', online: [0, 0], car: { name: 'Supercar', value: 1500000, carry: 6 } },
      work: { type: 'idle', place: 'Family', group: '💎 Family', act: 'Ask the family for pocket money', slots: 1, stamina: 0, pay: 200000, max: 2, desc: '¥200k each time (Dad will ask what you\'ve been up to)',
        lines: ['Dad is silent on the phone for three seconds: "...Fine. Don\'t go gambling again."', 'Mom transfers the money without a word and asks if you\'re coming home for dinner.'] } },
    { id: 'expert', name: 'Survival expert', icon: '🧭', rarity: 'SSR', mods: { carry: 6, scav: 10 },
      intro: 'You\'re a wilderness survival vlogger with two million followers. You\'ve taught people how to survive for ten years; now it\'s your turn.', desc: 'Scavenging power +10, haul +6; start with a compound crossbow, a water purifier and a flashlight',
      morning: ['You wake up in a tent — last night you were out of town filming "72 Hours of Wilderness Survival".', 'Two million followers, three livestreams a month, countless comments saying "this is staged, right?"'],
      start: (s, G) => { s.skills.driving = 1; G.add('crossbow', 1); G.add('purifier', 1); G.add('flashlight', 1); },
      fin: { savings: 500000, credit: 100000, bank: 500000, bankName: 'Influencer business loan', online: [3, 50000], car: { name: 'Modified off-roader', value: 250000, carry: 22 } },
      work: { type: 'freelance', place: 'Livestream room', group: '📹 Livestream', act: 'Livestream sales', slots: 3, stamina: 10, pay: 20000, desc: 'Commission per order',
        lines: ['You sell compressed biscuits on your livestream; five thousand boxes sell out in three minutes.', 'Someone in the chat asks: "How much have YOU stocked up?" You smile and don\'t answer.', 'You demo purification tablets on stream. Three times the usual number of viewers tune in.'] } },
  ];

  // ---------- 家境 ----------
  // home：rent 租房 / mortgage 自住房还背着房贷 / own 全款房 / estate 祖宅（住进独栋）；value 急售能拿到的钱；mortgage 抵押贷款额度
  const BG = [
    { id: 'normal', name: 'Ordinary family', icon: '🏠', rarity: 'N', mods: {}, desc: 'Nothing special. Both parents alive, and your two-bedroom flat still has twenty years of mortgage on it.',
      home: { type: 'mortgage', name: 'Old two-bedroom flat (worth ¥1.3M, ¥650k left on the mortgage)', worth: 1300000, value: 260000, note: 'The buyer\'s down payment first pays off part of your mortgage; within five days you only get ¥260k, and the rest comes a month later' } },
    { id: 'moonlight', name: 'Paycheck to paycheck', icon: '💸', rarity: 'N', mods: { credit: 30000 }, desc: 'Only ¥1,500 in savings, renting; but credit limit +¥30k, two more online lenders',
      start: s => { s.money = 1500; }, home: { type: 'rent', name: 'A rented two-bedroom in an old estate' }, online: 2 },
    { id: 'loner', name: 'Living alone', icon: '🧍', rarity: 'N', mods: {}, desc: 'Renting alone, parents far away and can\'t join; a loner, max stamina +20',
      start: s => { s.flags.noFamily = true; s.staminaMax += 20; s.stamina += 20; }, home: { type: 'rent', name: 'A rented two-bedroom in an old estate' } },
    { id: 'wealthy', name: 'Comfortable family', icon: '🏡', rarity: 'R', mods: {}, desc: 'The flat is paid off; savings +¥100k; your parents trust you more and lend more generously',
      start: s => { s.money += 100000; s.npcs.mom.trust += 10; s.npcs.dad.trust += 10; }, home: { type: 'own', name: 'A paid-off two-bedroom (worth ¥1.5M)', worth: 1500000, value: 450000, mortgage: 600000, note: 'Quick sale: within five days you only get the buyer\'s ¥450k down payment' }, borrow: 2 },
    { id: 'social', name: 'Everyone\'s friend', icon: '🤝', rarity: 'R', mods: {}, desc: 'Renting; everyone\'s starting trust in you +15, and they lend you half again as much',
      start: s => { Object.keys(s.npcs).forEach(k => { s.npcs[k].trust += 15; }); }, home: { type: 'rent', name: 'A rented two-bedroom in an old estate' }, borrow: 1.5 },
    { id: 'demolish', name: 'Demolition payout', icon: '🏗️', rarity: 'SR', mods: {}, desc: 'Your hometown was demolished: ¥800k compensation, plus two resettlement flats',
      start: s => { s.money += 800000; }, home: { type: 'own', name: 'Resettlement flats from the demolition (worth ¥1.2M each)', worth: 1200000, value: 360000, mortgage: 500000, note: 'Quick-sell one: within five days you only get the ¥360k down payment' }, borrow: 1.5 },
    { id: 'pickup', name: 'Owns a pickup', icon: '🛻', rarity: 'SR', mods: {}, desc: 'Renting, but you start with a pickup: haul 30 slots per trip, access to the wholesale market',
      start: s => { s.pickup = true; }, home: { type: 'rent', name: 'A rented two-bedroom in an old estate' } },
    { id: 'estate', name: 'Suburban ancestral home', icon: '🏞️', rarity: 'SSR', mods: {}, desc: 'Start in Grandpa\'s suburban house (defense 18, warehouse 100, room to grow vegetables); you can\'t sell it, but you can mortgage it',
      start: s => { s.shelter.id = 'villa'; }, home: { type: 'estate', name: 'Suburban ancestral home (worth ¥2M)', worth: 2000000, value: 0, mortgage: 500000 } },
  ];

  const TRAIT = [
    { id: 'owl', name: 'Night owl', icon: '🦉', rarity: 'N', mods: { slots: 1 }, desc: '1 extra hour every prep day' },
    { id: 'iron', name: 'Iron stomach', icon: '🍖', rarity: 'N', mods: { foodSave: 0.5 }, desc: 'Your own food use is halved after the end' },
    { id: 'optimist', name: 'Optimist', icon: '😄', rarity: 'N', mods: { morale: 2 }, desc: 'Morale +2 a day after the outbreak, starting morale 85',
      start: s => { s.morale = 85; } },
    { id: 'shy', name: 'Socially anxious', icon: '😶', rarity: 'N', mods: { persuade: -15, scav: 6 }, desc: 'Persuasion -15%, but being alone keeps you sharp: scavenging power +6' },
    { id: 'hoarder', name: 'Hoarder', icon: '📦', rarity: 'R', mods: { cap: 15 }, desc: 'A natural organizer: warehouse +15 slots' },
    { id: 'bargain', name: 'Haggler', icon: '🏷️', rarity: 'R', mods: { price: -0.1 }, desc: '10% off at every store' },
    { id: 'lucky', name: 'Lucky devil', icon: '🍀', rarity: 'R', mods: { points: 0.2 }, desc: 'Points gained +20%' },
    { id: 'strong', name: 'Born strong', icon: '💪', rarity: 'SR', mods: { combat: 6, carry: 4 }, desc: 'Your own combat +6, haul +4 slots' },
    { id: 'memory', name: 'Photographic memory', icon: '🧠', rarity: 'SR', mods: {}, desc: 'Start with 120 extra points',
      start: s => { s.points += 120; s.stats.pointsTotal += 120; } },
    { id: 'favored', name: 'The System\'s favorite', icon: '✨', rarity: 'SSR', mods: { shopDisc: 0.25 }, desc: '25% off the System Shop; start with 150 extra points',
      start: s => { s.points += 150; s.stats.pointsTotal += 150; } },
    { id: 'prophet', name: 'Prophetic dreams', icon: '🔮', rarity: 'SSR', mods: {}, desc: 'Start with the "Doomsday Radar" and 1 Access Shard',
      start: s => { s.perks.radar = true; s.fragments += 1; } },
  ];

  const CATS = [
    { key: 'job', name: 'Job', list: JOB },
    { key: 'bg', name: 'Background', list: BG },
    { key: 'trait', name: 'Talent', list: TRAIT },
  ];

  function draw(key, rnd) {
    rnd = rnd || Math.random;
    const cat = CATS.find(c => c.key === key);
    let t = 0; Object.keys(RARITY).forEach(r => { t += RARITY[r].weight; });
    let x = rnd() * t, rar = 'N';
    for (const r of Object.keys(RARITY)) { x -= RARITY[r].weight; if (x <= 0) { rar = r; break; } }
    const pool = cat.list.filter(c => c.rarity === rar);
    return pool[Math.floor(rnd() * pool.length)].id;
  }
  function find(key, id) { const c = CATS.find(x => x.key === key); return c && c.list.find(x => x.id === id); }
  // 英文版显示成 ¥50k / ¥1.2M
  const W = n => (root.GAME_LANG === 'en' ? (n >= 1e6 ? `¥${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `¥${Math.round(n / 1000)}k` : `¥${n}`) : n >= 10000 ? `${+(n / 10000).toFixed(1)} ×10k` : `¥${n}`);
  // 卡面上的「钱」那一行
  function finLine(key, id) {
    const c = find(key, id); if (!c) return '';
    if (key === 'job' && c.fin) {
      const f = c.fin; const car = f.car ? f.car.name : f.ebike ? 'E-bike' : 'No car';
      return `Savings ${W(f.savings)} · credit card ${W(f.credit)} · ${f.bank ? `Bank will lend ${W(f.bank)}` : 'No bank loan'} · ${car}`;
    }
    if (key === 'bg' && c.home) {
      const h = c.home;
      return h.type === 'rent' ? 'Renting: no property to sell' : h.type === 'mortgage' ? `Home worth ${W(h.worth)}, with a mortgage: quick sale gets you ${W(h.value)}` : h.type === 'estate' ? `Ancestral home worth ${W(h.worth)}: can be mortgaged for ${W(h.mortgage)}` : `Home worth ${W(h.worth)}: quick sale gets you ${W(h.value)}, or mortgage for ${W(h.mortgage)}`;
    }
    return '';
  }

  root.GameData.ORIGINS = { RARITY, JOB, BG, TRAIT, CATS, draw, find, finLine };
})(typeof window !== 'undefined' ? window : globalThis);
