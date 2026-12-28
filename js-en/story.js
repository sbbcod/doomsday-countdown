/* 剧情：各势力的主线（黑虎帮、铁卫军、新纪元教团、安全区）、人类突袭（会开枪、会抢、会绑人）、
 * 新人物登场、搜刮时捡到的日记和录音（收集品）、夜莺见面、两面下注被发现。
 * 在 bond.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const EV = root.GameEvents;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = L => L[Math.floor(Math.random() * L.length)];
  const S = (id, o) => EV.push(Object.assign({ id, phase: 'survival', weight: 0 }, o));
  const alive = (G, f) => G.facAlive && G.facAlive(f);
  const rec = (G, o) => G.recruit(Object.assign({ hp: 90, combat: 2, nature: 'good' }, o));

  // ======================= 收集品 =======================
  D.DOCS = [
    { icon: '📓', title: 'A delivery rider\'s diary', text: 'April 23. Made three deliveries to First Hospital today; the nurses wore two masks each. Someone in a corridor bit another person. Security said it was a mental patient.' },
    { icon: '✉️', title: 'An unsent letter', text: 'Mom, I\'m fine at school, don\'t worry. They say the campus is locking down for two weeks, probably the flu. When it\'s over I\'m coming home for your dumplings.' },
    { icon: '📼', title: 'Security footage (label: B2 parking lot)', text: 'A person in a lab coat puts a box in the back seat of a car. The box is labeled "#0427 · SAMPLE". Time: April 20, 03:12.' },
    { icon: '📰', title: 'The last evening paper', text: 'Front page: "Rabies outbreak under control, no need for panic." In a corner of page two, a small line: "Temporary traffic control near the Bio Research Institute."' },
    { icon: '📓', title: 'The supermarket manager\'s duty roster', text: 'April 25: panic buying. April 26: panic buying, called the police three times. April 27: none of the staff showed up. I locked the back storeroom. The code is my kid\'s birthday.' },
    { icon: '📻', title: 'A radio recording', text: '"...Residents should stay home, keep doors and windows shut, and wait for rescue. Repeat: residents should stay home..." The recording cuts out here, then screaming.' },
    { icon: '📓', title: 'A researcher\'s notes (page 1)', text: 'The sample\'s response to the host exceeds expectations. The System interface is online. If the observed subject survives more than 60 days, we will have our answer.' },
    { icon: '📓', title: 'A researcher\'s notes (page 2)', text: 'The previous observed subject went dark on day 63. Her name was "Ying". In her last transmission she said: "The next one has to live." We couldn\'t save her.' },
    { icon: '🧸', title: 'A kindergarten register', text: 'Class 1, 23 children. On the last day, only 7 ticks in the sign-in column. The teacher wrote beside it: "No one came for the others."' },
    { icon: '✉️', title: 'A note to his wife', text: 'I\'m going to queue at the east safe zone, I heard there\'s food. If I\'m not back in three days, take the kids to the river. The fishermen have boats. Love you.' },
    { icon: '📓', title: 'The Black Tiger Gang\'s ledger', text: 'Protection money: church 20, docks 15, east estate 30. Boss Tiger says anyone who won\'t pay gets burned. At the bottom, a crossed-out line: "A-Biao wants out."' },
    { icon: '📋', title: 'Iron Guard orders', text: '"All fuel and medicine to be centrally allocated. Hoarders will be treated as looters." Signed: Huo Tie. On the back, in pencil: "140 people left in the refugee camp. Not enough medicine."' },
    { icon: '📜', title: 'A New Era leaflet', text: '"They are not monsters. They are the new humanity. The Zombie King is a messenger of god. Join the New Era and live forever." On the back, an open eye.' },
    { icon: '📼', title: 'A recorded livestream', text: 'A streamer cries into the camera: "Fam, downstairs it\'s all... it\'s all..." The picture shakes and goes black. The last comment: "RUN".' },
    { icon: '📓', title: 'A firefighter\'s call log', text: 'April 27. 41 call-outs, 0 returns. I\'m the only one left in our station. I\'ve parked the truck outside the station with the keys in it. Anyone who needs it can take it.' },
    { icon: '🗺️', title: 'A hand-drawn map', text: 'It shows a small road out of the city, with a note: "No hordes on this road. Get to the river, go downstream. Don\'t look back."' },
    { icon: '📼', title: 'Research institute internal message', text: '"#0427 System connected to new host. Observation resumed." "Who\'s the host this time?" "An ordinary office worker. They don\'t know yet what the world will be in five days."' },
    { icon: '✉️', title: 'A page full of names', text: 'Covered in names, each one ticked or crossed out. At the bottom: "I will read every one of these names aloud. — Nightingale"' },
    { icon: '📓', title: 'An old man\'s diary', text: 'Three days since my wife passed. I still cook for two every day. The stairwell is very quiet today. I think I\'m the only one left in the building.' },
    { icon: '📼', title: 'The last recording', text: 'A woman\'s voice, very soft: "If you can hear this, you\'ve already come further than I did. Look at the city after dawn for me."' },
  ];

  // ======================= 新人物 =======================
  const NPCS = {
    amu: { key: 'amu', name: 'A-Mu', icon: '🔧', hp: 95, combat: 2, skill: 'mechanic', desc: 'A deaf mechanic who speaks in sign language' },
    zhongshen: { key: 'zhongshen', name: 'Auntie Zhong', icon: '🥬', hp: 85, combat: 1, skill: 'farmer', desc: 'A stallholder at the vegetable market' },
    xiaok: { key: 'xiaok', name: 'Kid K', icon: '🏃', hp: 80, combat: 3, skill: null, desc: '17 -year-old parkour kid' },
    guyan: { key: 'guyan', name: 'Gu Yan', icon: '⚖️', hp: 85, combat: 1, skill: 'tech', desc: 'A lawyer, rational and aloof' },
    bailu: { key: 'bailu', name: 'Bai Lu', icon: '🐕', hp: 85, combat: 2, skill: 'medic', desc: 'A vet with a dog' },
    laozhou: { key: 'laozhou', name: 'Old Zhou', icon: '📐', hp: 75, combat: 1, skill: 'tech', desc: 'A retired physics teacher' },
    abiao: { key: 'abiao', name: 'A-Biao', icon: '🔪', hp: 105, combat: 5, skill: 'soldier', desc: 'Former second-in-command of the Black Tiger Gang' },
    lili: { key: 'lili', name: 'Lily', icon: '🌸', hp: 80, combat: 6, skill: null, desc: 'An awakened girl who escaped the cult' },
    nightingale: { key: 'nightingale', name: 'Nightingale', icon: '📻', hp: 75, combat: 2, skill: 'tech', desc: 'The late-night radio host' },
  };
  const meet = (id, day, title, icon, text, join, lines) => S('meet_' + id, { icon, title, text,
    options: [
      { label: join, desc: `${NPCS[id].name} joins (${NPCS[id].desc})`, run: (s, G) => { rec(G, NPCS[id]); if (lines) G.log(lines, 'good'); } },
      { label: '"We\'re stretched thin as it is."', desc: '', run: (s, G) => { G.log(`${NPCS[id].name} nods and leaves.`, 'dim'); } },
    ] });
  meet('amu', 8, 'The man who signs', '🔧', 'The garage shutter is half open. A young man covered in grease signs something at you, points to his ears, and shakes his head.\n\nHe can\'t hear. But the generator beside him is already fixed.', 'Sign: "Come with us"', 'A-Mu understands. He grins and picks up his toolbox.');
  meet('zhongshen', 11, 'A stallholder at the vegetable market', '🥬', 'The vegetable market is long empty, but one stall still has a few bunches of greens. The stallholder, a woman in her fifties, guards them with a cleaver: "You want vegetables, you trade for them."\n\nYou tell her you have land back home. Her eyes light up.', '"Come and farm with us."', '"Why didn\'t you say so!" Auntie Zhong tosses the greens in a basket and follows you.');
  meet('xiaok', 28, 'A shadow on the rooftops', '🏃', 'A shadow leaps from one rooftop to the next and lands in front of you, panting: "Sir... ma\'am? ...Whatever. Got any food?"\n\nHe\'s only seventeen.', '"Come with us. We\'ll feed you."', 'Kid K does a backflip: "Deal!"');
  meet('guyan', 33, 'The man in the law office', '⚖️', 'In a law office in a tower block, a man in a suit sits among piles of files, unnervingly calm.\n\n"I\'m waiting for rescue," he says. "Under the emergency plan, rescue should arrive within 72 hours. It\'s day 33."', '"Stop waiting. Come with us."', 'Gu Yan is silent for a few seconds, then picks up his briefcase: "...You\'re right."');
  meet('bailu', 38, 'The woman with the dog', '🐕', 'A big yellow dog won\'t stop barking at you. Behind it, a woman is bandaging an injured cat.\n\n"He doesn\'t bite," she says without looking up. "I\'m a vet. Is anyone hurt where you\'re staying?"', '"Yes. Come with us."', 'Bai Lu picks up the cat, and the yellow dog follows, wagging its tail.');
  meet('laozhou', 52, 'The old man by the radio', '📐', 'An old man sits by a radio, building a strange antenna out of old parts.\n\n"I taught physics my whole life," he says, pushing up his glasses. "Now I finally get to use it."', '"We need you."', 'Old Zhou tucks the antenna under his arm: "Let\'s go, young one."');

  // ======================= 势力主线 =======================
  // 黑虎帮
  S('tiger1', { icon: '🐯', title: 'Boss Tiger\'s invitation', text: 'A Black Tiger runner delivers a handwritten invitation: "Boss Tiger invites you to tea at the cold store."\n\nThe cold store is warm inside. Boss Tiger is a smiling, heavyset man with three gold rings.\n"I hear you\'re capable," he says. "Somebody has to run this city sooner or later. What do you think?"',
    options: [
      { label: '"This city doesn\'t need running. It needs saving."', desc: 'With Charm 3+, he\'ll see you in a new light', run: (s, G) => { if (G.socLv('charm') >= 3) { G.facRep('tiger', 10); G.log('Boss Tiger blinks, then roars with laughter: "Interesting. I\'ll remember you."', 'event'); } else { G.facRep('tiger', -8); G.log('Boss Tiger\'s smile fades: "Careful with big words, kid."', 'dim'); } } },
      { label: '"Boss Tiger is right."', desc: 'Relations +10', run: (s, G) => { G.facRep('tiger', 10); G.log('Boss Tiger nods, pleased, and has someone pack you a bag of ammo.', 'event'); G.add('ammo', 2); } },
      { label: 'Finish the tea and leave', desc: '', run: (s, G) => { G.log('You finish the tea and say nothing. Boss Tiger watches you all the way out.', 'dim'); } },
    ] });
  S('tiger2', { icon: '🐯', title: 'Protection money', text: 'Black Tiger men arrive, and their leader knocks on your door: "Boss Tiger says from today, it\'s 20 portions of food a week. Keeps you safe."',
    options: [
      { label: 'Pay', desc: 'Food -20, relations +10', req: (s, G) => (G.foodTotal() < 20 ? 'Not enough food' : null), run: (s, G) => { G.useFood(20); G.facRep('tiger', 10); } },
      { label: 'Haggle', desc: 'Charm 3: pay only half', req: (s, G) => (G.socLv('charm') < 3 ? 'Needs Charm 3' : G.foodTotal() < 10 ? 'Not enough food' : null), run: (s, G) => { G.useFood(10); G.log('You talk them into silence, and they leave with only 10 portions.', 'good'); G.socGain('charm', 1); } },
      { label: '"Get lost."', desc: 'Relations -20, and they\'ll come tonight', run: (s, G) => { G.facRep('tiger', -20); s.flags.humanRaid = 'tiger'; G.log('"You\'ll regret this." They leave. Be careful tonight.', 'bad'); } },
    ] });
  S('tiger3', { icon: '🔪', title: 'A-Biao\'s secret', text: 'Late at night, someone knocks at your back door. It\'s A-Biao, the Black Tiger Gang\'s second-in-command, his face bruised.\n\n"Boss Tiger has lost it. He wants to feed living people to the cult\'s thing," he whispers. "I want out. Will you take me? I know every hidden door in the cold store."',
    options: [
      { label: 'Take him in', desc: 'A-Biao joins; Black Tiger strength -20; you might be found out', run: (s, G) => { rec(G, NPCS.abiao); const f = G.fac('tiger'); if (f) f.power = Math.max(1, f.power - 20); if (Math.random() < 0.4) { G.facRep('tiger', -30, 'you took in a traitor'); G.log('The next day the gang hangs a sign on your door: "A traitor\'s friend is an enemy."', 'bad'); } } },
      { label: 'Hand him over to Boss Tiger', desc: 'Relations +25; A-Biao won\'t come to a good end', run: (s, G) => { G.facRep('tiger', 25, 'you handed over the traitor'); G.karma && G.karma(-8); G.log('The next day, a man hangs from a lamppost in the south of the city. You don\'t go to look.', 'bad'); } },
      { label: '"Go. I never saw you."', desc: '', run: (s, G) => { G.log('A-Biao nods and disappears into the night.', 'dim'); } },
    ] });
  S('tiger4', { icon: '🐯', title: 'Boss Tiger\'s ultimatum', text: (s, G) => `Boss Tiger comes in person, with twenty men behind him.\n\n"I'm giving you two choices," he says. "Join me, and we run this city together. Don't..." He doesn't finish. He just smiles.\n\n(Black Tiger strength ${Math.round(G.fac('tiger').power)})`,
    options: [
      { label: 'Join the Black Tiger Gang', desc: 'Ally with the gang; your karma drops sharply and other factions will turn cold', run: (s, G) => { G.fac('tiger').rep = 70; G.karma && G.karma(-15); ['haven', 'dock', 'iron'].forEach(f => alive(G, f) && G.facRep(f, -20)); G.log('You shake Boss Tiger\'s gold-ringed hand.', 'bad'); } },
      { label: 'Refuse and get ready to fight', desc: 'They\'ll come in force within two nights', run: (s, G) => { G.facRep('tiger', -40); s.flags.tigerWar = s.sDay; G.log('Boss Tiger turns and leaves. "Two days," he says.', 'bad'); } },
      { label: 'Strike first: hit the cold store tonight', desc: '2 action points; bring your squad. Win, and the Black Tiger Gang is finished', req: (s, G) => (s.ap < 2 ? 'Needs 2 action points' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('tiger', 1.2, 'the cold store'); } },
    ] });
  // 铁卫军
  S('iron1', { icon: '🎖️', title: 'Martial law', text: 'An Iron Guard truck stops at the end of the street. The loudspeaker blares: "Under martial law, every settlement must hand over 30 portions of food, or send one able-bodied adult to enlist."',
    options: [
      { label: 'Hand over food', desc: 'Food -30, relations +10', req: (s, G) => (G.foodTotal() < 30 ? 'Not enough food' : null), run: (s, G) => { G.useFood(30); G.facRep('iron', 10); } },
      { label: 'Send someone', desc: 'Lose a teammate, relations +25', req: s => (s.team.length < 3 ? 'Too few people' : null), run: (s, G) => { const m = s.team.filter(x => (x.combat || 0) >= 2 && !x.away).sort((a, b) => a.loyal - b.loyal)[0] || s.team[0]; G.dropMember(m); G.facRep('iron', 25); G.stressAll(8); G.log(`${m.name} climbs onto the Iron Guard truck. They don't look back.`, 'bad'); } },
      { label: 'Refuse', desc: 'Relations -20', run: (s, G) => { G.facRep('iron', -20); G.log('The loudspeaker pauses: "Note this settlement."', 'bad'); } },
    ] });
  S('iron2', { icon: '💉', title: 'Wen Lan', text: 'A young woman in an Iron Guard uniform slips in through the back door and takes off her cap: "I\'m Wen Lan. Army medic."\n\n"There are refugees hidden in the camp. Huo Tie doesn\'t know. I need medicine." She looks at you. "I know I\'m asking you to take a risk."',
    options: [
      { label: 'Give her 1 box of antibiotics', desc: 'Unlocks a bond with Wen Lan (romance)', req: (s, G) => (!G.count('antibiotic') ? 'No antibiotics' : null), run: (s, G) => { G.take('antibiotic', 1); s.flags.wenlan = 1; G.karma && G.karma(4); G.log('Wen Lan tucks the medicine into her jacket: "I\'ll pay you back." (Bond: Wen Lan)', 'good'); } },
      { label: 'Give her 2 first aid kits', desc: 'Unlocks a bond with Wen Lan (romance)', req: (s, G) => (G.count('firstaid') < 2 ? 'Not enough first-aid kits' : null), run: (s, G) => { G.take('firstaid', 2); s.flags.wenlan = 1; G.karma && G.karma(3); G.log('"Thank you," Wen Lan says. "Next time I\'ll bring you news." (Bond: Wen Lan)', 'good'); } },
      { label: '"We don\'t have enough ourselves."', desc: '', run: (s, G) => { G.log('Wen Lan nods, puts her cap back on and leaves.', 'dim'); } },
    ] });
  S('iron3', { icon: '⛽', title: 'Fuel blockade', text: 'In the deep winter, the Iron Guard has blockaded all the fuel in the city. Without diesel, a generator is just scrap metal.',
    options: [
      { label: 'Negotiate', desc: 'Charm 3: secure a fuel deal', req: (s, G) => (G.socLv('charm') < 3 ? 'Needs Charm 3' : null), run: (s, G) => { G.add('diesel', 4); G.facRep('iron', 8); G.socGain('charm', 1); G.log('You sign a deal with the Iron Guard: food for diesel, every week.', 'good'); } },
      { label: 'Steal from the fuel depot', desc: '2 action points; bring your squad', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('iron', 0.8, 'the fuel depot', () => { G.add('diesel', 8); }); } },
      { label: 'Tough it out', desc: '', run: (s, G) => { G.log('This winter, you\'ll have to get by on charcoal.', 'dim'); } },
    ] });
  S('iron4', { icon: '🎖️', title: 'Huo Tie\'s choice', text: 'Huo Tie comes himself. He\'s much older than the rumors said.\n\n"I know Wen Lan is stealing medicine. I know there are refugees in the camp," he says. "I\'ve been pretending not to."\n"The cult is feeding the Zombie King. I need allies. Are you in?"',
    options: [
      { label: '"Let\'s take on the cult together."', desc: 'Iron Guard relations +30; they\'ll help you fight the cult', run: (s, G) => { G.facRep('iron', 30, 'allied against the cult'); s.flags.ironPact = 1; const c = G.fac('cult'); if (c) c.power = Math.max(1, c.power - 15); } },
      { label: '"We each look after our own."', desc: '', run: (s, G) => { G.log('Huo Tie nods: "I understand."', 'dim'); } },
    ] });
  // 新纪元教团
  S('cult1', { icon: '🕯️', title: 'The man in white', text: 'A man in white stands at your door, smiling, holding out a leaflet: "Do you believe in eternal life?"',
    options: [
      { label: 'Hear him out', desc: 'Knowledge 3: you spot the holes in their story', run: (s, G) => { s.docs = s.docs || []; if (s.docs.indexOf(12) < 0) G.foundDoc(12); if (G.socLv('knowledge') >= 3) { const c = G.fac('cult'); if (c) c.power = Math.max(1, c.power - 8); G.log('You note their passwords and meeting times. The cult\'s influence weakens.', 'good'); } } },
      { label: 'Pretend to join and gather intel', desc: 'Charm 3', req: (s, G) => (G.socLv('charm') < 3 ? 'Needs Charm 3' : null), run: (s, G) => { s.flags.cultIntel = 1; const c = G.fac('cult'); if (c) c.power = Math.max(1, c.power - 12); G.log('You sit through one of their gatherings. Now you know where the altar is.', 'good'); } },
      { label: 'Chase him off', desc: '', run: (s, G) => { G.facRep('cult', -10); G.log('The man in white keeps smiling: "You\'ll come back."', 'dim'); } },
    ] });
  S('cult2', { icon: '👁️', title: 'The open eye', text: (s, G) => { const m = pickOne(s.team); s._cultMem = m ? m.uid : null; return `Under ${m ? m.name : 'someone'}'s bed you find a leaflet with an open eye drawn on it, and a handful of pills.\n\nThe cult is already inside your base.`; },
    options: [
      { label: 'Talk to them', desc: 'Empathy 3: bring them back', run: (s, G) => { const m = G.memUid(s._cultMem); if (!m) return; if (G.socLv('empathy') >= 3) { G.loyal && G.loyal(m, 20); m.stress = 20; G.log(`${m.name} breaks down: "They said... they said we're all going to die, and only joining them will save us." You hold them close.`, 'good'); } else { G.log(`${m.name} won't say anything.`, 'dim'); m.stress = Math.min(100, (m.stress || 0) + 20); } } },
      { label: 'Ask them to leave', desc: '', run: (s, G) => { const m = G.memUid(s._cultMem); if (m) { G.dropMember(m); G.morale(-4); G.log(`${m.name} left.`, 'bad'); } } },
      { label: 'Pretend you didn\'t see', desc: 'Something may happen', run: (s, G) => { s.flags.cultMole = s._cultMem; } },
    ] });
  S('cult3', { icon: '🌸', title: 'Lily', text: 'A faint distress signal appears on the radar, from the direction of the cult\'s altar.\n\nA girl\'s voice, shaking: "They say I\'m the holy maiden... they\'re going to offer me to the Zombie King... help me."',
    options: [
      { label: 'Go save her', desc: '2 action points; bring your squad; if you rescue her, she\'ll join you', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('cult', s.flags.cultIntel ? 0.8 : 1.1, 'the outskirts of the altar', () => { rec(G, NPCS.lili); G.log('Lily escapes with you. A small flame flickers in her palm.', 'good'); }); } },
      { label: 'Too dangerous', desc: '', run: (s, G) => { G.log('The signal cuts out.', 'bad'); G.stressAll(4); } },
    ] });
  S('cult4', { icon: '🕯️', title: 'The altar', text: 'The cult has built an altar in the city center and throws living things into it every night. You can hear the Zombie King\'s roar, closer than before.\n\nIf you don\'t destroy it, the Zombie King will be stronger on the final night.',
    options: [
      { label: 'Destroy the altar', desc: '2 action points; bring your squad; win and the final night gets much easier', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('cult', s.flags.ironPact ? 0.85 : 1.15, 'The altar', () => { s.flags.altarDone = 1; G.gainCores(1, 'the altar\'s core', 3); G.log('The altar collapses. In the distance, for the first time, the Zombie King\'s roar sounds pained.', 'big'); }); } },
      { label: 'Just guard the base', desc: 'The Zombie King will be stronger on the final night', run: (s, G) => { s.flags.altarFed = 1; G.log('That night, the altar\'s fire lights up half the sky.', 'bad'); } },
    ] });
  // 安全区
  S('safe1', { icon: '🏛️', title: 'A telegram from the safe zone', text: 'Dr. Lin\'s voice comes over the radio from the safe zone: "We\'re researching a vaccine, but we\'re short of samples and medicine. If you can send 3 boxes of antibiotics, we won\'t forget it."',
    options: [
      { label: 'Send 3 boxes of antibiotics', desc: 'Vaccine research +20%, safe zone relations +25', req: (s, G) => (G.count('antibiotic') < 3 ? 'Not enough antibiotics' : null), run: (s, G) => { G.take('antibiotic', 3); s.cure = Math.min(100, (s.cure || 0) + 20); G.facRep('safe', 25); G.log('Dr. Lin says: "You\'ve saved more people than you know."', 'good'); } },
      { label: 'Not right now', desc: '', run: (s, G) => { G.log('"Understood," Dr. Lin says. "The channel stays open."', 'dim'); } },
    ] });
  // 夜莺见面
  S('meet_nightingale', { icon: '📻', title: 'Her coordinates', text: 'Following Nightingale\'s coordinates, you find the basement of an abandoned TV tower in the west of the city.\n\nThe door opens. A slight woman stands among stacks of radio equipment, still holding a microphone.\n\n"...You really came." Her voice is exactly the one from the radio.',
    options: [
      { label: '"I said I would."', desc: 'Nightingale joins your base', run: (s, G) => { rec(G, NPCS.nightingale); const b = G.bond('nightingale'); if (b && b.lover) { G.log('She throws herself into your arms. The radio\'s indicator light is still blinking.', 'big'); G.morale(8); } else G.log('She takes off her headphones, smiling: "No more talking through the airwaves."', 'good'); if (b && b.rank >= 10) G.log('She shows you a photo of a woman who looks a lot like her. On the back: "Ying". "That\'s my sister. The previous... host."', 'event'); G.points(60, 'Met Nightingale'); } },
    ] });

  // ======================= 包装 =======================
  Object.assign(P, {
    // 收集品
    foundDoc(i) {
      const s = this.s; s.docs = s.docs || []; if (i == null) { const L = D.DOCS.map((d, k) => k).filter(k => s.docs.indexOf(k) < 0); if (!L.length) return; i = pickOne(L); }
      if (s.docs.indexOf(i) >= 0) return; s.docs.push(i); const d = D.DOCS[i];
      this.log(`${d.icon} You found something: "${d.title}" (collectibles ${s.docs.length}/${D.DOCS.length}; tap your own portrait to read)`, 'event');
      if (s.docs.length === D.DOCS.length) { this.points(150, 'Collected every record'); this.log('📚 You\'ve pieced together the whole story of how the city fell.', 'big'); }
    },
    maybeDoc(p) { if (this.s.phase === 'survival' && Math.random() < p) { this.foundDoc(); if (this.socGain) this.socGain('knowledge', 3); } },   // 读文件也长学识
    // 剧情战斗：小队对势力
    async storyFight(fid, mult, place, onWin) {
      const s = this.s; const f = this.fac(fid); const F = D.FACTIONS[fid];
      const ms = this.squadMembers().slice(0, 4); const pw = this.squadPower(ms); const dg = Math.round(((f ? f.power : 40) * 1.4 + s.sDay * 0.6) * mult);
      this.log(`⚔️ You spend the afternoon training ${ms.length ? ms.map(m => m.name).join(', ') : 'yourself'} toward ${place} (squad strength ${pw}; they have ${dg}).`, 'event');
      ms.forEach(m => { m.tired = Math.min(100, (m.tired || 0) + 25); });
      if (pw * (0.6 + Math.random() * 0.8) >= dg) {
        if (f) { f.power -= 25; if (f.power <= 0) this.facFall(fid, null); }
        this.mkGet({ food: rint(8, 14), ammo: rint(1, 3), scrap: rint(3, 6) }); this.gainCores(1, `${F.name}'s leader`, 2);
        this.socGain('courage', 2); this.log(`✅ Won. ${F.icon}${F.name} is badly weakened.`, 'good');
        if (onWin) await onWin();
      } else {
        const h = rint(15, 28); this.hurt('player', h, 'fight'); ms.forEach(m => { m.hp = Math.max(1, m.hp - rint(10, 24)); });
        this.log(`💥 You couldn't take it and dragged the wounded back (your health -${h}).`, 'bad'); this.morale(-5); this.stressAll(5);
      }
      await this.checkDeath();
    },
    // 人类突袭
    async humanRaid(fid) {
      const s = this.s; const F = D.FACTIONS[fid]; const f = this.fac(fid);
      const pw = Math.round((f ? f.power : 40) * 2.5 + s.sDay * 1.2); const def = Math.round(this.defense() * 0.55 + this.guardBonus() * 1.5);   // 人会找薄弱处，墙只算一半，放哨的人更有用
      s.guard = 0; s.flags.insideJob = false;
      const guards = s.team.filter(m => m.work === 'guard' && !m.away).length;
      const opts = [
        { label: 'Hold the line', desc: `Effective defense ${def} (walls count half, lookouts count double) vs ${pw}` },
        { label: 'Ambush', desc: guards ? `You have ${guards} on lookout; you can catch them off guard` : 'Needs someone on "Lookout"', disabled: !guards, reason: 'No one on lookout' },
        { label: 'Negotiate', desc: `Charm ${this.socLv('charm')}: talk them into taking something and leaving`, disabled: this.socLv('charm') < 2, reason: 'Needs Charm 2' },
        { label: 'Hand over supplies', desc: 'Lose 15% of your supplies; no one gets hurt' },
      ];
      const i = await this.choose(`🔫 ${F.name} attack`, `Midnight. Flashlight beams sweep past the windows. It's ${F.icon}${F.name}'s people, armed.\n\nThey don't throw themselves at the walls like zombies — they look for weak spots, raid the warehouse, and take people.`, opts, '🔫', '_raid');
      const lose = async () => {
        const hurtN = rint(1, 3); const L = this.people().sort(() => Math.random() - 0.5).slice(0, hurtN);
        L.forEach(p => { const h = rint(8, 20); this.hurt(p.isPlayer ? 'player' : p.ref.uid, h, 'fight'); });
        this.log(`💥 ${F.name} broke in. ${L.map(p => p.name).join(', ')} got shot.`, 'bad');
        this.loseSupplies(0.1, `${F.name} carried off`); s.stats.nightsLost++;
        const tk = s.team.filter(m => !m.away && !m.iso && m.hp > 0);
        if (tk.length && Math.random() < 0.35) this.kidnap(pickOne(tk), fid);
        this.morale(-6); this.stressAll(6);
      };
      if (i === 3) { this.loseSupplies(0.15, `given to ${F.name}`); this.facRep(fid, 5); this.log(`You open the door and let them take what they want. No one gets hurt.`, 'dim'); return; }
      if (i === 2) {
        if (Math.random() < 0.3 + this.socLv('charm') * 0.12) { this.useFood(8); this.socGain('charm', 1); this.log(`You talk to them through the door for half an hour. In the end they take 8 portions of food and leave.`, 'good'); return; }
        this.log('Talks break down. Gunfire.', 'bad');
        if (def * 0.85 * (0.7 + Math.random() * 0.6) >= pw) { this.log(`🛡️ You still held them off.`, 'good'); this.facRep(fid, -5); return; }
        return lose();
      }
      if (i === 1) {
        const sp = this.squadPower(s.team.filter(m => m.work === 'guard' && !m.away).slice(0, 4));
        if (sp * (0.7 + Math.random() * 0.8) >= pw * 0.6) {
          this.log(`🎯 The moment they come over the wall, the ambush closes around them.`, 'good'); this.add('ammo', rint(2, 4)); this.facRep(fid, -10); if (f) f.power = Math.max(1, f.power - 10);
          if (this.capture && this.prisonCap && this.prisonCap() && (s.prisoners || []).length < this.prisonCap()) this.capture({ name: `${F.name}'s people`, icon: F.icon, kind: fid === 'tiger' ? 'gang' : 'bandit', anon: true });
          this.socGain('courage', 1); return;
        }
        this.log('They saw through the ambush.', 'bad'); return lose();
      }
      if (def * (0.7 + Math.random() * 0.6) >= pw) { this.log(`🛡️ You held. ${F.name} leaves a few bodies behind and pulls back.`, 'good'); this.add('ammo', rint(1, 2)); s.stats.nightsWon++; this.facRep(fid, -5); if (f) f.power = Math.max(1, f.power - 5); return; }
      return lose();
    },
    kidnap(m, fid) {
      const s = this.s; s.hostages = s.hostages || [];
      this.dropMember(m); s.hostages.push({ m, fid, until: s.sDay + 5 });
      this.log(`😱 ${m.name} was taken by ${D.FACTIONS[fid].name}! Their location is marked on the radar. Get them back within 5 days, or pay a ransom.`, 'big');
    },
    async hostageMenu(i) {
      const s = this.s; const h = (s.hostages || [])[i]; if (!h || this.busy) return; const F = D.FACTIONS[h.fid];
      const k = await this.choose(`Rescue ${h.m.name}`, `${h.m.name} is being held at ${F.icon}${F.name}'s base. Days left: ${h.until - s.sDay}.`, [
        { label: 'Storm in and rescue them', desc: '2 action points; bring your squad', disabled: s.ap < 2, reason: 'Needs 2 action points' },
        { label: 'Pay the ransom', desc: '25 food portions today', disabled: this.foodTotal() < 25, reason: 'Not enough food' },
        { label: 'Never mind', desc: '' }], '😱', '_raid', h.m);
      if (k === 1) { this.useFood(25); s.hostages.splice(i, 1); s.team.push(h.m); this.log(`💰 You paid the ransom. ${h.m.name} came back thinner, but alive.`, 'good'); this.refresh(); this.save(); return; }
      if (k === 0) return this.runCustom({ ap: 2, stamina: 30 }, async () => {
        const n0 = (this.fac(h.fid) || {}).power;
        await this.storyFight(h.fid, 0.9, `${F.name}'s base`, () => { s.hostages = s.hostages.filter(x => x !== h); if (s.team.indexOf(h.m) < 0 && (s.reserve || []).indexOf(h.m) < 0) s.team.push(h.m); h.m.stress = 50; this.log(`🔓 You broke the door down. ${h.m.name} burst into tears the moment they saw you.`, 'good'); });
        return { ap: 2 };
      });
    },
    storyMorning() {
      const s = this.s;
      (s.hostages || []).slice().forEach(h => {
        if (s.sDay > h.until) { s.hostages = s.hostages.filter(x => x !== h); this.log(`💀 The deadline passed. You never saw ${h.m.name} again.`, 'bad'); this.stressAll(12); this.morale(-10); s.stats.deaths++; }
      });
      // 内鬼没处理：偷东西
      if (s.flags.cultMole && Math.random() < 0.15) { const m = this.memUid(s.flags.cultMole); if (m) { this.loseSupplies(0.08, `${m.name} secretly sent to the cult`); if (Math.random() < 0.4) { this.dropMember(m); this.log(`${m.name} vanished, leaving behind a leaflet with an open eye.`, 'bad'); s.flags.cultMole = 0; } } else s.flags.cultMole = 0; }
    },
  });

  const STORY = [
    ['meet_amu', 8], ['meet_zhongshen', 11], ['tiger1', 22, G => alive(G, 'tiger')], ['meet_xiaok', 28], ['tiger2', 30, G => alive(G, 'tiger') && G.fac('tiger').rep < 60],
    ['meet_guyan', 33], ['tiger3', 36, G => alive(G, 'tiger')], ['meet_bailu', 38], ['tiger4', 44, G => alive(G, 'tiger') && G.fac('tiger').rep < 60],
    ['iron1', 48, G => alive(G, 'iron')], ['cult1', 50, G => alive(G, 'cult')], ['meet_laozhou', 52], ['iron2', 55, G => alive(G, 'iron') && G.fac('iron').rep > -40],
    ['safe1', 58, G => G.fac('safe') && G.fac('safe').known], ['cult2', 60, G => alive(G, 'cult') && G.s.team.length >= 2], ['iron3', 62, G => alive(G, 'iron')],
    ['iron4', 70, G => alive(G, 'iron') && G.fac('iron').rep > -30], ['cult3', 78, G => alive(G, 'cult')], ['cult4', 88, G => alive(G, 'cult')],
    ['meet_nightingale', 80, G => G.bondRank('nightingale') >= 8 && !G.s.team.some(m => m.key === 'nightingale')],
  ];
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  const _ssd = P.startSurvivalDay;
  P.startSurvivalDay = async function () {
    await _ssd.apply(this, arguments); const s = this.s; if (!s || s.phase !== 'survival') return;
    this.storyMorning();
    for (const [id, day, cond] of STORY) {
      if (s.phase !== 'survival') return;
      if (s.sDay >= day && !s.seen[id] && (!cond || cond(this))) { const e = EV.find(x => x.id === id); if (e) { await this.runEvent(e); break; } }
    }
  };
  // 夜晚：人类突袭
  wrap('planNight', function (o, a) {
    o.apply(this, a); const s = this.s; if (s.today.night === 'tide') return;
    let fid = s.flags.humanRaid && this.facAlive(s.flags.humanRaid) ? s.flags.humanRaid : null;
    if (s.flags.tigerWar && s.sDay - s.flags.tigerWar === 2 && this.facAlive('tiger')) fid = 'tiger';
    if (!fid && Math.random() < 0.1) { const L = (this.facKnown ? this.facKnown() : []).filter(f => this.facAlive(f) && this.fac(f).rep <= -30 && this.fac(f).power >= 20 && (this.fac(f).truce || 0) <= s.sDay); if (L.length) fid = pickOne(L); }
    if (fid) this.toHumanNight(fid);
  });
  // 把今晚改成人类突袭：本来今晚要到的尸群顺延一晚，不会凭空消失
  P.toHumanNight = function (fid) {
    const s = this.s; s.today.night = 'human'; s.today.raider = fid; if (s.flags.humanRaid === fid) s.flags.humanRaid = null;
    (s.threats || []).forEach(t => { if (t.hit) t.hit = 0; });
    if (s.today.hordeBase) { s.tonight = s.today.hordeBase; delete s.today.hordeBase; }
  };
  // 势力、营救的对话：答完之前不能做别的行动（以前可以趁文字还在打字时点「结束白天」）
  ['factionMenu', 'facTrade', 'hostageMenu'].forEach(n => wrap(n, async function (o, a) { if (this._menu) return; this._menu = true; try { return await o.apply(this, a); } finally { this._menu = false; this.refresh(); } }));
  // 屋顶的 SOS：画完后一周内，每天早上有机会引来一个幸存者
  wrap('longMorning', function (o, a) {
    const r = o.apply(this, a); const s = this.s;
    if (s.phase === 'survival' && s.flags.sosSign > 0 && s.sDay - s.flags.sosSign <= 7 && s.sDay > s.flags.sosSign && Math.random() < 0.2) { s.flags.sosGuest = true; }
    return r;
  });
  wrap('startSurvivalDay', async function (o, a) {
    const r = await o.apply(this, a); const s = this.s;
    if (s.flags.sosGuest && s.phase === 'survival') { s.flags.sosGuest = false; this.log('🆘 Someone saw the SOS on the roof and followed it here.', 'event'); await this.meetSurvivor({ direct: true }); }
    return r;
  });
  wrap('nightLabel', function (o, a) { const s = this.s; return s.today && s.today.night === 'human' ? `🔫 ${D.FACTIONS[s.today.raider].name} raid` : o.apply(this, a); });
  wrap('nightAttack', async function (o, a) {
    const s = this.s;
    // 早上的剧情说「今晚他们会来」：剧情在定好夜晚类型之后才发生，这里补上
    if (s.today && s.today.night !== 'tide' && s.today.night !== 'human' && s.flags.humanRaid) { if (this.facAlive(s.flags.humanRaid)) this.toHumanNight(s.flags.humanRaid); else s.flags.humanRaid = null; }
    if (s.today && s.today.night === 'human') {
      if (this.facAlive(s.today.raider)) return this.humanRaid(s.today.raider);
      this.log(`🔫 ${D.FACTIONS[s.today.raider].name} has already collapsed; nobody comes tonight.`, 'dim'); s.today.night = 'quiet';   // 白天把对方打垮了
    }
    return o.apply(this, a);
  });
  wrap('nightStrength', function (o, a) { const v = o.apply(this, a); const s = this.s; if (a[0] >= D.CONFIG.surviveDays) return Math.round(v * (s.flags.altarDone ? 0.75 : s.flags.altarFed ? 1.2 : 1)); return v; });
  // 收集品掉落
  wrap('doScavenge', async function (o, a) { const r = await o.apply(this, a); if (r !== false) this.maybeDoc(0.07); return r; });
  wrap('doClear', async function (o, a) { const r = await o.apply(this, a); if (r) this.maybeDoc(0.12); return r; });
  wrap('doSalvage', async function (o, a) { const r = await o.apply(this, a); this.maybeDoc(0.06); return r; });
  wrap('tripReturn', function (o, a) { const n0 = this.s.team.filter(m => m.away).length; const r = o.apply(this, a); if (this.s.team.filter(m => m.away).length < n0) this.maybeDoc(0.2); return r; });
  // 雷达：人质
  wrap('radarData', function (o, a) {
    const R = o.apply(this, a); const s = this.s; if (!R || s.phase !== 'survival') return R;
    (s.hostages || []).forEach((h, i) => { const F = D.FACTIONS[h.fid]; const rad = (F.a + 8 - 90) * Math.PI / 180; const dd = 0.2 + F.d * 0.78;
      R.blips.push({ id: 'hostage:' + i, kind: 'life', x: Math.cos(rad) * dd, y: Math.sin(rad) * dd, a: F.a, d: F.d, label: `Hostage: ${h.m.name}`, icon: '😱', sub: [`held by ${F.name}; days left: ${h.until - s.sDay} `], acts: [{ id: 'hostage:' + i, label: 'Rescue / ransom', desc: '' }] }); });
    return R;
  });
  wrap('radarDo', async function (o, a) { const [k, v] = String(a[0]).split(':'); if (k === 'hostage') return this.hostageMenu(+v); return o.apply(this, a); });
  // 两面下注：同时给一对死对头办事，可能露馅
  wrap('facQuestDone', function (o, a) {
    const r = o.apply(this, a); const s = this.s; const id = a[0]; s.facHelp = s.facHelp || {}; s.facHelp[id] = s.sDay;
    const F = D.FACTIONS[id];
    F.rivals.forEach(rv => {
      if (s.facHelp[rv] && s.sDay - s.facHelp[rv] <= 10 && this.facAlive(rv) && Math.random() < 0.3) {
        this.facRep(id, -20, 'found out you\'re also working for their rival'); this.facRep(rv, -20, 'caught you playing both sides');
        this.log(`🎭 ${F.name} and ${D.FACTIONS[rv].name} both found out you've been working for each of them. Both sides turned on you.`, 'bad');
      }
    });
    return r;
  });
  wrap('ensureLong', function (o, a) { o.apply(this, a); const s = this.s; if (!s) return; s.docs = s.docs || []; s.hostages = s.hostages || []; s.reserve = s.reserve || []; });
  // 队员最多 10 人：多出来的人先安置在庇护所，有空位了再来
  const CAP = 10;
  wrap('recruit', function (o, a) {
    const s = this.s; if (!s || s.phase !== 'survival' || s.team.length < CAP) return o.apply(this, a);
    const r = o.apply(this, a); const m = s.team[s.team.length - 1];
    if (m && s.team.length > CAP) { s.team.pop(); s.reserve.push(m); this.log(`🏠 The team is full (${CAP} ${(CAP) == 1 ? 'person' : 'people'}). ${m.name} will stay at the refuge for now and join when there's room.`, 'dim'); }
    return r;
  });
  wrap('longMorning', function (o, a) {
    const r = o.apply(this, a); const s = this.s;
    while (s.phase === 'survival' && s.reserve && s.reserve.length && s.team.length < CAP) { const m = s.reserve.shift(); s.team.push(m); this.log(`🚪 ${m.name} came over from the refuge and officially joined the team.`, 'good'); }
    return r;
  });
})(typeof window !== 'undefined' ? window : globalThis);
