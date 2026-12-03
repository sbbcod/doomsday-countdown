/* 谈心：和队员坐下来聊一小段。你开个头，TA 说心里话，你挑一句回应，TA 再回你一句。
 * 说什么看这个人是谁、跟你多亲、压力大不大、最近出了什么事（受伤、死了人、昨晚没守住、今晚要打仗、断粮）。
 * 回应不花行动点；说到 TA 心坎上，TA 的压力会再降一点。
 * 场景里的 TA 会换成队员的名字。在 social.js 之后加载（memberAct 里调用 talkScene）。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const pickOne = L => L[Math.floor(Math.random() * L.length)];

  // 你的开场白（按话题）
  D.TALK_OPEN = {
    plain: ['What are you up to?', 'Take a break. Sit with me for a bit.', 'How was your day?', 'Sleeping all right?', 'Got a minute? I wanted to talk.'],
    hurt: ['Does the wound still hurt?', 'Let me look at your injury.'],
    loss: ['...Still thinking about it?', 'Nobody\'s been doing well these past few days.'],
    rough: ['Last night\'s fight. Did it shake you up?', 'Thanks for last night.'],
    stress: ['You haven\'t looked well the last couple of days.', 'Something on your mind? It helps to say it out loud.'],
    threat: ['Tonight isn\'t going to be quiet.', 'I wanted to talk to you before it gets dark.'],
    hungry: ['Hungry?', 'I\'m working on the food problem.'],
    low: ['I don\'t think we\'ve ever really talked.', 'Are you settling in here?'],
    high: ['I feel steadier when you\'re around.', 'I\'m glad you\'re here.'],
  };

  // 通用：按最近发生的事
  // 场景：t = TA 说的话；o = [你的回应, TA 的反应, 说到心坎上 1/0]
  D.TALK_CTX = {
    hurt: [
      { t: 'It\'s nothing, just a flesh wound. ...It just hurts too much to sleep at night.', o: [['I\'ll sit with you until you fall asleep.', 'TA stops pretending to be tough, leans against the wall and slowly closes their eyes.', 1], ['Don\'t go out tomorrow. Rest up.', '"Okay." TA nods. "I\'ll listen to you."', 1], ['Grit your teeth. We\'re all in the same boat.', 'TA forces a smile through clenched teeth. "I know."', 0]] },
      { t: 'Am I dragging everyone down?', o: [['Don\'t be silly. You\'re one of us.', 'TA turns away, and only after a long while says, "...Thank you."', 1], ['Then hurry up and get better.', '"I will."', 0]] },
    ],
    loss: [
      { t: 'I keep thinking, if I\'d done just a little more that day, maybe...', o: [['It wasn\'t your fault.', 'TA\'s shoulders tremble, and at last the tears come. You stay with them the whole time.', 1], ['We\'ll live on for the ones who are gone.', 'TA nods hard. "Yeah. We\'ll live for them."', 1], ['Don\'t dwell on it. It won\'t help.', 'TA is silent for a long time. "...I guess so."', 0]] },
      { t: 'I go and wipe the wooden markers in the yard every day.', o: [['I\'ll come with you tomorrow.', 'TA pauses, then says very softly, "Okay."', 1], ['Wipe them clean. They\'d like that.', '"Mm."', 0]] },
    ],
    rough: [
      { t: 'Last night they nearly got through the window. My hands are still shaking.', o: [['I was scared too. But we held.', '"...You get scared too?" TA seems to breathe a little easier.', 1], ['Next time, stay behind me.', 'TA glances at you. "Then you\'d better stand firm."', 1], ['When you\'re done shaking, go sharpen your knife.', '"...Fine."', 0]] },
    ],
    stress: [
      { t: 'I can\'t sleep. Every time I close my eyes I see their faces.', o: [['Then don\'t sleep. I\'ll talk with you till morning.', 'You talk about food you used to love and TV shows you used to watch. Just before dawn, TA falls asleep.', 1], ['Why don\'t you take tomorrow off?', '"...Can I?" TA\'s eyes go red.', 1], ['Just get through it. It\'ll pass.', 'TA manages a weak smile.', 0]] },
      { t: 'Sometimes I think living is more tiring than dying.', o: [['If you\'re tired, lean on me for a while. I\'m here.', 'TA leans on your shoulder and says nothing at all. But you can feel them slowly relaxing.', 1], ['Don\'t say that. We need you.', '"...Need me?" TA looks at you as if hearing it for the first time.', 1], ['Everyone\'s tired.', '"...Mm."', 0]] },
    ],
    threat: [
      { t: 'Tonight... will we make it through?', o: [['We will. When have we ever not?', 'TA takes a deep breath. "Right. When have we ever not."', 1], ['If we don\'t, we\'re taking a few of them with us.', 'TA bursts out laughing. "You\'re unbelievable..."', 1], ['I don\'t know.', 'TA goes even paler.', 0]] },
    ],
    hungry: [
      { t: 'I saved half my biscuit from today. You have it. You need the strength more than I do.', o: [['Half each.', 'You break the biscuit in two. It\'s the best biscuit you\'ve ever eaten.', 1], ['You eat it. That\'s an order.', 'TA can\'t win the argument and eats it in tiny bites.', 1], ['Then I won\'t say no.', 'TA watches you eat it and smiles.', 0]] },
    ],
    low: [
      { t: 'Why did you take me in? What\'s in it for you?', o: [['Nothing. One more person is one more chance for all of us to survive.', 'TA stares at you for a long time. "...You\'re a strange one." But their voice has softened a little.', 1], ['Maybe one day you\'ll save me back.', 'TA is caught off guard and doesn\'t answer, but nods.', 1], ['You can work.', '"At least that\'s honest." TA shrugs.', 0]] },
      { t: 'I never used to trust anyone. I\'m... still learning.', o: [['Take your time. I\'m in no hurry.', '"...Mm." For the first time, TA smiles in front of you.', 1], ['Here, you can give it a try.', 'TA doesn\'t say anything. But that evening, TA helps hand out dinner without being asked.', 1]] },
    ],
    high: [
      { t: 'I\'ve made up my mind. Whatever happens, I\'m sticking with you.', o: [['Then it\'s a deal. Nobody leaves first.', 'TA holds out a little finger. You make a pinky promise like a couple of kids.', 1], ['I\'ll live up to that.', 'TA smiles. "I know."', 1]] },
      { t: 'I always used to feel I was on my own. Not anymore.', o: [['You won\'t be again.', 'TA nods hard, eyes shining.', 1], ['None of us are.', '"Yeah. None of us are."', 1]] },
    ],
  };

  // 通用：平常日子
  D.TALK_ANY = [
    { t: 'The past feels like a past life.', o: [['Tell me about your past life?', 'TA talks about their old job, the breakfast stall downstairs, weekend movies. Partway through, TA starts smiling.', 1], ['Then start over in this one.', '"Start over..." TA repeats quietly.', 1]] },
    { t: 'How many people do you think are still alive out there?', o: [['Plenty, I\'m sure. If we made it, others did too.', '"True." TA looks out the window. "Maybe one day we\'ll run into them."', 1], ['I don\'t know. All the more reason for us to stay alive.', 'TA thinks about it, then nods.', 1], ['Fewer mouths to feed.', 'TA frowns and says nothing.', 0]] },
    { t: 'I dreamed it rained, and the rain was sweet.', o: [['When this is all over, let\'s go stand in some real rain.', '"Deal." TA grins like a kid.', 1], ['You\'re just hungry.', '"...I think I am." You both laugh.', 1]] },
    { t: 'I\'ll take the first half of the night watch. You go get some sleep.', o: [['Let\'s keep watch together. Time goes faster when you talk.', 'That night you talk quietly for a long time. Outside, it\'s very still.', 1], ['All right. Thank you.', '"It\'s nothing."', 0]] },
    { t: 'When this is over, what do you want to do most?', o: [['Eat a steaming-hot hotpot.', '"Count me in!" TA\'s eyes light up.', 1], ['Sleep a whole night without keeping watch.', '"Now that\'s a good one." TA nods with feeling.', 1], ['Never thought about it.', '"Then you should," TA says seriously. "People need something to look forward to."', 0]] },
    { t: 'Thank you for taking me in. I mean it.', o: [['We\'re in this together. No need for thanks.', 'TA presses their lips together and nods, eyes a little red.', 1], ['Then do a bit more work.', '"Leave it to me!" TA thumps their chest.', 0]] },
  ];

  // 看出不对劲的时候（性格露馅）
  D.TALK_TELL = [['"Nothing much. Just chatting."', 'TA seems relieved and quickly changes the subject.', 0], ['"Something on your mind lately?"', 'TA freezes for a second. "N-no, nothing."', 0]];

  // 每个人自己的话。when：只在这种时候说（不写就是平常）
  D.TALKS = {
    mom: [
      { t: 'You\'ve lost weight. Here, have this piece of meat. Mom\'s not hungry.', o: [['Mom, you eat too. Half each.', 'She can\'t win the argument, so she splits the meat in two, and still puts the bigger piece in your bowl.', 1], ['Okay, I\'ll eat it.', 'She watches you eat, her eyes creased with smiles.', 1], ['...Mom, you\'re lying.', '"Silly child." She taps you on the head.', 1]] },
      { t: 'When you were little and had a fever, you couldn\'t sleep at night either. Mom sat up with you for three days.', o: [['Now it\'s my turn to look after you.', 'She pauses, then reaches out and touches your face. "You\'ve grown up."', 1], ['I don\'t even remember that.', '"Of course you don\'t," she laughs. "It\'s enough that Mom remembers."', 0]] },
      { t: 'Your dad won\'t say it, but last night he stood guard by the door for you the whole time.', o: [['I know. I\'ll take him a cup of hot water.', 'She smiles. "Go on. He\'ll pretend he doesn\'t care."', 1], ['He\'s just stubborn.', '"Same as you."', 0]] },
      { when: 'hurt', t: 'Mom\'s fine, it\'s just a scrape. Don\'t fuss over me.', o: [['You\'re my mom. Who else would I fuss over?', 'She turns away and wipes her eyes. "...This child."', 1], ['Then promise me you\'ll stop pushing yourself.', '"All right, all right. I\'ll listen to you."', 1]] },
      { when: 'stress', t: 'Mom just misses home. Misses that photo album, misses your grandma.', o: [['Once we\'re settled, I\'ll go back with you and get the album.', '"You\'d better mean it." She holds out her hand and makes you pinky promise, like when you were small.', 1], ['If Grandma were here, she\'d say how capable you are.', 'She smiles a little, but the tears fall anyway.', 1]] },
      { when: 'threat', t: 'Tell Mom the truth tonight. Are you scared?', o: [['Yes. But with you all here, I\'m not.', 'She pulls you close and pats your back, one pat at a time, the way she did during thunderstorms when you were little.', 1], ['No.', '"Liar." She sighs with a smile.', 0]] },
    ],
    dad: [
      { t: 'I oiled the door hinge again. Not a squeak now.', o: [['Dad, with your skills even the zombies would be impressed.', 'The corner of his mouth twitches. He wants to smile but holds it in. "Cut the sweet talk."', 1], ['Take a break. Don\'t wear yourself out.', '"Wear myself out? The factory was much harder than this."', 0]] },
      { t: '...Back when you said you were quitting your job, I hung up on you. I was wrong about that.', o: [['It\'s all in the past, Dad.', 'He nods and is quiet for a long time, then pats your shoulder. It\'s a heavy pat.', 1], ['So you do know.', 'He glares at you, then he\'s the first to laugh.', 1]] },
      { when: 'hurt', t: 'Just a small cut. Nothing like that time on the lathe.', o: [['Dad, listen to me this time. Two days in bed.', '"...Fine," he mutters as he lies down. "Two days."', 1], ['Then I\'ll change your dressing.', 'He doesn\'t refuse, and holds out his arm.', 1]] },
      { when: 'threat', t: 'I\'ll guard the door tonight. Look after your mom.', o: [['We\'ll guard it together.', 'He gives you a look. "...All right. That\'s my kid."', 1], ['Don\'t push yourself too hard either.', '"I know what I\'m doing."', 0]] },
    ],
    ajie: [
      { t: 'When this is over, let\'s drive the Sichuan-Tibet highway together, buddy.', o: [['Deal. You drive, I\'ll do the music.', '"Your playlist? No way, I\'ll do the music." He laughs so hard he slaps his knee.', 1], ['Let\'s survive first.', '"Obviously." He gives you a thumbs-up.', 0]] },
      { t: 'Remember that fight back in middle school? I still think it was worth it.', o: [['I remember. I\'ve never forgotten that I owe you one.', '"Owe me what?" He punches your arm. "Friends don\'t keep score."', 1], ['You got a formal warning for that.', '"A warning, so what?" He grins.', 1]] },
      { when: 'stress', t: 'That old jeep at my shop... someone\'s probably stripped it for parts by now.', o: [['We\'ll find another one and build it up from scratch.', 'His eyes light up. "Now that\'s what I like to hear!"', 1], ['As long as we\'re alive.', '"...I guess so."', 0]] },
      { when: 'threat', t: 'If we can\'t hold tonight, you go first. I\'ll cover you with the truck.', o: [['We leave together or not at all.', 'He stares, swears under his breath, and his eyes go red. "...Fine. Together."', 1], ['Shut up. We\'ll hold.', '"Ha. That\'s more like you."', 1]] },
    ],
    linxiao: [
      { t: 'Hold out your hand. Let me look at that wound.', o: [['Dr. Lin, I\'m really fine.', '"I\'ll be the judge of that." She checks it carefully before letting go of your hand. "...Mm. You\'re fine."', 1], ['You should get some rest yourself.', 'She pauses. "...It\'s been a long time since anyone said that to me."', 1]] },
      { t: 'I used to think doctors could save everyone.', o: [['You\'ve already saved a lot of people. Me included.', 'She looks down at her hands, and only after a long while says, "Thank you for saying that."', 1], ['No one can save everyone.', '"I know," she says softly. "But I still want to."', 0]] },
      { t: 'Number 0427... I keep feeling that autopsy report is hiding something.', o: [['When we get the chance, let\'s look into it together.', 'She looks at you, and her eyes go firm. "Okay."', 1], ['Don\'t think about it so much for now.', '"Mm..." She closes her notebook.', 0]] },
      { when: 'stress', t: 'I haven\'t slept properly in three days. Every time I close my eyes, I\'m back in the ER.', o: [['I\'ll keep watch tonight. You get some real sleep.', 'She doesn\'t argue. That night she sleeps deeply.', 1], ['You\'re a doctor. You know what to do.', '"Physician, heal thyself." She smiles bitterly.', 0]] },
    ],
    zhou: [
      { t: 'On watch, don\'t look at the fire. Look at the dark places.', o: [['Uncle Zhou, teach me more.', 'He nods, and spends the whole evening telling you about his border posting.', 1], ['Got it.', '"Getting it isn\'t enough. You have to practise."', 0]] },
      { t: 'My son... hasn\'t been home in three years. No idea how things are over there.', o: [['I\'m sure he\'s thinking of you too.', 'He is silent for a long time, then takes an old photo from his pocket and looks at it.', 1], ['When communications are back, I\'ll help you reach him.', '"...Okay." His voice is a little hoarse.', 1]] },
      { when: 'threat', t: 'Blades need sharpening, people need sleep. I\'ve got tonight. Go to bed.', o: [['Uncle Zhou, let\'s take turns.', 'He glances at you and nods. "All right. I\'ll wake you for the second half."', 1], ['I\'m counting on you, then.', '"Don\'t worry."', 0]] },
    ],
    uncle: [
      { t: 'I\'ve eaten more salt than you\'ve eaten rice. Listen to me on this one and you can\'t go wrong.', o: [['You\'re right, Uncle. So what do you think we should do?', 'He\'s caught off guard, as if he never expected you to ask. Then he clears his throat and lays it all out, and it actually makes sense.', 1], ['Okay, okay, whatever you say.', 'He grunts, quite pleased.', 0]] },
      { t: 'Why is this rice so coarse? You young people don\'t know how to pick anything.', o: [['Next time you pick it for us.', '"Naturally. I ran a corner shop for twenty years." He stands up straighter.', 1], ['We\'re lucky to have anything to eat.', 'He purses his lips and says nothing more.', 0]] },
      { when: 'stress', t: 'My little shop... twenty years of my life, gone just like that.', o: [['When this is over, I\'ll help you open a new one.', 'He stares at you for a long moment. "...You mean that?"', 1], ['At least you\'re alive.', '"...Mm."', 0]] },
      { when: 'high', t: '...About the things I used to say to you. Don\'t take them to heart.', o: [['I\'ve already forgotten, Uncle.', 'He rubs his hands together, and finally squeezes out, "...You\'re a good kid."', 1], ['So you do know.', 'His face goes red. "All right, all right."', 1]] },
    ],
    zhangwei: [
      { t: 'I used to be... kind of a jerk, didn\'t I?', o: [['That\'s in the past. You\'re one of us now.', 'He rubs his nose and turns away. "...Thanks, mate."', 1], ['Yeah, quite a jerk.', '"...Wow, you could at least be polite about it." He smiles wryly, but he seems lighter for it.', 1]] },
      { t: 'Do you think we might be the last few people alive in this city?', o: [['Then let\'s light a lamp for anyone else out there.', 'His eyes light up. "A radio station! I\'ve been thinking about that!"', 1], ['We won\'t be.', '"Hope you\'re right."', 0]] },
      { when: 'threat', t: 'T-tonight... could I guard the kitchen? The kitchen\'s far from the door.', o: [['Fine. But you\'d better guard that kitchen well.', 'He nods hard. "Promise! Not one zombie gets into that kitchen!"', 1], ['Guard the front door with me. I\'ll be right there.', 'He swallows. "...O-okay then. Don\'t you run off."', 1]] },
    ],
    cousin: [
      { t: 'Got a power bank? I just want to check my save file.', o: [['Here. But you\'re coming out scavenging with me tonight.', '"Deal!" He snatches the power bank.', 1], ['You\'re playing games at a time like this?', '"...Just a quick look," he mumbles as he wanders off.', 0]] },
      { t: 'Take me with you next time you go out. I can pull my weight.', o: [['Okay. Next time you\'re with me.', 'He freezes, as if he never expected you to agree. "...R-really?"', 1], ['Finish today\'s chores first.', '"Yeah, yeah, I know."', 0]] },
      { when: 'stress', t: 'My dad... I know everyone\'s sick of him. So am I.', o: [['He\'s him, and you\'re you.', 'He keeps his head down for a long time before he says, "...Thanks."', 1], ['Your dad\'s actually had it pretty hard.', '"...Mm."', 1]] },
    ],
    // ---- 幸存者 ----
    dazhuang: [
      { t: 'Come on, give me twenty push-ups. Staying alive is training too.', o: [['...Twenty? Fine, let\'s go!', 'You collapse at twelve. Dazhuang laughs so loud the walls shake and pulls you back up.', 1], ['I think I\'ll go haul boxes instead.', '"Hauling boxes counts as training!"', 0]] },
      { when: 'hungry', t: 'Don\'t laugh, but what I\'m most afraid of isn\'t zombies. It\'s being hungry.', o: [['I won\'t laugh. We\'ll figure it out together.', 'Dazhuang scratches his head. "When I was a kid, one steamed bun had to last three meals... you know?" You know.', 1], ['Then train less and save your energy.', '"No way!"', 0]] },
    ],
    suqing: [
      { t: 'If only we had scallions. A handful of scallions can rescue any dish.', o: [['I\'ll find you some scallions next time I\'m out.', 'Su Qing smiles. "Then I\'ll make you scallion oil noodles."', 1], ['Everything you make is delicious.', '"Smooth talker." She taps the edge of the pot with her ladle.', 1]] },
      { when: 'stress', t: 'This knife was passed down to me by my teacher. Now it\'s cut... those things.', o: [['It protected you. Your teacher would see it that way.', 'She runs her fingers over the red cord on the handle, and after a long while, nods.', 1], ['A knife is a knife.', '"...Mm." She washes the knife again.', 0]] },
    ],
    laoma: [
      { t: 'I built buildings all my life and never owned a single flat. Now look, I finally live in one.', o: [['This is your home.', 'Lao Ma is stunned, and wipes his face with a rough hand. "...Okay."', 1], ['When this is over, build one for yourself.', '"With a yard, then." He grins.', 1]] },
      { when: 'stress', t: 'I still can\'t get through to my son.', o: [['The county town is safer than the city. He\'ll be all right.', 'Lao Ma nods hard, as if hammering the words into his heart.', 1], ['Keep trying. It\'ll get through eventually.', '"Mm."', 0]] },
    ],
    xiaoya: [
      { t: 'My brother was on the night shift that day... do you think anyone at the hospital survived?', o: [['You survived. So can your brother.', 'Xiaoya bites her lip and nods, clutching his ID badge.', 1], ['We\'ll find a chance to go check the hospital.', 'Her eyes light up at once. "Really?"', 1]] },
      { when: 'hurt', t: 'Hold still, I\'ll bandage you. ...Actually I\'m the one who got hurt. I just want something to do.', o: [['Then I\'ll bandage you, and you teach me.', 'She directs you, laughing the whole time. "That\'s the ugliest bandage I\'ve ever seen."', 1], ['Look after yourself first.', '"Got it."', 0]] },
    ],
    afeng: [
      { t: 'I owe my crew. They went out and never came back.', o: [['As long as you\'re alive, you\'re saving people for them.', 'Afeng looks at the helmet by the door and says nothing for a long time. At last, he nods.', 1], ['That wasn\'t yours to decide.', '"...I know."', 0]] },
      { when: 'threat', t: 'If anything catches fire tonight, I\'m going in first.', o: [['I\'m going in with you.', 'Afeng smiles. "Then remember to stay low. Smoke rises."', 1], ['Don\'t play the hero.', '"It\'s not playing the hero. It\'s my job."', 0]] },
    ],
    aqiang: [
      { t: 'City folk are soft. ...Not you, I mean.', o: [['Then teach me to grow vegetables?', 'Aqiang lights up. "Sure! First you learn your soil." He grabs a handful of earth for you to smell.', 1], ['I know.', '"Heh heh."', 0]] },
      { t: 'The seedlings in the vegetable patch grew another finger\'s width yesterday.', o: [['Come on, show me.', 'You crouch at the edge of the patch for ages. The way Aqiang talks, it\'s like he\'s talking about his own kids.', 1], ['Then we\'ll be eating them soon.', '"Can\'t rush it, can\'t rush it."', 0]] },
    ],
    leo: [
      { t: '0-4-2-7. I\'ve heard this string of numbers on three different frequencies. Don\'t you think that\'s strange?', o: [['It is strange. Keep digging, and tell me if you need anything.', 'Leo pushes up his glasses, like he\'s finally found someone willing to listen to him.', 1], ['You\'re on your conspiracy theories again.', '"It\'s real this time!" He goes red in the face.', 0]] },
      { when: 'threat', t: 'C-could I go up to the roof tonight to tune the antenna? The roof is... a bit further from the horde.', o: [['Go. Tell me the moment you hear anything.', '"Promise!" He runs off hugging the antenna.', 1], ['Everyone has to be here tonight.', '"...Okay." His voice shakes a little.', 0]] },
    ],
    liu: [
      { t: 'As long as I\'m alive, there are still police here.', o: [['With you here, everyone sleeps easier.', 'Officer Liu polishes his badge number and pins it on straighter.', 1], ['Nobody cares about police anymore.', '"I do," he says calmly.', 0]] },
      { t: 'It used to be lost cats and neighbours arguing. Looking back, those were good days.', o: [['Those days will come back.', '"Hope so." He smiles. "Then I\'ll go back to finding people\'s cats."', 1], ['Yeah.', 'The two of you sit in silence for a while.', 0]] },
    ],
    xiaomi: [
      { t: '"Spring sleep, unaware of dawn; everywhere, the birds are singing"... did I say it right?', o: [['Yes! Every single word.', 'Xiaomi grins, showing the gap where her front tooth used to be.', 1], ['Recite another one for me?', 'She recites three more, and falls asleep halfway through the last one.', 1]] },
      { when: 'threat', t: 'Will those things come again tonight? Can I sleep in your room?', o: [['Yes. I\'ll watch over you.', 'Xiaomi hugs her school bag, leans against you, and is asleep in no time.', 1], ['Don\'t be afraid. The grown-ups will hold them off.', '"...Mm." She hugs her school bag even tighter.', 0]] },
      { when: 'stress', t: 'I dreamed Mommy was waiting for me at the school gate.', o: [['When it\'s safe outside, we\'ll go to the school and look for her together.', 'She holds out her little finger. "Pinky promise. No lying."', 1], ['That\'s a good dream.', 'She nods, and folds the missing-person notice once more.', 0]] },
    ],
    chenge: [
      { t: 'So how many of us are on night watch here? I\'d like to sort out a rota.', o: [['I\'ll handle the rota.', 'Brother Chen smiles. "Sure, sure." He quickly changes the subject.', 0], ['Just worry about your own shift.', '"Of course." His smile is very friendly.', 0]] },
      { t: 'Fifteen years of long-haul driving, I\'ve met every kind of person. You\'re a good one.', o: [['So are you.', '"Haha, naturally." He claps you on the shoulder.', 0], ['Long-haul drivers don\'t have hands as clean as yours.', 'His smile stops for half a second. "...I like to keep clean, that\'s all."', 0]] },
    ],
    linjie: [
      { t: 'The old lady downstairs from me, I wonder if she made it out. I think about it every day.', o: [['You\'ve already helped so many people.', 'Sister Lin sighs, then smiles. "Every one you can help counts."', 1], ['Let\'s look after ourselves first.', '"...You\'re right." But she doesn\'t look convinced.', 0]] },
      { when: 'hungry', t: 'It\'s fine if I eat less. Give the kids an extra mouthful.', o: [['You need to eat too. Everyone needs you.', 'Sister Lin pauses, then takes the bowl. "...Okay. I\'ll listen to you."', 1], ['Let\'s do that, then.', 'She smiles and nods.', 0]] },
    ],
    huangmao: [
      { t: 'They said I wasn\'t ruthless enough and threw me out. ...Do you think I\'m a coward?', o: [['Not being ruthless isn\'t cowardice. It means you\'re still human.', 'Huang Mao stares for a long time, then scratches his bleached hair. "...Nobody\'s ever said that to me."', 1], ['A bit.', '"...Damn." He kicks the base of the wall, but he isn\'t angry.', 0]] },
      { when: 'high', t: 'This tiger on my arm, I want to finish it. Turn it into a cat.', o: [['A cat\'s good. I\'ll draw it for you.', 'You spend the whole afternoon drawing. In the end the tiger has become a fat ginger cat.', 1], ['Keep it. A reminder of where you came from.', 'He looks at his arm. "...Fair enough."', 1]] },
    ],
    sun: [
      { t: '"The customer comes first"... twenty years of meetings and that\'s all I remember. Who\'s the customer now?', o: [['All of us. Keeping the storeroom in order is serving everyone.', 'Manager Sun pushes up his glasses and, for once, smiles. "That framing... works for me."', 1], ['There are no customers now. Just people who are still alive.', '"...Fair point."', 0]] },
      { when: 'hungry', t: 'If you ask me, food should be shared out by contribution. Whoever works hardest eats most.', o: [['So the old and the kids who can\'t work should just go hungry?', 'He opens his mouth, and finally says, "...That\'s not what I meant."', 1], ['You have a point.', 'He nods, satisfied.', 0]] },
    ],
    aming: [
      { t: 'I-I hid in a wardrobe for three days. ...Do you look down on me?', o: [['Hiding and staying alive beats charging out to die.', 'Aming\'s eyes go red. "...Th-thank you." That day he doesn\'t stutter once.', 1], ['You don\'t have to hide anymore.', '"Mm... mm."', 0]] },
      { when: 'threat', t: 'T-tonight I... I want to try keeping watch.', o: [['Okay. I\'ll be right beside you.', 'He grips his club tight, face white as paper, but he never leaves his post.', 1], ['Don\'t force it. Go help out at the back.', 'He seems relieved, and maybe a little disappointed.', 0]] },
    ],
    qinjie: [
      { t: 'I\'ve redone the shift rota. Take a look and tell me if anything\'s off.', o: [['If you made it, I trust it.', 'Sister Qin nods, and for once the corner of her mouth lifts. "Mm."', 1], ['Let me look it over.', '"Fine." She hands you the rota and waits beside you.', 0]] },
      { t: 'I used to lead twenty men. Now it\'s just you lot, and somehow I care more.', o: [['Because this time it\'s family.', 'Sister Qin thinks about it. "...Right. Family."', 1], ['I\'m counting on you, then.', '"Don\'t worry."', 0]] },
    ],
  };

  const subTA = (t, m) => String(t).replace(/TA (?=[\u4e00-\u9fff])/g, m.name).replace(/TA/g, m.name);   // 中文里名字后面不留空格

  Object.assign(P, {
    // 这个人现在心里装着什么（排在前面的更要紧）
    talkCtx(m) {
      const s = this.s; const n = s.sDay; const tags = [];
      if (m.infected || (m.hp || 100) < 45) tags.push('hurt');
      if (s.lossDay && n - s.lossDay <= 2) tags.push('loss');
      if (s.badNightDay && n - s.badNightDay <= 1) tags.push('rough');
      if ((m.stress || 0) >= 60) tags.push('stress');
      if (s.today && (s.today.night === 'tide' || s.today.night === 'human')) tags.push('threat');
      if (this.foodTotal && this.foodTotal() < (s.team.length + 1) * 2) tags.push('hungry');
      if ((m.loyal || 0) < 40) tags.push('low');
      if ((m.loyal || 0) >= 80) tags.push('high');
      return tags;
    },
    talkPick(m) {
      const key = m.key; const own = D.TALKS[key] || D.TALKS[m.name] || [];
      const tags = this.talkCtx(m);
      const fresh = L => { const F = L.filter(x => x.t !== m.lastTalk); return F.length ? F : L; };
      const mine = own.filter(x => x.when && tags.indexOf(x.when) >= 0);
      if (mine.length && Math.random() < 0.75) { const x = pickOne(fresh(mine)); return { sc: x, tag: x.when }; }
      const ctx = tags.find(t => D.TALK_CTX[t]);
      const plain = own.filter(x => !x.when);
      if (ctx && Math.random() < (plain.length && (ctx === 'high' || ctx === 'low') ? 0.2 : 0.55)) return { sc: pickOne(fresh(D.TALK_CTX[ctx])), tag: ctx };
      if (plain.length && Math.random() < 0.8) return { sc: pickOne(fresh(plain)), tag: 'plain' };
      return { sc: pickOne(fresh(D.TALK_ANY)), tag: 'plain' };
    },
    // 谈心的对话。quiet：一键日常里批量谈心，只记一句，不弹窗
    async talkScene(m, quiet) {
      const s = this.s;
      const bad = m.nature !== 'good' && m.knownAs !== m.nature && D.NATURE_TELLS[m.nature];
      if (bad && Math.random() < 0.45) {
        const tell = subTA(pickOne(D.NATURE_TELLS[m.nature]), m);
        if (quiet) { this.log(`💬 ${tell}`, 'event'); return; }
        const i = await this.choose(`💬 Heart-to-heart with ${m.name}`, `You: "${pickOne(D.TALK_OPEN.plain)}"\n\n${tell}`, D.TALK_TELL.map(o => ({ label: o[0], desc: '' })), m.icon || '💬');
        const o = D.TALK_TELL[i] || D.TALK_TELL[0];
        this.log(`💬 You chat with ${m.name} for a bit. ${tell}`, 'event');
        this.log(`💬 ${subTA(o[1], m)}`, 'dim');
        return;
      }
      const { sc, tag } = this.talkPick(m); m.lastTalk = sc.t;
      const said = subTA(sc.t, m);
      if (quiet) { this.log(`💬 ${m.name}: "${said}"`, 'event'); return; }
      const open = sc.y || pickOne(D.TALK_OPEN[tag] || D.TALK_OPEN.plain);
      const head = `You: "${open}"\n\n${m.name}: "${said}"`;
      const i = await this.choose(`💬 Heart-to-heart with ${m.name}`, head, sc.o.map(o => ({ label: `"${o[0]}"`, desc: '' })), m.icon || '💬');
      const o = sc.o[i];
      if (!o) { this.log(`💬 ${m.name}: "${said}"`, 'event'); return; }   // 关掉了对话框：只当听 TA 说了几句
      const reply = subTA(o[1], m);
      await this.choose(`💬 Heart-to-heart with ${m.name}`, `${head}\n\nYou: "${o[0]}"\n\n${reply}`, [{ label: o[2] ? ' (That felt warm)' : ' (Done talking)', desc: '' }], m.icon || '💬');
      this.log(`💬 ${m.name}: "${said}" You say: "${o[0]}" ${reply}`, 'event');
      if (o[2]) { m.stress = Math.max(0, (m.stress || 0) - 4); this.loyalSoft(m, 1); }
    },
  });

  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  // 记下最近一次死人、最近一次没守住的夜晚（老存档：从现在开始算）
  wrap('longMorning', function (o, a) {
    const r = o.apply(this, a); const s = this.s; if (!s || !s.stats) return r;
    const d = s.stats.deaths || 0, l = s.stats.nightsLost || 0;
    if (s.lossN == null) s.lossN = d; if (s.badN == null) s.badN = l;
    if (d > s.lossN) { s.lossDay = s.sDay; s.lossN = d; }
    if (l > s.badN) { s.badNightDay = s.sDay; s.badN = l; }
    return r;
  });
})(typeof window !== 'undefined' ? window : globalThis);
