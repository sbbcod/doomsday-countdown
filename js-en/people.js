/* 人物：性格（有好人也有坏人）、个人档案、幸存者名单、个人剧情和「内鬼」事件
 * 每个队员都有：key（档案编号）、nature（真实性格，默认看不见）、loyal（忠诚 0-100）
 * 性格要靠观察、事件或系统道具才能看穿。
 * 事件里用到的 G.xxx 辅助函数在 social.js。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const E = root.GameEvents;
  const add = e => E.push(e);
  const has = (s, id, n = 1) => (s.inv[id] || 0) >= n;

  // ======================= 性格 =======================
  D.NATURES = {
    good:    { name: 'Reliable', icon: '💚', color: '#5fd38a', desc: 'Someone you can trust to watch your back.' },
    saint:   { name: 'Saint', icon: '😇', color: '#ffd36a', desc: 'Too soft-hearted: wants to save everyone, secretly gives supplies to outsiders, and brings strangers inside.' },
    selfish: { name: 'Selfish', icon: '🐍', color: '#e0a050', desc: 'Only looks out for themselves: grabs the best food, complains nonstop, steals food when loyalty is low, may even sell you out.' },
    thief:   { name: 'Thief', icon: '🦝', color: '#e07a5a', desc: 'Sticky fingers: steals supplies at night, and runs off with the goods when loyalty gets too low.' },
    coward:  { name: 'Coward', icon: '🐭', color: '#9aa8c0', desc: 'Hides on horde nights and dangerous nights instead of fighting. High enough loyalty might overcome it.' },
    spy:     { name: 'Mole', icon: '🗡️', color: '#ff4f6a', desc: 'A plant from a gang: signals people outside at night and looks for a chance to open the door from inside.' },
  };

  // 观察时能发现的蛛丝马迹（谈心时有几率出现）
  D.NATURE_TELLS = {
    thief: ['When TA talks, their eyes keep drifting toward the storeroom.', 'TA\'s pockets are bulging. The moment you look over, TA shoves their hands in them.', '"Where\'s the storeroom key kept? I\'m... just asking."'],
    selfish: ['"Why does he get to sleep while I\'m on watch?" TA won\'t stop complaining.', 'TA is always first to eat, and always takes the best share.', '"I came here to help, not to be a pack mule."'],
    coward: ['Whenever night watch comes up, TA goes pale.', 'TA sleeps clutching a kitchen knife and jolts awake at the slightest sound outside.', '"M-maybe... I\'ll guard the kitchen tonight? It\'s far from the door."'],
    spy: ['"How much food have we got stored here? How many days will it last?" TA asks casually.', 'TA is unusually interested in your door locks and watch rotation.', 'You wake in the night and see TA fiddling with a phone by the window — there\'s been no signal since the end.'],
    saint: ['"So many people are starving out there. Shouldn\'t we do something?"', 'TA breaks their biscuit in half to save for the homeless man downstairs.', '"Everyone deserves to be saved, don\'t they?"'],
  };

  // 固定性格（剧情人物）
  D.NPC_NATURE = { mom: 'good', dad: 'good', ajie: 'good', linxiao: 'good', zhou: 'good', uncle: 'selfish', zhangwei: 'coward', cousin: 'selfish' };
  // 初始忠诚
  D.LOYAL_START = { mom: 90, dad: 85, ajie: 75, linxiao: 70, zhou: 70, uncle: 35, zhangwei: 45, cousin: 40 };

  // ======================= 个人档案 =======================
  // pages[0] 一开始就能看；pages[1] 忠诚 ≥ 60 或谈心 2 次后解锁；pages[2] 完成个人剧情（或忠诚 ≥ 90）后解锁
  D.BIOS = {
    mom: { tag: '52 years old · retired accountant', wish: 'Wants to go back to the old house in the west of the city and get the old photo album.', pages: [
      'Thirty years as an accountant at a state company; she even writes down her change from the market. She copied every one of your test scores into a kraft-paper notebook.',
      'Your dad was stubborn when he was young; she held the family together by herself. The year you started college, she secretly sold the gold bracelet your grandmother left her.',
      'Tucked into that old photo album is your "model student" certificate from primary school. She says: "When all this is over, we\'re taking another family photo."'],
      talk: ['"You\'ve lost weight. Here, have this piece of meat."', '"I always said you never lie."', '"Your dad won\'t say it, but he sat by the door watching over you all last night."'] },
    dad: { tag: '58 years old · retired fitter', wish: 'Wants to weld a real line of defense onto the front door with good steel.', pages: [
      'A lifetime as a fitter at a state machine factory; the calluses on his hands are thicker than your skin. He trusts few things: the state news, and his own craft.',
      'He never says anything soft. When you had a high fever at seven, he carried you three kilometers to the hospital and only realized when he got there that he wasn\'t wearing shoes.',
      'On the door he welded, he scratched four crooked words with the welder: "Come home safe".'],
      talk: ['"I oiled the hinges again. No more squeaking."', '"Back at the factory we had it much harder than this."', '"...You did the right thing. I shouldn\'t have hung up on you."'] },
    ajie: { tag: '29 years old · auto shop owner', wish: 'Wants to turn the pickup into a "doomsday war wagon" that can plow through hordes.', pages: [
      'You\'ve known each other since you were in diapers. In middle school he got into a fight defending you and got a major demerit; he still says "worth it".',
      'He borrowed two hundred thousand to open the auto shop. His racing dream hangs in it: an old jeep he never finished modding.',
      'He spray-painted a line in red on the finished pickup: "Doomsday Express · Free delivery for bros".'],
      talk: ['"Bro, when this is all over, let\'s drive the Sichuan-Tibet highway."', '"The sound of an engine is my white noise."', '"Do you think those zombies used to have cars of their own?"'] },
    linxiao: { tag: '28 years old · ER doctor', wish: 'Wants to get back the research notes she hid at the hospital.', pages: [
      'In college she was the hardest worker in your class. After graduating she joined the ER at the No. 2 City Hospital and hasn\'t had a full Spring Festival off in three years.',
      'A week before the outbreak, the first "rabies" patient she treated bit her colleague. When the autopsy report was sealed, she secretly took photos.',
      'The last page of her notes has only one line: "It doesn\'t look natural. Number 0427?"'],
      talk: ['"Hold out your hand, let me see the wound."', '"The incubation period can be as short as forty minutes. Remember that."', '"I used to think doctors could save everyone."'] },
    zhou: { tag: '61 years old · army veteran', wish: 'His old comrades were at the checkpoint on the edge of town; he wants to go see.', pages: [
      'Twelve years guarding the northwest border, then twenty years as the estate gatekeeper. Even the stray cats are afraid of him.',
      'His wife passed early and his son is abroad and hasn\'t come home in three years. The most valuable thing in his home is a polished third-class merit medal.',
      'He hangs his comrade\'s dog tag on your front door: "The people behind this door — I\'ll guard them."'],
      talk: ['"On watch, don\'t look at the fire. Look at the dark."', '"Sharpen your blade, get your sleep."', '"My son... never mind, forget it."'] },
    uncle: { tag: '55 years old · corner shop owner', wish: ' (He never says what he wants.)', pages: [
      'The family group chat\'s "life coach". He\'s run a corner shop for twenty years and loves rating the younger generation\'s salaries and partners at New Year\'s dinner.',
      'He was the first in the village to go out and try his luck; he lost everything, came back, and never looked anyone in the eye again.',
      'In the back room of his shop there\'s always been a locked tin trunk. He says it\'s "for saving lives".'],
      talk: ['"I\'ve eaten more salt than you\'ve eaten rice."', '"Why is this rice so coarse? You young people don\'t know how to pick."', '"...Nephew, the things I said before, don\'t take them to heart."'] },
    zhangwei: { tag: '30 years old · coworker at the next desk', wish: 'Wants to build a radio station to tell other survivors: there are still people here.', pages: [
      'His desk was next to yours; in five years the most you ever said to each other was "can I borrow a charger". He shared every embarrassing video of you.',
      'He posts gym selfies every day, but in three years with a membership he\'s been twice. He\'s afraid of the dark and still sleeps with a night light.',
      'He built a radio station out of an old radio, and every night he reads into the mic: "Someone\'s still alive here."'],
      talk: ['"I used to be... a real jerk, didn\'t I?"', '"Do you think we\'re some of the last people alive in this city?"', '"I didn\'t fall asleep on watch today, I swear!"'] },
    cousin: { tag: '19 years old · Second Uncle\'s only son', wish: 'Wants to prove he isn\'t useless.', pages: [
      'After failing the college entrance exam he spent a year at home playing video games. When he calls you "big bro", he usually wants to borrow money.',
      'A line in his phone notes: "When I make something of myself, I\'ll pay back everything I owe my bro."',
      'The first time he came back from scavenging his hands were still shaking, but he gave you all the chocolate he\'d grabbed.'],
      talk: ['"Bro, got a power bank? I just want to check my save."', '"My dad... don\'t hold it against him."', '"Take me with you next time you go out."'] },

    // ---- 幸存者 ----
    dazhuang: { tag: '31 years old · fitness trainer', wish: 'Wants to train everyone into fighters.', pages: [
      'A star trainer at a gym in the east of the city; bench-presses 140 kg. On the day of the end he fought his way out with a barbell bar.',
      'In private he says what he really fears is hunger: his family was poor, and one steamed bun had to last three meals.',
      'He wrote a training plan on the back of the door; the last line reads: "Staying alive is training too."'] },
    suqing: { tag: '34 years old · private chef', wish: 'Wants to cook one more proper meal.', pages: [
      'Ran a private dining room in the old town with only four tables; you had to book a month ahead.',
      'Her cleaver was handed down by her master; the handle is wrapped in faded red string. After the end she used it on a zombie, then washed it three times, crying.',
      'After that meal, she wrote a menu on the wall: "Doomsday private kitchen · one dish a day · free".'] },
    laoma: { tag: '47 years old · construction worker', wish: 'He knows where the materials are at the unfinished building site in the south.', pages: [
      'Over twenty years on construction sites, he\'s built more buildings than people he\'s met, and never owned a flat himself.',
      'He sends money home every month; his son is in high school in the county town. Since the outbreak, he hasn\'t been able to get through on that number.',
      'He welded a rebar crossbar onto your door: "Zombies can\'t push this."'] },
    xiaoya: { tag: '22 years old · medical student', wish: 'Her brother is a nurse at the No. 2 City Hospital and was on night shift the day of the outbreak.', pages: [
      'Fourth-year clinical medicine; she shadowed the ER during her internship. She can stop bleeding with a shoelace.',
      'She and her brother grew up in an orphanage; he worked to pay her way through college.',
      'She hangs her brother\'s staff badge by her bed and looks at it every morning.'] },
    afeng: { tag: '27 years old · firefighter', wish: 'He still has the key to the City East fire brigade\'s equipment store.', pages: [
      'A firefighter first class at the City East brigade; he\'s carried eleven people out of fires.',
      'On the day of the outbreak the brigade got hundreds of calls for help; after the last mission, his teammates never came back.',
      'He hangs his firefighter\'s helmet by the door: "What I owe them, I\'ll pay back here."'] },
    aqiang: { tag: '44 years old · suburban vegetable farmer', wish: 'The agricultural institute\'s seed bank has the best seeds in the city.', pages: [
      'Twenty years growing vegetables on the edge of town, at the mercy of the weather; the backs of his hands are tanned like bark.',
      'He always says city people are soft, but he\'s too scared to ride an elevator himself.',
      'The day the first shoots came up in the plot, he crouched at the edge and watched all afternoon.'] },
    leo: { tag: '26 years old · radio hobbyist', wish: 'There\'s a strange frequency he wants to figure out.', pages: [
      'His real name is Li Ou. He fixes phones by day; at night he sets up antennas on the roof and chats with amateur stations around the world.',
      'He believes in aliens and conspiracy theories. When the end came, he said he was "not surprised at all".',
      'He carved that string of numbers into the corner of the table: 0, 4, 2, 7.'] },
    liu: { tag: '38 years old · local police officer', wish: 'He\'s always kept the key to the station armory around his neck.', pages: [
      'A beat cop who spent ten years on trivia: lost cats, arguments, stolen e-bikes.',
      'On the day of the outbreak he made three runs in the squad car picking people up; when he came back from the fourth, the station had fallen.',
      'He pins his badge number to his chest: "As long as I\'m alive, there are still police here."'] },
    xiaomi: { tag: '9 years old · lost primary-school kid', wish: 'She dreams her mom is waiting for her at the school gate.', pages: [
      'Grade 3, Class 2, Experimental Primary School, student number 17. In her schoolbag is an unfinished winter-break workbook.',
      'She can recite the whole poem "Spring Dawn", and her favorite animal is the panda. Mom promised to pick her up after school.',
      'She folds her mom\'s missing-person notice into a little square and keeps it under her pillow.'] },
    chenge: { tag: '40 years old · says he\'s a truck driver', wish: '"Me? I just want to survive, same as you."', pages: [
      'He says he drove long-haul trucks for fifteen years and rolled his truck under the overpass. Everything he says is airtight, and his smile is friendly.',
      'His hands are very clean, nails neatly trimmed — not much like hands that held a steering wheel for fifteen years. His old phone lights up every so often in the middle of the night.',
      'Later you find out he never drove a truck in his life.'] },
    linjie: { tag: '45 years old · community volunteer', wish: 'Wants to save more people, even just one.', pages: [
      'Ten years volunteering in the community; she remembers whose elderly parent is sick and whose kid has no one to pick them up.',
      'She believes people are good at heart. After the end she still does — which makes her both warm and dangerous.',
      'She hangs a little sign by the door: "Hot water here".'] },
    huangmao: { tag: '20 years old · street punk', wish: '"...I want to start over. Is that okay?"', pages: [
      'Bleached hair, an unfinished tiger tattoo on his arm. He says the gang kicked him out because he "wasn\'t ruthless enough".',
      'He\'s been on the streets since fourteen and never finished middle school. He can pick locks and steal cars, and when no one\'s looking, he feeds sausages to stray cats.',
      'He burned off that unfinished tiger with a cigarette.'] },
    sun: { tag: '43 years old · supermarket manager', wish: '"From now on, when we split things up, I get an extra share."', pages: [
      'The store manager at Huimin Supermarket; the day before the outbreak he was still holding meetings about "customers first". He knows the door code for the back storeroom.',
      'He lives by one saying: "The apocalypse is a business too." He knows the price of every portion of food.',
      'He finally takes off that suit and puts on one of everyone\'s old coats.'] },
    aming: { tag: '20 years old · college student', wish: 'Wants to stop being afraid.', pages: [
      'Second-year at the University of Technology, with a bit of a stutter. On the day of the outbreak he hid in his dorm wardrobe for three days and nights.',
      'He\'s smart — he can fix radios and calculate a generator\'s fuel use — but he can\'t look a zombie in the face.',
      'He\'s covered the wall in tiny writing: "I\'m not afraid. I\'m not afraid. I\'m not afraid."'] },
    qinjie: { tag: '39 years old · former security chief', wish: 'Wants to get the security rotation here sorted out.', pages: [
      'Eight years as security chief at an upscale estate, leading a team of twenty. Few words, efficient work.',
      'She\'s divorced and raised her daughter alone. Her daughter is at college in another city; her last message before the outbreak was "Mom, I\'m okay".',
      'She posts the patrol schedule on the back of the door, everyone\'s name written neatly.'] },
    // 事件里加入的人
    'Sister Zhao': { tag: '36 years old · mother with her daughter', pages: ['She waved that bedsheet from the balcony across the street for three days. For her daughter, she\'d do anything.'] },
    'Duoduo': { tag: '6 years old · Sister Zhao\'s daughter', pages: ['Duoduo is afraid of the dark but never cries. She says when Mom cries, she has to be the grown-up.'] },
    'Xiao Zhou': { tag: '24 years old · backpacker', pages: ['He and his girlfriend crossed half the city with hiking packs. He says they\'d planned to go to Tibet this month.'] },
    'Xiao Lin': { tag: '23 years old · backpacker', pages: ['Xiao Zhou\'s girlfriend, a nursing graduate. There\'s more in her hiking pack than it looks.'] },
    'Little Stone': { tag: '8 years old · the kid who knocked', pages: ['He won\'t say where his parents went. He cleans his shoes every day and says "so they\'re clean when they come for me".'] },
    'Old Xu': { tag: '52 years old · surgeon', pages: ['Head of surgery at the No. 1 City Hospital, more than a thousand operations. The wound in his leg is from people robbing medicine — not zombies.'] },
    'A-Lin': { tag: '29 years old · office worker', pages: ['Held out on an office building roof for five days, surviving on condensation from the air conditioners.'] },
    'Old Gao': { tag: '50 years old · department head', pages: ['A middle manager at the company. On the roof, he gave the last half bottle of water to the new intern.'] },
    'Teacher Wang': { tag: '41 years old · primary school teacher', pages: ['A Chinese teacher at the Experimental Primary School. On the day of the outbreak, she hid in a third-floor classroom with three children nobody had come for.'] },
    'Xiao Dou': { tag: '8 years old · primary schooler', pages: ['The chatty one. He says he\'ll be a firefighter when he grows up.'] },
    'Niuniu': { tag: '7 years old · primary schooler', pages: ['Hugs a one-eared stuffed rabbit and won\'t let anyone touch it.'] },
    'A-Bao': { tag: '9 years old · primary schooler', pages: ['The quietest kid; saves her biscuits for Teacher Wang.'] },
    'Young fan': { tag: '22 years old · your fan', pages: ['Watched your survival videos, stocked up early, and tracked you down here. He says you\'re his idol.'] },
    azhe: { tag: '25 years old · ER nurse', pages: ['Xiao Ya\'s brother. He locked himself in the hospital pharmacy for over ten days and survived on glucose water.'] },
    mima: { tag: '35 years old · Xiao Mi\'s mom', pages: ['She went to wait at the school gate every day. On the tenth-something day, her wait was over.'] },
    xiaokai: { tag: '23 years old · delivery rider', pages: ['The rider you saved in the acid rain. He knows every back street in this city.'] },
    laozhao: { tag: '50 years old · homeless man', pages: ['The man Sister Lin helped up from downstairs. He says he used to drive a taxi.'] },
    alan: { tag: '27 years old · survivor of the "Warm Home"', pages: ['Someone you rescued from the cold storage. She won\'t talk about what happened there.'] },
    laoqian: { tag: '60 years old · survivor of the "Warm Home"', pages: ['An old man locked in the back of the cold storage. The day he got out, he stared at the sun for a long time.'] },
    exlover: { tag: 'Your ex', pages: ['You were together three years. The day you broke up, they said you were "going nowhere, no future".'] },
    exnew: { tag: 'Your ex\'s new partner', pages: ['The guy who picked up your ex in a BMW. His leather shoes are worn through now.'] },
    laoli: { tag: '52 years old · old worker who\'s been with you ten years', pages: ['The year you became a contractor, he was the first to work for you. He says you\'re the most decent boss he\'s ever had.'] },
    xiaoliu: { tag: '24 years old · rebar worker', pages: ['Old Li\'s fellow villager; works without holding back and can eat four bowls of rice at one meal.'] },
  };

  // ======================= 末日里能救到的幸存者 =======================
  // nature：性格权重；look：第一眼的印象（也是线索）
  D.SURVIVORS = [
    { id: 'dazhuang', name: 'Da Zhuang', icon: '💪', hp: 110, combat: 4, skill: null, desc: 'Fitness trainer', nature: { good: 85, selfish: 15 }, look: 'Muscles stretching his T-shirt tight, a barbell bar gripped in his hand.' },
    { id: 'suqing', name: 'Su Qing', icon: '👩‍🍳', hp: 80, combat: 1, skill: 'cook', desc: 'Private chef', nature: { good: 85, saint: 15 }, look: 'Her apron is covered in blood, and a cleaver wrapped in red string hangs at her waist.' },
    { id: 'laoma', name: 'Old Ma', icon: '👷', hp: 95, combat: 3, skill: 'handy', desc: 'Construction worker', nature: { good: 80, selfish: 20 }, look: 'There\'s a dent in his hard hat, and he\'s still carrying a trowel.' },
    { id: 'xiaoya', name: 'Xiao Ya', icon: '👩‍🎓', hp: 80, combat: 1, skill: 'medic', desc: 'Medical student', nature: { good: 85, saint: 15 }, look: 'Sportswear under her white coat, a stethoscope hanging from her backpack.' },
    { id: 'afeng', name: 'A-Feng', icon: '🧑‍🚒', hp: 100, combat: 4, skill: null, desc: 'Firefighter', nature: { good: 95, selfish: 5 }, look: 'His fire suit is torn open, but his eyes are steady.' },
    { id: 'aqiang', name: 'A-Qiang', icon: '🧑‍🌾', hp: 95, combat: 2, skill: 'farmer', desc: 'Suburban vegetable farmer', nature: { good: 80, thief: 20 }, look: 'Tanned dark, with a few crumpled seed packets in his pocket.' },
    { id: 'leo', name: 'Leo', icon: '🧑‍💻', hp: 80, combat: 1, skill: 'tech', desc: 'Radio hobbyist', nature: { good: 75, coward: 25 }, look: 'Carries an antenna taller than he is, muttering to himself.' },
    { id: 'liu', name: 'Officer Liu', icon: '👮', hp: 100, combat: 5, skill: 'soldier', desc: 'Local police officer', nature: { good: 90, selfish: 10 }, look: 'His uniform is rumpled, his badge number polished bright.' },
    { id: 'xiaomi', name: 'Xiao Mi', icon: '🧒', hp: 60, combat: 0, skill: null, desc: 'A lost primary-school kid', nature: { good: 100 }, look: 'Wearing a pink schoolbag, clutching a piece of paper folded into a tiny square.' },
    { id: 'chenge', name: 'Brother Chen', icon: '🧔‍♂️', hp: 95, combat: 3, skill: null, desc: 'Says he\'s a truck driver', nature: { spy: 75, good: 25 }, look: 'His smile is friendly and everything he says is airtight. There isn\'t a single callus on his hands.' },
    { id: 'linjie', name: 'Sister Lin', icon: '👩‍🦳', hp: 80, combat: 1, skill: 'cook', desc: 'Community volunteer', nature: { saint: 80, good: 20 }, look: 'She\'s still wearing her red community-volunteer armband. The first thing she asks is whether any of you are hurt.' },
    { id: 'huangmao', name: 'Blondie', icon: '🧑‍🎤', hp: 90, combat: 3, skill: null, desc: 'A street punk kicked out of his gang', nature: { thief: 60, good: 40 }, look: 'Bleached hair, an unfinished tiger tattoo on his arm, shifty eyes.' },
    { id: 'sun', name: 'Manager Sun', icon: '👔', hp: 85, combat: 1, skill: null, desc: 'Supermarket manager', nature: { selfish: 70, good: 30 }, look: 'Suit and tie, polished shoes; the first thing he says is "we can talk terms".' },
    { id: 'aming', name: 'A-Ming', icon: '🧑‍🔬', hp: 75, combat: 2, skill: 'tech', desc: 'Engineering student', nature: { coward: 75, good: 25 }, look: 'Tall and skinny, stutters, flinches at the slightest noise.' },
    { id: 'qinjie', name: 'Sister Qin', icon: '💂‍♀️', hp: 100, combat: 4, skill: 'soldier', desc: 'Former security chief', nature: { good: 90, selfish: 10 }, look: 'Short hair, a collapsible baton at her waist, standing ramrod straight.' },
  ];
  // 事件里加入的人的性格
  D.NAME_NATURE = { laoli: 'good', xiaoliu: 'good', 'Duoduo': 'good', 'Little Stone': 'good', 'Xiao Dou': 'good', 'Niuniu': 'good', 'A-Bao': 'good', 'Teacher Wang': 'good', 'Sister Zhao': 'good', 'Old Xu': 'good', azhe: 'good', mima: 'good', alan: 'good', laoqian: 'good', exlover: 'good', exnew: 'selfish' };

  // ======================= 个人剧情 =======================
  // 每个人一段；忠诚够、相处够久才会出现；「以后再说」三天后会再来
  const Q = (key, loyal, days) => (s, G) => !!G.questReady(key, loyal, days);
  const M = (G, key) => G.mem(key);

  add({ id: 'q_mom', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '📷', title: 'Mom\'s old photo album', cond: Q('mom', 50, 3),
    text: 'Mom is sitting by the window, lost in thought.\n\n"In the chest of drawers at the old house in the west, there\'s a photo album. Your grandmother, you as a kid... it\'s all in there." She pauses. "I know it\'s dangerous outside, I just... want to see it one more time."',
    options: [
      { label: 'Go back with her', desc: 'Uses 1 action, risky on the way (the stronger you are, the safer)', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; const m = M(G, 'mom');
        if (G.trial(32)) { G.addFood(6); G.morale(10); G.log('The rice jar at the old house is still half full. Mom hugs the album and turns it page by page, laughing out loud when she gets to your primary school certificate.', 'good'); G.questDone(m); }
        else { G.hurt('player', G.rint(10, 20), 'zombie'); if (m) m.hp -= 10; G.log('A horde pours out of the stairwell and you flee home empty-handed. Mom keeps saying "it\'s fine, it\'s fine" the whole way.', 'bad'); G.questLater(m); } } },
      { label: '"I\'ll go alone, you wait at home"', desc: 'Uses 1 action, only you take the risk', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; const m = M(G, 'mom');
        if (G.trial(28)) { G.addFood(6); G.morale(8); G.log('You bring the album back tucked inside your coat. Mom doesn\'t say anything, she just holds you for a long time.', 'good'); G.questDone(m); }
        else { G.hurt('player', G.rint(15, 25), 'zombie'); G.log('You couldn\'t make it to the west side.', 'bad'); G.questLater(m); } } },
      { label: '"It\'s too dangerous right now, maybe in a few days"', run: (s, G) => { G.questLater(M(G, 'mom')); G.log('"Mm, I know." She lowers her head and goes back to staring.'); } },
    ] });

  add({ id: 'q_dad', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🔧', title: 'The old fitter\'s craft', cond: Q('dad', 50, 3),
    text: 'Dad sets his toolbox down: "Nailing boards on the door won\'t cut it. Get me some good steel and I\'ll weld you a real door."',
    options: [
      { label: 'Give him 2 steel plates', desc: 'Permanent defense +12, plus a barricade', req: s => (!has(s, 'steel', 2) ? 'Not enough steel plates' : null), run: (s, G) => {
        G.take('steel', 2); s.flags.dadGate = true; G.add('barricade', 1);
        G.log('Welding sparks crackle all afternoon. Four crooked words are scratched into the new door: "Come home safe".', 'good'); G.questDone(M(G, 'dad')); } },
      { label: 'Give him 3 board sets', desc: 'Makes a barricade and a fire trap', req: s => (!has(s, 'board', 3) ? 'Not enough boards' : null), run: (s, G) => {
        G.take('board', 3); G.add('barricade', 1); G.add('firetrap', 1);
        G.log('Dad grumbles that wood isn\'t sturdy, but his hands never stop.', 'good'); G.questDone(M(G, 'dad')); } },
      { label: '"We\'re out of materials"', run: (s, G) => { G.questLater(M(G, 'dad')); G.log('He grunts and goes back to polishing his old file.'); } },
    ] });

  add({ id: 'q_ajie', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🛻', title: 'The doomsday war wagon', cond: Q('ajie', 50, 3),
    text: 'A-Jie circles the pickup three times: "Bro, give me a barrel of diesel and a steel plate, and I\'ll turn this into a war wagon that can plow through a horde!"',
    options: [
      { label: 'Give him the materials', desc: 'Permanent scavenging power +8', req: s => (!has(s, 'diesel') || !has(s, 'steel') ? 'Needs 1 barrel of diesel + 1 steel plate' : null), run: (s, G) => {
        G.take('diesel', 1); G.take('steel', 1); s.flags.warCar = true; s.pickup = true;
        G.log('A ram welded on the front, mesh over the windows, and red letters on the door: "Doomsday Express · Free delivery for bros".', 'good'); G.questDone(M(G, 'ajie')); } },
      { label: '"I\'ll owe you"', run: (s, G) => { G.questLater(M(G, 'ajie')); G.log('"Sure, I\'ll put it on your tab!" A-Jie pats the hood.'); } },
    ] });

  add({ id: 'q_linxiao', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '📓', title: 'Lin Xiao\'s notes', cond: Q('linxiao', 50, 4),
    text: 'Lin Xiao tosses and turns: "I hid a notebook in a locker in the hospital duty room — the virus\'s incubation period, symptoms, and autopsy photos. With it, I could find a way to fight the infection."',
    options: [
      { label: 'Go with her to the No. 2 City Hospital (full day)', desc: 'Needs 2 action points, dangerous', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: (s, G) => {
        s.ap = Math.max(0, s.ap - 2); const m = M(G, 'linxiao');
        if (G.trial(44)) {
          s.flags.cureNotes = true; s.flags.labKnown = true; G.add('antibiotic', 2);
          G.log('The notebook is still there. The last page has only one line: "It doesn\'t look natural. Number 0427?"', 'event');
          G.log('From now on, the medic can control infections even without antibiotics.', 'good'); G.questDone(m);
        } else { G.hurt('player', G.rint(15, 28), 'zombie'); if (m) m.hp -= 12; G.log('The ER lobby is full of zombies in hospital gowns. You couldn\'t get up to the third floor.', 'bad'); G.questLater(m); } } },
      { label: '"It\'s too dangerous to go now"', run: (s, G) => G.questLater(M(G, 'linxiao')) },
    ] });

  add({ id: 'q_zhou', phase: 'survival', days: [8, 29], weight: 3, repeat: true, icon: '🎖️', title: 'The veteran\'s comrade', cond: Q('zhou', 50, 4),
    text: 'Uncle Zhou polishes his third-class merit medal: "At the checkpoint on the edge of town there\'s a brother from my old squad. I want to go see him... dead or alive."',
    options: [
      { label: 'Go with him (full day)', desc: 'Needs 2 action points, might find military supplies', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: (s, G) => {
        s.ap = Math.max(0, s.ap - 2); const m = M(G, 'zhou');
        if (G.trial(48)) {
          G.add('armor', 1); G.add('ammo', 2); if (!has(s, 'pistol')) G.add('pistol', 1);
          if (m) m.combat = Math.min(7, m.combat + 1); s.flags.drillMaster = true;
          G.log('In the duty room, his comrade has already become... Uncle Zhou salutes, and sends him off himself.', 'event');
          G.log('Uncle Zhou doesn\'t say a word on the way back. From the next day on, he starts teaching everyone how to fight. (Training teammates is twice as effective)', 'good'); G.questDone(m);
        } else { G.hurt('player', G.rint(15, 30), 'zombie'); G.log('Hundreds of zombies surround the checkpoint; you take one look from afar and turn back.', 'bad'); G.questLater(m); } } },
      { label: '"Once things calm down a bit"', run: (s, G) => G.questLater(M(G, 'zhou')) },
    ] });

  add({ id: 'q_zhang', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '📻', title: 'Zhang Wei\'s radio station', cond: (s, G) => has(s, 'radio') && !!G.questReady('zhangwei', 45, 3),
    text: 'Zhang Wei tinkers with the radio all night: "Give me two car batteries and I can turn this into a broadcast station — let whoever\'s still alive in the city know there are people here."',
    options: [
      { label: 'Give him 2 car batteries', desc: 'Survivors will find you by following the broadcast (good and bad alike)', req: s => (!has(s, 'battery', 2) ? 'Not enough car batteries' : null), run: (s, G) => {
        G.take('battery', 2); s.flags.station = true; G.points(20, 'Built a broadcast station');
        G.log('Every night at eight, Zhang Wei reads into the mic: "Someone\'s still alive here. The knock is three long, two short."', 'good'); G.questDone(M(G, 'zhangwei')); } },
      { label: '"The broadcast will bring bad people too"', run: (s, G) => { G.questLater(M(G, 'zhangwei')); G.log('Zhang Wei opens his mouth, then says nothing.'); } },
    ] });

  add({ id: 'q_cousin', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '👦', title: 'Your cousin grows up', cond: Q('cousin', 60, 4),
    text: 'Your cousin suddenly stands in front of you, fists clenched: "Bro, when you go scavenging tomorrow... take me with you. I don\'t want to be useless my whole life."',
    options: [
      { label: '"Okay, stay close"', desc: 'His combat +2, his nature becomes reliable', run: (s, G) => {
        const m = M(G, 'cousin'); if (m) { m.combat = Math.min(6, m.combat + 2); G.setNature(m, 'good'); }
        G.log('His hands are still shaking when he gets back from his first run, but he gives you all the chocolate he grabbed.', 'good'); G.questDone(m); } },
      { label: '"You\'d better stay home"', run: (s, G) => { const m = M(G, 'cousin'); G.loyal(m, -5); G.questLater(m); G.log('He says "oh" and goes back to his dead game console.'); } },
    ] });

  add({ id: 'q_dazhuang', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🏋️', title: 'Da Zhuang\'s boot camp', cond: Q('dazhuang', 50, 3),
    text: 'Da Zhuang calls everyone to the living room: "Everybody up! In the apocalypse, no muscle means you\'re zombie snacks!"',
    options: [
      { label: 'Listen to the coach', desc: 'Uses 1 action + 4 food; team combat +1', req: (s, G) => (s.ap < 1 ? 'No action points' : G.foodTotal() < 4 ? 'Not enough food' : null), run: (s, G) => {
        s.ap--; G.useFood(4);
        s.team.forEach(m => { if (m.hpMax > 60 && m.combat < 6) m.combat++; });
        G.log('Squats, push-ups, chopping drills. Everyone\'s dog-tired, and dinner tastes especially good.', 'good'); G.questDone(M(G, 'dazhuang')); } },
      { label: '"Another day"', run: (s, G) => G.questLater(M(G, 'dazhuang')) },
    ] });

  add({ id: 'q_suqing', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🍲', title: 'The last dish', cond: Q('suqing', 50, 3),
    text: 'Su Qing stares at the storeroom: "If I had a string of cured meat, or a jar of honey... I could make a meal that brings everyone to tears."',
    options: [
      { label: 'Use a string of cured meat', desc: 'Morale +20, team loyalty +8', req: s => (!has(s, 'meat') ? 'No cured meat' : null), run: (s, G) => {
        G.take('meat', 1); G.morale(20); G.loyalAll(8); s.flags.feastRecipe = true;
        G.log('Cured meat with dried bamboo shoots, braised potatoes, a pot of hot soup. Someone starts crying while they eat.', 'good'); G.questDone(M(G, 'suqing')); } },
      { label: 'Use a jar of honey', desc: 'Morale +20, team loyalty +8', req: s => (!has(s, 'honey') ? 'No honey' : null), run: (s, G) => {
        G.take('honey', 1); G.morale(20); G.loyalAll(8); s.flags.feastRecipe = true;
        G.log('Honey-glazed flatbread and candied potatoes. The kids lick their plates clean.', 'good'); G.questDone(M(G, 'suqing')); } },
      { label: '"Let\'s save it"', run: (s, G) => G.questLater(M(G, 'suqing')) },
    ] });

  add({ id: 'q_laoma', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🏗️', title: 'Old Ma\'s construction site', cond: Q('laoma', 45, 2),
    text: 'Old Ma crouches by the door smoking the last half of a cigarette: "There\'s an unfinished building site in the south. I worked there half a year. Rebar, boards, barbed wire, piled up like mountains."',
    options: [{ label: 'Note the location', desc: 'Unlocks the scavenge site "Unfinished construction site"', run: (s, G) => { s.flags.siteKnown = true; G.log('New scavenge site: 🏗️ Unfinished construction site (also shown on the radar).', 'sys'); G.questDone(M(G, 'laoma')); } }] });

  add({ id: 'q_xiaoya', phase: 'survival', days: [6, 29], weight: 3, repeat: true, icon: '🏥', title: 'Her brother\'s at the hospital', cond: Q('xiaoya', 50, 3),
    text: 'Xiao Ya clutches a photo: "My brother\'s a nurse at the No. 2 City Hospital... he was on night shift the day of the outbreak. He promised he\'d wait for me."',
    options: [
      { label: 'Go with her to look (full day)', desc: 'Needs 2 action points, dangerous', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: (s, G) => {
        s.ap = Math.max(0, s.ap - 2); const m = M(G, 'xiaoya');
        if (G.trial(46)) {
          if (G.chance(0.6)) { G.recruit({ key: 'azhe', name: 'A-Zhe', icon: '🧑‍⚕️', hp: 70, combat: 2, skill: 'medic', desc: 'ER nurse' }); G.log('The pharmacy door opens from the inside. Brother and sister hold each other, crying too hard to speak.', 'good'); G.points(30, 'Siblings reunited'); }
          else { G.morale(-5); G.log('In a drawer at the nurses\' station: his badge and an unsent postcard: "Xiao Ya, happy graduation."', 'event'); }
          G.questDone(m);
        } else { G.hurt('player', G.rint(15, 28), 'zombie'); G.log('Half the inpatient corridor has collapsed; you couldn\'t get through.', 'bad'); G.questLater(m); } } },
      { label: '"When we\'re ready"', run: (s, G) => G.questLater(M(G, 'xiaoya')) },
    ] });

  add({ id: 'q_afeng', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🚒', title: 'Fire brigade', cond: Q('afeng', 45, 2),
    text: 'A-Feng looks at the smoking buildings in the distance: "Our brigade is in the east. The equipment store is locked, and I\'ve always kept the key. Extinguishers, fire axes, protective suits... it\'s all there."',
    options: [{ label: 'Note the location', desc: 'Unlocks the scavenge site "Fire brigade"', run: (s, G) => { s.flags.fireKnown = true; G.log('New scavenge site: 🚒 Fire brigade.', 'sys'); G.questDone(M(G, 'afeng')); } }] });

  add({ id: 'q_aqiang', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🌾', title: 'The seed bank', cond: Q('aqiang', 45, 2),
    text: 'A-Qiang\'s eyes light up when he talks about the agricultural institute: "The best seeds in the city are there, cold-hardy, high-yield... with them, the vegetable plot could produce a lot more!"',
    options: [{ label: 'Note the location', desc: 'Unlocks the "Agricultural institute seed bank"; each plot level makes 1 more food', run: (s, G) => { s.flags.seedKnown = true; s.flags.goodSeeds = true; G.log('New scavenge site: 🌾 Agricultural institute seed bank. A-Qiang brings out the seeds he\'s been saving, too.', 'sys'); G.questDone(M(G, 'aqiang')); } }] });

  add({ id: 'q_leo', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '📡', title: 'The strange frequency', cond: (s, G) => has(s, 'radio') && !!G.questReady('leo', 45, 3),
    text: 'Leo wearing headphones, has gone pale: "There\'s a frequency... every day at 3 a.m. it sends a string of numbers: 0, 4, 2, 7. It\'s not Morse code. More like... some kind of ID number."',
    options: [
      { label: 'Help him decode it', desc: 'Uses 1 action', req: s => (s.ap < 1 ? 'No action points' : null), run: async (s, G) => {
        s.ap--; s.radio += 2; s.flags.labKnown = true;
        G.log('You keep watch all night. After the numbers comes a sound that belongs to no human language. The source points to the bio research institute in the north.', 'event');
        const m = M(G, 'leo'); G.questDone(m);
        if (!s.flags.leoFrag && s.fragments < 3) { s.flags.leoFrag = true; await G.fragment('Leo decoded the signal'); } else G.points(30, 'Decoded the signal'); } },
      { label: '"Leave it, it\'s too creepy"', run: (s, G) => G.questLater(M(G, 'leo')) },
    ] });

  add({ id: 'q_liu', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🔑', title: 'The armory key', cond: Q('liu', 50, 3),
    text: 'Officer Liu takes a key from around his neck: "For the station armory. I locked it when I left; there should still be stuff inside."',
    options: [{ label: 'Take the key', desc: 'Next time you scavenge the police station: pistol, ammo, stab vest', run: (s, G) => { s.flags.armoryKey = true; G.log('"Next time you go to the station, go straight to the second floor, third room on the left."', 'good'); G.questDone(M(G, 'liu')); } }] });

  add({ id: 'q_xiaomi', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '🎒', title: 'Xiao Mi\'s mom', cond: Q('xiaomi', 50, 4),
    text: 'Xiao Mi wakes up crying in the night: "I dreamed Mom was waiting for me at the school gate... she promised to pick me up after school."',
    options: [
      { label: 'Go check the Experimental Primary School', desc: 'Uses 1 action', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; const m = M(G, 'xiaomi');
        if (G.trial(30)) {
          if (G.chance(0.5)) { G.recruit({ key: 'mima', name: 'Mi\'s mom', icon: '👩', hp: 80, combat: 1, skill: 'cook', desc: 'Xiao Mi\'s mom' }); G.morale(15); G.points(30, 'Mother and daughter reunited'); G.log('A woman is sitting on the steps at the school gate. Xiao Mi calls out "Mom!" and can\'t say another word.', 'good'); }
          else { s.flags.xiaomiHope = true; G.morale(5); G.log('On the notice board is a missing-person notice: "Sweetheart, Mom has gone to wait for you at the City East Stadium." Xiao Mi folds it carefully and puts it in her schoolbag.', 'event'); }
          G.questDone(m);
        } else { G.hurt('player', G.rint(8, 16), 'zombie'); G.log('The school gate is swarming with zombies. Xiao Mi lies on your back without a sound.', 'bad'); G.questLater(m); } } },
      { label: '"Not now"', run: (s, G) => G.questLater(M(G, 'xiaomi')) },
    ] });

  add({ id: 'q_sun', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🔐', title: 'The supermarket\'s back storeroom', cond: Q('sun', 25, 2),
    text: 'Manager Sun rubs his hands: "I know the door code for Huimin Supermarket\'s back storeroom... but from now on, when we split things up, I get an extra share."',
    options: [
      { label: '"Deal"', desc: 'Double loot the next time you scavenge the big supermarket; he eats 1 extra portion a day', run: (s, G) => { s.flags.superCode = true; s.flags.sunShare = true; const m = M(G, 'sun'); G.loyal(m, 10); G.log('"Smart!" He writes the code on your palm.', 'good'); G.questDone(m); } },
      { label: '"Give us the code or get out"', desc: 'His loyalty -20', run: (s, G) => { s.flags.superCode = true; const m = M(G, 'sun'); G.questDone(m); G.loyal(m, -40); G.log('His face goes red then white, but he tells you in the end.', 'event'); } },
      { label: '"No need"', run: (s, G) => G.questLater(M(G, 'sun')) },
    ] });

  add({ id: 'q_qin', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '💂', title: 'Security rotation', cond: Q('qinjie', 50, 3),
    text: 'Sister Qin checks all the doors and windows: "Give me an afternoon. Patrol rotation, alarm bells, escape routes — I\'ll set it all up."',
    options: [
      { label: 'It\'s all yours', desc: 'Uses 1 action; permanent defense +6, alarm installed', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; s.flags.patrol = true; s.shelter.upgrades.camera = true;
        G.log('A patrol schedule goes up on the back of the door, everyone\'s name written neatly. A string of cans across the doorway becomes a tripwire alarm.', 'good'); G.questDone(M(G, 'qinjie')); } },
      { label: '"Next time"', run: (s, G) => G.questLater(M(G, 'qinjie')) },
    ] });

  add({ id: 'q_huangmao', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '🐯', title: 'Blondie\'s choice', cond: Q('huangmao', 60, 4),
    text: (s, G) => { const m = G.mem('huangmao'); return m && m.nature === 'thief'
      ? 'Blondie puts a cloth bundle in front of you: everything that\'s gone missing from the storeroom these past days.\n\n"...I used to be in the Black Tiger Gang, and I stole stuff. I don\'t want to be like that anymore. Their hideout is the old cold-storage plant in the south. I\'ll take you there to wipe them out."'
      : 'Blondie hangs his head: "I used to run with the Black Tiger Gang. Their hideout is the old cold-storage plant in the south... I know how to get in."'; },
    options: [{ label: '"I believe you"', desc: 'Marks the gang hideout on the radar', run: (s, G) => {
      const m = G.mem('huangmao'); s.flags.gangKnown = true;
      if (m && m.nature === 'thief') { G.addFood(Math.max(3, s.stolenFood || 0)); s.stolenFood = 0; G.setNature(m, 'good'); G.log('He shows you the burned-off tiger tattoo: "I\'m yours from now on."', 'good'); }
      G.log('A new marker on the radar: 🏴 Black Tiger Gang hideout.', 'sys'); G.questDone(m); } }] });

  add({ id: 'q_coward', phase: 'survival', days: [5, 29], weight: 4, repeat: true, icon: '🐭', title: 'The coward\'s courage',
    cond: s => s.team.some(m => m.nature === 'coward' && m.knownAs === 'coward' && m.loyal >= 65),
    text: s => { const m = s.team.find(x => x.nature === 'coward' && x.knownAs === 'coward' && x.loyal >= 65); s.flags.braveUid = m.uid; return `${m.name} stands at the door gripping a weapon, legs still trembling:\n\n"Tonight... let me take the first half of the watch. I-I don't want to hide in the wardrobe anymore."`; },
    options: [
      { label: 'Pat them on the shoulder', desc: 'No longer a coward, combat +1', run: (s, G) => { const m = G.memUid(s.flags.braveUid); if (m) { G.setNature(m, 'good'); m.combat++; G.loyal(m, 10); m.quest = m.quest || 'done'; } G.morale(5); G.log('That night, they stand at the door and never take a step back.', 'good'); } },
      { label: '"You should get some rest"', run: (s, G) => { const m = G.memUid(s.flags.braveUid); G.loyal(m, -5); G.log('They look relieved — and a little disappointed.'); } },
    ] });

  // ======================= 内鬼、小偷、圣母、极品亲戚 =======================

  add({ id: 'thief_hunt', phase: 'survival', days: [3, 30], weight: 6, repeat: true, icon: '🕵️', title: 'Who\'s been in the storeroom?',
    cond: (s, G) => (s.thefts || 0) >= 2 && !!G.memUid(s.thiefUid) && G.memUid(s.thiefUid).knownAs !== G.memUid(s.thiefUid).nature,
    text: s => `This is the ${s.thefts} time now. Things in the storeroom keep disappearing, and everyone looks at each other differently.\n\n"Someone's definitely got sticky fingers." Nobody remembers who said it first.`,
    options: [
      { label: 'Stake it out at night', desc: 'Stamina -20, good chance of catching them in the act', run: async (s, G) => {
        G.stam(-20); const m = G.memUid(s.thiefUid);
        if (m && G.chance(0.75)) { G.log(`At 3 a.m., the storeroom door creaks. Your flashlight finds ${m.name}, holding two packs of biscuits.`, 'event'); G.reveal(m); await G.caughtThief(m); }
        else G.log('You sit in the dark all night. Nothing happens.', 'dim'); } },
      { label: 'Call everyone together to confront them', desc: 'A guilty conscience might give someone away — or you might accuse an innocent person', run: async (s, G) => {
        const m = G.memUid(s.thiefUid);
        if (m && (m.loyal < 45 || G.chance(0.5))) { G.log(`${m.name}'s face goes whiter and whiter until they hang their head.`, 'event'); G.reveal(m); await G.caughtThief(m); }
        else { const inn = G.pick(s.team.filter(x => x !== m)) || m; G.loyal(inn, -15); G.morale(-8); G.log(`Everyone's eyes land on ${inn.name}. They're too hurt to speak. The real thief is still hiding among you.`, 'bad'); } } },
      { label: 'Put a lock on the storeroom', desc: 'Less gets stolen from now on', run: (s, G) => { s.flags.lockedStore = true; G.log('You hang the storeroom key around your own neck.', 'dim'); } },
    ] });

  add({ id: 'spy_clue', phase: 'survival', days: [2, 30], weight: 4, repeat: true, icon: '🔦', title: 'The flashlight at the window',
    cond: (s, G) => { const m = G.spy(); return !!m && m.knownAs !== 'spy' && !s.flags.ambush; },
    text: (s, G) => { const m = G.spy(); s.flags.clueUid = m.uid; return `You get up for water in the middle of the night and see ${m.name} standing by the window, flashlight blinking on and off.\n\nOn the roof across the street, a light blinks back.`; },
    options: [
      { label: 'Confront them right there', desc: 'Might expose them', run: (s, G) => {
        const m = G.memUid(s.flags.clueUid); if (!m) return;
        if (G.chance(0.65)) { G.log(`${m.name}'s hand jerks and the flashlight falls. "I... I had no choice, they took my wife..."`, 'event'); G.reveal(m); }
        else { G.loyal(m, -5); s.spyClues = (s.spyClues || 0) + 1; G.log(`"I was checking for zombies outside." ${m.name} smiles naturally. You can't say what's wrong.`, 'dim'); } } },
      { label: 'Pretend you didn\'t see and keep watching', desc: 'Watch a few more times; you might spot something', run: (s, G) => {
        s.spyClues = (s.spyClues || 0) + 1; const m = G.memUid(s.flags.clueUid);
        if (m && s.spyClues >= 2) { G.log(`This is the ${s.spyClues} time you've caught them. Now you're sure: ${m.name} is signaling someone outside.`, 'event'); G.reveal(m); }
        else G.log('You slip back to bed and lie awake all night.', 'dim'); } },
      { label: 'I\'m probably overthinking it', run: (s, G) => G.log('You finish your water and go back to sleep.') },
    ] });

  add({ id: 'uncle_power', phase: 'survival', days: [4, 26], weight: 6, icon: '🧔', title: 'Second Uncle wants to control the food',
    cond: (s, G) => { const m = G.mem('uncle'); return !!m && G.joinedDays(m) >= 2; },
    text: 'Second Uncle clears his throat and announces in front of everyone:\n\n"I\'m the elder here. From now on, I\'ll hand out the food and water. You young people are wasteful, you don\'t know how to manage."\n\nThe room falls silent.',
    options: [
      { label: '"The food is yours to manage"', desc: 'His loyalty +15...', run: (s, G) => { const m = G.mem('uncle'); s.flags.uncleKeeper = s.sDay; G.loyal(m, 15); G.morale(-4); G.log('Second Uncle takes the storeroom key and immediately stands taller.', 'dim'); } },
      { label: '"I\'m in charge of this household"', desc: 'His loyalty -12, points +10', run: (s, G) => { const m = G.mem('uncle'); G.loyal(m, -12); G.morale(3); G.points(10, 'Payback · Second Uncle'); G.log('Second Uncle turns purple and storms off to his room, slamming the door.', 'event'); } },
      { label: '"We\'ll take turns handing it out, with open accounts"', desc: 'His loyalty -4, morale +4', run: (s, G) => { G.loyal(G.mem('uncle'), -4); G.morale(4); G.log('You put a ledger up on the wall. Who took what is plain for all to see.', 'good'); } },
    ] });

  add({ id: 'uncle_caught', phase: 'survival', days: [6, 30], weight: 8, icon: '🍱', title: 'Under Second Uncle\'s bed',
    cond: (s, G) => !!G.mem('uncle') && s.flags.uncleKeeper && s.sDay >= s.flags.uncleKeeper + 3,
    text: s => `Your cousin pulls you aside: "Bro... my dad's got a ton of food hidden under his bed."\n\nYou lift the sheet — biscuits, cans, bottled water, neatly lined up. About ${Math.max(4, s.uncleStash || 0)} ${(Math.max(4, s.uncleStash || 0)) == 1 ? 'portion' : 'portions'}.`,
    options: [
      { label: 'Take it all back, and the key too', desc: 'His loyalty -15', run: (s, G) => { G.addFood(Math.max(4, s.uncleStash || 0)); s.uncleStash = 0; s.flags.uncleKeeper = 0; const m = G.mem('uncle'); G.loyal(m, -15); G.reveal(m); G.log('Second Uncle mutters "I was saving it for everyone"; nobody listens.', 'event'); } },
      { label: 'Let him save face, talk in private', desc: 'Take back half, his loyalty +5', run: (s, G) => { G.addFood(Math.ceil(Math.max(4, s.uncleStash || 0) / 2)); s.uncleStash = 0; s.flags.uncleKeeper = 0; const m = G.mem('uncle'); G.loyal(m, 5); G.reveal(m); G.log('Second Uncle is silent for a long time: "...Nephew, your uncle\'s getting old. I\'m scared of going hungry."', 'event'); } },
    ] });

  add({ id: 'uncle_redeem', phase: 'survival', days: [6, 29], weight: 6, icon: '🗝️', title: 'Second Uncle\'s tin trunk',
    cond: (s, G) => { const m = G.mem('uncle'); return !!m && m.loyal >= 70 && G.joinedDays(m) >= 4 && m.nature !== 'spy' && !m.quest; },
    text: 'Second Uncle wakes you in the middle of the night and pulls a rusty key out of his coat:\n\n"There\'s a tin trunk in the back room of my shop... it\'s everything I saved in my whole life. I was a bastard before. Take it."',
    options: [
      { label: 'Take the key and go to the shop', desc: 'Uses 1 action', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; const m = G.mem('uncle'); G.add('gold', 1); G.add('can', 3); G.add('cigarette', 2); G.setNature(m, 'good');
        G.log('Inside the trunk: cans, cigarettes, a gold bar, and a photo of you as a kid with Second Uncle.', 'good'); G.questDone(m); } },
      { label: '"No need, Uncle. Having you here is enough"', desc: 'His loyalty +10', run: (s, G) => { const m = G.mem('uncle'); G.loyal(m, 10); G.setNature(m, 'good'); m.quest = 'done'; G.log('Second Uncle turns away, his shoulders shaking for a long time.', 'good'); } },
    ] });

  add({ id: 'saint_stranger', phase: 'survival', days: [3, 29], weight: 4, repeat: true, icon: '😇', title: 'The man they brought in',
    cond: (s, G) => { const m = s.team.find(x => x.nature === 'saint'); return !!m && G.joinedDays(m) >= 2 && s.team.length < 11 && !s.flags.laozhaoIn; },
    text: (s, G) => { const m = s.team.find(x => x.nature === 'saint'); s.flags.saintUid = m.uid; return `${m.name} helps a trembling middle-aged man through the door:\n\n"He's been lying downstairs all day... we can't just let him die!"\n\nThere's a dark stain on the man's sleeve.`; },
    options: [
      { label: 'Check his wound first', desc: 'Safety first', run: (s, G) => {
        const m = G.memUid(s.flags.saintUid); G.reveal(m);
        const r = Math.random();
        if (r < 0.35) { G.loyal(m, -5); G.morale(-5); G.log('You roll up his sleeve — it\'s a bite. The man begs, crying, and finally walks out the door himself.', 'bad'); }
        else { s.flags.laozhaoIn = true; G.recruit({ key: 'laozhao', name: 'Old Zhao', icon: '🧓', hp: 80, combat: 2, nature: r < 0.6 ? 'thief' : 'good' }); G.log('Just a scrape. He thanks you over and over and stays.', 'good'); } } },
      { label: 'Just let him stay', desc: 'The saint will be very happy', run: (s, G) => {
        const m = G.memUid(s.flags.saintUid); G.reveal(m); G.loyal(m, 8);
        if (G.chance(0.35)) { G.hurt('all', G.rint(8, 14), 'zombie'); const p = G.pick(G.people()); if (p.isPlayer) s.pInfected = 1; else p.ref.infected = 1; G.morale(-10); G.log(`In the night, the man turned. He lunged at ${p.name}...`, 'bad'); }
        else s.flags.laozhaoIn = true; G.recruit({ key: 'laozhao', name: 'Old Zhao', icon: '🧓', hp: 80, combat: 2, nature: G.chance(0.3) ? 'thief' : 'good' }); } },
      { label: 'Ask him to leave', desc: 'The saint\'s loyalty -12', run: (s, G) => { const m = G.memUid(s.flags.saintUid); G.reveal(m); G.loyal(m, -12); G.morale(-3); G.log(`${m ? m.name : 'TA'} stares at you with red eyes for a long time and says nothing.`, 'bad'); } },
    ] });

  // ======================= 小说里常见的桥段 =======================

  add({ id: 'past_life', phase: 'night', days: [2, 4], weight: 3, icon: '🌀', title: 'Another timeline',
    text: 'You have a very long dream.\n\nIn the dream, the end of the world was half a year ago. You\'re skin and bones, huddled in a leaking basement. A group with machetes stands at the door; their grinning leader points at you: "That\'s him. Hoarded a whole room of food."\n\nBowing and scraping next to him is Second Uncle.\n\nWhen you wake, a line flashes across the System panel:\n[The Host has read a fragment of "another timeline".]',
    options: [
      { label: 'Remember that face', desc: 'Points +10; after the end you\'ll see through Second Uncle at a glance', run: (s, G) => { s.flags.pastLife = true; G.points(10, 'Memories of a past life'); G.log('The Black Tiger Gang. You write those words in your phone\'s notes.', 'event'); } },
      { label: 'It was just a dream', run: (s, G) => G.log('You roll over and go back to sleep.') },
    ] });

  add({ id: 'filmed', phase: 'prep', days: [3, 5], weight: 2, icon: '📱', title: '"The Hoarding Maniac"',
    cond: s => s.stats.hoard >= 30 && (s.shelter.id === 'apartment' || s.shelter.id === 'tower'),
    text: 'A video suddenly pops up in the residents\' group: you and boxes and boxes of noodles, you sweating as you carry them upstairs.\n\nThe title: "6th-floor hoarding maniac, possibly mentally ill".\n\nThere are already over two hundred comments.',
    options: [
      { label: 'Post a statement: it\'s just for a homestay', desc: 'Takes 1 hour', req: (s, G) => (G.slotsLeft() < 1 ? 'Not enough time' : null), run: (s, G) => { G.useSlots(1); G.log('"Ohhh —" The group fills with sarcasm. At least nobody asks again.'); } },
      { label: 'Don\'t explain', desc: 'People will come knocking after the end', run: (s, G) => { s.flags.filmed = true; G.points(5, 'Unbothered'); } },
      { label: 'Leave one line in the group: "In five days, you\'ll come begging me"', desc: 'Points +15', run: (s, G) => { s.flags.filmed = true; s.flags.vowNeighbors = true; G.points(15, 'Bold words'); G.log('The group explodes. You turn off your phone and keep carrying boxes.', 'event'); } },
    ] });

  add({ id: 'owners_group', phase: 'survival', days: [3, 14], weight: 4, icon: '🗣️', title: 'The neighbors\' "moral blackmail"',
    cond: (s, G) => (s.flags.filmed || G.foodTotal() > 60) && ['apartment', 'tower', 'villa'].indexOf(s.shelter.id) >= 0,
    text: s => `Seven or eight people crowd outside the door, led by Auntie Wang from downstairs and Mr. Liu from the 12th floor:\n\n"We're all neighbors. You hoarded so much, what's wrong with sharing a little? You can't be so selfish!"\n\n"That's right! If you don't share, we'll block your door every day!" ${s.flags.vowNeighbors ? '\n\nSomeone mutters: "What he said in the group... was true."' : ''}`,
    options: [
      { label: 'Share 10 food', desc: 'The saint will be gratified; but word will get around', req: (s, G) => (G.foodTotal() < 10 ? 'Not enough food' : null), run: (s, G) => {
        G.useFood(10); G.morale(-3); s.flags.exposed = true; s.team.forEach(m => { if (m.nature === 'saint') G.loyal(m, 10); });
        G.log('The crowd breaks up. The next day, two more groups show up at the door.', 'bad'); } },
      { label: 'Show your weapons: "Go on, try it"', desc: (s, G) => `Our strength ${G.teamPower()}`, run: (s, G) => {
        if (G.teamPower() >= 28 + s.sDay) { G.points(s.flags.vowNeighbors ? 45 : 30, 'Payback · moral blackmail'); G.morale(5); G.log('Mr. Liu\'s knees give first. The crowd scatters.', 'good'); }
        else { s.flags.exposed = true; G.morale(-3); G.log('They back off, but on the way out, someone makes a careful note of your door number.', 'bad'); } } },
      { label: 'Play poor: "I\'m almost out of food too"', desc: s => (s.perks.space ? 'Your supplies are already tucked away in your pocket space' : 'Might be seen through'), run: (s, G) => {
        if (s.perks.space || G.chance(0.5)) { G.points(15, 'Award-winning performance'); G.log('You open the door and let them see the empty room. Auntie Wang leaves grumbling.', 'good'); }
        else { s.flags.exposed = true; G.log('Someone glimpses your storeroom through the crack in the door...', 'bad'); } } },
    ] });

  add({ id: 'robbers_tailed', phase: 'survival', days: [5, 30], weight: 7, repeat: true, icon: '🏴', title: 'The Black Tiger Gang comes calling',
    cond: s => s.flags.exposed && !s.flags.gangDone,
    text: s => `${s.shelter.upgrades.camera ? 'The alarm goes off. On the camera feed,' : ''} A dozen people pack the doorway. Their leader is a bald man with a tiger tattooed on his neck:\n\n"I hear you've got the fattest storeroom in the city? My boys haven't eaten in days."`,
    options: [
      { label: 'Hand over 30% of your supplies', desc: 'Paid to avoid trouble', run: (s, G) => { s.flags.exposed = false; G.loseSupplies(0.3, 'Taken by the Black Tiger Gang'); G.morale(-10); } },
      { label: 'Fight to the death', desc: (s, G) => `Our strength about ${G.teamPower()}, theirs about ${45 + s.sDay * 2}`, run: (s, G) => {
        s.flags.exposed = false; const enemy = 45 + s.sDay * 2; const me = G.teamPower() * (0.7 + Math.random() * 0.6);
        if (me >= enemy) { G.points(50, 'Bloody battle with the Black Tiger Gang'); G.morale(12); G.add('cigarette', 2); G.add('ammo', 1); s.stats.kills += 5; s.flags.gangKnown = true; G.log('You send the gang running! As they flee, they give away the direction of their hideout.', 'good'); G.log('A new marker on the radar: 🏴 Black Tiger Gang hideout.', 'sys'); }
        else { G.hurt('all', G.rint(15, 28), 'fight'); G.loseSupplies(0.25, 'Taken'); G.morale(-15); G.log('Outnumbered. They swagger off and leave the place a wreck.', 'bad'); } } },
      { label: 'Buy safety with 1 gold bar', req: s => (!has(s, 'gold') ? 'No gold bar' : null), run: (s, G) => { s.flags.exposed = false; G.take('gold', 1); G.log('The bald man bites the gold bar and grins: "Smart. This street\'s under my protection from now on."', 'dim'); } },
    ] });

  add({ id: 'tailed', phase: 'survival', days: [4, 27], weight: 3, repeat: true, icon: '👣', title: 'Followed',
    cond: s => s.lastScavDay === s.sDay - 1 && !s.flags.gangDone,
    text: 'On the way back from scavenging yesterday, you kept feeling someone behind you.\n\nThis morning you find a mark painted in red on the wall downstairs — right facing your windows.',
    options: [
      { label: 'Set an ambush and see who it is', desc: 'Risky', run: (s, G) => {
        if (G.trial(34)) { s.stats.kills += 2; G.add('cigarette', 1); s.flags.gangKnown = true; G.points(20, 'Turned the tables'); G.log('Two Black Tiger Gang scouts. You take their stuff and get the location of their hideout out of them.', 'good'); G.log('A new marker on the radar: 🏴 Black Tiger Gang hideout.', 'sys'); }
        else { G.hurt('player', G.rint(10, 18), 'fight'); s.flags.exposed = true; G.log('They got away. The mark is still on the wall.', 'bad'); } } },
      { label: 'Scrub off the mark and take a different route from now on', desc: 'Stamina -15', run: (s, G) => { G.stam(-15); G.log('You sand off the red paint. Hopefully that helps.', 'dim'); } },
      { label: 'Leave it', desc: 'They\'ll show up sooner or later', run: (s, G) => { s.flags.exposed = true; } },
    ] });

  add({ id: 'cannibal_camp', phase: 'survival', days: [12, 26], weight: 2, icon: '🏮', title: 'The "Warm Home"',
    text: 'A van with a big loudspeaker drives slowly down the street:\n\n"...This is the Warm Home! We have hot food, medicine and generators! All survivors welcome! The cold storage in the south, open 24 hours!"\n\nCheerful music plays from the loudspeaker. There\'s a smiley face painted on the van.',
    options: [
      { label: 'Take a few people to check it out (full day)', desc: 'Needs 2 action points', req: s => (s.ap < 2 ? 'Needs 2 action points' : null), run: (s, G) => {
        s.ap = 0;
        G.log('The people at the "Warm Home" are very welcoming and bring you steaming bowls of meat soup. You say you need the toilet and push open the cold storage door —', 'event');
        G.log('What\'s hanging on the hooks isn\'t pork.', 'big');
        if (G.trial(46)) {
          G.recruit({ key: 'alan', name: 'A-Lan', icon: '👩', hp: 70, combat: 1 }); G.recruit({ key: 'laoqian', name: 'Old Qian', icon: '👴', hp: 60, combat: 0 });
          G.add('can', 3); G.points(40, 'Destroyed the cannibal camp'); G.morale(-6);
          G.log('You smash open the innermost cage and fight your way out with two people barely alive.', 'good');
        } else { G.hurt('player', G.rint(20, 32), 'fight'); G.morale(-12); G.log('You barely escape with your lives. You\'ll never forget the taste of that soup.', 'bad'); } } },
      { label: '"There\'s no such thing as a free lunch"', desc: 'Points +10', run: (s, G) => { G.points(10, 'Clear-eyed'); G.log('A few days later, the van never shows up again. But the cheerful music keeps echoing in your head.', 'dim'); } },
    ] });

  add({ id: 'core_trader', phase: 'survival', days: [6, 29], weight: 3, repeat: true, icon: '💎', title: 'The core dealer',
    cond: (s, G) => (s.cores || 0) >= 1 || G.foodTotal() > 16 || has(s, 'gold'),
    text: 'A skinny man in a gas mask knocks at the door and opens his trench coat — it\'s lined with little stones glowing a faint blue.\n\n"Cores, want some? Dug out of zombie brains. Absorb them and you can awaken abilities... and of course, if you have some, I\'m buying."',
    options: [
      { label: '8 food for 1 core', req: (s, G) => (G.foodTotal() < 8 ? 'Not enough food' : null), run: (s, G) => { G.useFood(8); G.gainCores(1, 'The core dealer'); } },
      { label: '1 gold bar for 3 cores', req: s => (!has(s, 'gold') ? 'No gold bar' : null), run: (s, G) => { G.take('gold', 1); G.gainCores(3, 'The core dealer'); G.log('"Gold? Good stuff." He tucks the bar into his coat.', 'dim'); } },
      { label: 'Sell 1 core for 1 box of ammo', req: (s, G) => ((s.cores || 0) < 1 ? 'No cores' : G.free() < 1 ? 'Warehouse full' : null), run: (s, G) => { s.cores--; G.add('ammo', 1); G.log('Trade done.', 'dim'); } },
      { label: 'Not interested', run: (s, G) => G.log('He shrugs and disappears around the corner.') },
    ] });

  add({ id: 'evolved', phase: 'survival', days: [14, 20], weight: 4, icon: '🧬', title: 'They\'re evolving',
    text: 'From the window you see one zombie step around a spike board on the ground; another stands by a car door, trying to turn the handle.\n\nThey\'re... learning.',
    options: [{ label: 'Stay on high alert', desc: 'From tonight, zombie strength permanently +8%', run: (s, G) => { s.evolve = (s.evolve || 1) * 1.08; G.points(10, 'Noticed the evolution'); G.log('You tell everyone. Nobody can sleep.', 'bad'); } }] });

  add({ id: 'ability_user', phase: 'survival', days: [12, 28], weight: 2, icon: '🔥', title: 'The Awakened',
    text: 'A young man walks out from around the corner with a ball of fire burning in his palm — and the horde goes around him.\n\n"I\'ve awakened a fire ability." He sizes up your base. "Give me 5 portions of food a day, and for five days I\'ll keep this street safe."',
    options: [
      { label: 'Deal', desc: '5 days of night defense +20, pay 5 food each night', run: (s, G) => { s.flags.protector = s.sDay + 4; G.log('He sits down on the steps by the door like a guardian statue.', 'good'); } },
      { label: '"How do I awaken?"', desc: 'Points +10', run: (s, G) => { G.points(10, 'The secret of awakening'); G.log('"You eat cores," he laughs. "Only brutes and mutants have them in their brains. Three at least, not one less."', 'event'); } },
      { label: '"No need"', run: (s, G) => { if (G.chance(0.3)) { s.shelter.wear += 6; G.log('He sneers and casually burns a hole in your door.', 'bad'); } else G.log('He shrugs and leaves.'); } },
    ] });

  add({ id: 'space_exposed', phase: 'survival', days: [4, 26], weight: 2, icon: '🌀', title: 'Seen',
    cond: s => s.perks.space && s.team.length >= 1,
    text: (s, G) => { const m = G.pickMember(); s.flags.seeUid = m.uid; return `${m.name} rubs their eyes:\n\n"...I just saw you pull a box of noodles out of thin air."\n\nEveryone is looking at you.`; },
    options: [
      { label: 'Confess: I have a System', desc: 'Most people will trust you more; but the mole will know too', run: (s, G) => {
        s.team.forEach(m => { if (m.nature === 'spy') m.spyDay = Math.max(s.sDay + 1, (m.spyDay || s.sDay + 3) - 2); else G.loyal(m, 8); });
        G.points(5, 'Honesty'); G.log('You talk for a long time. The System, the countdown, that morning five days before. When you finish, there\'s a long silence, then someone says: "That explains it."', 'event'); } },
      { label: '"You saw wrong"', run: (s, G) => { G.loyal(G.memUid(s.flags.seeUid), -5); G.log('They rub their eyes, not quite convinced.', 'dim'); } },
    ] });

  add({ id: 'ex_return', phase: 'survival', days: [6, 22], weight: 2, icon: '💔', title: 'Your ex',
    cond: s => !!s.seen.ex_call && s.team.length < 10,
    text: 'Your ex is standing outside, next to the person who picked them up in a BMW back then. Both are so starved they\'re barely recognizable.\n\n"...I know I\'ve got no right to come to you. But we really have nowhere else to go."',
    options: [
      { label: 'Take them in', desc: '+2 people', run: (s, G) => { G.recruit({ key: 'exlover', name: 'Your ex', icon: '🧑', hp: 75, combat: 1 }); G.recruit({ key: 'exnew', name: 'BMW Guy', icon: '🕴️', hp: 85, combat: 2 }); G.points(20, 'Big picture'); } },
      { label: 'Give them a meal and send them on their way', desc: 'Uses 2 food', run: (s, G) => { G.useFood(2); G.points(15, 'Gracious'); G.log('They look back once as they leave. You don\'t.'); } },
      { label: '"I hope you\'re happy together." Close the door', desc: 'Points +35', run: (s, G) => { G.points(35, 'Payback · your ex'); G.morale(3); G.log('It stays quiet outside the door for a long time.', 'event'); } },
    ] });

  add({ id: 'safe_zone', phase: 'survival', days: [13, 22], weight: 3, icon: '🏟️', title: 'The safe zone',
    cond: (s, G) => (has(s, 'radio') || s.flags.rescueKnown) && s.team.some(m => m.combat === 0),
    text: 'A new notice on the radio:\n\n"The City East Safe Zone is now accepting the elderly and children. Registration at the stadium gate at 10 a.m. daily... adults must hold out on their own..."',
    options: [
      { label: 'Send the kids there', desc: 'Those who can\'t fight go to the safe zone: fewer mouths, points +15 each', run: (s, G) => {
        const kids = s.team.filter(m => m.combat === 0); s.team = s.team.filter(m => m.combat > 0);
        G.points(Math.min(60, kids.length * 15), 'Escort'); G.morale(-5); s.flags.kidsSafe = kids.length;
        G.log(`You take ${kids.map(m => m.name).join(', ')} to the stadium gate. The kids keep looking back as they go.`, 'event'); } },
      { label: '"We stay together"', desc: 'Morale +4', run: (s, G) => { G.morale(4); G.log('"We\'re not going anywhere."', 'good'); } },
    ] });

  add({ id: 'mutant_vine', phase: 'survival', days: [10, 28], weight: 2, icon: '🌿', title: 'Mutant vines',
    cond: s => s.farm >= 1,
    text: 'Overnight, a dark red vine has sprouted in the vegetable plot and strangled half the seedlings. Its flower buds look like little mouths that spray slime when touched.',
    options: [
      { label: 'Burn it', desc: 'Uses 1 charcoal', req: s => (!has(s, 'firewood') ? 'No charcoal' : null), run: (s, G) => { G.take('firewood', 1); G.log('The fire burns for half an hour; the vines let out thin shrieks.', 'good'); } },
      { label: 'Cut it with a knife', desc: 'Stamina -25, you might get cut', run: (s, G) => { G.stam(-25); if (G.chance(0.3)) { G.hurt('player', 8, 'zombie'); G.log('Slime splashes on your hands, burning hot.', 'bad'); } else G.log('It takes all afternoon, but it\'s finally cleared.', 'good'); } },
      { label: 'Leave it', desc: 'Vegetable plot -1 level', run: (s, G) => { s.farm = Math.max(0, s.farm - 1); G.log('The next day, the vines cover half the yard.', 'bad'); } },
    ] });

  add({ id: 'rat_king', phase: 'survival', days: [12, 28], weight: 2, icon: '🐀', title: 'Mutant rats',
    cond: (s, G) => G.foodTotal() > 20,
    text: 'Squeaking in the storeroom. This time the rats are the size of cats with red eyes, and they\'ve chewed through a whole case of cans.',
    options: [
      { label: 'Hunt them down', desc: 'Uses 1 action', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; if (G.trial(24)) G.log('You block every hole and kill more than twenty with shovels.', 'good');
        else { G.hurt('player', G.rint(6, 12), 'zombie'); if (G.chance(0.15)) { s.pInfected = 1; G.log('🩸 You got bitten...', 'bad'); } else G.log('There are too many; you only drive some of them off.', 'bad'); G.useFood(3); } } },
      { label: 'Let them be', desc: s => (s.perks.freeze ? 'They can\'t touch what\'s in your pocket space' : 'Lose some food'), run: (s, G) => {
        if (s.perks.freeze) G.log('The rats make a round of the storeroom and find nothing — all the food is in the time-stopped space.', 'good');
        else if (s.flags.cat) G.log('Tuntun becomes a legend, bringing back three rat kings.', 'good');
        else { const n = G.rint(5, 9); G.useFood(n); G.log(`Ruined ${n} ${(n) == 1 ? 'portion' : 'portions'} of food.`, 'bad'); } } },
    ] });

  add({ id: 'station_arrival', phase: 'survival', days: [5, 29], weight: 3, repeat: true, icon: '📻', title: 'Someone who followed the broadcast',
    cond: s => s.flags.station && s.team.length < 10,
    text: 'Three long knocks and two short at the door — the signal Zhang Wei announced on the broadcast.\n\nA travel-worn stranger stands at the door: "I... I heard your broadcast."',
    options: [
      { label: 'Open the door', desc: 'Good or bad, you won\'t know until you open the door', run: (s, G) => G.meetSurvivor({ direct: true }) },
      { label: 'Not this time', run: (s, G) => G.log('The knocking goes on for a long time, then stops.') },
    ] });

  // ======================= 天灾事件 =======================

  add({ id: 'acid_cry', phase: 'survival', days: [2, 30], weight: 6, icon: '☣️', title: 'A cry for help in the acid rain',
    cond: (s, G) => G.disaster() === 'acid' && s.team.length < 11,
    text: 'In the acid rain, someone is wailing downstairs — a young man dressed like a delivery rider is huddled under a bus shelter, skin covered in red burns.',
    options: [
      { label: 'Put on a raincoat and save him', desc: 'Needs a raincoat', req: s => (!has(s, 'raincoat') ? 'No raincoat' : null), run: (s, G) => { G.recruit({ key: 'xiaokai', name: 'Xiao Kai', icon: '🛵', hp: 70, combat: 2, desc: 'Delivery rider' }); G.points(20, 'Rescue in the rain'); } },
      { label: 'Drop a raincoat from the window', desc: 'Uses 1 raincoat', req: s => (!has(s, 'raincoat') ? 'No raincoat' : null), run: (s, G) => { G.take('raincoat', 1); G.points(15, 'Help in a time of need'); G.log('He puts on the raincoat, waves to you, and limps off into the distance.'); } },
      { label: 'The rain is too heavy', desc: 'Morale -4', run: (s, G) => { G.morale(-4); G.log('The wailing slowly fades.', 'bad'); } },
    ] });

  add({ id: 'cold_frozen', phase: 'survival', days: [2, 30], weight: 6, icon: '🧊', title: 'The frozen horde',
    cond: (s, G) => G.disaster() === 'cold',
    text: 'At -20°C, the zombies in the street have frozen in place, like crooked ice sculptures.',
    options: [
      { label: 'Clear them out and dig for cores', desc: 'Uses 1 action, you might slip and get hurt', req: s => (s.ap < 1 ? 'No action points' : null), run: (s, G) => {
        s.ap--; const k = G.rint(6, 12); s.stats.kills += k; G.gainCores(G.rint(1, 2), 'A frozen brute');
        if (G.chance(0.2)) { G.hurt('player', G.rint(6, 10), 'fight'); G.log(`Smashed ${k} ice sculptures. On the way back you slipped and fell on the ice.`, 'bad'); }
        else G.log(`You smashed ${k} ice sculptures.`, 'good'); } },
      { label: 'Don\'t risk it', run: (s, G) => G.log('You huddle inside by the fire.') },
    ] });

  add({ id: 'cold_neighbor', phase: 'survival', days: [2, 30], weight: 5, icon: '🥶', title: 'The frozen neighbors',
    cond: (s, G) => G.disaster() === 'cold' && ['apartment', 'tower'].indexOf(s.shelter.id) >= 0,
    text: 'There\'s been no sound from next door for days. You pry open the door — a family of three, holding each other, frozen.\n\nHalf a bag of rice is still on the table.',
    options: [
      { label: 'Take the supplies and cover them with a blanket', desc: '+6~10 food, morale -6', run: (s, G) => { G.addFood(G.rint(6, 10)); G.morale(-6); G.log('You cover them with a blanket and quietly close the door.', 'dim'); } },
      { label: 'Close the door and take nothing', desc: 'Points +10', run: (s, G) => { G.points(10, 'Respect'); G.morale(-3); } },
    ] });

  add({ id: 'heat_plague', phase: 'survival', days: [2, 30], weight: 6, icon: '🪰', title: 'Stench and sickness',
    cond: (s, G) => G.disaster() === 'heat' && s.team.length >= 1,
    text: (s, G) => { const m = G.pickMember(); s.flags.sickUid = m.uid; return `The heat makes the bodies in the street rot fast; flies swarm thick against the windows.\n\n${m.name} starts vomiting and has diarrhea.`; },
    options: [
      { label: 'Use common medicine', req: s => (!has(s, 'coldmed') ? 'No common medicine' : null), run: (s, G) => { G.take('coldmed', 1); G.log('After the medicine, they\'re much better the next day.', 'good'); } },
      { label: 'Burn the bodies nearby', desc: 'Uses 1 action + 1 charcoal', req: s => (s.ap < 1 ? 'No action points' : !has(s, 'firewood') ? 'No charcoal' : null), run: (s, G) => { s.ap--; G.take('firewood', 1); G.morale(3); G.log('Black smoke all day. Nobody gets sick after that.', 'good'); } },
      { label: 'Tough it out', desc: 'Their health -20', run: (s, G) => { G.hurtMember(s.flags.sickUid, 20, 'sick'); G.morale(-3); } },
    ] });
})(typeof window !== 'undefined' ? window : globalThis);
