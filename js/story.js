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
    { icon: '📓', title: '外卖骑手的日记', text: '四月二十三日。今天送了三单去第一医院，护士都戴着双层口罩。有个人在走廊里咬了另一个人。保安说是精神病。' },
    { icon: '✉️', title: '没寄出去的信', text: '妈，我在学校很好，别担心。学校说要封校两周，可能是流感。等解封了我就回家吃你包的饺子。' },
    { icon: '📼', title: '监控录像（标签：B2 停车场）', text: '画面里，一个穿白大褂的人把一个箱子放进了车后座。箱子上贴着「#0427 · 样本」。时间：4 月 20 日 03:12。' },
    { icon: '📰', title: '最后一期晚报', text: '头版：「狂犬病疫情可控，市民无需恐慌」。第二版的角落里有一行小字：「生物研究所附近交通临时管制」。' },
    { icon: '📓', title: '超市店长的值班表', text: '四月二十五日，抢购。四月二十六日，抢购，报警三次。四月二十七日，员工全部没来。我把后仓锁了，密码是孩子的生日。' },
    { icon: '📻', title: '一段广播录音', text: '「……请市民待在家中，紧闭门窗，等待救援。重复：请市民待在家中……」录音在这里断了，然后是一阵尖叫。' },
    { icon: '📓', title: '研究员的笔记（第一页）', text: '样本对宿主的观测反应超出预期。系统接口已上线。如果观测对象能存活超过 60 天，我们就有了答案。' },
    { icon: '📓', title: '研究员的笔记（第二页）', text: '上一个观测对象在第 63 天失联。她叫「莺」。她在最后一次通讯里说：「下一个人，一定要活下去。」我们没能救她。' },
    { icon: '🧸', title: '幼儿园的点名册', text: '小一班，23 人。最后一天的签到栏里，只有 7 个勾。老师在旁边写了一句：「剩下的孩子，家长都没来接。」' },
    { icon: '✉️', title: '给妻子的纸条', text: '我去城东安全区排队，听说那边有吃的。如果我三天没回来，你就带着孩子往江边走，渔民那边有船。爱你。' },
    { icon: '📓', title: '黑虎帮的账本', text: '收保护费：教堂 20 份、码头 15 份、东边小区 30 份。虎爷说了，不交的，烧。最下面有一行字被划掉了：「阿彪想走」。' },
    { icon: '📋', title: '铁卫军的命令', text: '「所有燃料、药品统一调配，私藏者以抢劫论处。」签名：霍铁。背面有人用铅笔写：「难民营还有 140 人，药不够了。」' },
    { icon: '📜', title: '新纪元的传单', text: '「它们不是怪物，是新人类。尸王是神的使者。加入新纪元，你将永生。」传单背面画着一个睁开的眼睛。' },
    { icon: '📼', title: '直播录屏', text: '一个主播对着镜头哭：「家人们，楼下全是……全是……」画面晃了一下，黑了。弹幕最后一条：「主播快跑」。' },
    { icon: '📓', title: '消防员的出警记录', text: '四月二十七日，出警 41 次，返回 0 次。我们中队只剩我一个了。我把车停在中队门口，钥匙插着，谁要就开走吧。' },
    { icon: '🗺️', title: '一张手画的地图', text: '上面标着城外的一条小路，旁边写着：「这条路没有尸群。走到河边，往下游。别回头。」' },
    { icon: '📼', title: '研究所的内部通讯', text: '「#0427 系统已与新宿主连接。观测重新开始。」「这次的宿主是谁？」「一个普通的上班族。他还不知道，五天后世界会变成什么样。」' },
    { icon: '✉️', title: '一张写满名字的纸', text: '密密麻麻写满了人名，每个名字后面打了勾或者叉。最下面写着：「我会把每一个名字都念出来。——夜莺」' },
    { icon: '📓', title: '老人的日记', text: '老伴走了第三天了。我每天还是做两个人的饭。今天楼道里很安静，我想，大概整栋楼只剩我了。' },
    { icon: '📼', title: '最后一段录音', text: '一个女人的声音，很轻：「如果你听到这段话，说明你已经走得比我远了。替我看看，天亮以后的城市是什么样子。」' },
  ];

  // ======================= 新人物 =======================
  const NPCS = {
    amu: { key: 'amu', name: '阿木', icon: '🔧', hp: 95, combat: 2, skill: 'mechanic', desc: '听不见的修车工，用手语说话' },
    zhongshen: { key: 'zhongshen', name: '钟婶', icon: '🥬', hp: 85, combat: 1, skill: 'farmer', desc: '菜市场的摊主' },
    xiaok: { key: 'xiaok', name: '小K', icon: '🏃', hp: 80, combat: 3, skill: null, desc: '17 岁的跑酷少年' },
    guyan: { key: 'guyan', name: '顾言', icon: '⚖️', hp: 85, combat: 1, skill: 'tech', desc: '律师，理性又冷淡' },
    bailu: { key: 'bailu', name: '白鹭', icon: '🐕', hp: 85, combat: 2, skill: 'medic', desc: '兽医，带着一条狗' },
    laozhou: { key: 'laozhou', name: '老周头', icon: '📐', hp: 75, combat: 1, skill: 'tech', desc: '退休的物理老师' },
    abiao: { key: 'abiao', name: '阿彪', icon: '🔪', hp: 105, combat: 5, skill: 'soldier', desc: '黑虎帮的前二当家' },
    lili: { key: 'lili', name: '莉莉', icon: '🌸', hp: 80, combat: 6, skill: null, desc: '从教团逃出来的觉醒者' },
    nightingale: { key: 'nightingale', name: '夜莺', icon: '📻', hp: 75, combat: 2, skill: 'tech', desc: '电台的夜间主持人' },
  };
  const meet = (id, day, title, icon, text, join, lines) => S('meet_' + id, { icon, title, text,
    options: [
      { label: join, desc: `${NPCS[id].name}加入（${NPCS[id].desc}）`, run: (s, G) => { rec(G, NPCS[id]); if (lines) G.log(lines, 'good'); } },
      { label: '「我们这里也不宽裕。」', desc: '', run: (s, G) => { G.log(`${NPCS[id].name}点点头，走了。`, 'dim'); } },
    ] });
  meet('amu', 8, '比手势的人', '🔧', '修车铺的卷帘门半开着。一个满身油污的年轻人朝你比划着什么，指了指自己的耳朵，摇摇头。\n\n他听不见。可他手边那台发电机，已经被他修好了。', '比划：「跟我们走」', '阿木看懂了。他笑着拎起工具箱。');
  meet('zhongshen', 11, '菜市场的摊主', '🥬', '菜市场早就空了，可一个摊位上还摆着几捆青菜。摊主是个五十多岁的女人，拿着菜刀守着：「要菜可以，拿东西换。」\n\n你说你们那里有地。她的眼睛亮了。', '「跟我们去种地吧。」', '「早说嘛！」钟婶把菜往筐里一扔，跟上了你。');
  meet('xiaok', 28, '屋顶上的影子', '🏃', '一个影子从这栋楼的屋顶跳到了那栋楼的屋顶。他落在你面前，喘着气：「大哥……大姐？……总之，有吃的吗？」\n\n他才十七岁。', '「跟我们走，管饭。」', '小K翻了个跟头：「成交！」');
  meet('guyan', 33, '律所里的人', '⚖️', '一栋写字楼的律所里，一个穿西装的男人坐在一堆文件中间，镇定得不像话。\n\n「我在等救援。」他说，「按照应急预案，救援应该在 72 小时内到达。现在是第 33 天。」', '「别等了，跟我们走。」', '顾言沉默了几秒，拿起了公文包：「……你说得对。」');
  meet('bailu', 38, '带狗的女人', '🐕', '一条大黄狗冲你叫个不停。它身后，一个女人正在给一只受伤的猫包扎。\n\n「它不咬人。」她头也没抬，「我是兽医。你们那里……有没有人受伤？」', '「有。跟我们走吧。」', '白鹭抱起猫，大黄狗摇着尾巴跟在后面。');
  meet('laozhou', 52, '收音机旁的老人', '📐', '一个老人坐在收音机旁边，正在用旧零件拼一个奇怪的天线。\n\n「我教了一辈子物理。」他推了推眼镜，「现在终于有机会用上了。」', '「我们需要你。」', '老周头把天线夹在胳膊底下：「走吧，年轻人。」');

  // ======================= 势力主线 =======================
  // 黑虎帮
  S('tiger1', { icon: '🐯', title: '虎爷的请柬', text: '一个黑虎帮的小弟送来一张手写的请柬：「虎爷请你到冷库喝茶。」\n\n冷库里很暖和。虎爷是个笑眯眯的胖子，手上戴着三个金戒指。\n「听说你很能干。」他说，「这座城迟早要有人管。你觉得呢？」',
    options: [
      { label: '「这座城不需要人管，需要人救。」', desc: '口才 3 以上，他会对你另眼相看', run: (s, G) => { if (G.socLv('charm') >= 3) { G.facRep('tiger', 10); G.log('虎爷愣了一下，然后大笑：「有意思。我记住你了。」', 'event'); } else { G.facRep('tiger', -8); G.log('虎爷的笑容淡了：「年轻人，话别说太满。」', 'dim'); } } },
      { label: '「虎爷说得对。」', desc: '关系 +10', run: (s, G) => { G.facRep('tiger', 10); G.log('虎爷满意地点点头，让人给你装了一袋子弹。', 'event'); G.add('ammo', 2); } },
      { label: '喝完茶就走', desc: '', run: (s, G) => { G.log('你喝完了那杯茶，什么也没说。虎爷一直看着你的背影。', 'dim'); } },
    ] });
  S('tiger2', { icon: '🐯', title: '保护费', text: '黑虎帮的人来了，领头的敲了敲你的门：「虎爷说了，从今天起，每周交 20 份粮食。保你们平安。」',
    options: [
      { label: '交', desc: '食物 -20，关系 +10', req: (s, G) => (G.foodTotal() < 20 ? '食物不够' : null), run: (s, G) => { G.useFood(20); G.facRep('tiger', 10); } },
      { label: '讨价还价', desc: '口才 3：只交一半', req: (s, G) => (G.socLv('charm') < 3 ? '需要口才 3' : G.foodTotal() < 10 ? '食物不够' : null), run: (s, G) => { G.useFood(10); G.log('你说得他们哑口无言，最后只拿走了 10 份。', 'good'); G.socGain('charm', 1); } },
      { label: '「滚。」', desc: '关系 -20，今晚他们会来', run: (s, G) => { G.facRep('tiger', -20); s.flags.humanRaid = 'tiger'; G.log('「你会后悔的。」他们走了。今晚要小心。', 'bad'); } },
    ] });
  S('tiger3', { icon: '🔪', title: '阿彪的秘密', text: '深夜，有人敲你的后门。是黑虎帮的二当家阿彪，脸上带着伤。\n\n「虎爷疯了，他要拿活人去喂教团的东西。」他压低声音，「我想走。你收不收我？我知道冷库的所有暗门。」',
    options: [
      { label: '收留他', desc: '阿彪加入；黑虎帮实力 -20；可能被发现', run: (s, G) => { rec(G, NPCS.abiao); const f = G.fac('tiger'); if (f) f.power = Math.max(1, f.power - 20); if (Math.random() < 0.4) { G.facRep('tiger', -30, '收留了叛徒'); G.log('第二天，黑虎帮在你家门口挂了一块牌子：「叛徒的朋友，就是敌人。」', 'bad'); } } },
      { label: '把他交给虎爷', desc: '关系 +25；阿彪不会有好下场', run: (s, G) => { G.facRep('tiger', 25, '你交出了叛徒'); G.karma && G.karma(-8); G.log('第二天，城南的路灯杆上挂着一个人。你没有去看。', 'bad'); } },
      { label: '「你走吧，我当没见过你。」', desc: '', run: (s, G) => { G.log('阿彪点点头，消失在夜里。', 'dim'); } },
    ] });
  S('tiger4', { icon: '🐯', title: '虎爷的最后通牒', text: (s, G) => `虎爷亲自来了，身后站着二十个人。\n\n「我给你两条路。」他说，「跟我，这座城以后我们一起管。不跟我……」他没说完，只是笑了笑。\n\n（黑虎帮实力 ${Math.round(G.fac('tiger').power)}）`,
    options: [
      { label: '加入黑虎帮', desc: '和黑虎帮同盟；善恶大降，其他势力会疏远你', run: (s, G) => { G.fac('tiger').rep = 70; G.karma && G.karma(-15); ['haven', 'dock', 'iron'].forEach(f => alive(G, f) && G.facRep(f, -20)); G.log('你握住了虎爷戴着金戒指的手。', 'bad'); } },
      { label: '拒绝，准备一战', desc: '两晚之内他们会大举来袭', run: (s, G) => { G.facRep('tiger', -40); s.flags.tigerWar = s.sDay; G.log('虎爷转身走了。「两天。」他说。', 'bad'); } },
      { label: '先下手为强：今晚就打冷库', desc: '2 行动点；带上小队，赢了黑虎帮就完了', req: (s, G) => (s.ap < 2 ? '需要 2 个行动点' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('tiger', 1.2, '冷库'); } },
    ] });
  // 铁卫军
  S('iron1', { icon: '🎖️', title: '戒严令', text: '铁卫军的卡车停在街口，喇叭里在念：「根据戒严令，每个据点须上缴 30 份粮食，或者派一名青壮年入伍。」',
    options: [
      { label: '交粮', desc: '食物 -30，关系 +10', req: (s, G) => (G.foodTotal() < 30 ? '食物不够' : null), run: (s, G) => { G.useFood(30); G.facRep('iron', 10); } },
      { label: '派一个人去', desc: '失去一名队员，关系 +25', req: s => (s.team.length < 3 ? '人太少了' : null), run: (s, G) => { const m = s.team.filter(x => (x.combat || 0) >= 2 && !x.away).sort((a, b) => a.loyal - b.loyal)[0] || s.team[0]; G.dropMember(m); G.facRep('iron', 25); G.stressAll(8); G.log(`${m.name}上了铁卫军的卡车。TA 没有回头。`, 'bad'); } },
      { label: '拒绝', desc: '关系 -20', run: (s, G) => { G.facRep('iron', -20); G.log('喇叭里的声音停了一下：「记下这个据点。」', 'bad'); } },
    ] });
  S('iron2', { icon: '💉', title: '温岚', text: '一个穿铁卫军军装的年轻女人从后门溜了进来，摘下帽子：「我叫温岚，是军医。」\n\n「营地里藏着一批难民，霍铁不知道。我需要药。」她看着你，「我知道这是在求你冒险。」',
    options: [
      { label: '给她 1 盒抗生素', desc: '解锁和温岚的羁绊（可恋爱）', req: (s, G) => (!G.count('antibiotic') ? '没有抗生素' : null), run: (s, G) => { G.take('antibiotic', 1); s.flags.wenlan = 1; G.karma && G.karma(4); G.log('温岚把药塞进衣服里：「我会还你的。」（羁绊：温岚）', 'good'); } },
      { label: '给她 2 个急救包', desc: '解锁和温岚的羁绊（可恋爱）', req: (s, G) => (G.count('firstaid') < 2 ? '急救包不够' : null), run: (s, G) => { G.take('firstaid', 2); s.flags.wenlan = 1; G.karma && G.karma(3); G.log('「谢谢。」温岚说，「下次我带消息给你。」（羁绊：温岚）', 'good'); } },
      { label: '「我们自己都不够。」', desc: '', run: (s, G) => { G.log('温岚点点头，戴上帽子走了。', 'dim'); } },
    ] });
  S('iron3', { icon: '⛽', title: '燃料封锁', text: '寒冬里，铁卫军封锁了全城的燃料。没有柴油，发电机就是一堆废铁。',
    options: [
      { label: '去谈判', desc: '口才 3：换到一份燃料协议', req: (s, G) => (G.socLv('charm') < 3 ? '需要口才 3' : null), run: (s, G) => { G.add('diesel', 4); G.facRep('iron', 8); G.socGain('charm', 1); G.log('你和铁卫军签了一份协议：每周用粮食换柴油。', 'good'); } },
      { label: '去燃料库偷', desc: '2 行动点；带上小队', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('iron', 0.8, '燃料库', () => { G.add('diesel', 8); }); } },
      { label: '熬过去', desc: '', run: (s, G) => { G.log('这个冬天，你们只能靠木炭了。', 'dim'); } },
    ] });
  S('iron4', { icon: '🎖️', title: '霍铁的选择', text: '霍铁亲自来了。他比传闻里老得多。\n\n「我知道温岚在偷药。我知道营地里有难民。」他说，「我一直装作不知道。」\n「教团在喂养尸王。我需要盟友。你来不来？」',
    options: [
      { label: '「我们一起对付教团。」', desc: '和铁卫军关系 +30；他们会帮你打教团', run: (s, G) => { G.facRep('iron', 30, '结盟对抗教团'); s.flags.ironPact = 1; const c = G.fac('cult'); if (c) c.power = Math.max(1, c.power - 15); } },
      { label: '「各管各的。」', desc: '', run: (s, G) => { G.log('霍铁点点头：「我理解。」', 'dim'); } },
    ] });
  // 新纪元教团
  S('cult1', { icon: '🕯️', title: '白衣人', text: '一个穿白衣服的人站在你家门口，微笑着递过来一张传单：「你相信永生吗？」',
    options: [
      { label: '听他说完', desc: '学识 3：你看出了他们的破绽', run: (s, G) => { s.docs = s.docs || []; if (s.docs.indexOf(12) < 0) G.foundDoc(12); if (G.socLv('knowledge') >= 3) { const c = G.fac('cult'); if (c) c.power = Math.max(1, c.power - 8); G.log('你记下了他们的暗号和集会时间。教团的势力削弱了。', 'good'); } } },
      { label: '假装加入，打探消息', desc: '口才 3', req: (s, G) => (G.socLv('charm') < 3 ? '需要口才 3' : null), run: (s, G) => { s.flags.cultIntel = 1; const c = G.fac('cult'); if (c) c.power = Math.max(1, c.power - 12); G.log('你在教团的集会上坐了一晚。现在你知道祭坛在哪了。', 'good'); } },
      { label: '把他赶走', desc: '', run: (s, G) => { G.facRep('cult', -10); G.log('白衣人还是在笑：「你会回来的。」', 'dim'); } },
    ] });
  S('cult2', { icon: '👁️', title: '睁开的眼睛', text: (s, G) => { const m = pickOne(s.team); s._cultMem = m ? m.uid : null; return `你在${m ? m.name : '某个人'}的铺位下面，发现了一张画着睁开眼睛的传单，旁边是一小把药丸。\n\n教团的人，已经在你的据点里了。`; },
    options: [
      { label: '找 TA 谈谈', desc: '同理心 3：把 TA 拉回来', run: (s, G) => { const m = G.memUid(s._cultMem); if (!m) return; if (G.socLv('empathy') >= 3) { G.loyal && G.loyal(m, 20); m.stress = 20; G.log(`${m.name}哭了：「他们说……说我们都会死，只有加入他们才能活。」你抱住了 TA。`, 'good'); } else { G.log(`${m.name}什么都不肯说。`, 'dim'); m.stress = Math.min(100, (m.stress || 0) + 20); } } },
      { label: '请 TA 离开', desc: '', run: (s, G) => { const m = G.memUid(s._cultMem); if (m) { G.dropMember(m); G.morale(-4); G.log(`${m.name}走了。`, 'bad'); } } },
      { label: '装作没看见', desc: '可能会出事', run: (s, G) => { s.flags.cultMole = s._cultMem; } },
    ] });
  S('cult3', { icon: '🌸', title: '莉莉', text: '雷达上出现了一个很弱的求救信号。是教团的祭坛方向。\n\n信号里，一个女孩的声音在发抖：「他们说我是圣女……要把我献给尸王……救救我。」',
    options: [
      { label: '去救她', desc: '2 行动点；带上小队；救出来她会加入', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('cult', s.flags.cultIntel ? 0.8 : 1.1, '祭坛外围', () => { rec(G, NPCS.lili); G.log('莉莉跟着你们逃了出来。她的手心里，有一团小小的火。', 'good'); }); } },
      { label: '太危险了', desc: '', run: (s, G) => { G.log('信号断了。', 'bad'); G.stressAll(4); } },
    ] });
  S('cult4', { icon: '🕯️', title: '祭坛', text: '教团在城中心建了一座祭坛，每天夜里往里面扔活物。你听见了尸王的吼声，比以前更近了。\n\n如果不毁掉它，最后一夜的尸王会更强。',
    options: [
      { label: '摧毁祭坛', desc: '2 行动点；带上小队；赢了最后一夜会轻松很多', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: async (s, G) => { s.ap -= 2; await G.storyFight('cult', s.flags.ironPact ? 0.85 : 1.15, '祭坛', () => { s.flags.altarDone = 1; G.gainCores(1, '祭坛的核心', 3); G.log('祭坛塌了。远处，尸王的吼声里第一次带着痛苦。', 'big'); }); } },
      { label: '守好家门就行', desc: '最后一夜的尸王会更强', run: (s, G) => { s.flags.altarFed = 1; G.log('那天夜里，祭坛的火光照亮了半边天。', 'bad'); } },
    ] });
  // 安全区
  S('safe1', { icon: '🏛️', title: '安全区的电报', text: '电台里传来安全区林医生的声音：「我们在研究疫苗，但样本和药品都不够。如果你们能送来 3 盒抗生素，我们会记住的。」',
    options: [
      { label: '送去 3 盒抗生素', desc: '疫苗研究 +20%，安全区关系 +25', req: (s, G) => (G.count('antibiotic') < 3 ? '抗生素不够' : null), run: (s, G) => { G.take('antibiotic', 3); s.cure = Math.min(100, (s.cure || 0) + 20); G.facRep('safe', 25); G.log('林医生说：「你救的人，比你想象的多。」', 'good'); } },
      { label: '暂时没有', desc: '', run: (s, G) => { G.log('「理解。」林医生说，「频道一直开着。」', 'dim'); } },
    ] });
  // 夜莺见面
  S('meet_nightingale', { icon: '📻', title: '她的坐标', text: '你按照夜莺给的坐标，找到了城西一座废弃电视塔的地下室。\n\n门开了。一个瘦小的女人站在一堆电台设备中间，手里还握着麦克风。\n\n「……你真的来了。」她的声音，和收音机里一模一样。',
    options: [
      { label: '「我说过会来的。」', desc: '夜莺加入你的据点', run: (s, G) => { rec(G, NPCS.nightingale); const b = G.bond('nightingale'); if (b && b.lover) { G.log('她扑进了你怀里。电台的指示灯还在一闪一闪。', 'big'); G.morale(8); } else G.log('她笑着摘下了耳机：「以后不用隔着电波说话了。」', 'good'); if (b && b.rank >= 10) G.log('她给你看了一张照片：一个和她长得很像的女人，背面写着「莺」。「这是我姐姐。上一个……宿主。」', 'event'); G.points(60, '见到夜莺'); } },
    ] });

  // ======================= 包装 =======================
  Object.assign(P, {
    // 收集品
    foundDoc(i) {
      const s = this.s; s.docs = s.docs || []; if (i == null) { const L = D.DOCS.map((d, k) => k).filter(k => s.docs.indexOf(k) < 0); if (!L.length) return; i = pickOne(L); }
      if (s.docs.indexOf(i) >= 0) return; s.docs.push(i); const d = D.DOCS[i];
      this.log(`${d.icon} 你捡到了一份东西：「${d.title}」（收集品 ${s.docs.length}/${D.DOCS.length}，点自己的头像查看）`, 'event');
      if (s.docs.length === D.DOCS.length) { this.points(150, '收集齐了全部记录'); this.log('📚 你拼出了这座城沦陷的全部经过。', 'big'); }
    },
    maybeDoc(p) { if (this.s.phase === 'survival' && Math.random() < p) { this.foundDoc(); if (this.socGain) this.socGain('knowledge', 3); } },   // 读文件也长学识
    // 剧情战斗：小队对势力
    async storyFight(fid, mult, place, onWin) {
      const s = this.s; const f = this.fac(fid); const F = D.FACTIONS[fid];
      const ms = this.squadMembers().slice(0, 4); const pw = this.squadPower(ms); const dg = Math.round(((f ? f.power : 40) * 1.4 + s.sDay * 0.6) * mult);
      this.log(`⚔️ 你带着${ms.length ? ms.map(m => m.name).join('、') : '自己'}摸向${place}（小队战力 ${pw}，对方 ${dg}）。`, 'event');
      ms.forEach(m => { m.tired = Math.min(100, (m.tired || 0) + 25); });
      if (pw * (0.6 + Math.random() * 0.8) >= dg) {
        if (f) { f.power -= 25; if (f.power <= 0) this.facFall(fid, null); }
        this.mkGet({ food: rint(8, 14), ammo: rint(1, 3), scrap: rint(3, 6) }); this.gainCores(1, `${F.name}的头目身上`, 2);
        this.socGain('courage', 2); this.log(`✅ 打赢了。${F.icon}${F.name}元气大伤。`, 'good');
        if (onWin) await onWin();
      } else {
        const h = rint(15, 28); this.hurt('player', h, 'fight'); ms.forEach(m => { m.hp = Math.max(1, m.hp - rint(10, 24)); });
        this.log(`💥 没打下来，你们拖着伤员撤了回来（你健康 -${h}）。`, 'bad'); this.morale(-5); this.stressAll(5);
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
        { label: '正面防守', desc: `有效防御 ${def}（墙只算一半，放哨的人加倍）对 ${pw}` },
        { label: '设伏', desc: guards ? `有 ${guards} 个人在放哨，可以打他们一个措手不及` : '需要有人在「放哨」', disabled: !guards, reason: '没有人放哨' },
        { label: '谈判', desc: `口才 ${this.socLv('charm')}：说服他们拿点东西就走`, disabled: this.socLv('charm') < 2, reason: '需要口才 2' },
        { label: '交出物资', desc: '损失一成五的物资，没有人受伤' },
      ];
      const i = await this.choose(`🔫 ${F.name}来袭`, `半夜，手电的光在窗外晃。是${F.icon}${F.name}的人，带着枪。\n\n他们不像丧尸那样往墙上撞——他们会找薄弱的地方，会抢仓库，会抓人。`, opts, '🔫', '_raid');
      const lose = async () => {
        const hurtN = rint(1, 3); const L = this.people().sort(() => Math.random() - 0.5).slice(0, hurtN);
        L.forEach(p => { const h = rint(8, 20); this.hurt(p.isPlayer ? 'player' : p.ref.uid, h, 'fight'); });
        this.log(`💥 ${F.name}冲了进来。${L.map(p => p.name).join('、')}中了枪。`, 'bad');
        this.loseSupplies(0.1, `${F.name}抢走了`); s.stats.nightsLost++;
        const tk = s.team.filter(m => !m.away && !m.iso && m.hp > 0);
        if (tk.length && Math.random() < 0.35) this.kidnap(pickOne(tk), fid);
        this.morale(-6); this.stressAll(6);
      };
      if (i === 3) { this.loseSupplies(0.15, `交给${F.name}的`); this.facRep(fid, 5); this.log(`你打开门，让他们拿走了想要的东西。没有人受伤。`, 'dim'); return; }
      if (i === 2) {
        if (Math.random() < 0.3 + this.socLv('charm') * 0.12) { this.useFood(8); this.socGain('charm', 1); this.log(`你隔着门和他们谈了半个小时。最后他们拿了 8 份粮食，走了。`, 'good'); return; }
        this.log('谈崩了。枪声响了起来。', 'bad');
        if (def * 0.85 * (0.7 + Math.random() * 0.6) >= pw) { this.log(`🛡️ 你们还是守住了。`, 'good'); this.facRep(fid, -5); return; }
        return lose();
      }
      if (i === 1) {
        const sp = this.squadPower(s.team.filter(m => m.work === 'guard' && !m.away).slice(0, 4));
        if (sp * (0.7 + Math.random() * 0.8) >= pw * 0.6) {
          this.log(`🎯 他们刚翻过墙，就被埋伏的人包了饺子。`, 'good'); this.add('ammo', rint(2, 4)); this.facRep(fid, -10); if (f) f.power = Math.max(1, f.power - 10);
          if (this.capture && this.prisonCap && this.prisonCap() && (s.prisoners || []).length < this.prisonCap()) this.capture({ name: `${F.name}的人`, icon: F.icon, kind: fid === 'tiger' ? 'gang' : 'bandit', anon: true });
          this.socGain('courage', 1); return;
        }
        this.log('埋伏被看穿了。', 'bad'); return lose();
      }
      if (def * (0.7 + Math.random() * 0.6) >= pw) { this.log(`🛡️ 你们守住了。${F.name}丢下几个人，撤了。`, 'good'); this.add('ammo', rint(1, 2)); s.stats.nightsWon++; this.facRep(fid, -5); if (f) f.power = Math.max(1, f.power - 5); return; }
      return lose();
    },
    kidnap(m, fid) {
      const s = this.s; s.hostages = s.hostages || [];
      this.dropMember(m); s.hostages.push({ m, fid, until: s.sDay + 5 });
      this.log(`😱 ${m.name}被${D.FACTIONS[fid].name}抓走了！雷达上标出了他们的位置。5 天之内要救回来，或者付赎金。`, 'big');
    },
    async hostageMenu(i) {
      const s = this.s; const h = (s.hostages || [])[i]; if (!h || this.busy) return; const F = D.FACTIONS[h.fid];
      const k = await this.choose(`营救${h.m.name}`, `${h.m.name}被关在${F.icon}${F.name}的据点里。还剩 ${h.until - s.sDay} 天。`, [
        { label: '强攻救人', desc: '2 行动点；带上小队', disabled: s.ap < 2, reason: '需要 2 个行动点' },
        { label: '付赎金', desc: '25 份食物', disabled: this.foodTotal() < 25, reason: '食物不够' },
        { label: '算了', desc: '' }], '😱', '_raid', h.m);
      if (k === 1) { this.useFood(25); s.hostages.splice(i, 1); s.team.push(h.m); this.log(`💰 你付了赎金。${h.m.name}瘦了一圈，但活着回来了。`, 'good'); this.refresh(); this.save(); return; }
      if (k === 0) return this.runCustom({ ap: 2, stamina: 30 }, async () => {
        const n0 = (this.fac(h.fid) || {}).power;
        await this.storyFight(h.fid, 0.9, `${F.name}的据点`, () => { s.hostages = s.hostages.filter(x => x !== h); if (s.team.indexOf(h.m) < 0 && (s.reserve || []).indexOf(h.m) < 0) s.team.push(h.m); h.m.stress = 50; this.log(`🔓 你们砸开了门。${h.m.name}看到你的那一刻，哭了。`, 'good'); });
        return { ap: 2 };
      });
    },
    storyMorning() {
      const s = this.s;
      (s.hostages || []).slice().forEach(h => {
        if (s.sDay > h.until) { s.hostages = s.hostages.filter(x => x !== h); this.log(`💀 期限过了。你再也没有见到${h.m.name}。`, 'bad'); this.stressAll(12); this.morale(-10); s.stats.deaths++; }
      });
      // 内鬼没处理：偷东西
      if (s.flags.cultMole && Math.random() < 0.15) { const m = this.memUid(s.flags.cultMole); if (m) { this.loseSupplies(0.08, `${m.name}偷偷送去了教团`); if (Math.random() < 0.4) { this.dropMember(m); this.log(`${m.name}消失了，留下一张画着眼睛的传单。`, 'bad'); s.flags.cultMole = 0; } } else s.flags.cultMole = 0; }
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
    if (s.flags.sosGuest && s.phase === 'survival') { s.flags.sosGuest = false; this.log('🆘 有人看到了屋顶上的 SOS，一路找了过来。', 'event'); await this.meetSurvivor({ direct: true }); }
    return r;
  });
  wrap('nightLabel', function (o, a) { const s = this.s; return s.today && s.today.night === 'human' ? `🔫 ${D.FACTIONS[s.today.raider].name}突袭` : o.apply(this, a); });
  wrap('nightAttack', async function (o, a) {
    const s = this.s;
    // 早上的剧情说「今晚他们会来」：剧情在定好夜晚类型之后才发生，这里补上
    if (s.today && s.today.night !== 'tide' && s.today.night !== 'human' && s.flags.humanRaid) { if (this.facAlive(s.flags.humanRaid)) this.toHumanNight(s.flags.humanRaid); else s.flags.humanRaid = null; }
    if (s.today && s.today.night === 'human') {
      if (this.facAlive(s.today.raider)) return this.humanRaid(s.today.raider);
      this.log(`🔫 ${D.FACTIONS[s.today.raider].name}已经垮了，今晚没有人来。`, 'dim'); s.today.night = 'quiet';   // 白天把对方打垮了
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
      R.blips.push({ id: 'hostage:' + i, kind: 'life', x: Math.cos(rad) * dd, y: Math.sin(rad) * dd, a: F.a, d: F.d, label: `人质：${h.m.name}`, icon: '😱', sub: [`被${F.name}关着，还剩 ${h.until - s.sDay} 天`], acts: [{ id: 'hostage:' + i, label: '营救 / 付赎金', desc: '' }] }); });
    return R;
  });
  wrap('radarDo', async function (o, a) { const [k, v] = String(a[0]).split(':'); if (k === 'hostage') return this.hostageMenu(+v); return o.apply(this, a); });
  // 两面下注：同时给一对死对头办事，可能露馅
  wrap('facQuestDone', function (o, a) {
    const r = o.apply(this, a); const s = this.s; const id = a[0]; s.facHelp = s.facHelp || {}; s.facHelp[id] = s.sDay;
    const F = D.FACTIONS[id];
    F.rivals.forEach(rv => {
      if (s.facHelp[rv] && s.sDay - s.facHelp[rv] <= 10 && this.facAlive(rv) && Math.random() < 0.3) {
        this.facRep(id, -20, '发现你也在给对头办事'); this.facRep(rv, -20, '发现你两面下注');
        this.log(`🎭 ${F.name}和${D.FACTIONS[rv].name}都发现了：你同时在给他们俩办事。两边都翻了脸。`, 'bad');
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
    if (m && s.team.length > CAP) { s.team.pop(); s.reserve.push(m); this.log(`🏠 队伍满了（${CAP} 人）。${m.name}先住在庇护所那边，有空位了会过来。`, 'dim'); }
    return r;
  });
  wrap('longMorning', function (o, a) {
    const r = o.apply(this, a); const s = this.s;
    while (s.phase === 'survival' && s.reserve && s.reserve.length && s.team.length < CAP) { const m = s.reserve.shift(); s.team.push(m); this.log(`🚪 ${m.name}从庇护所过来了，正式加入队伍。`, 'good'); }
    return r;
  });
})(typeof window !== 'undefined' ? window : globalThis);
