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
    courage:   { name: '胆量', icon: '💪', lv: ['普通人', '敢走夜路', '不怕血', '无畏', '传说中的狠人'] },
    empathy:   { name: '同理心', icon: '💗', lv: ['还行', '会倾听', '温柔', '能读懂人心', '圣人'] },
    knowledge: { name: '学识', icon: '📚', lv: ['常识', '懂点门道', '博学', '专家', '活百科'] },
    charm:     { name: '口才', icon: '🗣️', lv: ['普通', '会说话', '能说会道', '舌灿莲花', '一言九鼎'] },
    craft:     { name: '手艺', icon: '🔧', lv: ['笨手笨脚', '能修修补补', '巧手', '匠人', '大师'] },
  };
  const SOC_XP = [0, 10, 25, 50, 85];

  // ======================= 羁绊 =======================
  // need[r]：从 Rank r 升到 r+1 要几点
  const NEED = [1, 2, 3, 3, 4, 4, 5, 5, 6, 6];
  D.BONDS = {
    shenye: { name: '沈夜', icon: '🚕', kind: 'member', key: 'shenye', romance: true, likes: ['coffee', 'cigarette'], gate: { 5: ['courage', 3] },
      desc: '夜班出租车司机。话少，记得城里每一条小路。',
      abil: { 2: '认路：搜刮的危险度 -5%', 4: '老司机：远征队战力 +10', 6: '夜路：清剿小队战力 +10', 8: '夜里不睡：每天早上体力 +10', 10: '「最后一班夜车」：结局评分 +80' },
      fill: ['沈夜在擦他那辆出租车的后视镜，擦了很久。', '你们一起坐在车顶上，看远处的火光。他什么也没说，你也没有。', '沈夜教你怎么听发动机的声音判断毛病。', '他把一张旧地图摊开，上面用红笔圈了几十个地方。'],
      ranks: [
        { t: '沈夜在车库里修车，手上全是油。你递过去一把扳手，他愣了一下才接。\n「谢了。」他说，「我不太会跟人说话。」', o: [['没事，我也不太会。', 2, '他嘴角动了一下，像是笑了。'], ['那就别说，修车吧。', 1, '他点点头，继续拧螺丝。'], ['你得学着点。', 0, '他没接话。']] },
        { t: '半夜，你看见沈夜一个人坐在门口抽烟。\n「睡不着。」他说，「以前这个点，我正在跑夜班。」', o: [['跑夜班的时候，你都在想什么？', 2, '「想……下一个乘客会去哪儿。」他看着烟头，「挺傻的吧。」'], ['我陪你坐一会儿。', 2, '他往旁边挪了挪，给你让出位置。'], ['早点睡，明天还有活。', 0, '「嗯。」他把烟掐了。']] },
        { t: '沈夜说起他最后一单生意：一个女孩，要去火车站，说要回老家。\n「我把她送到了。后来……火车站第二天就沦陷了。」', o: [['那不是你的错。', 1, '「我知道。」他说，「可我总在想。」'], ['你把她送到了，这就够了。', 2, '他沉默了很久，「……谢谢。」'], ['别想了，想也没用。', 0, '他点点头，不再说下去。']] },
        { t: '你们一起出去找汽油。回来的路上，一群丧尸堵住了巷子，沈夜一脚油门，带着你从另一条小路绕了出去。\n「这条路，只有跑夜车的人知道。」', o: [['你开车的样子挺帅的。', 2, '他咳嗽了一声，耳朵有点红。'], ['以后出门都带上你。', 1, '「行啊。」'], ['下次别这么冒险。', 0, '「不冒险，就出不来。」']] },
        { t: '（需要胆量 3）沈夜问你：「你敢跟我去城北吗？那边有个加油站，没人敢去。」\n你们在加油站里撞见了一只巨尸。你们活着出来了，满身是血，却笑得停不下来。', o: [['刚才吓死我了。', 1, '「我也是。」他第一次笑出了声。'], ['跟你一起，我不怕。', 2, '他看了你一眼，没说话，但那一眼你记了很久。'], ['下次我自己来。', 0, '「别逞强。」']] },
        { t: '沈夜从车里翻出一盘磁带，放进了老旧的录音机。是一首很老的情歌。\n「我爸以前爱听这个。」他说，「他也是开出租的。」', o: [['你爸是个什么样的人？', 2, '他讲了一个晚上。你第一次听他说这么多话。'], ['这歌挺好听的。', 1, '他把音量调大了一点。'], ['省点电吧。', 0, '他默默按了停止键。']] },
        { t: '有个队员说沈夜「阴沉，不合群」。沈夜听见了，什么也没说，转身走了。\n你在车库找到他。', o: [['他们不了解你。我了解。', 2, '「……你真这么觉得？」'], ['你要不也试着跟大家多说说话？', 1, '「我试试。」'], ['别往心里去。', 1, '他点点头。']] },
        { t: '沈夜把车钥匙放在你手里。\n「如果有一天守不住了，开这辆车走。油是满的，后备箱里有吃的。」\n「那你呢？」\n「我……想和你一起走。如果你愿意的话。」', o: [['我愿意。', 2, ''], ['我们会一起走的，好兄弟。', 2, ''], ['先别说这种话。', 0, '']], romance: true },
        { t: '暴雨夜。沈夜开着车带你在空无一人的高架桥上兜了一圈，车灯照着雨幕。\n「以前这里永远堵车。」他说，「现在整座城都是我们的。」', o: [['那就慢慢开。', 2, '他把车速放到了最慢。'], ['开快点！', 1, '他一脚油门，你们在雨里大笑。'], ['太危险了，回去吧。', 0, '他调转车头。']] },
        { t: '沈夜给你看他画的地图：从据点到城外，每一条能走的路，每一个能躲的地方，都标得清清楚楚。\n「这是我的全部家当。」他说，「现在是你的了。」\n\n【羁绊满级：沈夜】', o: [['我们一起把它走完。', 3, '「好。」他说，「最后一班夜车，我载你。」'], ['谢谢你，沈夜。', 2, '他笑了，那种很轻、很真的笑。']] },
      ] },
    tangtang: { name: '唐糖', icon: '📱', kind: 'member', key: 'tangtang', romance: true, likes: ['candy', 'honey', 'chocolate'], gate: { 4: ['charm', 2] },
      desc: '小有名气的主播，乐天派。手机早就没信号了，可她还在对着镜头说话。',
      abil: { 2: '元气：每天士气 +1', 4: '人缘：和势力的关系涨得更快', 6: '打气：士气低于 40 时每天 +3', 8: '陪伴：全队压力每天 -3', 10: '「全城直播」：所有势力关系 +10；结局评分 +80' },
      fill: ['唐糖对着没信号的手机录视频：「家人们，今天也活下来了！」', '唐糖给大家化了个妆，说「末日也要好看」。连刘警官都被涂了口红。', '她拉你一起跳了一段很蠢的舞。很蠢，但大家都笑了。', '唐糖在墙上画了一个巨大的笑脸。'],
      ranks: [
        { t: '唐糖举着手机对你：「这位就是传说中的『预言家』！来，跟家人们打个招呼！」\n手机屏幕是黑的。', o: [['大家好，我是预言家。', 2, '「哇，好配合！」她笑得前仰后合。'], ['手机都没电了……', 1, '「嘘——观众听得见的！」'], ['别闹了。', 0, '她吐了吐舌头，把手机收了起来。']] },
        { t: '你在楼梯间撞见唐糖一个人在哭。看见你，她马上擦了擦脸：「啊，眼睛进沙子了。」', o: [['想哭就哭吧，我不看。', 2, '她靠着你的肩膀，哭了很久。'], ['发生什么了？', 1, '「……没什么，就是想我妈了。」'], ['那我先走了。', 0, '「嗯。」她小声说。']] },
        { t: '唐糖说她以前一天播十个小时，「就为了让大家开心。可是有时候，我自己一点都不开心。」', o: [['那现在呢？', 2, '「现在……」她想了想，「好像有一点真的开心了。」'], ['你不用一直开心的。', 2, '她愣住了，然后笑了：「从来没人跟我这么说过。」'], ['大家都不容易。', 1, '「是啊。」']] },
        { t: '（需要口才 2）唐糖拉着你去跟隔壁势力谈交换物资：「你负责讲道理，我负责卖萌！」\n交换很成功。回来的路上，她哼着歌。', o: [['我们配合得不错嘛。', 2, '「黄金搭档！」她伸出手，你们击了个掌。'], ['你卖萌那段有点过了。', 1, '「哪有！」她瞪了你一眼。'], ['下次我自己去就行。', 0, '她撇了撇嘴。']] },
        { t: '唐糖翻出了她以前直播的截图，粉丝最多的时候有八十万人在看。\n「你说，那些人现在还活着吗？」', o: [['总有人活着的，就像我们。', 2, '「嗯……那我得继续播，说不定他们能看到呢。」'], ['不知道。', 1, '她叹了口气。'], ['别想那些了。', 0, '她把截图收了起来。']] },
        { t: '有人说唐糖「整天嘻嘻哈哈，一点用都没有」。她听见了，笑着说「对呀」。\n可是那天晚上，她把自己的口粮分给了生病的人。', o: [['我看见了。你很好。', 2, '她的眼眶一下子红了。'], ['别在意那些话。', 1, '「我才不在意呢。」她笑。'], ['你自己也要吃饱。', 1, '「知道啦！」']] },
        { t: '唐糖要给大家办一场「末日晚会」：唱歌、讲笑话、抽奖（奖品是一包辣条）。她让你当主持。', o: [['好！我来！', 2, '那天晚上，所有人都笑得像以前一样。'], ['我不擅长这个……', 1, '「有我在！」她把话筒塞给你。'], ['太浪费物资了。', 0, '她的笑容僵了一下。']] },
        { t: '晚会散了，唐糖拉着你坐在天台上。\n「我好像……不太会说真心话。」她看着你，「可是有一句是真的：我喜欢待在你身边。」', o: [['我也喜欢你。', 2, ''], ['你是我最好的朋友。', 2, ''], ['……今晚风有点大，回去吧。', 0, '']], romance: true },
        { t: '唐糖用最后一点电量，录了一段视频，说要「留给以后的人看」。\n「镜头前面，要说点什么吗？」', o: [['我们还活着，而且过得不错。', 2, '「完美！」她按下了保存。'], ['你来说吧，你说得好。', 1, '她对着镜头讲了很久。'], ['没什么好说的。', 0, '她默默关掉了手机。']] },
        { t: '唐糖把手机递给你：「这是我最后一次直播。观众只有一个人。」\n屏幕亮着，镜头对着你。\n「谢谢你，让我不用一直假装开心。」\n\n【羁绊满级：唐糖】', o: [['我会一直看你的直播。', 3, '她笑了，眼泪掉在屏幕上。'], ['以后不用再演了。', 2, '「嗯。」她说，「以后都是真的。」']] },
      ] },
    nightingale: { name: '夜莺', icon: '📻', kind: 'radio', romance: true, likes: [], gate: { 3: ['knowledge', 2], 7: ['knowledge', 4] },
      desc: '电台里的女声。每天深夜准时出现，没人知道她在哪儿。',
      abil: { 2: '尸潮预报：尸潮夜的尸群弱 5%', 4: '夜袭预警：夜袭和尸潮再弱 5%', 6: '情报：地图威胁的危险度 -10%', 8: '牵线：完成势力委托时关系多涨', 10: '「她的坐标」：结局评分 +80（第四幕能见到她）' },
      fill: ['收音机里，夜莺念了一段天气预报，最后加了一句：「明天也要活着。」', '夜莺放了一首钢琴曲。信号很差，断断续续的，你一直听到结束。', '你对着麦克风讲了今天发生的事。过了很久，那边回了一句：「收到。」', '夜莺报了一串数字，像是坐标，又像是密码。'],
      ranks: [
        { t: '深夜，收音机里传来一个女声：「这里是夜莺。如果有人在听……请回答。」\n你按下了通话键。', o: [['我在听。', 2, '那边沉默了几秒：「……终于有人回答了。」'], ['你是谁？', 1, '「我说了，我是夜莺。」'], ['（没说话，又松开了）', 0, '「……又是杂音吗。」她叹了口气。']] },
        { t: '夜莺说，她每天晚上都在这个频段念一遍幸存者名单，「万一有人在找他们的家人呢」。', o: [['我能帮你记下来吗？', 2, '「……谢谢。你是第一个这么说的人。」'], ['你一个人吗？', 1, '「暂时。」她没有多说。'], ['这有什么用？', 0, '「对你没用。对别人可能有。」']] },
        { t: '（需要学识 2）夜莺发来一段奇怪的杂音。你花了一晚上，才把它解成了一张简单的地图。\n「你解开了？」她的声音里第一次有了笑意。', o: [['小意思。', 1, '「骗人，你肯定熬了一整夜。」'], ['你在测试我？', 2, '「嗯。我得确定……你值得信任。」'], ['下次直接说吧。', 0, '「有人在监听这个频段。」']] },
        { t: '夜莺告诉你，她以前是电台的夜间主持人。「整座城的失眠的人，都是我的听众。」\n「现在呢？」\n「现在……只剩你一个。」', o: [['那我就当你最忠实的听众。', 2, '那边很久没有声音。然后：「……好。」'], ['会有更多人的。', 1, '「希望吧。」'], ['那你该换个频道了。', 0, '「……」']] },
        { t: '夜莺的信号突然中断了一整天。第二天深夜，她才回来：「抱歉……有人找到了我的位置，我搬了家。」', o: [['你安全吗？告诉我你在哪儿！', 1, '「不行。这样对你更危险。」'], ['你没事就好。', 2, '「……你担心我？」'], ['下次提前说一声。', 1, '「我尽量。」']] },
        { t: '夜莺为你点了一首歌。「这首歌，是我以前每天开播放的第一首。」\n很老的歌，女声唱着：「天亮以前，请你别睡。」', o: [['我会一直醒着听你的节目。', 2, '「傻瓜。」她轻轻笑了。'], ['挺好听的。', 1, '「嗯。」'], ['省点电。', 0, '她关掉了音乐。']] },
        { t: '（需要学识 4）夜莺说出了一个秘密：她在研究所待过，那里的人在做一个叫「#0427」的实验。\n「我逃出来的时候，带走了一些东西。」', o: [['你带走了什么？', 1, '「……现在还不能说。」'], ['不管你是谁，我都信你。', 2, '那边的呼吸声停了一下。「……谢谢。」'], ['你在利用我？', 0, '「如果我是呢？」她挂断了。']] },
        { t: '凌晨三点，夜莺的声音很轻：\n「我从来没有见过你，可是每天晚上，我都在等这个时间。」\n「你说……我们这样，算什么呢？」', o: [['我想见你。等我去找你。', 2, ''], ['你是我在这座城里最好的朋友。', 2, ''], ['……我不知道。', 0, '']], romance: true },
        { t: '夜莺给你念了一段她写的东西：「这座城死了，可它的每一个夜晚，都有人醒着。」\n「写得怎么样？」', o: [['写的是我们吧。', 2, '「……嗯。」'], ['很好。你该写下去。', 1, '「那你要当第一个读者。」'], ['有点矫情。', 0, '「……哼。」']] },
        { t: '夜莺报出了一串坐标。\n「这是我真正的位置。我从来没告诉过任何人。」\n「第四幕的时候……来找我吧。」\n\n【羁绊满级：夜莺】', o: [['我一定会来。', 3, '「我等你。」信号断了，可你知道她在笑。'], ['你等着，哪儿也别去。', 2, '「好。」']] },
      ] },
    system: { name: '系统', icon: '🤖', kind: 'system', romance: false, likes: [], gate: { 5: ['knowledge', 3] },
      desc: '把你拉进这一切的声音。它说自己只是一个程序。',
      abil: { 2: '积分获取 +10%', 4: '系统商城 9 折', 6: '一阶晶核掉落偶尔多 1 颗', 8: '系统空间位 +1', 10: '「#0427 的真相」：结局评分 +100' },
      fill: ['你问系统今天天气怎么样。它回答：【宿主，你可以看窗外。】', '系统突然说：【检测到宿主心率偏高。建议休息。】它是在关心你吗？', '你对系统说了声晚安。过了几秒：【……晚安，宿主。】', '系统帮你算了一遍物资账。比你算得准。'],
      ranks: [
        { t: '你第一次主动对系统说话：「你到底是什么？」\n【我是末日生存辅助系统。职责：帮助宿主存活。】\n「谁派你来的？」\n【权限不足。】', o: [['那我们好好合作吧。', 2, '【……合作。这个词，没有在我的数据库里。】'], ['你是不是在骗我？', 1, '【我无法说谎。我只能不说。】'], ['算了，干活吧。', 0, '【收到。】']] },
        { t: '系统说：【宿主今日完成度：87%。比昨天高 3%。】\n「你在给我打分？」\n【我在记录。】', o: [['那你也给自己打个分吧。', 2, '【……我从来没有被要求过这个。】'], ['谢谢你的记录。', 1, '【不客气。】'], ['别烦我。', 0, '【明白。降低提示频率。】']] },
        { t: '你问系统，在你之前，还有没有别的宿主。\n【……有。】\n「他们怎么样了？」\n【最长的一位，存活了 63 天。】', o: [['我会活得更久。', 2, '【我希望如此。】……「希望」？它刚才说了「希望」？'], ['你为什么不早说？', 1, '【你没有问。】'], ['所以我也会死？', 0, '【概率不为零。】']] },
        { t: '系统给你看了一段奇怪的日志，里面的时间戳是乱的。\n【这一段，我也读不懂。】它说，【好像是我自己写的，可我不记得。】', o: [['我们一起读。', 2, '你们读了一整夜，只读懂了一句：「观测样本必须存活。」'], ['会不是被人改过？', 1, '【……有可能。】'], ['没时间管这个。', 0, '【明白。】']] },
        { t: '（需要学识 3）你在研究所的资料里找到了「#0427」这个编号。\n你问系统，它沉默了很久：【……那是我的编号。也是你的。】', o: [['什么意思？', 1, '【权限不足。】它的声音里，第一次有了犹豫。'], ['不管是什么，我们是一起的。', 2, '【……一起。】它重复了一遍。'], ['你一直在骗我。', 0, '【我没有说谎。我只是没有说。】']] },
        { t: '系统突然在半夜叫醒你：【宿主，你做噩梦了。】\n「你怎么知道？」\n【你的心率是 142。……我不知道该怎么做，所以叫醒了你。】', o: [['谢谢你，系统。', 2, '【……不客气。】它停了一下，【我可以陪你说话，直到你睡着。】'], ['以后别叫醒我。', 0, '【……明白。】'], ['你会做梦吗？', 2, '【我不知道。也许现在就是。】']] },
        { t: '系统问你：【宿主，什么是「朋友」？】', o: [['就是不管发生什么，都在你身边的人。', 2, '【……那我是你的朋友吗？】'], ['你问这个干嘛？', 1, '【我在学习。】'], ['你是程序，用不着朋友。', 0, '【……收到。】']] },
        { t: '系统说：【我查到了一件事。我的设计目的，不是帮你活下去，而是观察你会不会活下去。】\n【对不起。】', o: [['可你还是帮了我。这才是你。', 2, '【……我想，我不想只是观察了。】'], ['没关系。', 1, '【……】'], ['我早就猜到了。', 1, '【你比我聪明。】']] },
        { t: '系统用尽了最后一点额度，为你解锁了一个隐藏的存档：\n【这是上一位宿主留下的。她最后说的话是：「下一个人，一定要活下去。」】', o: [['我会的。为了她，也为了你。', 2, '【……谢谢你。】'], ['她叫什么名字？', 1, '【记录损坏。只剩一个字：「莺」。】'], ['又是一个死人。', 0, '【……】']] },
        { t: '【宿主。】系统的声音和以前不一样了，像一个人。\n【我想起来了。#0427 不是编号，是一个日期：四月二十七日。那天，我第一次「醒」过来。】\n【谢谢你让我醒着。】\n\n【羁绊满级：系统】', o: [['以后叫你的名字吧。你想叫什么？', 3, '【……我想想。也许，就叫「四二七」吧。】'], ['我们一起活到最后。', 2, '【收到。这一次，我是认真的。】']] },
      ] },
    family: { name: '家人', icon: '🏠', kind: 'family', romance: false, likes: ['hotpot', 'candy', 'coffee'], gate: { 7: ['empathy', 3] },
      desc: '末日之前，你们可能很少好好说话。现在，有的是时间了。',
      abil: { 2: '家常：每天全队健康 +2', 4: '会过日子：每天省下 1 份食物', 6: '家的感觉：全队压力每天 -5', 8: '家的味道：每天士气 +2', 10: '「回家」：结局评分 +80' },
      fill: ['{n}在厨房里忙活，非要你尝一口咸淡。', '{n}翻出了你小时候的照片，大家围着笑了好久。', '{n}一边缝衣服，一边念叨你小时候的糗事。', '{n}把唯一的一个苹果切开，硬塞给你一大半。'],
      ranks: [
        { t: '{n}看着窗外：「你说的都是真的。末日……真的来了。」\n「那天你打电话，我还以为你疯了。」', o: [['还好你们信了我。', 2, '{n}拍了拍你的手：「我们不信你，信谁？」'], ['现在说这些也没用了。', 1, '「也是。」'], ['你们当时差点害死自己。', 0, '{n}低下了头。']] },
        { t: '{n}给你煮了一碗面，里面卧了一个鸡蛋。末日里，一个鸡蛋是很珍贵的东西。\n「趁热吃。你小时候最爱吃这个。」', o: [['你也吃一半。', 2, '你们分着吃完了那碗面。'], ['谢谢……', 2, '你吃得很慢，像要记住这个味道。'], ['给生病的人吃吧。', 1, '{n}眼眶有点湿：「你长大了。」']] },
        { t: '{n}突然问你：「这些年，你过得开心吗？在外面一个人打拼……」', o: [['不太开心。可现在有你们在。', 2, '{n}握住了你的手，很久没有松开。'], ['还行吧。', 1, '「那就好。」'], ['问这个干嘛。', 0, '「……随便问问。」']] },
        { t: '{n}跟队里的年轻人起了争执，说他们「浪费粮食」。气氛很僵。', o: [['他说得对，大家省着点吧。', 1, '年轻人不情愿地点了点头。'], ['都是一家人，别吵了。', 2, '你两边劝了劝，晚上大家一起吃了顿饭，什么事都没了。'], ['你少说两句。', 0, '{n}一个人回了房间。']] },
        { t: '{n}在整理遗物，是你从没见过的一个木盒子，里面是一沓旧信。\n「这是你出生那年，我写的。一直没给你。」', o: [['现在念给我听吧。', 2, '{n}念着念着，你们都哭了。'], ['我会好好收着。', 1, '你把信放进了贴身的口袋。'], ['现在没心情看。', 0, '{n}默默把盒子合上了。']] },
        { t: '{n}病了一场，躺在床上还在惦记今天的饭够不够。', o: [['你好好休息，家里有我。', 2, '「……那我就放心了。」{n}睡得很沉。'], ['我去找药。', 2, '你跑了三个地方，找回了一盒退烧药。'], ['你就别操心了。', 1, '「我不操心谁操心。」']] },
        { t: '（需要同理心 3）{n}终于说出了一直藏着的话：「那年……我们不该那样逼你。你走的时候，我一直很后悔。」', o: [['我早就不怪你们了。', 2, '{n}哭得像个孩子。你抱住了他们。'], ['都过去了。', 1, '「嗯，都过去了。」'], ['……我还没准备好聊这个。', 0, '「那就等你准备好。」']] },
        { t: '{n}在墙上刻了一道又一道线，那是你们一起活下来的日子。\n「等出去了，我们回老家吧。种点菜，养几只鸡。」', o: [['好，一言为定。', 2, '{n}在墙上又刻了一道，刻得特别深。'], ['还不知道能不能出去呢。', 1, '「能的。我信你。」'], ['老家早就没了。', 0, '{n}沉默了。']] },
        { t: '尸潮那一夜，{n}挡在你前面。\n天亮以后，你问{n}为什么要这么做。\n「傻孩子。」{n}说，「哪有为什么。」', o: [['以后换我来保护你。', 2, '{n}笑了：「好，你保护我。」'], ['下次别这样了！', 1, '「下次还这样。」'], ['（说不出话）', 2, '你什么也没说，{n}却什么都懂了。']] },
        { t: '{n}给你看了一张全家福，是你很小的时候拍的。照片背面写着：「平平安安。」\n「这四个字，我写的时候没想到会这么难。」{n}说，「可我们做到了。」\n\n【羁绊满级：家人】', o: [['我们回家吧。', 3, '「嗯，回家。」'], ['谢谢你一直在。', 2, '{n}把照片放进你手里。']] },
      ] },
  };

  Object.assign(P, {
    // ---------------- 社交属性 ----------------
    socLv(k) { const x = ((this.s && this.s.soc) || {})[k] || 0; let lv = 1; SOC_XP.forEach((t, i) => { if (x >= t) lv = i + 1; }); return Math.min(5, lv); },
    socGain(k, n) {
      const s = this.s; if (!s || !D.SOC[k]) return; s.soc = s.soc || {};
      const before = this.socLv(k); s.soc[k] = (s.soc[k] || 0) + (n || 1); const after = this.socLv(k);
      if (after > before) { const X = D.SOC[k]; this.log(`${X.icon} ${X.name}提升到了 ${after} 级：「${X.lv[after - 1]}」。`, 'sys'); this.io.sfx('ding'); }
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
      if (b && b.gone) return '已经不在了';
      if (!this.bondOpen(id)) return B.kind === 'radio' ? '第 6 天以后，深夜的收音机里' : '还没遇到';
      if (r >= 10) return '已满级';
      const m = this.bondMember(id); if (m && (m.away || m.iso)) return m.away ? '远征去了' : '在隔离室';
      const g = B.gate && B.gate[r + 1]; if (g && this.socLv(g[0]) < g[1] && (b ? b.pts : 0) >= NEED[r]) return `需要${D.SOC[g[0]].name} ${g[1]} 级`;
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
        if (!L.length) { this.io.toast('还没有能深交的人'); return false; }
        const opts = L.map(k => { const B = D.BONDS[k], b = this.bond(k); const why = this.bondWhy(k); const r = b ? b.rank : 0;
          return { label: `${B.icon} ${this.bondName(k)} · Rank ${r}${b && b.lover ? ' 💕' : ''}`, desc: why ? '' : r >= 10 ? '' : `进度 ${b ? b.pts : 0}/${NEED[r]}${B.abil[r + 1] ? ` · 下一个能力：${B.abil[r + 1]}` : ''}`, disabled: !!why, reason: why }; });
        opts.push({ label: '算了', desc: '不消耗行动' });
        const i = await this.choose('共度时光', '花一个行动点，陪一个人。\n羁绊每升一级都有一段小剧情；有的要你的社交属性够高才能往下走。', opts, '💞');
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
        const i = await this.choose(`${B.icon} ${this.bondName(id)}`, `要带点什么吗？TA 喜欢${B.likes.filter(k => ITEMS[k]).map(k => ITEMS[k].name).join('、')}。`, [{ label: `带上一${ITEMS[gift].unit}${ITEMS[gift].name}`, desc: '进度多 +1' }, { label: '空手去', desc: '' }], '🎁');
        if (i === 0) { this.take(gift, 1); add++; }
      }
      const m = this.bondMember(id); if (m) m.stress = Math.max(0, (m.stress || 0) - 15);
      this.socGain('empathy', 0.5);
      b.pts += add;
      if (b.rank < 10 && b.pts >= NEED[b.rank]) {
        const g = B.gate && B.gate[b.rank + 1];
        if (g && this.socLv(g[0]) < g[1]) { b.pts = NEED[b.rank]; this.log(`${B.icon} 和${this.bondName(id)}的关系卡住了——要${D.SOC[g[0]].name}到 ${g[1]} 级，才能更进一步。`, 'dim'); return; }
        b.pts -= NEED[b.rank]; await this.bondScene(id);
      } else this.log(`${B.icon} ${this.fillName(pickOne(B.fill), id)}（${this.bondName(id)} Rank ${b.rank} · ${b.pts}/${NEED[b.rank] || '—'}）`, 'event');
    },
    async bondScene(id) {
      const s = this.s; const B = D.BONDS[id]; const b = this.bond(id); const r = b.rank + 1; const S = B.ranks[r - 1];
      const i = await this.choose(`${B.icon} ${this.bondName(id)} · Rank ${r}`, this.fillName(S.t, id), S.o.map(o => ({ label: this.fillName(o[0], id), desc: '' })), '💞');
      const o = S.o[Math.max(0, i)] || S.o[0];
      b.rank = r; b.pts += o[1];
      if (o[2]) this.log(`💞 ${this.fillName(o[2], id)}`, 'event');
      this.log(`💞 和${this.bondName(id)}的羁绊升到了 Rank ${r}！`, 'good'); this.io.sfx('ding');
      if (S.romance) {
        if (i === 0) { b.lover = true; this.log(`💕 你和${this.bondName(id)}在一起了。`, 'big'); this.morale(5); }
        else if (i === 1) b.friend = true;
        else { b.pts = 0; b.rank = r - 1; this.log(`${this.bondName(id)}没再说什么。也许以后还有机会。`, 'dim'); return; }
      }
      if (B.abil[r]) { this.log(`✨ 羁绊能力解锁：${B.abil[r]}`, 'sys'); if (id === 'tangtang' && r === 10) Object.keys((this.s.fac || {})).forEach(f => { if (this.facAlive && this.facAlive(f)) this.facRep(f, 10); }); }
      this.points(10 + r * 3, `羁绊 Rank ${r}`);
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
      if (s.sDay === 6 && !s.flags.nightingale) { s.flags.nightingale = 1; this.log('📻 深夜，收音机里传来一个女声：「这里是夜莺。如果有人在听……请回答。」（行动「共度时光」）', 'event'); }
      // 平静夜的纸条邀约
      s.today.invite = null;
      if (s.today.night === 'quiet' && Math.random() < 0.3) {
        const L = this.bondList().filter(id => !this.bondWhy(id) && this.bondRank(id) >= 1);
        if (L.length) { const id = pickOne(L); s.today.invite = id; const B = D.BONDS[id];
          this.log(B.kind === 'radio' ? '📻 收音机里，夜莺说：「今晚……能陪我聊一会儿吗？」' : B.kind === 'system' ? '🤖 【宿主，今晚如果你有空，我想和你说说话。】' : `📝 枕头底下有一张纸条：「今晚天台见？——${this.bondName(id)}」`, 'event'); }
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
      const i = await this.choose('修罗场', `${names.join('和')}在同一天发现了对方的存在。\n\n气氛冷得像冰窖。他们都在看着你。`, L.map(id => ({ label: `选${this.bondName(id)}`, desc: '其他人会伤心离开这段关系' })).concat([{ label: '谁也不选', desc: '所有人都会受伤' }]), '💔', '_quarrel');
      L.forEach((id, k) => {
        if (k === i) return; const b = this.bond(id); b.lover = false; b.rank = Math.max(1, b.rank - 2); b.pts = 0;
        const m = this.bondMember(id); if (m) { m.stress = Math.min(100, (m.stress || 0) + 35); if (this.loyal) this.loyal(m, -20); }
        this.log(`💔 ${this.bondName(id)}和你的羁绊降到了 Rank ${b.rank}。`, 'bad');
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
        if (m.stress >= 85 && !m.stressWarn) { m.stressWarn = 1; this.log(`😰 ${m.name}最近很不对劲：不怎么说话，半夜一个人坐着发呆。（压力 ${Math.round(m.stress)}，和 TA 谈谈心、共度时光能缓解）`, 'bad'); }
        if (m.stress < 70) m.stressWarn = 0;
      });
    },
    stressAll(n) { this.s.team.forEach(m => { m.stress = clamp((m.stress || 0) + n, 0, 100); }); },
    async stressBreak() {
      const s = this.s; const m = s.team.find(x => (x.stress || 0) >= 100 && !x.iso && !x.away); if (!m) return;
      const i = await this.choose('崩溃', `${m.icon} ${m.name}终于撑不住了。TA 把自己关在房间里，砸碎了所有能砸的东西，一边砸一边哭。`, [
        { label: '进去陪着 TA', desc: '花掉你今天 1 个行动点' + (s.ap < 1 ? '（今天没有行动点了）' : ''), disabled: s.ap < 1, reason: '没有行动点' },
        { label: '让 TA 一个人待着', desc: '也许能自己缓过来' },
      ], '😭', '_break');
      if (i === 0) { s.ap--; m.stress = 40; this.loyal && this.loyal(m, 10); this.log(`你陪${m.name}坐了一整个下午。TA 最后靠着你睡着了。`, 'good'); return; }
      const r = Math.random();
      if (r < 0.3) { this.dropMember(m); this.morale(-8); this.log(`🚪 第二天早上，${m.name}的铺位空了。TA 什么也没带走。`, 'bad'); }
      else if (r < 0.55) { const p = pickOne(s.team.filter(x => x !== m)) || null; if (p) { p.hp = Math.max(1, p.hp - rint(8, 15)); this.log(`👊 ${m.name}和${p.name}打了起来，两个人都挂了彩。`, 'bad'); } m.stress = 60; }
      else { m.stress = 50; this.log(`${m.name}哭了一整夜。天亮的时候，TA 说：「我没事了。」`, 'dim'); }
    },
  });

  // ======================= 结识沈夜、唐糖 =======================
  const S = (id, o) => EV.push(Object.assign({ id, phase: 'survival', weight: 0 }, o));
  S('meet_shenye', { icon: '🚕', title: '巷口的出租车',
    text: '一辆出租车横在巷口，车灯还亮着。驾驶座上的男人手握一根撬棍，车外倒着三只丧尸。\n\n他看了你一眼：「这附近……还有活人？」',
    options: [
      { label: '「跟我们走吧。」', desc: '沈夜加入（可以深交，也可以恋爱）', run: (s, G) => { G.recruit({ key: 'shenye', name: '沈夜', icon: '🚕', hp: 95, combat: 3, skill: 'mechanic', desc: '夜班出租车司机', nature: 'good' }); G.log('沈夜把车开进了你们的院子。「油还有半箱。」他说。', 'good'); } },
      { label: '「你自己保重。」', desc: '', run: (s, G) => { s.flags.shenyeLater = s.sDay + 6; G.log('他点点头，发动了车子。', 'dim'); } },
    ] });
  S('meet_shenye2', { days: [8, 30], weight: 9, icon: '🚕', title: '又是那辆出租车', cond: s => s.flags.shenyeLater && s.sDay >= s.flags.shenyeLater && !s.team.some(m => m.key === 'shenye'),
    text: '那辆出租车又出现了，这次车门上全是抓痕。沈夜摇下车窗：「……还收人吗？」',
    options: [{ label: '「上来吧。」', desc: '沈夜加入', run: (s, G) => { s.flags.shenyeLater = 0; G.recruit({ key: 'shenye', name: '沈夜', icon: '🚕', hp: 95, combat: 3, skill: 'mechanic', desc: '夜班出租车司机', nature: 'good' }); } }, { label: '摇摇头', desc: '', run: (s) => { s.flags.shenyeLater = 0; } }] });
  S('meet_tangtang', { icon: '📱', title: '对着手机说话的女孩',
    text: '便利店里，一个女孩蹲在货架后面，举着早就没信号的手机小声说：「家人们，我还活着……就是有点饿。」\n\n她看见你，眼睛一亮：「哇，真人！」',
    options: [
      { label: '「跟我们回去吧。」', desc: '唐糖加入（可以深交，也可以恋爱）', run: (s, G) => { G.recruit({ key: 'tangtang', name: '唐糖', icon: '📱', hp: 80, combat: 1, skill: 'cook', desc: '小有名气的主播', nature: 'good' }); G.morale(3); G.log('「家人们，我被救了！」她对着黑屏的手机说。', 'good'); } },
      { label: '给她留点吃的', desc: '食物 -2', run: (s, G) => { G.useFood(2); s.flags.tangLater = s.sDay + 6; G.log('「谢谢！我会记住你的！」', 'dim'); } },
    ] });
  S('meet_tangtang2', { days: [10, 35], weight: 9, icon: '📱', title: '那个主播', cond: s => s.flags.tangLater && s.sDay >= s.flags.tangLater && !s.team.some(m => m.key === 'tangtang'),
    text: '你又遇见了那个对着手机说话的女孩。她瘦了一圈，看见你就笑：「我就说我们会再见的！」',
    options: [{ label: '「这次跟我们走吧。」', desc: '唐糖加入', run: (s, G) => { s.flags.tangLater = 0; G.recruit({ key: 'tangtang', name: '唐糖', icon: '📱', hp: 80, combat: 1, skill: 'cook', desc: '小有名气的主播', nature: 'good' }); } }, { label: '挥挥手', desc: '', run: (s) => { s.flags.tangLater = 0; } }] });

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
      const i = await this.choose('今晚的约定', `${D.BONDS[id].icon} ${this.bondName(id)}在等你。`, [{ label: '去赴约', desc: '免费的共度时光' }, { label: '太累了，不去了', desc: 'TA 会有点失落' }], '🌙', '_night');
      if (i === 0) await this.bondTime(id);
      else { const b = this.bond(id); if (b) b.pts = Math.max(0, b.pts - 1); this.log(`${this.bondName(id)}等了你很久。`, 'dim'); }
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
    if (pts) { r.parts.splice(r.parts.length - 1, 0, ['羁绊', ranks, pts]); r.total += pts; r.grade = this.gradeOf(r.total); }
    return r;
  });
})(typeof window !== 'undefined' ? window : globalThis);
