/* 第二批羁绊：白鹭（兽医，可恋爱）、温岚（铁卫军军医，可恋爱，Rank 8 可能叛逃加入）、阿木（听不见的修车工）。
 * 在 story.js 之后加载。
 */
(function (root) {
  'use strict';
  const D = root.GameData;
  const P = root.GameEngine.prototype;
  Object.assign(D.BONDS, {
    bailu: { name: 'Bai Lu', icon: '🐕', kind: 'member', key: 'bailu', romance: true, likes: ['candy', 'coffee'], gate: { 4: ['empathy', 2] },
      desc: 'A vet with a dog named "Dahuang". More patient with animals than with people.',
      abil: { 2: 'Healing hands: whole team health every day +2', 4: 'Dahuang on guard: defense +5', 6: 'Disinfect: infected teammates have a 10% chance a day to recover', 8: 'Reassurance: team stress every day -2', 10: '"Dahuang is family too": ending score +80' },
      fill: ['Bai Lu brushes Dahuang, who grunts happily.', 'Bai Lu teaches you to stitch a wound. "People and dogs aren\'t that different."', 'Dahuang brings you a shoe. Bai Lu laughs and says he wants you to play.', 'Bai Lu sketches everyone\'s injuries in a notebook, like drawing a map.'],
      ranks: [
        { t: 'Bai Lu is bandaging a stray cat. She frowns when she sees you: "Not too close. She\'s scared of strangers."', o: [['I\'ll just watch from here.', 2, 'The cat slowly stops trembling. Bai Lu glances at you: "You\'re patient."'], ['It\'s just a cat.', 0, '"A cat is a life too."'], ['Need a hand?', 1, '"Hold her back legs. Gently."']] },
        { t: 'Dahuang barks at the door all night. In the morning you find a hole zombies dug under the wall.\n"He saved everyone," Bai Lu says, patting Dahuang\'s head.', o: [['Give Dahuang an extra drumstick.', 2, 'Dahuang nearly wags his tail off, and Bai Lu laughs out loud.'], ['Good dog.', 1, 'Bai Lu nods.'], ['The dog eats food too...', 0, 'Bai Lu gives her own share to Dahuang.']] },
        { t: 'Bai Lu says she used to run a pet clinic. "On the last day, none of the owners came. I let out every animal I could."', o: [['You did the right thing.', 2, '"...I keep wondering where they are now."'], ['And the rest?', 1, 'She doesn\'t answer.'], ['Just look after the people now.', 0, '"People are animals too," she says flatly.']] },
        { t: ' (Needs Empathy 2) A teammate is delirious with fever, and Bai Lu sits up with him all night. By dawn she\'s fallen asleep against the wall.', o: [['Put a blanket over her', 2, 'You sit beside her and keep watch for the rest of the night.'], ['Wake her and send her to bed', 1, '"...Thanks," she mumbles.'], ['Let her sleep', 1, 'Dahuang lies at her feet, keeping watch for you.']] },
        { t: 'Bai Lu finds an old ultrasound machine and spends half a day fixing it. "If anyone gets pregnant..." she says, "there\'ll be new life even now."', o: [['That would be the best news.', 2, 'It\'s the warmest smile she\'s ever given you.'], ['Who\'d dare have a baby now?', 1, '"Life doesn\'t wait until you\'re ready."'], ['Don\'t waste the power.', 0, 'She quietly switches the machine off.']] },
        { t: 'Dahuang gets bitten by a zombie. Bai Lu holds him, her hands shaking.\n"Do dogs... turn too?"', o: [['I\'ll keep watch over him with you.', 2, 'Three days later, Dahuang hasn\'t turned. Bai Lu holds him and cries for a long time.'], ['Put him in isolation.', 1, 'She nods, eyes red.'], ['Better to end it quickly.', 0, 'She glares at you.']] },
        { t: 'Bai Lu talks about her ex: "He said I loved animals more than him." She smiles. "He was right."', o: [['That\'s because he didn\'t understand you.', 2, '"...And do you?"'], ['Animals don\'t lie.', 1, '"Exactly."'], ['You are a bit cold.', 0, 'She doesn\'t say anything more.']] },
        { t: 'At night, Bai Lu and Dahuang sit on the roof.\n"Dahuang likes you," she says. "He doesn\'t like many people."\n"...Neither do I."', o: [['I like you too.', 2, ''], ['The three of us are family.', 2, ''], ['Dahuang\'s watching us.', 0, '']], romance: true },
        { t: 'Bai Lu makes Dahuang a wooden name tag. On the back, three names: Bai Lu, Dahuang, and you.', o: [['I\'ll wear it.', 2, 'She hangs a matching one around your neck.'], ['Why am I on it?', 1, '"Because you\'re one of us."'], ['That\'s childish.', 0, 'She takes the tag back.']] },
        { t: 'Bai Lu hands you her veterinary license: "This used to be the thing I was proudest of. Now... it\'s you."\nDahuang snores at your feet.\n\n[Bond maxed: Bai Lu]', o: [['Let\'s survive together, with Dahuang.', 3, '"Mm." Dahuang barks, as if agreeing.'], ['Thank you, Bai Lu.', 2, 'She leans on your shoulder and says nothing.']] },
      ] },
    wenlan: { name: 'Wen Lan', icon: '💉', kind: 'contact', romance: true, likes: [], gate: { 5: ['courage', 3] },
      desc: 'An Iron Guard army medic who secretly gets medicine to refugees hidden in the camp. You can only meet at night.',
      abil: { 2: 'Inside contact: Iron Guard relations rise faster', 4: 'Medicine run: sneaks you 1 box of antibiotics every 5 days', 6: 'Cover: the Iron Guard won\'t raid you', 8: 'Defection: she may leave the Iron Guard and join you', 10: '"White coat": ending score +80' },
      fill: ['Wen Lan passes you a note through the wire fence: "All quiet tonight."', 'Wen Lan teaches you to tell medicines apart: which ones save lives, which ones are fake.', 'You meet in an abandoned pharmacy and talk for five minutes.', 'There\'s blood on Wen Lan\'s uniform. She says it isn\'t hers.'],
      ranks: [
        { t: 'Wen Lan is waiting at the meeting place, cap pulled low.\n"I only have ten minutes," she says. "Three kids in the refugee camp have a fever."', o: [['What can I do?', 2, 'She looks at you, and her eyes soften: "You\'re already doing it."'], ['This is dangerous for you.', 1, '"I know."'], ['That\'s the Iron Guard\'s problem.', 0, '"The Iron Guard doesn\'t care."']] },
        { t: 'Wen Lan says she enlisted because her family was poor. "I wanted to be a doctor. The army paid for school."\n"And now?"\n"Now I\'m the only one still being a doctor."', o: [['You\'re a good doctor.', 2, 'She looks down and smiles a little.'], ['Is it worth it?', 1, '"I don\'t know."'], ['You could leave.', 0, '"And what happens to those people if I do?"']] },
        { t: 'Huo Tie nearly catches Wen Lan stealing medicine. She only gets away because you warned her.', o: [['Let\'s meet somewhere else next time.', 2, '"You think of everything," she says.'], ['You have to be careful.', 1, '"Mm."'], ['I don\'t want to get dragged into this.', 0, 'She pauses, then nods: "Understood."']] },
        { t: 'Wen Lan sneaks you into the refugee camp. Over a hundred people crammed into a warehouse; the children run to her and hug her legs.', o: [['They love you.', 2, '"I love them too," she says. "That\'s why I can\'t leave."'], ['So many people...', 1, '"Yes. There\'s never enough medicine."'], ['We can\'t help everyone.', 0, '"Then we help one at a time."']] },
        { t: ' (Needs Courage 3) A patrol blocks your way. You step in front of Wen Lan and spin a lie. They leave.\nWen Lan\'s hands are shaking.', o: [['It\'s okay. I\'m here.', 2, 'She holds your hand and doesn\'t let go for a long time.'], ['That scared me half to death.', 1, '"Me too." She laughs.'], ['Don\'t bring me next time.', 0, 'She lets go of your hand.']] },
        { t: 'Wen Lan asks: "If the Iron Guard ever attacks your base, which side should I be on?"', o: [['Your own side.', 2, '"...You really think so?"'], ['My side, of course.', 1, 'She doesn\'t answer.'], ['That\'s for you to decide.', 1, '"I already have."']] },
        { t: 'It\'s Wen Lan\'s birthday. You find a candle in the ruins and stick it in a ration biscuit.\n"I\'ve forgotten how old I am." She blows out the candle.', o: [['What did you wish for?', 2, '"It won\'t come true if I tell you." She looks at you and blushes.'], ['Happy birthday.', 2, 'She hugs you, then quickly lets go.'], ['Make it last.', 0, 'She smiles and breaks the biscuit in half for you.']] },
        { t: 'Wen Lan folds her uniform neatly and lays it in front of you.\n"I want to leave the Iron Guard," she says. "Bring whatever medicine I can carry, and come to you."\n"If you\'ll take me in... take my heart in too."', o: [['I\'ve been waiting for this.', 2, ''], ['Come. We\'ll look after everyone together.', 2, ''], ['...Let\'s wait a bit longer.', 0, '']], romance: true },
        { t: 'Wen Lan opens a tiny clinic in the base. A sign hangs at the door: "Wherever you\'re from, you can be treated here."', o: [['That\'s a good sign.', 2, '"You taught me that," she says.'], ['It\'ll bring trouble.', 1, '"Then let trouble come."'], ['We don\'t have enough for ourselves.', 0, 'She says nothing and takes the sign down.']] },
        { t: 'Wen Lan presses an Iron Guard badge into your palm: "They gave me this the day I enlisted. Now I want to give it to someone who deserves it."\n\n[Bond maxed: Wen Lan]', o: [['I\'ll keep it safe.', 3, '"I know you will."'], ['You don\'t need it any more.', 2, 'She smiles: "Right. I have you."']] },
      ] },
    amu: { name: 'A-Mu', icon: '🔧', kind: 'member', key: 'amu', romance: false, likes: ['coffee', 'cigarette'], gate: { 4: ['craft', 2] },
      desc: 'A deaf mechanic who speaks in sign language. He can turn a heap of scrap into something useful.',
      abil: { 2: 'Skilled hands: repairs +20%', 4: 'Waste not: processing scrap takes 1 less pile', 6: 'Modifications: 30% chance a day of extra output from production buildings', 8: 'Armed: clearing squad strength +8', 10: '"A silent promise": ending score +80' },
      fill: ['A-Mu sketches a generator modification on paper and gives you a thumbs-up.', 'You learn a new sign: "thank you". A-Mu beams.', 'A-Mu fixes a broken radio, though he can\'t hear it. He presses it into your hands.', 'A-Mu tapes a note to an engine: "Don\'t touch, it bites," with a smiley face underneath.'],
      ranks: [
        { t: 'A-Mu hands you a note: "You\'re the first person who hasn\'t shouted at me."', o: [['Write: "We\'ll take our time."', 2, 'He nods seriously and pockets the note.'], ['Give a thumbs-up', 1, 'He gives you a thumbs-up back.'], [' (Loudly) Hello!', 0, 'He watches your lips, a little confused.']] },
        { t: 'A-Mu teaches you sign language. The first word is "friend": two index fingers hooked together.', o: [['Sign: "friend"', 2, 'He hooks his finger firmly around yours.'], ['This is hard.', 1, 'He patiently signs it again.'], ['I\'ll stick to writing.', 0, 'He nods and lowers his hands.']] },
        { t: 'A-Mu fixes the old truck everyone said was beyond saving. He sits in the driver\'s seat, happy as a kid.', o: [['Write: "You\'re a genius!"', 2, 'His ears turn red.'], ['Pat him on the shoulder', 2, 'He gives you a bear hug.'], ['Enough fuel?', 0, 'He points to the empty gauge and sighs.']] },
        { t: ' (Needs Craft 2) A-Mu wants to build a furnace that melts scrap into steel, and needs someone to hold the parts. You work on it all day.', o: [['It works!', 2, 'The furnace lights. A-Mu smears soot across your face.'], ['My hands are blistered...', 1, 'He wraps them in strips of cloth.'], ['I\'ll go do something else.', 0, 'He works on it alone until midnight.']] },
        { t: 'Someone complains that A-Mu is "deaf and dumb and useless". A-Mu can\'t read what they say, but he reads their faces.', o: [['Stand up for him', 2, 'That night, A-Mu writes you a long letter.'], ['Write: "Ignore them."', 1, 'He nods and goes back to work.'], ['Pretend you didn\'t see', 0, 'He doesn\'t look up all day.']] },
        { t: 'A-Mu writes: "I had a fever as a kid and it took my hearing. My mom cried for a long time. But I think quiet is nice."', o: [['Write: "Where\'s your mom now?"', 2, 'He writes for a long time: "I don\'t know. I look for her every day."'], ['Write: "Quiet really is nice."', 1, 'He smiles.'], ['Write: "That\'s a shame."', 0, 'He crumples the paper into a ball.']] },
        { t: 'A-Mu gives you a little tin figure. Its hands are two index fingers hooked together.', o: [['Sign: "friend"', 2, 'He nods hard, eyes shining.'], ['Write: "Thank you, I\'ll keep it safe."', 2, 'He pats the tin figure on the head.'], ['What\'s the point of that?', 0, 'He takes the tin figure back.']] },
        { t: 'On the night of the horde tide, A-Mu couldn\'t hear the alarm. You ran over and pulled him back.\nAt dawn he writes: "From now on, you\'re my ears."', o: [['Write: "And you\'re my hands."', 2, 'He smiles and signs "friend", then "brother".'], ['Pat him on the back', 1, 'He hugs you.'], ['Write: "Be careful next time."', 1, 'He nods.']] },
        { t: 'A-Mu draws a picture: a little yard with a repair shop, lots of people standing at the door.\n"When the apocalypse is over," he writes, "I want to open a shop like this. You\'ll all come."', o: [['Write: "I\'ll be there."', 2, 'He pins the drawing to the wall.'], ['Write: "I\'ll help you open it."', 2, 'He grips your hand hard.'], ['Write: "That\'s a long way off."', 0, 'He puts the drawing away.']] },
        { t: 'A-Mu forges you a knife from his best parts. On the handle, two hooked fingers are carved.\nHe signs a phrase it took you a long time to learn: "Thank you for hearing me."\n\n[Bond maxed: A-Mu]', o: [['Sign: "Thank you for letting me see."', 3, 'Tears roll down A-Mu\'s face. He laughs and hugs you hard.'], ['Take the knife and nod solemnly', 2, 'He nods back just as solemnly.']] },
      ] },
  });

  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o, arguments); }; };
  wrap('bondOpen', function (o, a) { if (a[0] === 'wenlan') return !!(this.s.flags.wenlan) && !this.s.flags.wenlanGone; return o.apply(this, a); });
  wrap('bondWhy', function (o, a) { if (a[0] === 'wenlan' && !this.bondOpen('wenlan')) return 'Around day 55, someone in the Iron Guard will come looking for you'; return o.apply(this, a); });
  wrap('bondMember', function (o, a) { if (a[0] === 'wenlan') return this.s.team.find(m => m.key === 'wenlan') || null; return o.apply(this, a); });
  wrap('bondScene', async function (o, a) {
    const r = await o.apply(this, a); const id = a[0]; const s = this.s; const b = this.bond(id);
    if (id === 'wenlan' && b && b.rank === 8 && (b.lover || b.friend) && !s.team.some(m => m.key === 'wenlan')) {
      this.recruit({ key: 'wenlan', name: 'Wen Lan', icon: '💉', hp: 85, combat: 2, skill: 'medic', desc: 'Former Iron Guard medic', nature: 'good' });
      this.add('antibiotic', 2); this.add('firstaid', 2);
      if (this.facAlive && this.facAlive('iron')) this.facRep('iron', -15, 'their medic deserted');
      this.log('Wen Lan takes off her uniform and walks into your base with two crates of medicine.', 'big');
    }
    return r;
  });
  wrap('bondMorning', function (o, a) {
    const r = o.apply(this, a); const s = this.s; const R = id => this.bondRank(id);
    if (R('bailu') >= 2 && this.bondMember('bailu')) this.healAll(2);
    if (R('bailu') >= 6 && this.bondMember('bailu')) s.team.forEach(m => { if (m.infected && Math.random() < 0.1) { m.infected = 0; this.log(`🐕 Bai Lu cured ${m.name}'s infection.`, 'good'); } });
    if (R('bailu') >= 8 && this.bondMember('bailu')) s.team.forEach(m => { m.stress = Math.max(0, (m.stress || 0) - 2); });
    if (R('wenlan') >= 4 && s.sDay % 5 === 0 && !this.bondMember('wenlan')) { this.add('antibiotic', 1); this.log('💉 Wen Lan had someone deliver a box of antibiotics.', 'good'); }
    if (R('amu') >= 6 && this.bondMember('amu') && Math.random() < 0.3 && ['sawmill', 'furnace', 'kiln'].some(k => s.builds && s.builds[k])) { this.add('scrap', 2); this.log('🔧 A-Mu tweaked the production buildings: 2 extra piles of scrap today.', 'dim'); }
    return r;
  });
  wrap('defenseParts', function (o, a) { const p = o.apply(this, a); if (this.s && this.s.bonds && this.bondRank('bailu') >= 4 && this.bondMember('bailu')) p.extra += 5; return p; });
  wrap('repairAmt', function (o, a) { return Math.round(o.apply(this, a) * (this.bondRank('amu') >= 2 && this.bondMember('amu') ? 1.2 : 1)); });
  wrap('scrapRate', function (o, a) { const r = o.apply(this, a); return r && this.bondRank('amu') >= 4 && this.bondMember('amu') ? Math.max(2, r - 1) : r; });
  wrap('squadPower', function (o, a) { return o.apply(this, a) + (this.bondRank('amu') >= 8 && this.bondMember('amu') ? 8 : 0); });
  wrap('facRep', function (o, a) { if (a[0] === 'iron' && a[1] > 0 && this.bondRank('wenlan') >= 2) a[1] = a[1] + 2; return o.apply(this, a); });
  wrap('planNight', function (o, a) { o.apply(this, a); const s = this.s; if (s.today.night === 'human' && s.today.raider === 'iron' && this.bondRank('wenlan') >= 6) { s.today.night = 'harass'; this.log('💉 Wen Lan sent word ahead: the Iron Guard meant to come tonight, but she stopped them.', 'good'); } });
})(typeof window !== 'undefined' ? window : globalThis);
