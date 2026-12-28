/* 随机事件 & 剧情事件
 * phase: 'prep'（准备期行动后）/ 'night'（准备期夜晚）/ 'survival'（生存期早晨）
 * days: [最早, 最晚]（准备期是第几天；生存期是末日第几天）
 * at: 生存期固定在第几天触发的剧情事件
 * once: 默认 true（整局只出现一次）；repeat: true 可重复
 * options[].req 返回字符串 = 不可选原因
 */
(function (root) {
  'use strict';

  const E = [];
  const add = e => E.push(e);
  const has = (s, id, n = 1) => (s.inv[id] || 0) >= n;

  // ======================= 准备期 · 白天 =======================

  add({ id: 'boss_call', phase: 'prep', days: [1, 4], weight: 3, icon: '📞', title: 'The boss calls',
    cond: (s) => s.job === 'employed' && !s.ds.worked && s.slot >= 3,
    text: (s, G) => { const w = G.workInfo(); return `Your phone is buzzing like crazy. The screen says "${w.boss.replace(/.*[「"]|[」"]/g, '') || w.boss}".\n\n"${s.name}! Why didn't you show up at ${w.place} today? Do you want this month's attendance bonus or not?! Get back here this afternoon!"`; },
    options: [
      { label: '"On my way!" Cave and go back', desc: 'Takes 3 hours, +¥300', req: (s, G) => (G.slotsLeft() < 3 ? 'Not enough time' : null),
        run: (s, G) => { G.useSlots(3); G.money(300); s.ds.worked = true; G.log('You slink back to your desk and get lectured by your boss all afternoon.'); } },
      { label: '"I quit!" Resign on the spot', desc: 'Points +20, no final pay', run: (s, G) => {
        s.job = 'quit'; s.flags.bossTold = true; G.points(20, 'Just walked out');
        G.log('"I quit." You say it calmly and hang up.', 'event');
        G.log('Three seconds of silence on the other end, then a stream of curses. You block his number and feel refreshed.', 'good'); } },
      { label: 'Just hang up', desc: 'The boss will be even angrier', run: (s, G) => { s.flags.bossAngry = true; G.log('You hit the red button and put the phone face down on the desk.'); } },
    ] });

  add({ id: 'limit_buy', phase: 'prep', days: [3, 5], weight: 2, icon: '🚫', title: 'Supermarket limits',
    text: 'A notice goes up outside Huimin Supermarket:\n"Due to heavy demand, effective today each customer is limited to 3 of each item."\n\nThe aunties in line grumble and curse.',
    options: [{ label: 'Got it', desc: 'Supermarket limits each item to 3 today', run: (s, G) => { s.limits.market = 3; G.log('The supermarket limits each item to 3 today.', 'bad'); } }] });

  add({ id: 'police', phase: 'prep', days: [2, 5], weight: 2, icon: '👮', title: 'The police come knocking',
    cond: s => s.stats.hoard >= 35,
    text: '"Knock knock knock."\n\nTwo police officers at the door: "Hello. Some residents report that you\'ve been hoarding large amounts of supplies. We\'d like to ask a few questions."',
    options: [
      { label: 'Explain honestly: you\'re opening a homestay', desc: 'Takes 1 hour, safe', run: (s, G) => { G.useSlots(1); G.log('The officers glance at your storeroom, remind you "don\'t hoard to profit", and leave.'); } },
      { label: 'Say you\'re filming a "hoarding challenge" video', desc: '60% Bluff your way out; if it fails, you\'ll have to give a statement', run: (s, G) => {
        if (G.chance(0.6)) { G.points(10, 'Quick thinking'); G.log('"Kids these days..." The officers shake their heads and leave.', 'good'); }
        else { G.useSlots(3); G.log('The officers don\'t buy it and take you to the station for a statement. Three hours wasted.', 'bad'); } } },
      { label: '"Actually, there will be zombies in five days."', desc: 'Are you sure?', run: (s, G) => {
        G.useSlots(2); s.flags.rumor = true;
        G.log('The two officers exchange a look, then politely give you a two-hour "legal education".', 'bad');
        G.log('Somehow word gets out: the whole building knows there\'s a "doomsday nutjob" on the 6th floor.', 'dim'); } },
    ] });

  add({ id: 'aunt_gossip', phase: 'prep', days: [1, 5], weight: 2, icon: '👵', title: 'Auntie Wang downstairs',
    cond: s => s.shelter.id === 'apartment' && s.stats.hoard >= 12,
    text: 'As you lug box after box upstairs, Auntie Wang downstairs cracks sunflower seeds and calls out loud enough for the whole building to hear:\n\n"Oh my, young man, all those instant noodles, is something wrong with your head? Is there a war coming?"\n\nA few neighbors laugh.',
    options: [
      { label: 'Just smile', desc: 'Remember this one', run: (s, G) => { s.flags.auntMocked = true; G.points(5, 'Holding back'); G.log('You smile and say nothing. Some scores get settled in a few days.'); } },
      { label: 'Kindly suggest she stock up too', desc: 'She probably won\'t listen', run: (s, G) => {
        s.flags.auntMocked = true; s.flags.auntWarned = true;
        G.log('"Auntie, things aren\'t safe lately, you should keep some extra rice too." Auntie Wang rolls her eyes: "Are you trying to jinx me?"'); } },
    ] });

  add({ id: 'colleague_mock', phase: 'prep', days: [1, 4], weight: 4, icon: '🤓', title: 'A coworker\'s mockery',
    cond: s => s.ds.worked && !s.npcs.zhangwei.mocked,
    text: 'At lunch, Zhang Wei posts the hoarding photos from your feed to the department group chat:\n\n"Guys, guys, we\'ve got a doomsday warrior in our department 😂😂😂"\n\nA row of "hahaha" in the chat.',
    options: [
      { label: '"Don\'t come begging me when it happens."', desc: 'Call it now: flag', run: (s, G) => { s.npcs.zhangwei.mocked = true; s.flags.vowZhang = true; G.log('You post one reply, then leave the department group.'); } },
      { label: 'Ignore it', run: (s, G) => { s.npcs.zhangwei.mocked = true; G.log('You ignore him. He keeps showing off all afternoon.'); } },
    ] });

  add({ id: 'discount', phase: 'prep', days: [1, 3], weight: 2, icon: '🏷️', title: 'Supermarket member day',
    text: 'A text arrives: "Huimin Supermarket member day — 20% off everything today!"\n\nA supermarket text has never looked so good.',
    options: [{ label: 'Yes!', desc: '20% off at the supermarket today', run: (s, G) => { s.discount.market = 0.8; G.log('Huimin Supermarket is 20% off everything today.', 'good'); } }] });

  add({ id: 'cheap_gen', phase: 'prep', days: [2, 5], weight: 2, icon: '⚙️', title: 'Second-hand generator',
    cond: s => !has(s, 'generator'),
    text: 'Someone on a second-hand app is dumping a diesel generator: "Almost new, moving, must sell, ¥2,000, pick up yourself, first come first served."\n\nNew, it costs five thousand.',
    options: [
      { label: 'Go pick it up now', desc: '¥2,000, takes 2 hours, uses 3 slots', req: (s, G) => (s.money < 2000 ? 'Not enough money' : G.free() < 3 ? 'No room in the warehouse' : G.slotsLeft() < 2 ? 'Not enough time' : null),
        run: (s, G) => { G.money(-2000); G.useSlots(2); G.add('generator', 1); G.log('The seller is a good-natured middle-aged guy who throws in an extension cord too.', 'good'); } },
      { label: 'Never mind', run: (s, G) => G.log('You swipe the listing away.') },
    ] });

  add({ id: 'pickpocket', phase: 'prep', days: [1, 5], weight: 1, icon: '👛', title: 'Subway pickpocket',
    cond: s => s.money > 4000,
    text: 'The rush-hour subway is packed like a sardine can. Suddenly your pocket feels lighter — a hand is sliding out of it!',
    options: [
      { label: 'Grab him', desc: 'Needs fighting or fitness experience', req: s => (s.skills.combat + s.skills.fitness < 1 ? 'You don\'t have the moves' : null),
        run: (s, G) => { G.points(10, 'Stood up to a thief'); G.log('You twist his wrist back; the thief howls in pain. People around you start clapping.', 'good'); } },
      { label: 'Shout "Stop, thief!"', desc: 'Probably won\'t get it back', run: (s, G) => {
        const n = Math.min(3000, Math.round(s.money * 0.1)); G.money(-n); G.log(`The thief disappears into the crowd. You lost ¥${n}.`, 'bad'); } },
    ] });

  add({ id: 'debt_call', phase: 'prep', days: [1, 5], weight: 3, icon: '☎️', title: 'Debt collector calls', repeat: true,
    cond: s => s.loans >= 1,
    text: '"Hello, this is XX Finance, regarding your loan..."\n\n"Hello, this is XX Fintech..."\n\nYour phone won\'t stop ringing. And the payment isn\'t even due yet.',
    options: [
      { label: 'Patiently stall them', desc: 'Takes 1 hour', run: (s, G) => { G.useSlots(1); G.log('You go back and forth with customer service for an hour.'); } },
      { label: 'Airplane mode', desc: 'Stamina -10 (stressed)', run: (s, G) => { G.stam(-10); G.log('Peace and quiet, but something still feels off.'); } },
    ] });

  add({ id: 'meet_doctor', phase: 'prep', days: [2, 4], weight: 2, icon: '👩‍⚕️', title: 'Run-in at the pharmacy',
    cond: s => !s.npcs.linxiao.believed,
    text: 'Outside the pharmacy you run into your college classmate Lin Xiao. She\'s in a white coat with dark circles under her eyes:\n\n"The ER has had several strange patients lately — high fevers, biting, really weird blood work... why are you buying so much medicine?"',
    options: [
      { label: 'Take the chance to tell her the truth', desc: 'She\'s seen the patients herself, so she\'s more likely to believe you', run: (s, G) => { G.tryPersuade('linxiao', 30); } },
      { label: '"It\'s for my elderly relatives."', run: (s, G) => { s.npcs.linxiao.trust += 15; G.log('Lin Xiao nods: "Stay safe." She saves your new number.'); } },
    ] });

  add({ id: 'zhou_help', phase: 'prep', days: [1, 5], weight: 3, icon: '🎖️', title: 'Uncle Zhou across the hall',
    cond: s => s.shelter.id === 'apartment' && s.stats.hoard >= 15 && !s.npcs.zhou.believed,
    text: 'You\'re panting in the stairwell with your fifth case of water when Uncle Zhou from across the hall silently takes one and helps carry it up to the 6th floor.\n\nHe puts the case down and looks at you for a long time:\n"Young man, you know something, don\'t you?"',
    options: [
      { label: 'Tell him the truth', desc: 'A veteran\'s instincts are sharp; better odds', run: (s, G) => { G.tryPersuade('zhou', 25); } },
      { label: '"Nothing, just stocking up."', run: (s, G) => { s.npcs.zhou.trust += 10; G.log('Uncle Zhou grunts and goes back inside.'); } },
    ] });

  add({ id: 'car_scratch', phase: 'prep', days: [1, 5], weight: 1, icon: '🚗', title: 'The car got scratched',
    cond: s => s.hasCar,
    text: 'You\'ve just come out of the supermarket when an e-bike scrapes a long line down your car door. The rider looks innocent: "I\'m in a hurry, let\'s settle this ourselves?"',
    options: [
      { label: 'Forget it, let him go', desc: 'You won\'t be driving this car for long anyway', run: (s, G) => { G.points(5, 'Big picture'); G.log('You wave him off. With the end of the world coming, what\'s a scratch?'); } },
      { label: 'Call the police', desc: 'Takes 2 hours', run: (s, G) => { G.useSlots(2); G.money(500); G.log('The traffic police come, and he pays you ¥500.'); } },
    ] });

  add({ id: 'refund', phase: 'prep', days: [1, 4], weight: 1, icon: '💸', title: 'Unexpected money',
    text: 'A former coworker suddenly transfers you ¥3,000: "The money I borrowed last year, I kept forgetting, sorry!"\n\nYou\'d forgotten all about it.',
    options: [{ label: 'Take it', run: (s, G) => { G.money(3000); G.log('Unexpected ¥3,000 received.', 'good'); } }] });

  add({ id: 'group_buy', phase: 'prep', days: [1, 3], weight: 2, icon: '🍚', title: 'Neighborhood group buy',
    text: 'The neighborhood group-buy chat is pooling an order of rice: "New northeastern rice, 25 kg a bag, minimum 5 bags, ¥600 delivered!"',
    options: [
      { label: 'Join for 5 bags', desc: '¥600, 60 food portions, 10 slots', req: (s, G) => (s.money < 600 ? 'Not enough money' : G.free() < 10 ? 'No room in the warehouse' : null),
        run: (s, G) => { G.money(-600); G.add('rice', 5); s.ds.food += 60; G.log('The organizer delivers the rice to your door herself.', 'good'); } },
      { label: 'Don\'t join', run: (s, G) => G.log('You close the chat.') },
    ] });

  add({ id: 'gas_queue', phase: 'prep', days: [5, 5], weight: 3, icon: '⛽', title: 'Line at the gas station',
    cond: s => s.hasCar || s.truck,
    text: 'The line at the gas station is hundreds of meters long; each car is limited to ¥200.',
    options: [
      { label: 'Wait and fill up', desc: 'Takes 2 hours; scavenging power after the outbreak +4', req: (s, G) => (G.slotsLeft() < 2 ? 'Not enough time' : null),
        run: (s, G) => { G.useSlots(2); s.flags.fullTank = true; G.log('Tank\'s full. After the end, this tank of fuel can take you a long way.', 'good'); } },
      { label: 'Skip the line', run: (s, G) => G.log('You turn around and leave.') },
    ] });

  add({ id: 'landlord', phase: 'prep', days: [2, 5], weight: 2, icon: '📋', title: 'Warning from building management',
    cond: s => s.shelter.id === 'apartment' && s._usage >= 0.8,
    text: 'Building management has stuck a notice on your door: "The stairwell is a public fire escape. Storing items here is prohibited. Clear it by the deadline or you will be fined."',
    options: [
      { label: 'Pay the fine ¥500', run: (s, G) => { G.money(-500); G.log('You pay the fine and the boxes stay where they are.'); } },
      { label: 'Spend time reorganizing', desc: 'Takes 2 hours, warehouse +5 slots', req: (s, G) => (G.slotsLeft() < 2 ? 'Not enough time' : null),
        run: (s, G) => { G.useSlots(2); s.shelter.bonusCap = (s.shelter.bonusCap || 0) + 5; G.log('You restack everything and somehow squeeze out 5 more slots.', 'good'); } },
    ] });

  add({ id: 'headhunter', phase: 'prep', days: [1, 2], weight: 1, icon: '👔', title: 'A headhunter calls', cond: s => s.job === 'employed',
    text: '"Hello, I\'m from XX Headhunting. A big tech company wants to poach you — double the salary, start next month. Interested?"',
    options: [{ label: '"Sorry, I\'m busy saving the world."', run: (s, G) => { G.points(5, 'Clear-headed'); G.log('The headhunter pauses: "...Huh?"'); } }] });

  add({ id: 'courier_delay', phase: 'prep', days: [2, 5], weight: 3, icon: '📦', title: 'Delivery delay',
    cond: s => s.orders.length > 0,
    text: 'The courier calls: "Orders are crazy lately, yours might be a day late, don\'t rush me, okay?"',
    options: [
      { label: 'Tip ¥300 so he delivers you first', desc: 'No more delivery delays', req: s => (s.money < 300 ? 'Not enough money' : null),
        run: (s, G) => { G.money(-300); s.orders.forEach(o => { o.safe = true; }); G.log('He happily agrees.', 'good'); } },
      { label: '"Okay, thanks for your hard work."', run: (s, G) => { s.orders.forEach(o => { if (!o.safe) o.day++; }); G.log('Your online order arrives a day late.', 'bad'); } },
    ] });

  add({ id: 'elevator', phase: 'prep', days: [1, 5], weight: 1, icon: '🛗', title: 'The elevator broke',
    cond: s => s.shelter.id === 'apartment' && s.stats.hoard >= 8,
    text: '"Elevator under repair. Please use the stairs."\n\nYou look at the supplies at your feet, then up at the 6th floor.',
    options: [{ label: 'Grit your teeth and carry it up', desc: 'Stamina -20', run: (s, G) => { G.stam(-20); G.log('By the time you reach the 6th floor, your legs are shaking.'); } }] });

  add({ id: 'rival', phase: 'prep', days: [3, 5], weight: 2, icon: '🧍', title: 'Another hoarder',
    text: 'There are only a few boxes of compressed biscuits left on the shelf. A man in a baseball cap reaches for them at the same moment you do.\n\nHe lowers his voice: "...You heard that voice too?"\n\nYou freeze. He turns and disappears into the crowd.',
    options: [{ label: ' (Am I not the only System host?)', run: (s, G) => { s.flags.otherHost = true; G.log('A chill runs through you. The System doesn\'t answer your questions.', 'dim'); } }] });

  add({ id: 'cough', phase: 'prep', days: [3, 5], weight: 2, icon: '😷', title: 'The sick man at the pharmacy',
    text: 'In line at the pharmacy, the man in front keeps coughing; dark red flecks of blood are seeping through his mask. The whites of his eyes are grey.\n\nThe clerk frowns and takes a step back.',
    options: [
      { label: 'Keep away from him', run: (s, G) => G.log('You quietly leave the line and come back another time.') },
      { label: 'Urge him to go to a hospital', desc: 'You know it\'s useless, but you want to try', run: (s, G) => { G.points(8, 'Kindness'); G.log('He looks at you with empty eyes. Every hair on your back stands up.'); } },
    ] });

  // ======================= 准备期 · 夜晚 =======================

  add({ id: 'uncle_borrow', phase: 'night', days: [1, 3], weight: 3, icon: '🧔', title: 'Second Uncle drops by',
    cond: s => !s.npcs.uncle.asked,
    text: 'At 9 p.m., Second Uncle Wang Jianguo shows up with a bag of fruit.\n\n"Nephew, your cousin wants to buy a car and he\'s five thousand short, could you lend him some? Your mom says you\'ve been throwing money around lately — young people need to learn to save..."',
    options: [
      { label: 'Lend him ¥5,000', desc: 'Money\'s just paper after the end anyway', req: s => (s.money < 5000 ? 'Not enough money' : null),
        run: (s, G) => { G.money(-5000); s.npcs.uncle.owe = true; s.npcs.uncle.asked = true; G.log('Second Uncle takes the money, then lectures you on "financial literacy" for half an hour before leaving.'); } },
      { label: 'Refuse', run: (s, G) => { s.npcs.uncle.mocked = true; s.npcs.uncle.asked = true; G.log('"Ungrateful brat!" Second Uncle slams the door. The next day, the whole family group knows you "forgot your relatives the moment you got rich".', 'bad'); } },
      { label: 'Tell him the end is coming', run: (s, G) => { G.tryPersuade('uncle', 0); s.npcs.uncle.asked = true; } },
    ] });

  add({ id: 'price_hike', phase: 'night', days: [2, 4], weight: 2, icon: '📈', title: 'Prices go up',
    text: 'Evening news: "Due to logistics, prices of some daily necessities have risen recently. Authorities say supplies are ample..."\n\nYou watch the prices in your shopping cart jump one by one.',
    options: [{ label: 'Better hurry', desc: 'Every item costs extra 10%', run: (s, G) => { s.priceMod += 0.1; G.log('Every item now costs an extra 10%.', 'bad'); } }] });

  add({ id: 'black_market', phase: 'night', days: [3, 5], weight: 2, icon: '🕶️', title: 'A mysterious seller',
    text: 'An unknown number adds you on WeChat: "Heard you\'re buying outdoor gear? I\'ve got some stuff, off the books, cheap."\n\nThe photo shows a compound crossbow and two gleaming fire axes.',
    options: [
      { label: 'Buy the crossbow', desc: '¥1,800 (normally ¥2,800)', req: (s, G) => (s.money < 1800 ? 'Not enough money' : G.free() < 1 ? 'Warehouse full' : null),
        run: (s, G) => { G.money(-1800); G.add('crossbow', 1); s.ds.weapons++; G.log('You meet at the back gate of the estate: cash in one hand, goods in the other.', 'good'); } },
      { label: 'Buy two fire axes', desc: '¥500', req: (s, G) => (s.money < 500 ? 'Not enough money' : G.free() < 2 ? 'Warehouse full' : null),
        run: (s, G) => { G.money(-500); G.add('axe', 2); s.ds.weapons += 2; G.log('The axes are heavy and reassuring.', 'good'); } },
      { label: '"Got anything harder?"', desc: '¥40,000: a pistol + 2 boxes of ammo (40 rounds)', req: (s, G) => (s.money < 40000 ? 'Not enough money' : G.free() < 3 ? 'Warehouse full' : null),
        run: (s, G) => { G.money(-40000); G.add('pistol', 1); G.add('ammo', 2); s.ds.weapons++; s.flags.boughtGun = true; G.log('There\'s a long silence, then he sends an address. That night, in an abandoned garage, you pick up a package wrapped in oilcloth.', 'event'); } },
      { label: 'Delete him', run: (s, G) => G.log('It doesn\'t feel right; you delete him.') },
    ] });

  add({ id: 'mom_call', phase: 'night', days: [2, 4], weight: 3, icon: '👩', title: 'A call from Mom',
    cond: s => !s.flags.noFamily && !s.npcs.mom.believed && !s.npcs.mom.hinted,
    text: '"Hello, son, have you eaten? The news says there\'s some strange illness in the south, be careful..."\n\nMom\'s voice is the same as always, chattering away.',
    options: [
      { label: 'Tell her the truth', run: (s, G) => { G.tryPersuade('mom', 5); } },
      { label: 'Tell her to stock up on rice and medicine', desc: 'She\'ll make some preparations herself', run: (s, G) => { s.npcs.mom.hinted = true; s.npcs.dad.hinted = true; G.log('"Yes, yes, I know." Mom agrees quickly. You can\'t tell if she took it seriously.'); } },
      { label: 'Just chat about everyday things', desc: 'Stamina +10', run: (s, G) => { G.stam(10); G.log('You talk for a long time. Before you hang up, you say: "Mom, I love you." There\'s a stunned silence on the other end.'); } },
    ] });

  add({ id: 'blackout', phase: 'night', days: [4, 4], weight: 5, icon: '🔌', title: 'Blackout in the estate',
    text: 'At 8 p.m. the whole estate suddenly loses power. In the dark, someone shouts from a balcony: "What\'s going on?"\n\nThe power comes back two hours later.',
    options: [{ label: '……', run: (s, G) => {
      if (has(s, 'generator')) { G.points(15, 'Generator test successful'); G.log('You start the generator and the flat is lit up bright as day. The neighbors look enviously at your window.', 'good'); }
      else G.log('You sit in the dark for two hours and, for the first time, truly feel it — power can run out.'); } }] });

  add({ id: 'family_group', phase: 'night', days: [2, 4], weight: 3, icon: '💬', title: 'The family group chat',
    cond: s => s.npcs.uncle.mocked,
    text: 'Second Uncle posts a long voice message in the family group. The transcript reads:\n\n"We\'ve got a doomsday prophet in the family! Hoarding every day, not even going to work properly — I think something\'s wrong with his head, everyone should look out for him."\n\nA few elders follow up with "😂".',
    options: [
      { label: '"Don\'t come begging me when it happens."', desc: 'Call it now — it\'ll feel better when they eat their words', run: (s, G) => { s.flags.vowUncle = true; G.log('The group goes quiet for a few seconds, then Second Uncle posts a string of "heh heh".'); } },
      { label: 'Leave the group', run: (s, G) => G.log('You leave the family group. Out of sight, out of mind.') },
    ] });

  add({ id: 'flash_sale', phase: 'night', days: [2, 4], weight: 2, icon: '✨', title: 'System flash sale',
    cond: s => !s.perks.space,
    text: '[DING! The System detects the Host\'s warehouse is running out of space.]\n\n[Flash sale: "Pocket space" 20% off tonight, only 120 points! Gone when it\'s gone.]',
    options: [
      { label: 'Redeem now (120 points)', req: s => (s.points < 120 ? 'Not enough points' : null),
        run: (s, G) => { G.points(-120); G.grantPerk('space'); } },
      { label: 'Maybe next time', run: (s, G) => G.log('[System]: ...The Host is so thrifty.', 'sys') },
    ] });

  add({ id: 'glitch', phase: 'night', days: [3, 5], weight: 1, icon: '⚠️', title: 'System error',
    text: 'At 3 a.m., a harsh crackle of static jolts you awake.\n\n[Ding... ding.......... System... err...or...]\n[Experiment #0427... observation sample... uploading emotional data...]\n[...masking...]\n\nThe voice in your head is calm again: "Host, that was routine maintenance."',
    options: [
      { label: 'Press it: "What does \'experiment number\' mean?"', run: (s, G) => { G.fragment('System error'); G.log('The System is silent for a long time, then answers only: "Host permissions insufficient."', 'sys'); } },
      { label: 'Pretend you didn\'t hear and go back to sleep', run: (s, G) => G.log('You roll over. Some things are better left unknown.') },
    ] });

  add({ id: 'doctor_call', phase: 'night', days: [3, 5], weight: 4, icon: '🏥', title: 'A call in the night',
    cond: s => s.npcs.linxiao.told > 0 && !s.npcs.linxiao.believed,
    text: 'At 1 a.m., Lin Xiao calls, her voice shaking:\n\n"What you said last time... today I saw a patient who\'d been dead for two hours sit up. He bit off half a security guard\'s face."\n\n"What do you actually know?"',
    options: [{ label: 'Tell her everything', desc: 'This time she\'ll definitely believe you', run: (s, G) => { G.tryPersuade('linxiao', 100); } }] });

  add({ id: 'cat', phase: 'night', days: [1, 4], weight: 2, icon: '🐱', title: 'A kitten in the stairwell',
    text: 'On your way home, a scrawny orange cat crouching in the stairwell meows at you.',
    options: [
      { label: 'Take it home', desc: 'Keeps rats away after the outbreak, morale +', run: (s, G) => { s.flags.cat = true; G.log('You name it "Tuntun" ("Hoardy"). It eats a whole sausage and falls asleep at your feet.', 'good'); } },
      { label: 'Give it some food and go', run: (s, G) => G.log('You tear open a sausage and leave it on the floor.') },
    ] });

  add({ id: 'nightmare', phase: 'night', days: [1, 5], weight: 2, icon: '😱', title: 'Nightmare',
    text: 'You dream countless grey-white hands are dragging you into the dark. You wake in a cold sweat; it\'s not light yet.',
    options: [
      { label: 'Get up and check the storeroom', desc: 'Stamina -15 tomorrow, points +5', run: (s, G) => { s.flags.tired = 15; G.points(5, 'Prepared for danger'); G.log('You stare at the room full of supplies for a long time until your heart settles.'); } },
      { label: 'Drink some warm milk and go back to sleep', run: (s, G) => G.log('You sleep deeply.') },
    ] });

  add({ id: 'friend_party', phase: 'night', days: [1, 3], weight: 1, icon: '🍻', title: 'Night out with friends',
    text: 'Someone in the college group chat is organizing: "BBQ skewers this weekend! It\'s been forever!"\n\nWatching the lively chat, you feel a bit dazed — this might be the last time.',
    options: [
      { label: 'Go, one last night of fun', desc: '¥500, stamina -10 tomorrow, morale reserve +10', run: (s, G) => { G.money(-500); s.flags.tired = 10; s.flags.goodMemory = true; G.log('You drink a lot and laugh loudly. Nobody knows why you suddenly start crying.'); } },
      { label: 'Make an excuse', run: (s, G) => G.log('"Next time for sure." You type it out, knowing there won\'t be a next time.') },
    ] });

  // ======================= 生存期 · 剧情 =======================

  add({ id: 'parents', phase: 'survival', at: 2, icon: '📞', title: 'The last phone call',
    cond: s => (s.npcs.mom.hinted || s.npcs.dad.hinted) && !s.npcs.mom.joined && !s.npcs.dad.joined,
    text: 'The signal keeps cutting out, but you finally get through to Mom:\n\n"Son... we\'re okay, we stocked up on rice like you said... but those things are all over downstairs... your dad says he\'s going out to find you..."\n\nThe line goes dead.',
    options: [
      { label: 'Risk crossing to the west side to bring them back', desc: 'Uses all of today\'s actions; the stronger you are, the safer', run: async (s, G) => {
        s.ap = 0;
        const p = G.scavPower();
        if (G.rint(0, 100) + p > 70) {
          G.log('You cross three streets and split two zombies blocking the stairwell with an axe. The moment Mom opens the door, she throws her arms around you.', 'good');
          G.recruitNpc('mom'); G.recruitNpc('dad'); G.add('rice', 1); G.points(40, 'Brought the family home'); G.morale(15);
        } else {
          G.hurt('player', G.rint(20, 35), 'zombie');
          G.log('A horde cuts you off halfway, and you barely escape home covered in blood.', 'bad');
          if (G.chance(0.6)) { G.log('The next day you try again, and finally bring them back.', 'good'); G.recruitNpc('mom'); G.recruitNpc('dad'); G.morale(10); }
          else { s.flags.parentsLost = true; G.log('When you call back, there\'s no signal anymore.', 'bad'); G.morale(-20); }
        } } },
      { label: 'Tell them to lock the door and hold out where they are', desc: 'They stocked up; maybe they can last', run: (s, G) => { s.flags.parentsHome = true; G.morale(-5); G.log('"Lock the door, don\'t open it for anyone. Wait for me." You say it again and again until there\'s only a dial tone.'); } },
    ] });

  add({ id: 'uncle_beg', phase: 'survival', at: 3, icon: '🧔', title: 'Second Uncle shows up',
    cond: s => !s.npcs.uncle.joined,
    text: s => `"BANG BANG BANG!" Through the pounding comes a sobbing voice:\n\n"Nephew! Open the door! It's me, your Second Uncle!"\n\nThrough the peephole: Second Uncle Wang Jianguo has lost a lot of weight. His wife and your cousin are behind him, all three covered in blood. ${s.npcs.uncle.mocked ? '\n\nThe man who was sneering at you in the family group a few days ago is now kneeling at your door.' : ''}${s.npcs.uncle.owe ? '\n\n"That five thousand... I\'ll pay you back, I swear!"' : ''}`,
    options: [
      { label: 'Open the door and take them in', desc: '+2 teammates (Second Uncle, your cousin), 2 more mouths', run: (s, G) => {
        G.recruitNpc('uncle'); G.recruit({ key: 'cousin', name: 'Cousin', icon: '👦', hp: 90, combat: 2 });
        G.points(s.flags.vowUncle ? 50 : 30, 'Payback · Second Uncle');
        G.log('The first thing Second Uncle does inside is stare at your room full of supplies for a whole minute.', 'event');
        G.log('"Nephew... I was... I was wrong before." His voice catches.', 'good'); G.morale(5); } },
      { label: 'Drop two boxes of noodles out the window', desc: 'Uses 6 food', req: (s, G) => (G.foodTotal() < 6 ? 'Not enough food' : null), run: (s, G) => {
        G.useFood(6); G.points(s.flags.vowUncle ? 40 : 25, 'Payback · Second Uncle');
        G.log('"Take these, Uncle, and look after yourselves." Second Uncle picks up the noodles; the look he gives you is complicated.'); } },
      { label: '"Uncle, didn\'t you say something was wrong with my head?"', desc: 'Close the door', run: (s, G) => {
        G.points(s.flags.vowUncle ? 70 : 45, 'Payback · Second Uncle'); G.morale(5);
        G.log('A long silence outside the door. Then footsteps, slowly fading.', 'event');
        G.log('You lean against the door, unsure whether what you feel is satisfaction or something else.', 'dim'); } },
    ] });

  add({ id: 'zhang_beg', phase: 'survival', at: 5, icon: '🤓', title: 'Zhang Wei\'s plea',
    cond: s => !s.npcs.zhangwei.joined,
    text: s => `Zhang Wei's hoarse voice comes over the walkie-talkie — somehow he found your channel:\n\n"Bro... I was wrong... I've been trapped in the office building for five days, half a bottle of water left... please, save me..." ${s.npcs.zhangwei.mocked ? '\n\nYou remember the row of "hahaha" in the department group.' : ''}`,
    options: [
      { label: 'Go get him out of the office', desc: 'Uses 1 action, +1 teammate (tech guy, radio contact ×2)', run: (s, G) => {
        s.ap = Math.max(0, s.ap - 1);
        if (G.chance(0.75)) { G.recruitNpc('zhangwei'); G.points(s.flags.vowZhang ? 45 : 30, 'Payback · Zhang Wei'); G.log('Zhang Wei bursts into tears the moment he sees you: "Doomsday warrior... no, doomsday boss! I\'ll do whatever you say from now on!"', 'good'); }
        else { G.hurt('player', G.rint(10, 20), 'zombie'); G.log('There were too many zombies in the office building; you couldn\'t find him.', 'bad'); } } },
      { label: '"Don\'t come begging me when it happens — I told you so."', desc: 'Switch off the walkie-talkie', run: (s, G) => { G.points(s.flags.vowZhang ? 50 : 35, 'Payback · Zhang Wei'); G.log('You switch off the walkie-talkie. The room goes quiet.'); } },
    ] });

  add({ id: 'hinted_friend', phase: 'survival', at: 4, icon: '🚪', title: 'A knock at the door',
    cond: s => ['ajie', 'linxiao', 'zhou'].some(k => s.npcs[k].hinted && !s.npcs[k].joined),
    text: s => { const k = ['ajie', 'linxiao', 'zhou'].find(k => s.npcs[k].hinted && !s.npcs[k].joined); return `Three long knocks and two short at the door.\n\nIt's ${GameData.NPCS[k].name}.\n\n"I thought about what you said for a long time, and I bought extra stuff after all... but I can't hold my place anymore. Can you take me in?"`; },
    options: [
      { label: 'Come in, quick!', run: (s, G) => { const k = ['ajie', 'linxiao', 'zhou'].find(k => s.npcs[k].hinted && !s.npcs[k].joined); G.recruitNpc(k); G.addFood(5); G.addWater(4); G.log('They brought some food and water too.', 'good'); } },
      { label: 'Sorry, we can\'t feed anyone else', run: (s, G) => { G.morale(-8); G.log('As the door closes, you don\'t dare look back.'); } },
    ] });

  add({ id: 'broadcast', phase: 'survival', at: 8, icon: '📻', title: 'Military broadcast',
    cond: s => has(s, 'radio') && !s.flags.rescueKnown,
    text: 'Through the static on the radio, a clear human voice suddenly comes through:\n\n"...This is the Eastern Theater Emergency Command... on day thirty, a rescue point will be set up at the stadium in the east of the city... survivors, hold on... also: the northern bio research institute is the source of the outbreak, stay away... repeat..."',
    options: [{ label: 'Write down the coordinates', desc: 'Unlocks the "Bio research institute"', run: (s, G) => { s.flags.rescueKnown = true; s.flags.labKnown = true; G.morale(15); G.points(20, 'Picked up a military broadcast'); G.log('"There\'s still hope!" Everyone cheers.', 'good'); } }] });

  // ======================= 生存期 · 随机 =======================

  add({ id: 'robbers', phase: 'survival', days: [6, 30], weight: 3, repeat: true, icon: '🔪', title: 'A gang of survivors', cond: (s, G) => (!s.flags.gangDone || Math.random() < 0.3) && (!G.facHinted || G.facHinted('tiger')),   // 先听说过黑虎帮，他们才会上门
    text: s => `${s.shelter.upgrades.camera ? 'The alarm goes off. On the camera feed,' : 'Arrogant shouting from downstairs:'} five or six men with machetes are blocking the door:\n\n"Listen up in there! We're the Black Tiger Gang! Hand over half your food and we'll let you live!"`,
    options: [
      { label: 'Hand over some supplies', desc: 'Lose about 25% of your supplies', run: (s, G) => { G.loseSupplies(0.25, 'Taken by the Black Tiger Gang'); G.morale(-8); } },
      { label: 'Fight them head-on', desc: (s, G) => `Our strength about ${G.teamPower()}, theirs about ${35 + s.sDay * 2}`, run: (s, G) => {
        const enemy = 35 + s.sDay * 2; const me = G.teamPower() * (0.7 + Math.random() * 0.6);
        if (me >= enemy) { G.points(40, 'Drove off the Black Tiger Gang'); G.morale(12); G.add('cigarette', 1); G.add('axe', G.chance(0.4) ? 1 : 0); s.stats.kills += 3; G.log('You send the gang running and take their stuff!', 'good'); }
        else { G.hurt('all', G.rint(12, 25), 'fight'); G.loseSupplies(0.2, 'Taken'); G.morale(-12); G.log('Outnumbered: you get hurt and they take some of your supplies.', 'bad'); } } },
      { label: 'Buy them off with 2 cartons of liquor & cigarettes', req: s => (!has(s, 'cigarette', 2) ? 'Not enough liquor & cigarettes' : null), run: (s, G) => { G.take('cigarette', 2); G.log('The leader weighs the cartons and grins: "Smart." They leave.'); } },
    ] });

  add({ id: 'rain', phase: 'survival', days: [1, 30], weight: 3, repeat: true, icon: '🌧️', title: 'It\'s raining', cond: (s, G) => !G.disaster(),
    text: 'A downpour. You put every pot and pan out on the balcony.',
    options: [{ label: 'Collect rainwater', desc: '+5 water (more with tablets or a rain barrel)', run: (s, G) => { s.today.rain = 1; const n = (has(s, 'tablet') ? 9 : 5) + (has(s, 'raincollector') ? 6 : 0); G.addWater(n); G.morale(3); G.log(`Collected ${n} ${(n) == 1 ? 'portion' : 'portions'} of drinkable water.`, 'good'); } }] });

  add({ id: 'cold', phase: 'survival', days: [10, 30], weight: 2, repeat: true, icon: '🥶', title: 'Cold snap', cond: (s, G) => !G.disaster(),
    text: 'The temperature plunges to zero. Nights without heating are hard to bear.',
    options: [{ label: 'Find a way to keep warm', desc: 'Uses 1 extra power tonight, or team health -10', run: (s, G) => { s.flags.coldTonight = true; G.log('Tonight you\'ll use 1 extra power for heating.'); } }] });

  add({ id: 'flu', phase: 'survival', days: [3, 30], weight: 2, repeat: true, icon: '🤒', title: 'Someone has a fever',
    cond: s => s.team.length > 0,
    text: (s, G) => { const m = G.pickMember(); s.flags.fluWho = m.uid; return `${m.name} has a high fever, burning up and talking nonsense.`; },
    options: [
      { label: 'Use a box of common medicine', req: s => (!has(s, 'coldmed') ? 'No common medicine' : null), run: (s, G) => { G.take('coldmed', 1); G.log('After the medicine, the fever slowly comes down.', 'good'); } },
      { label: 'Use a first-aid kit', req: s => (!has(s, 'firstaid') ? 'No first-aid kit' : null), run: (s, G) => { G.take('firstaid', 1); G.log('It barely holds the fever down.', 'good'); } },
      { label: 'Tough it out', desc: 'Their health -25', run: (s, G) => { G.hurtMember(s.flags.fluWho, 25, 'sick'); G.log('They stay in bed all day.', 'bad'); } },
    ] });

  add({ id: 'dog', phase: 'survival', days: [2, 20], weight: 2, icon: '🐕', title: 'A stray dog',
    text: 'A grubby golden retriever has been hanging around the door for days and wags its tail when it sees you.',
    options: [
      { label: 'Adopt it', desc: 'Night defense +3 (it barks a warning), morale +10', run: (s, G) => { s.flags.dog = true; G.morale(10); G.log('You name it "Momo". The first night it barks furiously out the window and warns you of zombies.', 'good'); } },
      { label: 'Drive it off', run: (s, G) => G.log('It whimpers and disappears into the ruins.') },
    ] });

  add({ id: 'mother_daughter', phase: 'survival', days: [3, 25], weight: 2, icon: '🆘', title: 'A cry for help across the street',
    text: 'On a balcony across the street, a mother holding her daughter is frantically waving a bedsheet that says "HELP". Their stairwell is packed with zombies.',
    options: [
      { label: 'Risk a rescue', desc: 'Uses 1 action; failure means injuries', run: (s, G) => {
        s.ap = Math.max(0, s.ap - 1);
        if (G.scavPower() * (0.6 + Math.random() * 0.8) > 30) { G.recruit({ name: 'Sister Zhao', icon: '👩', hp: 85, combat: 2, skill: 'cook' }); G.recruit({ name: 'Duoduo', icon: '👧', hp: 60, combat: 0 }); G.points(40, 'A daring rescue'); G.morale(10); G.log('You lay a board across from the rooftop and bring mother and daughter over.', 'good'); }
        else { G.hurt('player', G.rint(20, 30), 'zombie'); G.log('Zombies reach the rooftop and you have to retreat. The next day, the bedsheet is gone.', 'bad'); G.morale(-10); } } },
      { label: 'Lower a bag of supplies to them on a rope', desc: 'Uses 4 food + 4 water', req: (s, G) => (G.foodTotal() < 4 || G.waterTotal() < 4 ? 'Not enough supplies' : null),
        run: (s, G) => { G.useFood(4); G.useWater(4); G.points(15, 'Help in a time of need'); G.log('Across the gap, the mother bows deeply to you.'); } },
      { label: 'Draw the curtains', run: (s, G) => { G.morale(-10); G.log('You draw the curtains, but the crying still gets through.', 'bad'); } },
    ] });

  add({ id: 'trader', phase: 'survival', days: [4, 25], weight: 2, icon: '🎒', title: 'The rich man\'s plea',
    text: 'A middle-aged man in a filthy designer suit stands outside holding up a wad of cash:\n\n"A hundred thousand! A hundred thousand for one box of noodles! Please! I\'m the CEO of XX Group!"',
    options: [
      { label: 'Take the money and give him a box of noodles', desc: 'Money\'s useless now... but it feels great', req: (s, G) => (!has(s, 'noodle') && G.foodTotal() < 3 ? 'No noodles' : null),
        run: (s, G) => { if (has(s, 'noodle')) G.take('noodle', 1); else G.useFood(3); G.money(100000); G.points(20, 'The payoff of knowing first'); G.log('You toss the hundred thousand in cash into a corner. Five days ago, that was two years of your salary.', 'event'); } },
      { label: 'Trade for the medicine in his backpack instead of his watch', desc: 'He has first-aid kits in his bag', run: (s, G) => { G.useFood(2); G.add('firstaid', 2); G.log('You give him two portions of food for two first-aid kits. You don\'t take the watch — what would you do with it?', 'good'); } },
      { label: 'Send him away', run: (s, G) => G.log('He curses outside the door for a long time, then leaves in tears.') },
    ] });

  add({ id: 'mutant', phase: 'survival', days: [8, 30], weight: 2, repeat: true, icon: '👹', title: 'Mutant',
    text: 'Through the binoculars you see an unusually tall zombie. It runs fast and tears a car door open with one swipe.\n\nIt\'s looking in your direction.',
    options: [{ label: 'Get ready', desc: 'Zombie strength tonight +30%', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.3); s.flags.mutantTonight = true; G.log('Tonight\'s attack will be especially fierce.', 'bad'); } }] });

  add({ id: 'heli', phase: 'survival', days: [6, 25], weight: 1, icon: '🚁', title: 'Helicopter',
    text: 'A roar sweeps overhead — a military helicopter! It doesn\'t stop, heading east.',
    options: [{ label: 'Someone\'s still out there!', desc: 'Morale +10', run: (s, G) => { G.morale(10); G.log('Everyone runs to the window and watches until it disappears over the skyline.', 'good'); } }] });

  add({ id: 'wheel', phase: 'survival', days: [2, 30], weight: 2, repeat: true, icon: '🎡', title: 'System lucky wheel',
    cond: s => s.points >= 20,
    text: '[DING! Survival bonus: the lucky wheel is open. Spin once for 20 points!]',
    options: [
      { label: 'Spin once (20 points)', run: (s, G) => {
        G.points(-20); const r = Math.random();
        if (r < 0.25) { G.points(60, 'Wheel jackpot'); }
        else if (r < 0.5) { G.addFood(8); G.log('[System] Got 8 food.', 'sys'); }
        else if (r < 0.7) { G.addWater(8); G.log('[System] Got 8 water.', 'sys'); }
        else if (r < 0.85) { G.add('firstaid', 2); G.log('[System] Got first-aid kit ×2.', 'sys'); }
        else { G.log('[System] Thanks for playing, come again~', 'sys'); } } },
      { label: 'Don\'t spin', run: (s, G) => G.log('[System]: The Host is so rational.', 'sys') },
    ] });

  add({ id: 'rats', phase: 'survival', days: [3, 30], weight: 2, repeat: true, icon: '🐀', title: 'Rats',
    cond: (s, G) => G.foodTotal() > 15 && !s.perks.freeze,
    text: 'Rustling in the storeroom — rats have chewed through several bags.',
    options: [{ label: 'Check the damage', run: (s, G) => {
      if (s.flags.cat) { G.log('Tuntun caught three rats overnight and proudly lined them up by your bed. No losses!', 'good'); }
      else { const n = G.rint(3, 6); G.useFood(n); G.log(`The rats ruined ${n} ${(n) == 1 ? 'portion' : 'portions'} of food.`, 'bad'); } } }] });

  add({ id: 'gen_break', phase: 'survival', days: [5, 30], weight: 2, icon: '🔧', title: 'Generator failure',
    cond: s => has(s, 'generator'),
    text: 'The generator coughs a few times, puffs black smoke and stops.',
    options: [{ label: 'Repair', run: (s, G) => {
      if (s.team.some(m => m.skill === 'mechanic')) { G.log('A-Jie tinkers with it for half an hour, cigarette in mouth: "Minor problem, done."', 'good'); }
      else if (G.chance(0.5)) { G.stam(-20); G.log('You wrestle with it all afternoon following the manual, and finally fix it.', 'good'); }
      else { s.opened.power = 0; G.stam(-20); G.log('It\'s fixed, but all the diesel in the tank leaked out.', 'bad'); } } }] });

  add({ id: 'couple', phase: 'survival', days: [4, 25], weight: 2, icon: '👫', title: 'A couple with supplies',
    text: 'A young couple with bulging hiking packs comes to the door: "We have food, we just want somewhere safe. Can we join you?"',
    options: [
      { label: 'Welcome aboard', desc: '+2 teammates, +8 food +6 water', run: (s, G) => {
        const bad = G.chance(0.25);
        G.recruit({ name: 'Xiao Zhou', icon: '🧑', hp: 90, combat: 2, nature: bad ? 'thief' : 'good' }); G.recruit({ name: 'Xiao Lin', icon: '👩', hp: 85, combat: 1, skill: G.chance(0.5) ? 'medic' : 'cook', nature: bad ? 'thief' : 'good' });
        G.addFood(8); G.addWater(6); G.log('You\'ve gained two companions.', 'good'); } },
      { label: 'Refuse', run: (s, G) => G.log('They leave, disappointed.') },
    ] });

  add({ id: 'empty_house', phase: 'survival', days: [2, 20], weight: 2, icon: '🏚️', title: 'The empty flat next door',
    text: 'You notice the door of the flat next door is ajar. No one inside — no zombies either.',
    options: [{ label: 'Go in and look', run: (s, G) => { G.addFood(G.rint(3, 6)); G.addWater(G.rint(2, 5)); if (G.chance(0.5)) G.add('coldmed', 1); G.log('You find some food and water in the cabinets.', 'good'); } }] });

  add({ id: 'child', phase: 'survival', days: [3, 25], weight: 1, icon: '🧒', title: 'A child at the door',
    text: 'A very light knock at the door. It\'s a boy of seven or eight with a dirty face: "Mister, I\'m hungry..."',
    options: [
      { label: 'Take him in', desc: '+1 teammate (can\'t fight), morale +10', run: (s, G) => { G.recruit({ name: 'Little Stone', icon: '🧒', hp: 60, combat: 0 }); G.morale(10); G.log('He finishes a bowl of noodles and falls asleep hugging your leg.', 'good'); } },
      { label: 'Feed him and take him somewhere safe', desc: 'Uses 2 food', run: (s, G) => { G.useFood(2); G.points(10, 'Kindness'); G.log('You take him to a nearby survivor gathering point.'); } },
    ] });

  add({ id: 'bitten', phase: 'survival', days: [5, 30], weight: 1, icon: '🩸', title: 'A hidden wound',
    cond: s => s.team.length > 0,
    text: (s, G) => { const m = G.pickMember(); s.flags.bitWho = m.uid; return `You notice ${m.name} keeps their sleeve pulled low. You pull it up — there's a blackened scratch on their arm.\n\nThey hang their head: "I was afraid you'd throw me out..."`; },
    options: [
      { label: 'Use antibiotics right away', req: s => (!has(s, 'antibiotic') ? 'No antibiotics' : null), run: (s, G) => { G.take('antibiotic', 1); G.morale(5); G.log('The medicine came in time; the wound didn\'t get worse. They thank you in tears.', 'good'); } },
      { label: 'Keep them under watch', desc: '50% chance it gets worse', run: (s, G) => { if (G.chance(0.5)) { G.hurtMember(s.flags.bitWho, 40, 'infect'); G.log('The wound got worse after all...', 'bad'); } else G.log('Three days later, the wound scabs over. A false alarm.', 'good'); } },
    ] });

  add({ id: 'quarrel', phase: 'survival', days: [4, 30], weight: 3, repeat: true, icon: '💢', title: 'An argument',
    cond: s => s.morale < 50 && s.team.length >= 2,
    text: 'Two teammates fight over a pack of biscuits and nearly come to blows. Everyone looks at you.',
    options: [
      { label: 'Step in and mediate', desc: 'Uses 1 action, morale +12', req: s => (s.ap < 1 ? 'No action points left' : null), run: (s, G) => { s.ap--; G.morale(12); G.log('You gather everyone together and talk for a long time. The mood finally eases.', 'good'); } },
      { label: 'Stay out of it', desc: 'Morale -10, someone might leave', run: (s, G) => { G.morale(-10); if (G.chance(0.3)) G.memberLeaves(); } },
    ] });

  add({ id: 'alliance', phase: 'survival', days: [10, 25], weight: 1, icon: '🤝', title: 'The neighbors\' squad',
    text: 'The survivors in the building across signal you with mirror flashes, agreeing to trade supplies and warn each other.',
    options: [
      { label: 'Form an alliance', desc: 'Permanent defense +8', run: (s, G) => { s.flags.ally = true; G.log('From now on, every night the building across signals you with a flashlight.', 'good'); } },
      { label: 'Trade 1 carton of cigarettes for 6 of their water', req: s => (!has(s, 'cigarette') ? 'No liquor & cigarettes' : null), run: (s, G) => { G.take('cigarette', 1); G.addWater(6); G.log('Trade done.', 'good'); } },
    ] });

  add({ id: 'airdrop', phase: 'survival', days: [12, 28], weight: 2, icon: '🪂', title: 'Airdrop',
    text: 'A crate under a parachute lands in a parking lot two streets away. The zombies around are drawn to it too.',
    options: [
      { label: 'Go grab the airdrop', desc: 'Uses 1 action, risky', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; G.add('biscuit', 3); G.add('firstaid', 1);
        if (G.scavPower() < G.rint(20, 45)) { G.hurt('player', G.rint(10, 25), 'zombie'); G.log('You grab the airdrop but get scratched.', 'bad'); } else G.log('Compressed biscuits and first-aid kits!', 'good'); } },
      { label: 'Too dangerous', run: (s, G) => G.log('You watch others rush in.') },
    ] });

  add({ id: 'aunt_beg', phase: 'survival', days: [4, 15], weight: 3, icon: '👵', title: 'Auntie Wang',
    cond: s => s.flags.auntMocked && s.shelter.id === 'apartment',
    text: s => `Auntie Wang from downstairs hauls herself up to the 6th floor by the railing, clutching an empty bowl:\n\n"Young man... I ran my mouth before... ${s.flags.auntWarned ? 'You told me to stock up on rice and I didn\'t listen...' : ''} could you spare something to eat?"`,
    options: [
      { label: 'Give her 3 food', run: (s, G) => { G.useFood(3); G.points(25, 'Repaying spite with kindness'); G.log('Auntie Wang leaves wiping her tears. The next day she brings you a jar of her own pickled vegetables.'); } },
      { label: '"Auntie, is hoarding a sickness?"', run: (s, G) => { G.points(30, 'Payback · Auntie Wang'); G.log('Auntie Wang\'s face turns red and she shuffles back downstairs.'); } },
    ] });

  add({ id: 'boss_beg', phase: 'survival', days: [5, 20], weight: 3, icon: '👔', title: 'Your former boss',
    cond: s => s.flags.bossTold || s.flags.bossAngry,
    text: (s, G) => `While scavenging, you run into your former ${G.workInfo().boss}. He's curled up in an abandoned Mercedes, his clothes filthy.\n\n"Little... little ${s.name.slice(0, 1)}? Save me! I'll give you a raise! Double! No, ten times!"`,
    options: [
      { label: '"Still want that attendance bonus?"', desc: 'Turn and leave', run: (s, G) => { G.points(35, 'Payback · the boss'); G.log('You say it in exactly the tone he used to use, then stride off.', 'event'); } },
      { label: 'Point him toward the rescue point', run: (s, G) => { G.points(15, 'Big picture'); G.log('He thanks you over and over and leaves. Suddenly he doesn\'t seem so hateful.'); } },
    ] });

  add({ id: 'whisper', phase: 'survival', days: [18, 28], weight: 1, icon: '👁️', title: 'The System whispers',
    cond: s => s.fragments === 2,
    text: 'Late at night, you hear two voices talking in your head:\n\n"...Sample 0427\'s data is very interesting..."\n"...keep observing... don\'t intervene..."\n\nThen silence. In your palm there\'s a faintly glowing shard.',
    options: [{ label: 'Clutch the shard', run: (s, G) => { G.fragment('The System whispers'); } }] });


  // ======================= 第二批事件：职业专属 =======================

  add({ id: 'job_coder', phase: 'prep', days: [1, 4], weight: 4, icon: '💻', title: 'Server logs',
    cond: (s, G) => G.hasOrigin('coder'),
    text: 'Debugging a production issue at work, you find a strange string of requests in the logs. The source IP says Antarctica, and the same string keeps appearing in the parameters:\n\n"OBS-0427"\n\nA chill runs down your spine — it\'s exactly the same number as the System in your head.',
    options: [
      { label: 'Write a script to trace it', desc: 'Takes 2 hours, points +25', req: (s, G) => (G.slotsLeft() < 2 ? 'Not enough time' : null), run: (s, G) => { G.useSlots(2); G.points(25, 'A techie\'s hunch'); s.flags.coderTrace = true; G.log('The script runs for two hours and returns only one line: "The Observer is watching you."', 'event'); } },
      { label: 'Delete the logs and pretend you never saw them', run: (s, G) => G.log('You close the terminal. Some bugs shouldn\'t be fixed.') },
    ] });

  add({ id: 'job_rider', phase: 'prep', days: [2, 5], weight: 4, icon: '🛵', title: 'The last order',
    cond: (s, G) => G.hasOrigin('rider'),
    text: 'You take an order to an old building in an urban village. The man who opens the door is grey-faced, and the hand that takes the food is ice cold.\n\nSuddenly he grabs your wrist and opens his mouth —',
    options: [
      { label: 'Kick him off and ride away', desc: 'Health -10, but you\'ve seen what they are early', run: (s, G) => { G.hurt('player', 10, 'fight'); G.points(20, 'Narrow escape'); s.flags.sawZombie = true; G.log('You don\'t dare look back until you\'re three streets away. The man is standing in the stairwell, motionless, "watching" you.', 'bad'); } },
      { label: 'Smash the delivery box into him', desc: 'Lose the delivery box, the platform fines you ¥200', run: (s, G) => { G.money(-200); G.log('Scalding spicy soup splashes across his face, and he doesn\'t even blink. You know he\'s not human anymore.', 'event'); } },
    ] });

  add({ id: 'job_nurse', phase: 'prep', days: [2, 4], weight: 4, icon: '🏥', title: 'Called in for overtime',
    cond: (s, G) => G.hasOrigin('nurse'),
    text: 'The head nurse calls: "The ER is short-handed, you have to come in today!"\n\nYou know what kind of patients are in the ER now.',
    options: [
      { label: 'Go in, and "borrow" some medicine', desc: 'Takes 4 hours, +¥800, first-aid kit ×2, antibiotics ×2', req: (s, G) => (G.slotsLeft() < 4 ? 'Not enough time' : null),
        run: (s, G) => { G.useSlots(4); G.money(800); G.add('firstaid', 2); G.add('antibiotic', 2); s.npcs.linxiao.trust += 20; G.log('You pass Lin Xiao in the pharmacy. She looks at your backpack stuffed with medicine and says nothing.'); } },
      { label: 'Call in sick', run: (s, G) => G.log('"I\'ve got a fever," you say. It\'s not entirely a lie — you\'ve been feeling chilled for days.') },
    ] });

  add({ id: 'job_heir', phase: 'prep', days: [1, 4], weight: 4, icon: '🤵', title: 'The butler\'s suggestion',
    cond: (s, G) => G.hasOrigin('heir'),
    text: 'The old butler adjusts his gold-rimmed glasses: "Young master, your spending habits lately are... unusual. Shall I contact that Swiss company that builds private shelters?"',
    options: [
      { label: '"Steel plates, as many as possible, delivered today."', desc: '¥30,000, steel plate ×4 delivered to your door', req: (s, G) => (s.money < 30000 ? 'Not enough money' : G.free() < 12 ? 'No room in the warehouse' : null),
        run: (s, G) => { G.money(-30000); G.receive('steel', 4); G.log('In the afternoon a truck pulls up downstairs, and four military-grade steel plates are hoisted into your home.', 'good'); } },
      { label: '"Not yet, thank you, Uncle Fu."', run: (s, G) => G.log('The butler bows slightly and withdraws. Suddenly you want to bring him along too.') },
    ] });

  add({ id: 'job_expert', phase: 'prep', days: [1, 4], weight: 4, icon: '📹', title: 'A fan\'s question',
    cond: (s, G) => G.hasOrigin('expert'),
    text: 'On your livestream, a fan keeps spamming: "If there really was a zombie apocalypse, what should you do first?"\n\nTwo million people are waiting for your answer.',
    options: [
      { label: 'Do a serious episode: "The Doomsday Hoarding Guide"', desc: 'Points +30; you might have saved a lot of people', run: (s, G) => { G.points(30, 'Spreading the spark'); s.flags.warnedFans = true; G.log('That video gets over ten million views. Half the comments say you\'re "trolling"; the other half are quietly placing orders.', 'good'); } },
      { label: 'Livestream sales: outdoor gear special', desc: '+¥25,000', run: (s, G) => { G.raise(25000, 'Livestream sales commission'); G.log('Sold out in three minutes. Looking at the order count, you have mixed feelings.'); } },
    ] });

  add({ id: 'job_veteran', phase: 'prep', days: [1, 4], weight: 4, icon: '🎖️', title: 'An old comrade',
    cond: (s, G) => G.hasOrigin('veteran'),
    text: 'Your old squad leader calls, voice low: "The southern units mustered last night. They say it\'s an exercise, but they were issued live ammo... be careful over there."',
    options: [
      { label: 'Ask him to get you some "good stuff"', desc: 'Compound crossbow ×1, fire axe ×1', req: (s, G) => (G.free() < 2 ? 'Warehouse full' : null), run: (s, G) => { G.add('crossbow', 1); G.add('axe', 1); s.ds.weapons += 2; G.log('The next day, a package with no sender is left at your door.', 'good'); } },
      { label: '"Take care of yourself too, sir."', desc: 'Points +10', run: (s, G) => { G.points(10, 'Brothers in arms'); G.log('A pause on the line: "Don\'t worry. We\'re soldiers."'); } },
    ] });

  add({ id: 'job_writer', phase: 'prep', days: [1, 4], weight: 4, icon: '✍️', title: 'Your editor wants the manuscript',
    cond: (s, G) => G.hasOrigin('writer'),
    text: 'Editor: "Where\'s the outline for the new book? Doomsday stories are hot again, isn\'t that your specialty?"\n\nYou look out the window and laugh out loud.',
    options: [
      { label: 'Write "Doomsday Countdown" overnight', desc: 'Takes 3 hours, +¥5,000 advance, points +20', req: (s, G) => (G.slotsLeft() < 3 ? 'Not enough time' : null), run: (s, G) => { G.useSlots(3); G.raise(5000, 'Advance'); G.points(20, 'Playing yourself'); G.log('"The protagonist learns about the end of the world five days early..." Your editor says the opening is a cliché, but pays you anyway.'); } },
      { label: '"I\'m going to live this one myself."', run: (s, G) => G.log('Your editor sends a string of question marks. You block her — wait, should you warn her to stock up?') },
    ] });

  add({ id: 'job_chef', phase: 'prep', days: [1, 4], weight: 4, icon: '🔪', title: 'A cold storage clearout',
    cond: (s, G) => G.hasOrigin('chef'),
    text: 'The restaurant owner next door is going back to his hometown and wants to dump the cured meat in his freezer: "Brother, a thousand yuan and it\'s all yours!"',
    options: [
      { label: 'Take it all', desc: '¥1,000, cured sausage ×6', req: (s, G) => (s.money < 1000 ? 'Not enough money' : G.free() < 6 ? 'No room in the warehouse' : null), run: (s, G) => { G.money(-1000); G.receive('meat', 6); G.log('Six big glossy strings of it.', 'good'); } },
      { label: 'No thanks', run: (s, G) => G.log('You wave it off.') },
    ] });

  add({ id: 'job_foreman', phase: 'prep', days: [1, 4], weight: 4, icon: '👷', title: 'The workers',
    cond: (s, G) => G.hasOrigin('foreman'),
    text: 'A few workers who\'ve been with you for years come by: "Boss, heard you\'re renovating? We\'ve got nothing else to do."',
    options: [
      { label: 'Ask them to help fortify', desc: '¥3,000, defense +12 (takes no time)', req: s => (s.money < 3000 ? 'Not enough money' : null), run: (s, G) => { G.money(-3000); s.shelter.fort = Math.min(45, s.shelter.fort + 12); s.ds.def += 12; G.log('In one afternoon, every door and window is welded solid.', 'good'); } },
      { label: 'Give them time off to be with their families', desc: 'Points +15', run: (s, G) => { G.points(15, 'Loyal and decent'); G.log('"Spend more time with your families lately," you say. They don\'t understand, but they all nod.'); } },
    ] });

  add({ id: 'foreman_wages', phase: 'prep', days: [2, 4], weight: 4, icon: '👷', title: 'The workers\' wages',
    cond: (s, G) => G.hasOrigin('foreman') && !s.flags.paidWorkers,
    text: 'Old Li and a few workers are standing downstairs, rubbing their hands:\n\n"Boss, this month\'s wages... the kids\' school fees are due."\n\n¥12,000 in total. The client still hasn\'t paid, but you know that in five days this money won\'t mean a thing.',
    options: [
      { label: 'Pay them in full', desc: '¥12,000; they\'ll remember after the end', req: s => (s.money < 12000 ? 'Not enough money' : null), run: (s, G) => { G.money(-12000); s.flags.paidWorkers = true; G.points(15, 'Loyal and decent'); G.log('Old Li tucks the money into his coat and bows to you: "Boss, if you ever need anything, just say the word."', 'good'); } },
      { label: '"Let\'s talk once the client pays"', run: (s, G) => { s.flags.owedWorkers = true; G.log('The workers leave with their heads down. Old Li looks back at you once.', 'dim'); } },
    ] });

  add({ id: 'job_clerk', phase: 'prep', days: [1, 4], weight: 4, icon: '🏪', title: 'Expiring food',
    cond: (s, G) => G.hasOrigin('clerk'),
    text: 'The store manager has you take inventory: "These noodles and cans are about to expire. Take them if you want; we have to write them off anyway."',
    options: [{ label: 'Take it all', desc: 'Instant noodles ×3, canned meat ×2', run: (s, G) => { G.receive('noodle', 3); G.receive('can', 2); G.log('"Expired?" you think. "There are no expiry dates at the end of the world."', 'good'); } }] });

  add({ id: 'job_electrician', phase: 'prep', days: [2, 5], weight: 4, icon: '🔌', title: 'The circuit across the hall',
    cond: (s, G) => G.hasOrigin('electrician'),
    text: 'Uncle Zhou\'s breaker tripped; he knocks to ask if you can fix it.',
    options: [{ label: 'Fix it while you\'re at it', desc: 'Takes 1 hour; Uncle Zhou\'s trust +20', run: (s, G) => { G.useSlots(1); s.npcs.zhou.trust += 20; G.log('Uncle Zhou hands you a cigarette: "Good hands, young man. If you ever need anything, just say."', 'good'); } }] });

  // ======================= 第二批事件：准备期通用 =======================

  add({ id: 'scalper', phase: 'prep', days: [3, 5], weight: 2, icon: '🧥', title: 'Scalper',
    text: 'Outside the pharmacy, a scalper in an army greatcoat opens his coat: "Purification tablets, last few boxes, five hundred a box. Want some?"',
    options: [
      { label: 'Buy 3 boxes', desc: '¥1,500, purification tablets ×3', req: (s, G) => (s.money < 1500 ? 'Not enough money' : G.free() < 3 ? 'Warehouse full' : null), run: (s, G) => { G.money(-1500); G.receive('tablet', 3); G.log('The scalper counts money faster than any bank teller you\'ve ever seen.'); } },
      { label: '"Are you robbing me?"', run: (s, G) => G.log('The scalper rolls his eyes: "In two days you\'ll be begging me and I won\'t sell."') },
    ] });

  add({ id: 'grain_shop', phase: 'prep', days: [1, 3], weight: 2, icon: '🌾', title: 'Grain shop clearance',
    text: 'The grain and oil shop at the end of the alley has a sign out: "Lease ending, clearance sale, rice ¥100 a bag."',
    options: [
      { label: 'Buy 4 bags', desc: '¥400, rice ×4 (8 slots)', req: (s, G) => (s.money < 400 ? 'Not enough money' : G.free() < 8 ? 'No room in the warehouse' : null), run: (s, G) => { G.money(-400); G.receive('rice', 4); G.log('The owner helps carry the rice to the car: "Big family, huh?"', 'good'); } },
      { label: 'Don\'t buy', run: (s, G) => G.log('You walk past.') },
    ] });

  add({ id: 'streamer', phase: 'prep', days: [3, 5], weight: 2, icon: '📱', title: 'An influencer\'s hoarding livestream',
    text: 'An influencer with a million followers is livestreaming a "doomsday hoarding challenge" at the supermarket, trailed by fans grabbing stock with their phones up.\n\nYou watch the shelves get stripped bare.',
    options: [{ label: '……', desc: 'Supermarket prices up today 15%', run: (s, G) => { s.discount.market = (s.discount.market || 1) * 1.15; G.log('Everything at the supermarket got more expensive again today.', 'bad'); } }] });

  add({ id: 'metro', phase: 'prep', days: [4, 5], weight: 2, icon: '🚇', title: 'Subway suspended',
    cond: s => !s.hasCar && !s.truck && !s.pickup,
    text: '"Due to equipment failure, all of Line 2 is suspended."\n\nThe platform is packed. You\'ll have to walk.',
    options: [{ label: 'Walk', desc: 'Stamina -15', run: (s, G) => { G.stam(-15); G.log('You walk for forty minutes. The ambulance sirens never stop the whole way.'); } }] });

  add({ id: 'lost_dog', phase: 'prep', days: [1, 5], weight: 1, icon: '🐕', title: 'A lost dog',
    cond: s => !s.flags.dog,
    text: 'There\'s a lost-dog notice at the estate gate, but the golden retriever is sitting right at your feet, and the number on its collar doesn\'t answer.',
    options: [
      { label: 'Take it home for now', desc: 'It\'ll guard the house after the end (night defense +3)', run: (s, G) => { s.flags.dog = true; G.log('You name it "Momo". It seems to know something; it\'s always staring out the window.', 'good'); } },
      { label: 'Take it to a pet hospital', run: (s, G) => G.log('You leave it with the pet hospital.') },
    ] });

  add({ id: 'ex_call', phase: 'night', days: [1, 4], weight: 2, icon: '💔', title: 'A call from your ex',
    text: 'At 1 a.m., your ex calls, sounding drunk: "Are you... doing okay lately?"',
    options: [
      { label: '"Go stock up on food. Don\'t ask why."', desc: 'Points +5', run: (s, G) => { G.points(5, 'Let it go'); G.log('A long silence on the other end, then they hang up. You don\'t know if they\'ll listen.'); } },
      { label: 'Hang up', run: (s, G) => G.log('You put your phone on silent.') },
    ] });

  add({ id: 'bank_limit', phase: 'prep', days: [4, 5], weight: 2, icon: '🏧', title: 'ATM limits',
    cond: s => s.money > 20000,
    text: 'A text from the bank: "Due to a system upgrade, daily withdrawals and transfers are now limited to ¥20,000."\n\nThe line of people waiting to withdraw cash already wraps around the corner.',
    options: [{ label: 'Good thing I prepared', desc: 'Points +10', run: (s, G) => { G.points(10, 'One step ahead'); G.log('Your money was turned into supplies long ago. You look at the line and feel completely calm.'); } }] });

  add({ id: 'kid_drawing', phase: 'prep', days: [1, 5], weight: 1, icon: '🖍️', title: 'The little girl downstairs',
    cond: s => s.shelter.id === 'apartment',
    text: 'The little girl downstairs hands you a drawing: a little person carrying lots of boxes, with the words "Go go, moving guy!"',
    options: [{ label: 'Take it', desc: 'Morale after the outbreak +5', run: (s, G) => { s.flags.drawing = true; G.log('You stick the drawing on the back of your door.'); } }] });

  add({ id: 'water_notice', phase: 'night', days: [3, 5], weight: 2, icon: '🚰', title: 'Water shutoff notice',
    text: 'Residents\' group: "The water company says supply may be unstable from the day after tomorrow. Residents should store water in advance."',
    options: [{ label: 'Fill the bathtub', desc: '+6 water (takes no warehouse space)', run: (s, G) => { G.addWater(6); s.ds.water += 6; G.log('Bathtub, buckets, pots and pans — you fill everything that holds water.', 'good'); } }] });

  // ======================= 第二批事件：生存期 =======================

  add({ id: 'fridge_rot', phase: 'survival', days: [2, 30], weight: 2, repeat: true, icon: '🤢', title: 'Food spoiled',
    cond: (s, G) => s.dark && G.foodTotal() > 10 && !s.perks.freeze,
    text: 'Without power the flat is as stuffy as a steamer. A sour stench comes from the corner — the opened food has gone bad.',
    options: [{ label: 'Throw it out', run: (s, G) => { const n = Math.min(s.opened.food, G.rint(2, 5)); s.opened.food -= n; G.log(`Threw out ${n} ${(n) == 1 ? 'portion' : 'portions'} of spoiled food. Without power, nothing keeps.`, 'bad'); } }] });

  add({ id: 'leak', phase: 'survival', days: [5, 30], weight: 2, icon: '💦', title: 'The roof leaks',
    text: 'Last night\'s rain seeped through a crack in the ceiling and dripped onto the boxes in the storeroom.',
    options: [
      { label: 'Save the supplies', desc: 'Uses 1 action', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => { s.ap--; G.addWater(3); G.log('You move the boxes out of the way and catch a bucket of rainwater while you\'re at it.', 'good'); } },
      { label: 'Leave it', desc: 'Might lose some supplies', run: (s, G) => G.loseSupplies(0.06, 'Soaked') },
    ] });

  add({ id: 'migration', phase: 'survival', days: [6, 27], weight: 2, icon: '🌊', title: 'Horde migration',
    text: 'From the roof you see, on a distant overpass, an endless horde moving slowly — toward you.',
    options: [{ label: 'Stay on high alert', desc: 'Zombie strength tonight +35%', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.35); G.log('Tonight will be rough.', 'bad'); } }] });

  add({ id: 'garage', phase: 'survival', days: [4, 25], weight: 1, icon: '🚙', title: 'Underground garage',
    text: 'In the underground garage you find an almost new SUV with a full tank and the key still in it — the owner is nowhere to be seen.',
    options: [{ label: 'Drive it away', desc: 'Scavenging power +6', run: (s, G) => { s.flags.fullTank = true; s.skills.driving += 1; G.log('With this car, you can go much farther.', 'good'); } }] });

  add({ id: 'drone', phase: 'survival', days: [5, 25], weight: 1, icon: '🛸', title: 'Drone leaflets',
    text: 'A military drone flies low overhead and scatters leaflets:\n"Hold on. Rescue is advancing. Stay away from the north of the city."',
    options: [{ label: 'Pick up a leaflet', desc: 'Morale +8', run: (s, G) => { G.morale(8); s.flags.labKnown = true; G.log('On the back is a simple map. The place circled in red in the north is a bio research institute.', 'event'); } }] });

  add({ id: 'arson', phase: 'survival', days: [8, 28], weight: 2, icon: '🔥', title: 'Arson',
    text: 'In the middle of the night, someone downstairs sets a car on fire; the flames light up the whole street. The horde is drawn in and blocks your door.',
    options: [
      { label: 'Use the fire extinguisher', desc: 'Uses 1 fire extinguisher', req: s => (!has(s, 'fireext') ? 'No fire extinguisher' : null), run: (s, G) => { G.take('fireext', 1); G.log('White fog billows out and the fire goes out quickly.', 'good'); } },
      { label: 'Put it out with water', desc: 'Uses 5 water', req: (s, G) => (G.waterTotal() < 5 ? 'Not enough water' : null), run: (s, G) => { G.useWater(5); G.log('The fire goes out and the horde slowly disperses.'); } },
      { label: 'Hide and keep quiet', desc: 'Defenses damaged', run: (s, G) => { s.shelter.wear += 10; G.log('The fire burned all night and scorched your doors and windows.', 'bad'); } },
    ] });

  add({ id: 'song', phase: 'survival', days: [7, 28], weight: 1, icon: '🎵', title: 'An eerie song',
    text: 'At midnight, every surviving loudspeaker in the city plays the same nursery rhyme at once, looping it for a full hour.\n\nNobody knows who played it.',
    options: [{ label: 'Cover your ears', desc: 'Morale -6', run: (s, G) => { G.morale(-6); G.log('The lyrics are just one line: "Zero four two seven, grow up quick..."', 'event'); } }] });

  add({ id: 'zombie_dog', phase: 'survival', days: [4, 25], weight: 2, icon: '🐺', title: 'Zombie dog',
    text: 'A huge dog covered in rotting sores bursts through the gate and lunges at you, baring blackened teeth!',
    options: [{ label: 'Fight it', run: (s, G) => {
      if (G.teamPower() > 20 + s.sDay) { s.stats.kills++; G.log('Together you beat it to the ground.', 'good'); }
      else { G.hurt('player', G.rint(10, 20), 'zombie'); if (G.chance(0.3)) { s.pInfected = 1; G.log('🩸 You\'ve been bitten...', 'bad'); } else G.log('It knocks you down, and it takes everything you have to kill it.', 'bad'); } } }] });

  add({ id: 'doctor_survivor', phase: 'survival', days: [5, 25], weight: 1, icon: '🧑‍⚕️', title: 'The injured doctor',
    cond: s => s.team.length < 8,
    text: 'A middle-aged man in a bloodstained white coat collapses at your door with a deep wound in his leg — not a bite.\n\n"I\'m a surgeon... please, give me some antibiotics."',
    options: [
      { label: 'Save him and take him in', desc: 'Uses 1 box of antibiotics, +1 medic teammate', req: s => (!has(s, 'antibiotic') ? 'No antibiotics' : null), run: (s, G) => { G.take('antibiotic', 1); G.recruit({ name: 'Old Xu', icon: '🧑‍⚕️', hp: 70, combat: 1, skill: 'medic', desc: 'Surgeon' }); G.points(25, 'A kind heart'); } },
      { label: 'Give him a first-aid kit and send him off', req: s => (!has(s, 'firstaid') ? 'No first-aid kit' : null), run: (s, G) => { G.take('firstaid', 1); G.points(10, 'Kindness'); G.log('He limps away and looks back to nod at you.'); } },
      { label: 'Close the door', run: (s, G) => { G.morale(-5); G.log('When it goes quiet outside, it\'s worse than when he was shouting.'); } },
    ] });

  add({ id: 'rooftop', phase: 'survival', days: [3, 25], weight: 1, icon: '🏢', title: 'People on the rooftop',
    text: 'On the roof of the office building across the street, a few people are flashing SOS with a flashlight. They\'ve been stuck up there for days.',
    options: [
      { label: 'Go save them', desc: 'Uses all of today\'s actions; the result depends on your strength', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: (s, G) => {
        s.ap = 0;
        if (G.scavPower() * (0.6 + Math.random() * 0.8) > 38) { G.recruit({ name: 'A-Lin', icon: '👩‍💼', hp: 80, combat: 1 }); G.recruit({ name: 'Old Gao', icon: '👨‍💼', hp: 85, combat: 2 }); G.points(40, 'Rooftop rescue'); G.morale(10); }
        else { G.hurt('player', G.rint(15, 30), 'zombie'); G.log('The stairwell was full of zombies; you only saved one person.', 'bad'); G.recruit({ name: 'A-Lin', icon: '👩‍💼', hp: 60, combat: 1 }); } } },
      { label: 'Signal back with a mirror: hold on', run: (s, G) => G.log('Their flashlight blinks three times. You don\'t know if they\'ll last until rescue.') },
    ] });

  add({ id: 'birthday', phase: 'survival', days: [5, 28], weight: 1, icon: '🎂', title: 'Birthday',
    cond: s => s.team.length >= 2,
    text: (s, G) => `Today is ${G.pickMember().name}'s birthday. Even they forgot.`,
    options: [
      { label: 'Make a "cake" out of chocolate', desc: 'Uses chocolate ×1, morale +15', req: s => (!has(s, 'candy') ? 'No chocolate' : null), run: (s, G) => { G.take('candy', 1); G.morale(15); G.log('A box of chocolate with a candle stuck in it. Everyone sings an off-key birthday song; someone cries.', 'good'); } },
      { label: 'Say happy birthday', desc: 'Morale +4', run: (s, G) => { G.morale(4); G.log('"Happy birthday." "...Thank you."'); } },
    ] });

  add({ id: 'caravan', phase: 'survival', days: [8, 28], weight: 2, icon: '🐫', title: 'A survivor caravan',
    text: 'A heavily armed survivor caravan passes by. They\'re willing to trade supplies for "hard currency".',
    options: [
      { label: '1 carton of liquor & cigarettes → 1 barrel of diesel', req: (s, G) => (!has(s, 'cigarette') ? 'No liquor & cigarettes' : G.free() < 2 ? 'Warehouse full' : null), run: (s, G) => { G.take('cigarette', 1); G.add('diesel', 1); G.log('Trade done.'); } },
      { label: '1 carton of liquor & cigarettes → 8 food', req: s => (!has(s, 'cigarette') ? 'No liquor & cigarettes' : null), run: (s, G) => { G.take('cigarette', 1); G.addFood(8); G.log('Trade done.', 'good'); } },
      { label: '2 first-aid kits → 1 fire axe', req: (s, G) => (!has(s, 'firstaid', 2) ? 'Not enough first-aid kits' : null), run: (s, G) => { G.take('firstaid', 2); G.add('axe', 1); G.log('Trade done.'); } },
      { label: 'No trade', run: (s, G) => G.log('The caravan leader nods and leads his people away.') },
    ] });

  add({ id: 'ex_colleague_z', phase: 'survival', days: [6, 25], weight: 1, icon: '🧟', title: 'A familiar figure',
    cond: s => !s.npcs.zhangwei.joined,
    text: 'On the way back from scavenging, you see a zombie wearing a company badge wandering in the middle of the road.\n\nThe name on the badge: Zhang Wei.',
    options: [{ label: '……', desc: 'Morale -5', run: (s, G) => { G.morale(-5); G.log('You walk around him. His phone still hangs around his neck, the screen cracked.', 'dim'); } }] });

  add({ id: 'school', phase: 'survival', days: [9, 25], weight: 1, icon: '🏫', title: 'A light in the primary school',
    cond: s => s.team.length < 7,
    text: 'A faint candlelight flickers in the primary school building nearby. Through the binoculars you see a teacher with three children hiding in a third-floor classroom.',
    options: [
      { label: 'Go get them', desc: 'Uses 1 action; +4 people, 3 of them children who can\'t fight', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; G.recruit({ name: 'Teacher Wang', icon: '👩‍🏫', hp: 80, combat: 1, skill: 'cook' });
        ['Xiao Dou', 'Niuniu', 'A-Bao'].forEach(n => G.recruit({ name: n, icon: '🧒', hp: 55, combat: 0 }));
        G.points(50, 'Protecting the children'); G.morale(12); } },
      { label: 'Send them some supplies', desc: 'Uses 6 food', req: (s, G) => (G.foodTotal() < 6 ? 'Not enough food' : null), run: (s, G) => { G.useFood(6); G.points(15, 'Help in a time of need'); G.log('The children wave to you from the window.'); } },
      { label: 'Note the place and leave', run: (s, G) => G.log('The light stayed on behind you for a long time.', 'dim') },
    ] });

  add({ id: 'fans_find', phase: 'survival', days: [6, 20], weight: 3, icon: '📺', title: 'A fan',
    cond: s => s.flags.warnedFans && s.team.length < 8,
    text: 'A young man knocks at the door: "You\'re that survival vlogger, right? I watched your video and stocked up early... I want to follow you."',
    options: [{ label: 'Welcome', desc: '+1 teammate, +6 food', run: (s, G) => { G.recruit({ name: 'Young fan', icon: '🧑‍🎤', hp: 85, combat: 2, desc: 'Your fan' }); G.addFood(6); } }] });

  add({ id: 'nightwatch', phase: 'survival', days: [3, 30], weight: 2, repeat: true, icon: '🌙', title: 'Talking on watch',
    cond: s => s.team.length >= 1,
    text: (s, G) => { const m = G.pickMember(); return `It's your turn on watch with ${m.name}. In the moonlight, ${m.name} suddenly speaks:\n\n"${G.pick(['When all this is over, what do you want to do?', 'I keep dreaming about squeezing onto the subway for work. It felt like hell back then, but now...', 'Thank you. If it weren\'t for you that day, I\'d be dead.', 'How did you know the end was coming? ...Never mind, I won\'t ask.'])}"`; },
    options: [
      { label: 'Talk with them until dawn', desc: 'Morale +6, stamina -10', run: (s, G) => { G.morale(6); G.stam(-10); G.log('You talk about a lot of things. About the past, about what comes next.'); } },
      { label: '"Get some sleep."', run: (s, G) => G.log('The night is long.') },
    ] });

  add({ id: 'police_car', phase: 'survival', days: [6, 26], weight: 2, icon: '🚓', title: 'The overturned police car',
    text: 'There\'s an overturned police car at the intersection, door half open; the person in the driver\'s seat isn\'t moving. The trunk lock is broken.',
    options: [
      { label: 'Check the trunk', desc: 'Uses 1 action, might have guns and ammo', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--;
        if (G.chance(0.55)) { G.add(has(s, 'pistol') ? 'ammo' : 'pistol', 1); G.add('ammo', 1); G.points(15, 'Seized police gear'); G.log('You find a gun case in the trunk.', 'good'); }
        else { G.add('bolts', 1); G.addFood(2); G.hurt('player', G.rint(6, 14), 'zombie'); G.log('The "person" in the driver\'s seat suddenly moves! You take a hit and only grab a few things.', 'bad'); } } },
      { label: 'Go around it', run: (s, G) => G.log('You don\'t take the risk.') },
    ] });

  add({ id: 'workers_come', phase: 'survival', days: [3, 12], weight: 5, icon: '👷', title: 'The guys from the site',
    cond: (s, G) => G.hasOrigin('foreman') && (s.flags.paidWorkers || s.flags.owedWorkers) && s.team.length < 11,
    text: s => (s.flags.paidWorkers ? 'A familiar loud voice outside the door: "Boss! It\'s me, Old Li!"\n\nOld Li and Xiao Liu stand at the door with steel pipes on their shoulders and toolboxes in hand, covered in dust.\n\n"We can\'t hold the site anymore. Boss, we\'re with you!"'
      : 'Old Li and Xiao Liu are standing outside, both so starved they\'re barely recognizable.\n\n"Boss... forget the wages. Just give us something to eat."'),
    options: [
      { label: '"Come in!"', desc: '+2 workers (handy, can fight)', run: (s, G) => { G.recruit({ key: 'laoli', name: 'Old Li', icon: '👷', hp: 100, combat: 3, skill: 'handy', desc: 'An old worker who\'s been with you ten years' }); G.recruit({ key: 'xiaoliu', name: 'Xiao Liu', icon: '👷‍♂️', hp: 95, combat: 3, desc: 'A rebar worker from the site' }); if (s.flags.owedWorkers) { G.points(20, 'Repaid a kindness'); } G.add('board', 2); G.log('They brought two board sets too.', 'good'); } },
      { label: 'Give them some food and send them off', desc: 'Uses 4 food', run: (s, G) => { G.useFood(4); G.log('Old Li takes the food and says nothing.'); } },
    ] });

  add({ id: 'bolt_salvage', phase: 'survival', days: [3, 28], weight: 1, icon: '🏹', title: 'Recover bolts',
    cond: (s, G) => has(s, 'crossbow'),
    text: 'At dawn, the bodies outside the wall are bristling with crossbow bolts. Pull them out and wash them, and they\'re good to use again.',
    options: [{ label: 'Go recover them', desc: 'Bolts +1 bundle, a little risky', run: (s, G) => { G.add('bolts', 1); if (G.chance(0.2)) { G.hurt('player', G.rint(5, 12), 'zombie'); G.log('A "corpse" suddenly grabs your ankle.', 'bad'); } else G.log('Recovered a bundle of bolts.', 'good'); } }] });

  root.GameEvents = E;
})(typeof window !== 'undefined' ? window : globalThis);
