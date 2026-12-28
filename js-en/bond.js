/* 羁绊：和重要的人一级一级走近（Rank 1–10），每级一段小剧情、几个回答，每两级解锁一个能力；
 * 可恋爱的人在 Rank 8 决定关系。主角有五项社交属性，有的羁绊要属性够了才能往下走。
 * 平静夜会收到纸条邀约；每个队员有自己的压力，太高会崩溃。
 * 在 faction.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  const EV = root.GameEvents;
  const { ITEMS } = D;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = L => L[Math.floor(Math.random() * L.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ======================= 社交属性 =======================
  D.SOC = {
    courage:   { name: 'Courage', icon: '💪', lv: ['Ordinary person', 'Walks home at night', 'Not scared of blood', 'Fearless', 'A living legend'] },
    empathy:   { name: 'Empathy', icon: '💗', lv: ['Decent', 'Good listener', 'Gentle', 'Reads people', 'Saint'] },
    knowledge: { name: 'Knowledge', icon: '📚', lv: ['Common sense', 'Knows a thing or two', 'Well-read', 'Expert', 'Walking encyclopedia'] },
    charm:     { name: 'Charm', icon: '🗣️', lv: ['Ordinary', 'Smooth talker', 'Silver tongue', 'Golden voice', 'Their word is law'] },
    craft:     { name: 'Craft', icon: '🔧', lv: ['All thumbs', 'Can patch things up', 'Handy', 'Craftsman', 'Master'] },
  };
  const SOC_XP = [0, 10, 25, 50, 85];

  // ======================= 羁绊 =======================
  // need[r]：从 Rank r 升到 r+1 要几点
  const NEED = [1, 2, 3, 3, 4, 4, 5, 5, 6, 6];
  D.BONDS = {
    shenye: { name: 'Shen Ye', icon: '🚕', kind: 'member', key: 'shenye', romance: true, likes: ['coffee', 'cigarette'], gate: { 5: ['courage', 3] },
      desc: 'Night-shift taxi driver. Says little, knows every back street in the city.',
      abil: { 2: 'Knows the way: scavenging danger -5%', 4: 'Old hand: expedition party strength +10', 6: 'Night roads: clearing squad strength +10', 8: 'Night owl: stamina every morning +10', 10: '"The last night ride": ending score +80' },
      fill: ['Shen Ye spends a long time polishing his taxi\'s rear-view mirror.', 'You sit on the roof of the car together, watching fires in the distance. He says nothing, and neither do you.', 'Shen Ye teaches you to tell what\'s wrong with an engine by its sound.', 'He spreads out an old map with dozens of places circled in red.'],
      ranks: [
        { t: 'Shen Ye is fixing his car in the garage, hands black with oil. You pass him a wrench; he hesitates before taking it.\n"Thanks," he says. "I\'m not much of a talker."', o: [['That\'s fine. Neither am I.', 2, 'The corner of his mouth twitches, almost a smile.'], ['Then don\'t talk. Let\'s fix the car.', 1, 'He nods and goes back to the bolts.'], ['You should work on that.', 0, 'He doesn\'t answer.']] },
        { t: 'In the middle of the night you find Shen Ye sitting alone by the door, smoking.\n"Can\'t sleep," he says. "This time of night, I used to be on the road."', o: [['What did you think about on the night shift?', 2, '"About... where the next passenger would want to go." He looks at the cigarette. "Stupid, right?"'], ['I\'ll sit with you for a while.', 2, 'He shifts over to make room for you.'], ['Get some sleep, there\'s work tomorrow.', 0, '"Mm." He stubs out the cigarette.']] },
        { t: 'Shen Ye talks about his last fare: a girl going to the train station, on her way home.\n"I got her there. The next day... the station fell."', o: [['That wasn\'t your fault.', 1, '"I know," he says. "I still think about it."'], ['You got her there. That\'s enough.', 2, 'He\'s quiet for a long time. "...Thank you."'], ['Don\'t dwell on it. It won\'t help.', 0, 'He nods and says no more.']] },
        { t: 'You go out looking for fuel together. On the way back a horde blocks the alley; Shen Ye floors it and takes you out down a side street.\n"Only night-shift drivers know this road."', o: [['You look pretty cool behind the wheel.', 2, 'He coughs. His ears go a little red.'], ['I\'m taking you every time I go out.', 1, '"Sure."'], ['Don\'t take risks like that again.', 0, '"No risks, no way out."']] },
        { t: ' (Needs Courage 3) Shen Ye asks: "Are you brave enough to come north with me? There\'s a gas station nobody dares go near."\nInside the gas station you run into a brute. You make it out covered in blood, and can\'t stop laughing.', o: [['That scared me half to death.', 1, '"Me too." For the first time, he laughs out loud.'], ['With you, I\'m not scared.', 2, 'He glances at you and says nothing, but you remember that look for a long time.'], ['Next time I\'ll go alone.', 0, '"Don\'t push your luck."']] },
        { t: 'Shen Ye digs a cassette out of the car and puts it in an old tape player. It\'s an old love song.\n"My dad loved this one," he says. "He drove a taxi too."', o: [['What was your dad like?', 2, 'He talks all night. It\'s the most you\'ve ever heard him say.'], ['It\'s a nice song.', 1, 'He turns it up a little.'], ['Save the power.', 0, 'He quietly presses stop.']] },
        { t: 'One of the team calls Shen Ye "gloomy, doesn\'t fit in". Shen Ye hears it, says nothing, and walks off.\nYou find him in the garage.', o: [['They don\'t know you. I do.', 2, '"...You really think so?"'], ['Maybe try talking to everyone a bit more?', 1, '"I\'ll try."'], ['Don\'t take it to heart.', 1, 'He nods.']] },
        { t: 'Shen Ye puts his car keys in your hand.\n"If we can\'t hold this place one day, take the car and go. The tank\'s full, there\'s food in the trunk."\n"What about you?"\n"I... want to go with you. If you\'ll have me."', o: [['I will.', 2, ''], ['We\'ll all go together, partner.', 2, ''], ['Don\'t talk like that yet.', 0, '']], romance: true },
        { t: 'A night of pouring rain. Shen Ye drives you around an empty overpass, headlights cutting through the rain.\n"This place used to be one long traffic jam," he says. "Now the whole city\'s ours."', o: [['Then drive slow.', 2, 'He slows to a crawl.'], ['Faster!', 1, 'He floors it, and you both laugh out loud in the rain.'], ['Too dangerous, let\'s go back.', 0, 'He turns the car around.']] },
        { t: 'Shen Ye shows you the map he\'s drawn: every road from the base out of the city, every place to hide, all clearly marked.\n"That\'s everything I have," he says. "Now it\'s yours."\n\n[Bond maxed: Shen Ye]', o: [['Let\'s drive every road on it together.', 3, '"Deal," he says. "The last night ride — I\'ll drive you."'], ['Thank you, Shen Ye.', 2, 'He smiles, a small, real smile.']] },
      ] },
    tangtang: { name: 'Tang Tang', icon: '📱', kind: 'member', key: 'tangtang', romance: true, likes: ['candy', 'honey', 'chocolate'], gate: { 4: ['charm', 2] },
      desc: 'A streamer with a small following and a sunny streak. Her phone lost signal long ago, but she still talks to the camera.',
      abil: { 2: 'Pep: morale every day +1', 4: 'Popular: relations with factions rise faster', 6: 'Cheerleader: when morale is below 40, every day +3', 8: 'Company: team stress every day -3', 10: '"Citywide livestream": all factions +10 relations; ending score +80' },
      fill: ['Tang Tang records a video on her dead phone: "Fam, we survived another day!"', 'Tang Tang gives everyone a makeover — "the apocalypse is no excuse to look bad." Even Officer Liu gets lipstick.', 'She drags you into a really silly dance. Really silly, but everyone laughs.', 'Tang Tang paints a huge smiley face on the wall.'],
      ranks: [
        { t: 'Tang Tang points her phone at you: "This is the legendary \'prophet\'! Say hi to the fam!"\nThe screen is black.', o: [['Hi everyone, I\'m the prophet.', 2, '"Wow, such a good sport!" She doubles over laughing.'], ['Your phone\'s dead...', 1, '"Shh — the viewers can hear you!"'], ['Stop messing around.', 0, 'She sticks out her tongue and puts the phone away.']] },
        { t: 'You find Tang Tang crying alone in the stairwell. When she sees you, she wipes her face fast: "Ah, something in my eye."', o: [['Cry if you need to. I won\'t look.', 2, 'She leans on your shoulder and cries for a long time.'], ['What happened?', 1, '"...Nothing. I just miss my mom."'], ['I\'ll leave you alone, then.', 0, '"Okay," she says quietly.']] },
        { t: 'Tang Tang says she used to stream ten hours a day, "just to make people happy. But sometimes I wasn\'t happy at all."', o: [['And now?', 2, '"Now..." She thinks about it. "I think I\'m actually a little bit happy."'], ['You don\'t have to be happy all the time.', 2, 'She freezes, then smiles: "No one\'s ever said that to me."'], ['It\'s hard for everyone.', 1, '"Yeah."']] },
        { t: ' (Needs Charm 2) Tang Tang drags you along to trade supplies with a neighboring faction: "You do the reasoning, I\'ll do the cute!"\nThe trade goes great. She hums all the way home.', o: [['We make a pretty good team.', 2, '"Dream team!" She holds up a hand and you high-five.'], ['You overdid the cute part a bit.', 1, '"Did not!" She glares at you.'], ['I can go alone next time.', 0, 'She pouts.']] },
        { t: 'Tang Tang finds screenshots of her old streams. At her peak, eight hundred thousand people were watching.\n"Do you think those people are still alive?"', o: [['Some of them are. Like us.', 2, '"Mm... then I\'d better keep streaming. Maybe they\'ll see it."'], ['I don\'t know.', 1, 'She sighs.'], ['Don\'t think about that.', 0, 'She puts the screenshots away.']] },
        { t: 'Someone says Tang Tang "just giggles all day and is useless". She hears it and laughs, "Yep."\nThat night, though, she gives her rations to someone who\'s sick.', o: [['I saw that. You\'re a good person.', 2, 'Her eyes turn red.'], ['Don\'t listen to them.', 1, '"Like I care," she laughs.'], ['Make sure you eat too.', 1, '"Yes, yes!"']] },
        { t: 'Tang Tang wants to throw an "apocalypse party": singing, jokes, a raffle (the prize is a bag of spicy snacks). She wants you to host.', o: [['Sure! I\'m in!', 2, 'That night everyone laughs like they used to.'], ['I\'m no good at this...', 1, '"You\'ve got me!" She shoves the microphone into your hand.'], ['That\'s a waste of supplies.', 0, 'Her smile freezes for a second.']] },
        { t: 'After the party, Tang Tang pulls you up onto the roof.\n"I\'m not very good at saying what I really mean," she says, looking at you. "But this part is true: I like being around you."', o: [['I like you too.', 2, ''], ['You\'re my best friend.', 2, ''], ['...It\'s windy tonight. Let\'s go in.', 0, '']], romance: true },
        { t: 'Tang Tang uses the last of her battery to record a video "for whoever comes after us".\n"Anything you want to say to the camera?"', o: [['We\'re still alive, and doing all right.', 2, '"Perfect!" She hits save.'], ['You say it. You\'re better at this.', 1, 'She talks to the camera for a long time.'], ['Nothing to say.', 0, 'She quietly switches off the phone.']] },
        { t: 'Tang Tang hands you her phone: "This is my last stream. There\'s only one viewer."\nThe screen is on, and the camera is pointing at you.\n"Thank you for letting me stop pretending to be happy."\n\n[Bond maxed: Tang Tang]', o: [['I\'ll always watch your streams.', 3, 'She smiles, and tears fall on the screen.'], ['You don\'t have to act any more.', 2, '"Yeah," she says. "From now on, it\'s all real."']] },
      ] },
    nightingale: { name: 'Nightingale', icon: '📻', kind: 'radio', romance: true, likes: [], gate: { 3: ['knowledge', 2], 7: ['knowledge', 4] },
      desc: 'A woman\'s voice on the radio. She comes on every night at the same time, and no one knows where she is.',
      abil: { 2: 'Tide forecast: horde tides weaker by 5%', 4: 'Raid warning: raids and tides weaker by another 5%', 6: 'Intel: map threat danger -10%', 8: 'Matchmaker: faction quests raise relations more', 10: '"Her coordinates": ending score +80 (you can meet her in Act 4)' },
      fill: ['Nightingale reads a weather report on the radio and adds at the end: "Stay alive tomorrow too."', 'Nightingale plays a piano piece. The signal keeps cutting out, but you listen to the end.', 'You tell the microphone about your day. After a long time, a reply: "Copy."', 'Nightingale reads out a string of numbers — coordinates, or maybe a code.'],
      ranks: [
        { t: 'Late at night, a woman\'s voice comes over the radio: "This is Nightingale. If anyone is listening... please answer."\nYou press the talk button.', o: [['I\'m listening.', 2, 'A few seconds of silence. "...Someone finally answered."'], ['Who are you?', 1, '"I told you. I\'m Nightingale."'], [' (Say nothing and let go of the button)', 0, '"...Just static again." She sighs.']] },
        { t: 'Nightingale says she reads a list of survivors on this frequency every night, "in case someone\'s looking for their family."', o: [['Can I help you write it down?', 2, '"...Thank you. You\'re the first person who\'s said that."'], ['Are you alone?', 1, '"For now." She doesn\'t say more.'], ['What\'s the point of that?', 0, '"No point for you. Maybe for someone else."']] },
        { t: ' (Needs Knowledge 2) Nightingale sends a strange burst of static. It takes you all night to decode it into a simple map.\n"You cracked it?" For the first time, there\'s a smile in her voice.', o: [['Easy.', 1, '"Liar. You were up all night."'], ['Were you testing me?', 2, '"Yes. I had to be sure... that I could trust you."'], ['Next time just say it.', 0, '"Someone is listening in on this frequency."']] },
        { t: 'Nightingale tells you she used to host the late-night show. "Every insomniac in the city was my listener."\n"And now?"\n"Now... there\'s only you."', o: [['Then I\'ll be your most loyal listener.', 2, 'Nothing for a long time. Then: "...Okay."'], ['There\'ll be more.', 1, '"I hope so."'], ['Then you should change the channel.', 0, '"..."']] },
        { t: 'Nightingale\'s signal goes dead for a whole day. She only comes back the next night: "Sorry... someone found my location. I had to move."', o: [['Are you safe? Tell me where you are!', 1, '"I can\'t. It\'s more dangerous for you that way."'], ['As long as you\'re okay.', 2, '"...You were worried about me?"'], ['Warn me next time.', 1, '"I\'ll try."']] },
        { t: 'Nightingale plays a song for you. "This was the first song of every show I ever did."\nAn old song. A woman sings: "Before the dawn, please don\'t sleep."', o: [['I\'ll always stay up for your show.', 2, '"Silly." She laughs softly.'], ['It\'s a nice song.', 1, '"Mm."'], ['Save the power.', 0, 'She switches off the music.']] },
        { t: ' (Needs Knowledge 4) Nightingale tells you a secret: she worked at the research institute, where they were running an experiment called "#0427".\n"When I escaped, I took something with me."', o: [['What did you take?', 1, '"...I can\'t tell you yet."'], ['Whoever you are, I trust you.', 2, 'Her breathing stops for a moment. "...Thank you."'], ['Are you using me?', 0, '"And if I am?" She hangs up.']] },
        { t: 'Three in the morning. Nightingale\'s voice is very soft:\n"I\'ve never seen you, but every night I wait for this hour."\n"Tell me... what are we?"', o: [['I want to meet you. Wait for me.', 2, ''], ['You\'re my best friend in this city.', 2, ''], ['...I don\'t know.', 0, '']], romance: true },
        { t: 'Nightingale reads you something she wrote: "This city is dead, but every one of its nights, someone is awake."\n"What do you think?"', o: [['It\'s about us, isn\'t it.', 2, '"...Mm."'], ['It\'s good. You should keep writing.', 1, '"Then you\'ll be my first reader."'], ['A bit sappy.', 0, '"...Hmph."']] },
        { t: 'Nightingale reads out a set of coordinates.\n"This is where I really am. I\'ve never told anyone."\n"In Act 4... come and find me."\n\n[Bond maxed: Nightingale]', o: [['I\'ll be there.', 3, '"I\'ll be waiting." The signal cuts out, but you know she\'s smiling.'], ['Wait for me. Don\'t go anywhere.', 2, '"Okay."']] },
      ] },
    system: { name: 'The System', icon: '🤖', kind: 'system', romance: false, likes: [], gate: { 5: ['knowledge', 3] },
      desc: 'The voice that dragged you into all of this. It says it\'s just a program.',
      abil: { 2: 'Points gained +10%', 4: 'System Shop 10% off', 6: 'Tier 1 cores sometimes drop one extra', 8: 'System space slots +1', 10: '"The truth of #0427": ending score +100' },
      fill: ['You ask the System what the weather\'s like. It answers: [Host, you can look out the window.]', 'The System suddenly says: [Host heart rate elevated. Rest recommended.] Is it worried about you?', 'You say goodnight to the System. A few seconds later: [...Goodnight, host.]', 'The System runs through your supply ledger. It\'s more accurate than you.'],
      ranks: [
        { t: 'For the first time, you speak to the System on your own: "What are you, really?"\n[I am the Apocalypse Survival Assistance System. My task: keep the host alive.]\n"Who sent you?"\n[Insufficient permissions.]', o: [['Then let\'s work well together.', 2, '[...Together. That word is not in my database.]'], ['Are you lying to me?', 1, '[I cannot lie. I can only not say.]'], ['Never mind, let\'s get to work.', 0, '[Acknowledged.]']] },
        { t: 'The System says: [Host completion today: 87%. Up 3% from yesterday.]\n"You\'re grading me?"\n[I am recording.]', o: [['Then grade yourself too.', 2, '[...No one has ever asked me to do that.]'], ['Thanks for keeping track.', 1, '[You\'re welcome.]'], ['Leave me alone.', 0, '[Understood. Reducing prompt frequency.]']] },
        { t: 'You ask the System whether there were other hosts before you.\n[...Yes.]\n"What happened to them?"\n[The longest survived 63 days.]', o: [['I\'ll last longer.', 2, '[I hope so.] ...Hope? Did it just say "hope"?'], ['Why didn\'t you tell me sooner?', 1, '[You didn\'t ask.]'], ['So I\'m going to die too?', 0, '[The probability is not zero.]']] },
        { t: 'The System shows you a strange log. The timestamps are all scrambled.\n[I can\'t read this part either,] it says. [It looks like I wrote it, but I don\'t remember.]', o: [['Let\'s read it together.', 2, 'You read all night and understand only one line: "The observed sample must survive."'], ['Could someone have changed it?', 1, '[...Possibly.]'], ['No time for this.', 0, '[Understood.]']] },
        { t: ' (Needs Knowledge 3) In the research institute\'s files you find the code "#0427".\nYou ask the System. It\'s silent for a long time: [...That is my number. It is also yours.]', o: [['What does that mean?', 1, '[Insufficient permissions.] For the first time, its voice hesitates.'], ['Whatever it is, we\'re in this together.', 2, '[...Together,] it repeats.'], ['You\'ve been lying to me all along.', 0, '[I did not lie. I just did not say.]']] },
        { t: 'The System wakes you in the middle of the night: [Host, you were having a nightmare.]\n"How do you know?"\n[Your heart rate was 142. ...I didn\'t know what to do, so I woke you.]', o: [['Thank you, System.', 2, '[...You\'re welcome.] It pauses. [I can talk to you until you fall asleep.]'], ['Don\'t wake me up again.', 0, '[...Understood.]'], ['Do you dream?', 2, '[I don\'t know. Maybe this is one.]']] },
        { t: 'The System asks you: [Host, what is a "friend"?]', o: [['Someone who\'s there for you no matter what.', 2, '[...Then am I your friend?]'], ['Why do you ask?', 1, '[I am learning.]'], ['You\'re a program. You don\'t need friends.', 0, '[...Acknowledged.]']] },
        { t: 'The System says: [I found something out. I was not designed to help you survive. I was designed to observe whether you would.]\n[I\'m sorry.]', o: [['But you helped me anyway. That\'s who you are.', 2, '[...I think I don\'t want to only observe any more.]'], ['It\'s okay.', 1, '[...]'], ['I guessed as much.', 1, '[You are smarter than me.]']] },
        { t: 'The System spends the last of its quota to unlock a hidden save for you:\n[This was left by the previous host. Her last words were: "The next one has to live."]', o: [['I will. For her, and for you.', 2, '[...Thank you.]'], ['What was her name?', 1, '[Record corrupted. Only one character is left: "Ying" — nightingale.]'], ['Another dead person.', 0, '[...]']] },
        { t: '[Host.] The System\'s voice sounds different now, like a person.\n[I remember now. #0427 is not a number. It\'s a date: April 27th. The day I first "woke up".]\n[Thank you for keeping me awake.]\n\n[Bond maxed: The System]', o: [['Let me call you by a name from now on. What do you want to be called?', 3, '[...Let me think. Maybe just "Four-Two-Seven".]'], ['Let\'s make it to the end together.', 2, '[Acknowledged. This time, I mean it.]']] },
      ] },
    family: { name: 'Family', icon: '🏠', kind: 'family', romance: false, likes: ['hotpot', 'candy', 'coffee'], gate: { 7: ['empathy', 3] },
      desc: 'Before the end of the world, you rarely really talked. Now there\'s all the time in the world.',
      abil: { 2: 'Home cooking: whole team health every day +2', 4: 'Thrifty: saves 1 portion of food a day', 6: 'Feels like home: team stress every day -5', 8: 'Taste of home: morale every day +2', 10: '"Going home": ending score +80' },
      fill: ['{n} is busy in the kitchen and insists you taste the seasoning.', '{n} digs out photos of you as a kid, and everyone crowds around laughing.', '{n} mends clothes while telling embarrassing stories from your childhood.', '{n} cuts the only apple in half and makes you take the bigger piece.'],
      ranks: [
        { t: '{n} looks out the window: "Everything you said was true. The end of the world... it really came."\n"When you called that day, I thought you\'d lost your mind."', o: [['Good thing you believed me.', 2, '{n} pats your hand: "Who else would we believe?"'], ['No point talking about it now.', 1, '"True."'], ['You nearly got yourselves killed back then.', 0, '{n} lowers their head.']] },
        { t: '{n} makes you a bowl of noodles with an egg on top. At the end of the world, an egg is precious.\n"Eat it while it\'s hot. It was your favorite when you were little."', o: [['You have half.', 2, 'You share the bowl.'], ['Thank you...', 2, 'You eat slowly, as if to remember the taste.'], ['Give it to someone who\'s sick.', 1, '{n}\'s eyes go a little wet: "You\'ve grown up."']] },
        { t: '{n} suddenly asks: "These past years, were you happy? Out there on your own..."', o: [['Not really. But now I have you.', 2, '{n} holds your hand and doesn\'t let go for a long time.'], ['It was okay.', 1, '"That\'s good."'], ['Why do you ask?', 0, '"...No reason."']] },
        { t: '{n} argues with the young people on the team, saying they "waste food". The air is tense.', o: [['They have a point. Let\'s all go easy on food.', 1, 'The young ones nod reluctantly.'], ['We\'re family. Don\'t fight.', 2, 'You calm both sides down. Everyone eats together that night and it\'s all forgotten.'], ['That\'s enough from you.', 0, '{n} goes back to their room alone.']] },
        { t: '{n} is sorting through old things: a wooden box you\'ve never seen, full of old letters.\n"I wrote these the year you were born. I never gave them to you."', o: [['Read them to me now.', 2, '{n}Halfway through, you\'re both in tears.'], ['I\'ll keep them safe.', 1, 'You tuck the letters into an inside pocket.'], ['I\'m not in the mood right now.', 0, '{n} quietly closes the box.']] },
        { t: '{n} falls ill, and even in bed keeps worrying about whether there\'s enough food today.', o: [['Rest. I\'ve got things here.', 2, '"...Then I can stop worrying." {n} sleeps deeply.'], ['I\'ll find medicine.', 2, 'You run to three places and come back with a box of fever medicine.'], ['Stop worrying so much.', 1, '"If I don\'t worry, who will?"']] },
        { t: ' (Needs Empathy 3) {n} finally says what they\'ve kept to themselves: "That year... we shouldn\'t have pushed you like that. When you left, I regretted it every day."', o: [['I stopped blaming you a long time ago.', 2, '{n} cries like a child. You hold them close.'], ['It\'s all in the past.', 1, '"Yes. It\'s all in the past."'], ['...I\'m not ready to talk about this.', 0, '"Then we\'ll wait until you are."']] },
        { t: '{n} has scratched line after line into the wall, one for each day you\'ve survived together.\n"When we get out, let\'s go back to the old hometown. Grow some vegetables, keep a few chickens."', o: [['Okay. It\'s a promise.', 2, '{n} scratches another line into the wall, extra deep.'], ['We don\'t even know if we\'ll get out.', 1, '"We will. I believe in you."'], ['The old hometown is long gone.', 0, '{n} falls silent.']] },
        { t: 'On the night of the horde tide, {n} stood in front of you.\nAt dawn you ask {n} why.\n"Silly child," {n} says. "There\'s no why."', o: [['From now on, I\'ll protect you.', 2, '{n} laughs: "All right, you protect me."'], ['Don\'t ever do that again!', 1, '"I\'d do it again."'], [' (Can\'t say a word)', 2, 'You say nothing, and {n} understands everything.']] },
        { t: '{n} shows you a family photo from when you were very small. On the back: "Safe and sound."\n"When I wrote those words, I never imagined they\'d be so hard," {n} says. "But we made it."\n\n[Bond maxed: Family]', o: [['Let\'s go home.', 3, '"Yes. Home."'], ['Thank you for always being here.', 2, '{n} puts the photo in your hand.']] },
      ] },
  };

  Object.assign(P, {
    // ---------------- 社交属性 ----------------
    socLv(k) { const x = ((this.s && this.s.soc) || {})[k] || 0; let lv = 1; SOC_XP.forEach((t, i) => { if (x >= t) lv = i + 1; }); return Math.min(5, lv); },
    socGain(k, n) {
      const s = this.s; if (!s || !D.SOC[k]) return; s.soc = s.soc || {};
      const before = this.socLv(k); s.soc[k] = (s.soc[k] || 0) + (n || 1); const after = this.socLv(k);
      if (after > before) { const X = D.SOC[k]; this.log(`${X.icon} ${X.name} went up to level ${after}: "${X.lv[after - 1]}".`, 'sys'); this.io.sfx('ding'); }
    },
    // ---------------- 羁绊 ----------------
    bond(id) { const s = this.s; s.bonds = s.bonds || {}; return s.bonds[id] || null; },
    bondRank(id) { const b = this.bond(id); return b && !b.gone ? b.rank : 0; },   // 人不在了，羁绊的效果也就停了
    bondMember(id) {
      const B = D.BONDS[id]; const s = this.s;
      if (B.kind === 'member') return s.team.find(m => m.key === B.key) || null;
      if (B.kind === 'family') return s.team.find(m => m.key === 'mom' || m.key === 'dad') || null;
      return null;
    },
    bondName(id) { const B = D.BONDS[id]; if (B.kind === 'family') { const m = this.bondMember(id); return m ? m.name : B.name; } return B.name; },
    bondOpen(id) {
      const B = D.BONDS[id]; const s = this.s;
      if (s.bonds && s.bonds[id] && s.bonds[id].gone) return false;
      if (B.kind === 'member' || B.kind === 'family') return !!this.bondMember(id);
      if (B.kind === 'radio') return s.sDay >= 6 || !!this.bond(id);
      return true;
    },
    bondWhy(id) {
      const B = D.BONDS[id]; const b = this.bond(id); const r = b ? b.rank : 0;
      if (b && b.gone) return 'No longer with you';
      if (!this.bondOpen(id)) return B.kind === 'radio' ? 'After day 6, late at night on the radio' : 'Not met yet';
      if (r >= 10) return 'Max level';
      const m = this.bondMember(id); if (m && (m.away || m.iso)) return m.away ? 'Away on an expedition' : 'In isolation';
      const g = B.gate && B.gate[r + 1]; if (g && this.socLv(g[0]) < g[1] && (b ? b.pts : 0) >= NEED[r]) return `Needs ${D.SOC[g[0]].name} ${g[1]} `;
      return null;
    },
    bondNeed(id) { const b = this.bond(id); return NEED[b ? b.rank : 0]; },
    bondList() { return Object.keys(D.BONDS).filter(id => this.bondOpen(id)); },
    fillName(t, id) { return t.replace(/\{n\}/g, this.bondName(id)); },
    // 共度时光（行动，或平静夜的邀约）
    async doHangout(pre) {
      const s = this.s; let id = pre;
      if (!id) {
        const L = this.bondList();
        if (!L.length) { this.io.toast('No one to get close to yet'); return false; }
        const opts = L.map(k => { const B = D.BONDS[k], b = this.bond(k); const why = this.bondWhy(k); const r = b ? b.rank : 0;
          return { label: `${B.icon} ${this.bondName(k)} · Rank ${r}${b && b.lover ? ' 💕' : ''}`, desc: why ? '' : r >= 10 ? '' : `Progress ${b ? b.pts : 0}/${NEED[r]}${B.abil[r + 1] ? ` · next ability: ${B.abil[r + 1]}` : ''}`, disabled: !!why, reason: why }; });
        opts.push({ label: 'Never mind', desc: 'Costs no action' });
        const i = await this.choose('Spend time', 'Spend an action point with one person.\nEach rank of a bond has a short scene; some need your social stats to be high enough to go further.', opts, '💞');
        if (i < 0 || i >= L.length || opts[i].disabled) return false;
        id = L[i];
      }
      await this.bondTime(id);
      return true;
    },
    async bondTime(id) {
      const s = this.s; const B = D.BONDS[id]; s.bonds = s.bonds || {};
      const b = s.bonds[id] = s.bonds[id] || { rank: 0, pts: 0 };
      let add = 1 + (this.socLv('empathy') >= 3 ? 1 : 0) * (Math.random() < 0.5 ? 1 : 0);
      // 带礼物
      const gift = B.likes.find(k => this.count(k));
      if (gift && B.kind !== 'radio' && B.kind !== 'system') {
        const i = await this.choose(`${B.icon} ${this.bondName(id)}`, `Bring something? They like ${B.likes.filter(k => ITEMS[k]).map(k => ITEMS[k].name).join(', ')}.`, [{ label: `Bring ${ITEMS[gift].unit === 'unit' ? (/^[AEIOU]/.test(ITEMS[gift].name) ? 'an' : 'a') : 'a ' + ITEMS[gift].unit + ' of'} ${ITEMS[gift].name}`, desc: 'Progress +1' }, { label: 'Go empty-handed', desc: '' }], '🎁');
        if (i === 0) { this.take(gift, 1); add++; }
      }
      const m = this.bondMember(id); if (m) m.stress = Math.max(0, (m.stress || 0) - 15);
      this.socGain('empathy', 0.5);
      b.pts += add;
      if (b.rank < 10 && b.pts >= NEED[b.rank]) {
        const g = B.gate && B.gate[b.rank + 1];
        if (g && this.socLv(g[0]) < g[1]) { b.pts = NEED[b.rank]; this.log(`${B.icon} Your bond with ${this.bondName(id)} is stuck — you need ${D.SOC[g[0]].name} at level ${g[1]} to go further.`, 'dim'); return; }
        b.pts -= NEED[b.rank]; await this.bondScene(id);
      } else this.log(`${B.icon} ${this.fillName(pickOne(B.fill), id)} (${this.bondName(id)} Rank ${b.rank} · ${b.pts}/${NEED[b.rank] || '—'})`, 'event');
    },
    async bondScene(id) {
      const s = this.s; const B = D.BONDS[id]; const b = this.bond(id); const r = b.rank + 1; const S = B.ranks[r - 1];
      const i = await this.choose(`${B.icon} ${this.bondName(id)} · Rank ${r}`, this.fillName(S.t, id), S.o.map(o => ({ label: this.fillName(o[0], id), desc: '' })), '💞');
      const o = S.o[Math.max(0, i)] || S.o[0];
      b.rank = r; b.pts += o[1];
      if (o[2]) this.log(`💞 ${this.fillName(o[2], id)}`, 'event');
      this.log(`💞 Your bond with ${this.bondName(id)} reached Rank ${r}!`, 'good'); this.io.sfx('ding');
      if (S.romance) {
        if (i === 0) { b.lover = true; this.log(`💕 You and ${this.bondName(id)} are together now.`, 'big'); this.morale(5); }
        else if (i === 1) b.friend = true;
        else { b.pts = 0; b.rank = r - 1; this.log(`${this.bondName(id)} doesn't say anything more. Maybe there'll be another chance.`, 'dim'); return; }
      }
      if (B.abil[r]) { this.log(`✨ Bond ability unlocked: ${B.abil[r]}`, 'sys'); if (id === 'tangtang' && r === 10) Object.keys((this.s.fac || {})).forEach(f => { if (this.facAlive && this.facAlive(f)) this.facRep(f, 10); }); }
      this.points(10 + r * 3, `Bond Rank ${r}`);
    },
    lovers() { return Object.keys(D.BONDS).filter(id => this.bond(id) && this.bond(id).lover && !this.bond(id).gone); },
    // 入过队的人死了或走了：羁绊到此为止，恋人关系也结束（被扣押、住在庇护所的不算）
    bondGoneCheck() {
      const s = this.s; if (!s.bonds) return;
      Object.keys(s.bonds).forEach(id => {
        const b = s.bonds[id], B = D.BONDS[id]; if (!b || !B || b.gone || B.kind === 'family') return;
        const key = B.key || id; const is = m => m && m.key === key;
        if (s.team.some(is) || (s.reserve || []).some(is) || (s.hostages || []).some(h => is(h.m))) { b.met = 1; return; }
        if (b.met) { b.gone = 1; b.lover = false; }
      });
    },

    // ---------------- 每天早上 ----------------
    bondMorning() {
      this.bondGoneCheck();
      const s = this.s; const R = id => this.bondRank(id);
      if (R('tangtang') >= 2 && this.bondMember('tangtang')) this.morale(1);
      if (R('tangtang') >= 6 && this.bondMember('tangtang') && s.morale < 40) this.morale(3);
      if (R('shenye') >= 8 && this.bondMember('shenye')) this.stam(10);
      if (R('family') >= 2 && this.bondMember('family')) this.healAll(2);
      if (R('family') >= 4 && this.bondMember('family')) this.addFood(1);
      if (R('family') >= 8 && this.bondMember('family')) this.morale(2);
      if (this.lovers().some(id => this.bondMember(id) || D.BONDS[id].kind === 'radio')) this.morale(1);
      // 夜莺第一次出现
      if (s.sDay === 6 && !s.flags.nightingale) { s.flags.nightingale = 1; this.log('📻 Late at night, a woman\'s voice comes over the radio: "This is Nightingale. If anyone is listening... please answer." (Action "Spend time")', 'event'); }
      // 平静夜的纸条邀约
      s.today.invite = null;
      if (s.today.night === 'quiet' && Math.random() < 0.3) {
        const L = this.bondList().filter(id => !this.bondWhy(id) && this.bondRank(id) >= 1);
        if (L.length) { const id = pickOne(L); s.today.invite = id; const B = D.BONDS[id];
          this.log(B.kind === 'radio' ? '📻 On the radio, Nightingale says: "Tonight... could you stay and talk for a while?"' : B.kind === 'system' ? '🤖 [Host, if you have time tonight, I\'d like to talk.]' : `📝 There's a note under your pillow: "Meet me on the roof tonight? —${this.bondName(id)}"`, 'event'); }
      }
      // 脚踏两条船
      const lv = this.lovers().filter(id => D.BONDS[id].kind !== 'radio' || true);
      if (lv.length >= 2 && Math.random() < 0.08 && s.sDay - (s.flags.drama || 0) > 10) s.flags.dramaPending = 1;
      // 压力
      this.stressDay();
    },
    async bondAfterMorning() {
      const s = this.s; if (!s.flags.dramaPending) return; s.flags.dramaPending = 0; s.flags.drama = s.sDay;
      const L = this.lovers(); if (L.length < 2) return;
      const names = L.map(id => this.bondName(id));
      const i = await this.choose('Love triangle', `${names.join(' and ')} found out about each other on the same day.\n\nThe air turns ice cold. They're both looking at you.`, L.map(id => ({ label: `Choose ${this.bondName(id)}`, desc: 'The others will be hurt and end things' })).concat([{ label: 'Choose no one', desc: 'Everyone gets hurt' }]), '💔', '_quarrel');
      L.forEach((id, k) => {
        if (k === i) return; const b = this.bond(id); b.lover = false; b.rank = Math.max(1, b.rank - 2); b.pts = 0;
        const m = this.bondMember(id); if (m) { m.stress = Math.min(100, (m.stress || 0) + 35); if (this.loyal) this.loyal(m, -20); }
        this.log(`💔 ${this.bondName(id)}'s bond with you dropped to Rank ${b.rank}.`, 'bad');
      });
      this.morale(-6);
    },

    // ---------------- 压力 ----------------
    stressDay() {
      const s = this.s; const over = this.bedsUsed ? this.bedsUsed() - this.bedsTotal() : 0;
      const calm = (this.bondRank('tangtang') >= 8 && this.bondMember('tangtang') ? 3 : 0) + (this.bondRank('family') >= 6 && this.bondMember('family') ? 5 : 0);
      s.team.forEach(m => {
        let d = Math.random() < 0.6 ? 1 : 0;
        if (over > 0) d += 2; d += this.rationOf().stress || 0; if ((m.tired || 0) >= 60) d += 2;
        if (s.morale < 30) d += 3; if (s.morale >= 70) d -= 1; if (m.hp < m.hpMax * 0.4) d += 2;
        m.stress = clamp((m.stress || 0) + d - calm, 0, 100);
        if (m.stress >= 85 && !m.stressWarn) { m.stressWarn = 1; this.log(`😰 ${m.name} hasn't been right lately: barely talking, sitting up alone at night. (Stress ${Math.round(m.stress)}; talking with them or spending time together helps)`, 'bad'); }
        if (m.stress < 70) m.stressWarn = 0;
      });
    },
    stressAll(n) { this.s.team.forEach(m => { m.stress = clamp((m.stress || 0) + n, 0, 100); }); },
    async stressBreak() {
      const s = this.s; const m = s.team.find(x => (x.stress || 0) >= 100 && !x.iso && !x.away); if (!m) return;
      const i = await this.choose('Breakdown', `${m.icon} ${m.name} finally cracks. They lock themselves in their room and smash everything they can, crying the whole time.`, [
        { label: 'Go in and stay with them', desc: 'Costs 1 of your action points today' + (s.ap < 1 ? ' (no action points left today)' : ''), disabled: s.ap < 1, reason: 'No action points' },
        { label: 'Leave them alone', desc: 'Maybe they\'ll pull through on their own' },
      ], '😭', '_break');
      if (i === 0) { s.ap--; m.stress = 40; this.loyal && this.loyal(m, 10); this.log(`You sit with ${m.name} all afternoon. In the end they fall asleep leaning on you.`, 'good'); return; }
      const r = Math.random();
      if (r < 0.3) { this.dropMember(m); this.morale(-8); this.log(`🚪 The next morning, ${m.name}'s bed is empty. They took nothing with them.`, 'bad'); }
      else if (r < 0.55) { const p = pickOne(s.team.filter(x => x !== m)) || null; if (p) { p.hp = Math.max(1, p.hp - rint(8, 15)); this.log(`👊 ${m.name} and ${p.name} got into a fight; both of them got hurt.`, 'bad'); } m.stress = 60; }
      else { m.stress = 50; this.log(`${m.name} cries all night. At dawn they say: "I'm okay now."`, 'dim'); }
    },
  });

  // ======================= 结识沈夜、唐糖 =======================
  const S = (id, o) => EV.push(Object.assign({ id, phase: 'survival', weight: 0 }, o));
  S('meet_shenye', { icon: '🚕', title: 'The taxi in the alley',
    text: 'A taxi is parked across the alley, headlights still on. The man in the driver\'s seat holds a crowbar; three zombies lie outside the car.\n\nHe looks at you: "There are still people alive around here?"',
    options: [
      { label: '"Come with us."', desc: 'Shen Ye joins (you can grow close — even fall in love)', run: (s, G) => { G.recruit({ key: 'shenye', name: 'Shen Ye', icon: '🚕', hp: 95, combat: 3, skill: 'mechanic', desc: 'Night-shift taxi driver', nature: 'good' }); G.log('Shen Ye drives into your yard. "Tank\'s still half full," he says.', 'good'); } },
      { label: '"Take care of yourself."', desc: '', run: (s, G) => { s.flags.shenyeLater = s.sDay + 6; G.log('He nods and starts the engine.', 'dim'); } },
    ] });
  S('meet_shenye2', { days: [8, 30], weight: 9, icon: '🚕', title: 'That taxi again', cond: s => s.flags.shenyeLater && s.sDay >= s.flags.shenyeLater && !s.team.some(m => m.key === 'shenye'),
    text: 'The taxi shows up again, its doors covered in claw marks. Shen Ye rolls down the window: "...Still taking people?"',
    options: [{ label: '"Get in."', desc: 'Shen Ye joins', run: (s, G) => { s.flags.shenyeLater = 0; G.recruit({ key: 'shenye', name: 'Shen Ye', icon: '🚕', hp: 95, combat: 3, skill: 'mechanic', desc: 'Night-shift taxi driver', nature: 'good' }); } }, { label: 'Shake your head', desc: '', run: (s) => { s.flags.shenyeLater = 0; } }] });
  S('meet_tangtang', { icon: '📱', title: 'The girl talking to her phone',
    text: 'In the convenience store, a girl crouches behind a shelf, whispering into a phone that lost signal long ago: "Fam, I\'m still alive... just kind of hungry."\n\nShe sees you and her eyes light up: "Whoa, a real person!"',
    options: [
      { label: '"Come back with us."', desc: 'Tang Tang joins (you can grow close — even fall in love)', run: (s, G) => { G.recruit({ key: 'tangtang', name: 'Tang Tang', icon: '📱', hp: 80, combat: 1, skill: 'cook', desc: 'Streamer with a small following', nature: 'good' }); G.morale(3); G.log('"Fam, I got rescued!" she tells the black screen.', 'good'); } },
      { label: 'Leave her some food', desc: 'Food -2', run: (s, G) => { G.useFood(2); s.flags.tangLater = s.sDay + 6; G.log('"Thank you! I\'ll remember you!"', 'dim'); } },
    ] });
  S('meet_tangtang2', { days: [10, 35], weight: 9, icon: '📱', title: 'That streamer', cond: s => s.flags.tangLater && s.sDay >= s.flags.tangLater && !s.team.some(m => m.key === 'tangtang'),
    text: 'You run into the girl who talks to her phone again. She\'s thinner, and smiles when she sees you: "Told you we\'d meet again!"',
    options: [{ label: '"Come with us this time."', desc: 'Tang Tang joins', run: (s, G) => { s.flags.tangLater = 0; G.recruit({ key: 'tangtang', name: 'Tang Tang', icon: '📱', hp: 80, combat: 1, skill: 'cook', desc: 'Streamer with a small following', nature: 'good' }); } }, { label: 'Wave goodbye', desc: '', run: (s) => { s.flags.tangLater = 0; } }] });

  // ======================= 包装原有方法 =======================
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  wrap('ensureLong', function (o, a) { o.apply(this, a); const s = this.s; if (!s) return; s.bonds = s.bonds || {}; s.soc = s.soc || {}; s.gender = s.gender || 'x'; });
  wrap('nightAttack', async function (o, a) { const l0 = this.s.stats.nightsLost; const r = await o.apply(this, a); if (this.s && this.s.stats.nightsLost > l0) this.stressAll(6); return r; });
  wrap('longMorning', function (o, a) { const r = o.apply(this, a); if (this.s.phase === 'survival') this.bondMorning(); return r; });
  const _ssd = P.startSurvivalDay;
  P.startSurvivalDay = async function () {
    await _ssd.apply(this, arguments); const s = this.s; if (!s || s.phase !== 'survival') return;
    for (const [id, day] of [['meet_shenye', 3], ['meet_tangtang', 5]]) { if (s.sDay >= day && !s.seen[id] && s.phase === 'survival') { const e = EV.find(x => x.id === id); if (e) await this.runEvent(e); } }
    if (s.phase === 'survival') { await this.bondAfterMorning(); await this.stressBreak(); }
  };
  // 平静夜：赴约
  wrap('quietNight', async function (o, a) {
    const r = await o.apply(this, a); const s = this.s; const id = s.today && s.today.invite;
    if (a[0] === 'quiet' && id && D.BONDS[id] && !this.bondWhy(id)) {
      const i = await this.choose('Tonight\'s date', `${D.BONDS[id].icon} ${this.bondName(id)} is waiting for you.`, [{ label: 'Go', desc: 'A free hangout' }, { label: 'Too tired, not going', desc: 'They\'ll be a little hurt' }], '🌙', '_night');
      if (i === 0) await this.bondTime(id);
      else { const b = this.bond(id); if (b) b.pts = Math.max(0, b.pts - 1); this.log(`${this.bondName(id)} waited for you a long time.`, 'dim'); }
    }
    s.team.forEach(m => { m.stress = Math.max(0, (m.stress || 0) - 5); });
    return r;
  });
  // 社交属性：做什么涨什么
  const ACT_SOC = { scav: ['courage', 0.5], salvage: ['craft', 1], build: ['craft', 1], craft: ['craft', 1], sfort: ['craft', 1], radio: ['knowledge', 2], research: ['knowledge', 3], workshop: ['knowledge', 0.5], heal_: ['knowledge', 0], market: ['charm', 1], drill: ['courage', 1], heal: ['empathy', 1] };
  wrap('act', async function (o, a) {
    const s = this.s; const id = a[0]; const c0 = s && s.counts ? s.counts[id] || 0 : 0;
    const r = await o.apply(this, a);
    if (this.s && this.s.counts && (this.s.counts[id] || 0) > c0) { const g = ACT_SOC[id]; if (g) this.socGain(g[0], g[1]); if (id.indexOf('npc_') === 0) this.socGain('charm', 1); }
    return r;
  });
  wrap('doClear', async function (o, a) { const r = await o.apply(this, a); if (r) this.socGain('courage', 1.5); return r; });
  wrap('facTrade', async function (o, a) { const t0 = (this.fac(a[0]) || {}).tday; const r = await o.apply(this, a); if ((this.fac(a[0]) || {}).tday !== t0) this.socGain('charm', 1); return r; });
  wrap('facQuestDone', function (o, a) { const r = o.apply(this, a); this.socGain('charm', 1); if (this.bondRank('nightingale') >= 8) this.facRep(a[0], 4); return r; });
  wrap('repair', function (o, a) { const p0 = this.count('parts'); const r = o.apply(this, a); if (this.count('parts') < p0) this.socGain('craft', 1); return r; });
  wrap('memberAct', async function (o, a) {
    const m = this.memUid(a[0]); const t0 = this.s.today && this.s.today['talk_' + a[0]];
    const r = await o.apply(this, a);
    if (a[1] === 'talk' && m && !t0 && this.s.today['talk_' + a[0]]) { m.stress = Math.max(0, (m.stress || 0) - 8); if (!this.s.today.talkXp) { this.s.today.talkXp = 1; this.socGain('empathy', 0.5); } }
    return r;
  });
  wrap('checkDeath', async function (o, a) { const n0 = this.s.team.length; const r = await o.apply(this, a); if (this.s && this.s.team.length < n0 && this.s.phase === 'survival') this.stressAll(12); return r; });
  // 羁绊能力
  wrap('scavDanger', function (o, a) { return Math.round(o.apply(this, a) * (this.bondRank('shenye') >= 2 && this.bondMember('shenye') ? 0.95 : 1)); });
  wrap('tripPower', function (o, a) { return o.apply(this, a) + (this.bondRank('shenye') >= 4 && this.bondMember('shenye') ? 10 : 0); });
  wrap('squadPower', function (o, a) { return o.apply(this, a) + (this.bondRank('shenye') >= 6 && this.bondMember('shenye') ? 10 : 0); });
  wrap('threatDanger', function (o, a) { return Math.round(o.apply(this, a) * (this.bondRank('nightingale') >= 6 ? 0.9 : 1)); });
  wrap('planNight', function (o, a) {
    o.apply(this, a); const s = this.s; const t = s.today.night; const n = this.bondRank('nightingale');
    if (t === 'tide' && n >= 2) s.tonight = Math.round(s.tonight * 0.95);
    if ((t === 'raid' || t === 'tide') && n >= 4) s.tonight = Math.round(s.tonight * 0.95);
  });
  wrap('facRep', function (o, a) { if (a[1] > 0 && this.bondRank('tangtang') >= 4 && this.bondMember('tangtang')) a[1] = a[1] + 1; return o.apply(this, a); });
  wrap('points', function (o, a) { if (a[0] > 0 && this.bondRank('system') >= 2) a[0] = Math.round(a[0] * 1.1); return o.apply(this, a); });
  wrap('shopPrice', function (o, a) { return Math.round(o.apply(this, a) * (this.s && this.bondRank('system') >= 4 ? 0.9 : 1)); });
  wrap('gainCores', function (o, a) { if ((a[2] || 1) === 1 && a[0] > 0 && this.bondRank('system') >= 6 && Math.random() < 0.3) a[0] = a[0] + 1; return o.apply(this, a); });
  wrap('spaceSlots', function (o, a) { return o.apply(this, a) + (this.bondRank('system') >= 8 ? 1 : 0); });
  wrap('hurt', function (o, a) {
    if ((a[0] === 'player' || a[0] === 0) && (a[2] === 'zombie' || a[2] === 'fight') && this.s && this.s.phase === 'survival' && this.lovers().some(id => this.bondMember(id))) a[1] = Math.round(a[1] * 0.85);
    return o.apply(this, a);
  });
  wrap('score', function (o, a) {
    const r = o.apply(this, a); const ranks = Object.keys(D.BONDS).reduce((t, id) => t + this.bondRank(id), 0);
    const full = Object.keys(D.BONDS).filter(id => this.bondRank(id) >= 10);
    const pts = ranks * 3 + full.reduce((t, id) => t + (id === 'system' ? 100 : 80), 0);
    if (pts) { r.parts.splice(r.parts.length - 1, 0, ['Bond', ranks, pts]); r.total += pts; r.grade = this.gradeOf(r.total); }
    return r;
  });
})(typeof window !== 'undefined' ? window : globalThis);
