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
    good:    { name: '可靠', icon: '💚', color: '#5fd38a', desc: '值得托付后背的人。' },
    saint:   { name: '圣母', icon: '😇', color: '#ffd36a', desc: '心太软：总想救所有人，会偷偷把物资分给外人，还会把陌生人领进门。' },
    selfish: { name: '自私', icon: '🐍', color: '#e0a050', desc: '只顾自己：抢好的吃、抱怨不停，忠诚低时会偷吃，甚至出卖你。' },
    thief:   { name: '惯偷', icon: '🦝', color: '#e07a5a', desc: '手脚不干净：会趁夜偷拿物资，忠诚太低就卷货跑路。' },
    coward:  { name: '胆小', icon: '🐭', color: '#9aa8c0', desc: '尸潮夜、危险的夜晚会躲起来，不参与战斗。忠诚够高也许能克服。' },
    spy:     { name: '内鬼', icon: '🗡️', color: '#ff4f6a', desc: '团伙安插进来的眼线：会在夜里给外面的人打信号，找机会里应外合。' },
  };

  // 观察时能发现的蛛丝马迹（谈心时有几率出现）
  D.NATURE_TELLS = {
    thief: ['TA 说话的时候，眼睛总往仓库那边瞟。', 'TA 的口袋鼓鼓囊囊的。你一看过去，TA 就把手插进了兜里。', '「仓库钥匙放哪儿了？我……我就随便问问。」'],
    selfish: ['「凭什么我守夜的时候他在睡觉？」TA 抱怨个不停。', 'TA 吃饭总是第一个，挑的也总是最好的那份。', '「我是来帮忙的，又不是来当牛做马的。」'],
    coward: ['一提到晚上守夜，TA 的脸就白了。', 'TA 睡觉的时候抱着一把菜刀，窗外一点动静就吓醒。', '「要、要不……今晚我守厨房？厨房离门远。」'],
    spy: ['「咱们这儿一共囤了多少吃的？够吃几天？」TA 问得很随意。', 'TA 对你们的门锁和守夜轮班格外感兴趣。', '半夜你醒来，看见 TA 在窗边摆弄手机——末日后早就没有信号了。'],
    saint: ['「外面那么多人在挨饿，我们是不是该做点什么？」', 'TA 把自己那份饼干掰了一半，说要留给楼下的流浪汉。', '「每个人都值得被救，不是吗？」'],
  };

  // 固定性格（剧情人物）
  D.NPC_NATURE = { mom: 'good', dad: 'good', ajie: 'good', linxiao: 'good', zhou: 'good', uncle: 'selfish', zhangwei: 'coward', cousin: 'selfish' };
  // 初始忠诚
  D.LOYAL_START = { mom: 90, dad: 85, ajie: 75, linxiao: 70, zhou: 70, uncle: 35, zhangwei: 45, cousin: 40 };

  // ======================= 个人档案 =======================
  // pages[0] 一开始就能看；pages[1] 忠诚 ≥ 60 或谈心 2 次后解锁；pages[2] 完成个人剧情（或忠诚 ≥ 90）后解锁
  D.BIOS = {
    mom: { tag: '52 岁 · 退休会计', wish: '想回城西老房子，取回那本老相册。', pages: [
      '在国企做了三十年会计，连菜市场的零钱都要记进本子。你的每一次考试成绩，她都抄在一个牛皮纸本上。',
      '你爸年轻时脾气倔，是她一个人撑起了这个家。你上大学那年，她偷偷卖了外婆留下的金镯子。',
      '那本老相册里夹着一张你小学的三好学生奖状。她说：「等这一切结束了，我们还要拍一张全家福。」'],
      talk: ['「你瘦了。来，这块肉你吃。」', '「我就说你从小就不撒谎。」', '「你爸嘴上不说，昨晚一直在门口守着你。」'] },
    dad: { tag: '58 岁 · 退休钳工', wish: '想用好钢材给大门焊一道真正的防线。', pages: [
      '在国营机械厂干了一辈子钳工，手上的老茧比你的脸皮还厚。他相信的东西不多：新闻联播，和自己的手艺。',
      '他从不说软话。你七岁那年发高烧，他背着你跑了三公里去医院，到了才发现自己没穿鞋。',
      '他焊的那道门上，用电焊歪歪扭扭刻了四个字：「平安回家」。'],
      talk: ['「门轴我又上了点油，没声了。」', '「当年厂里比这苦多了。」', '「……你做得对。我当初不该挂你电话。」'] },
    ajie: { tag: '29 岁 · 汽修店老板', wish: '想把皮卡改装成能撞开尸群的「末日战车」。', pages: [
      '你们从穿开裆裤就认识。初中他替你出头打了一架，被学校记了大过，到现在还说「值」。',
      '汽修店是他借了二十万开起来的。店里挂着他的赛车梦：一辆没改完的老吉普。',
      '改装完的皮卡被他喷了一行红字：「末日专线 · 兄弟包邮」。'],
      talk: ['「兄弟，等这事完了，咱俩去跑一趟川藏线。」', '「发动机的声音就是我的白噪音。」', '「你说，那些丧尸以前也有自己的车吗？」'] },
    linxiao: { tag: '28 岁 · 急诊科医生', wish: '想回医院取回她藏起来的研究笔记。', pages: [
      '大学时她是你们班最拼的人。毕业后进了市二院急诊科，三年没过一个完整的春节。',
      '爆发前一周，她接诊的第一个「狂犬病」病人咬伤了她的同事。尸检报告被封存时，她偷偷拍了照片。',
      '她的笔记最后一页只有一行字：「它不像是自然产生的。编号 0427？」'],
      talk: ['「把手伸出来，我看看伤口。」', '「潜伏期最短只有四十分钟。记住了。」', '「我以前觉得医生能救所有人。」'] },
    zhou: { tag: '61 岁 · 退伍老兵', wish: '城郊检查站有他当年的战友，他想去看一看。', pages: [
      '在西北边防当了十二年兵，退伍后在小区当了二十年门卫。小区的野猫都怕他。',
      '老伴走得早，儿子在国外，三年没回来。他家里最值钱的东西，是一枚擦得锃亮的三等功勋章。',
      '他把战友的狗牌挂在了你们大门上：「这扇门后面的人，我来守。」'],
      talk: ['「站岗的时候，别看火光。看黑的地方。」', '「刀要磨，人要睡。」', '「我儿子……算了，不提了。」'] },
    uncle: { tag: '55 岁 · 小卖部老板', wish: '（他从来不说自己想要什么。）', pages: [
      '家族群里的「人生导师」。开了二十年小卖部，最爱在年夜饭上点评晚辈的工资和对象。',
      '他年轻时是村里第一个出去闯的人，赔光了钱回来，从此再也没正眼看过谁。',
      '他小卖部的后屋，一直锁着一个铁皮箱子。他说那是「留着救命的」。'],
      talk: ['「我吃的盐比你吃的米都多。」', '「这米怎么这么糙？你们年轻人就是不会挑。」', '「……外甥，以前那些话，你别往心里去。」'] },
    zhangwei: { tag: '30 岁 · 隔壁工位的同事', wish: '想搭一个广播站，告诉其他幸存者：这里还有人。', pages: [
      '工位在你隔壁，五年里你们说过最多的一句话是「借个充电器」。他转发过你所有的出糗视频。',
      '他朋友圈天天晒健身照，其实健身卡办了三年只去过两次。他怕黑，至今开着小夜灯睡觉。',
      '他用旧电台搭了个广播站，每天晚上对着话筒念一遍：「这里还有人活着。」'],
      talk: ['「我以前……挺不是东西的，对吧？」', '「你说我们会不会是这个城市最后几个活人？」', '「我今天守夜没睡着，真的！」'] },
    cousin: { tag: '19 岁 · 二舅的独生子', wish: '想证明自己不是个废物。', pages: [
      '高考落榜后在家打了一年游戏。他叫你「哥」的时候，一般是要借钱。',
      '他手机备忘录里写着一行字：「等我有本事了，要把欠哥的都还上。」',
      '他第一次搜刮回来时手还在抖，却把抢到的巧克力全塞给了你。'],
      talk: ['「哥，有没有充电宝？我就看一眼存档。」', '「我爸那人……你别跟他计较。」', '「下次出去带上我呗。」'] },

    // ---- 幸存者 ----
    dazhuang: { tag: '31 岁 · 健身教练', wish: '想把所有人都练成能打的样子。', pages: [
      '城东一家健身房的金牌教练，卧推一百四十公斤。末日那天他用杠铃杆打出了一条路。',
      '他私下说，自己其实最怕的是饿：小时候家里穷，一个馒头要分三顿吃。',
      '他在门后写了一张训练表，最后一行是：「活下去也是一种训练。」'] },
    suqing: { tag: '34 岁 · 私房菜厨师', wish: '想再做一桌像样的菜。', pages: [
      '在老城区开了一家只有四张桌子的私房菜馆，要提前一个月订位。',
      '她的菜刀是师傅传下来的，刀柄上缠着褪色的红绳。末日后她用它砍过丧尸，然后哭着把刀洗了三遍。',
      '那一桌菜之后，她把菜单写在了墙上：「末日私房菜 · 每日一道 · 不收钱」。'] },
    laoma: { tag: '47 岁 · 建筑工人', wish: '城南的烂尾楼工地，他知道哪里有材料。', pages: [
      '在工地上干了二十多年，盖过的楼比他见过的人还多，却没有一套是自己的。',
      '他每个月往老家寄钱，儿子在县城读高中。爆发后他再也打不通那个电话。',
      '他用钢筋给你们的门焊了个横闩，说：「这玩意儿，丧尸扛不动。」'] },
    xiaoya: { tag: '22 岁 · 医学院学生', wish: '她的哥哥是市二院的护士，爆发那天在上夜班。', pages: [
      '临床医学大四，实习时在急诊科跟过班。她能用一根鞋带给伤口止血。',
      '她和哥哥是孤儿院出来的，哥哥打工供她读完了大学。',
      '她把哥哥的工牌挂在床头，每天早上看一眼。'] },
    afeng: { tag: '27 岁 · 消防员', wish: '城东消防中队的装备库，钥匙还在他身上。', pages: [
      '城东消防中队的一级消防士，从火场里背出来过十一个人。',
      '爆发那天中队接到上百个求救电话，最后一个任务出去后，队友们再也没回来。',
      '他把消防头盔挂在门口：「我欠他们的，就在这儿还。」'] },
    aqiang: { tag: '44 岁 · 城郊菜农', wish: '农科所的种子库，有全市最好的种子。', pages: [
      '在城郊种了二十年菜，看天吃饭，手背被太阳晒得像树皮。',
      '他总说城里人娇气，可他自己连电梯都不敢坐。',
      '菜地冒出第一茬新芽那天，他蹲在地头看了一下午。'] },
    leo: { tag: '26 岁 · 无线电爱好者', wish: '有个奇怪的频段，他想弄明白。', pages: [
      '真名叫李欧，白天修手机，晚上在天台上架天线，跟全世界的业余电台聊天。',
      '他相信外星人，也相信阴谋论。末日来了以后，他说自己「一点都不惊讶」。',
      '他把那串数字刻在了桌角：0、4、2、7。'] },
    liu: { tag: '38 岁 · 派出所民警', wish: '派出所枪械室的钥匙，他一直挂在脖子上。', pages: [
      '片区民警，管了十年鸡毛蒜皮的小事：丢猫、吵架、电动车被偷。',
      '爆发那天他开着警车接了三趟群众，第四趟回来时，所里已经失守了。',
      '他把警号别在胸口：「只要我还活着，这里就还有警察。」'] },
    xiaomi: { tag: '9 岁 · 走散的小学生', wish: '她梦见妈妈在学校门口等她。', pages: [
      '实验小学三年级二班，学号 17。书包里装着一本没写完的寒假作业。',
      '她会背整首《春晓》，最喜欢的动物是熊猫。妈妈说好放学来接她。',
      '她把妈妈的寻人启事折成小方块，放在枕头底下。'] },
    chenge: { tag: '40 岁 · 自称货车司机', wish: '「我？我就想活下去，跟你们一样。」', pages: [
      '他说自己跑了十五年长途货运，车翻在了高架桥下。他说话滴水不漏，笑起来很和善。',
      '他的手很干净，指甲修得整整齐齐——不太像握了十五年方向盘的手。他的旧手机总在半夜亮一下。',
      '后来你才知道，他从来没开过货车。'] },
    linjie: { tag: '45 岁 · 社区志愿者', wish: '想救更多的人，哪怕一个也好。', pages: [
      '在社区做了十年志愿者，谁家老人生病、谁家孩子没人接，她都记在心上。',
      '她相信人性本善。末日后她依然这么相信——这让她既温暖，又危险。',
      '她在门口挂了一块小牌子：「这里有热水」。'] },
    huangmao: { tag: '20 岁 · 小混混', wish: '「……我想重新做人，行不行？」', pages: [
      '一头黄毛，胳膊上有个没纹完的老虎。他说自己被帮派赶了出来，因为「不够狠」。',
      '他十四岁就出来混了，没读完初中。他会撬锁、会偷车，也会在没人的时候偷偷给流浪猫喂火腿肠。',
      '他把那个没纹完的老虎用烟头烫掉了。'] },
    sun: { tag: '43 岁 · 超市经理', wish: '「以后分东西，我要多拿一份。」', pages: [
      '惠民超市的门店经理，爆发前一天还在开会讲「客户至上」。他知道后仓的门禁密码。',
      '他信奉一句话：「末日也是一门生意。」他算得清每一份口粮的价钱。',
      '他终于肯把那件西装脱下来，换上了大家的旧外套。'] },
    aming: { tag: '20 岁 · 大学生', wish: '想不再害怕。', pages: [
      '理工大学大二，说话有点结巴。爆发那天，他在宿舍衣柜里躲了三天三夜。',
      '他很聪明，会修收音机、会算发电机的油耗，就是不敢看丧尸的脸。',
      '他在墙上用小字写满了：「我不怕。我不怕。我不怕。」'] },
    qinjie: { tag: '39 岁 · 前保安队长', wish: '想把这里的安保排班弄好。', pages: [
      '在高档小区当了八年保安队长，带过一支二十人的队伍。说话少，做事利落。',
      '她离过婚，一个人带大了女儿。女儿在外地读大学，爆发前最后一条微信是「妈，我没事」。',
      '她把巡逻表贴在了门背后，每个人的名字都写得工工整整。'] },
    // 事件里加入的人
    '赵姐': { tag: '36 岁 · 带着女儿的母亲', pages: ['她在对面楼的阳台上挥了三天床单。为了女儿，她什么都能做。'] },
    '朵朵': { tag: '6 岁 · 赵姐的女儿', pages: ['朵朵怕黑，但从来不哭。她说妈妈哭的时候，她要当大人。'] },
    '小周': { tag: '24 岁 · 背包客', pages: ['和女友一起背着登山包闯过了半座城。他说他们原本计划这个月去西藏。'] },
    '小林': { tag: '23 岁 · 背包客', pages: ['小周的女友，护理专业毕业。她的登山包里装的东西比看起来多。'] },
    '小石头': { tag: '8 岁 · 敲门的小孩', pages: ['他不肯说自己的爸妈去哪了。他每天都把鞋子擦得干干净净，说「等他们来接我」。'] },
    '老许': { tag: '52 岁 · 外科医生', pages: ['市一院的外科主任，做过上千台手术。腿上的伤是被抢药的人砍的——不是丧尸。'] },
    '阿琳': { tag: '29 岁 · 白领', pages: ['在写字楼天台上熬了五天，靠喝空调冷凝水活下来。'] },
    '老高': { tag: '50 岁 · 部门主管', pages: ['公司的中层领导。在天台上，他把最后半瓶水让给了新来的实习生。'] },
    '王老师': { tag: '41 岁 · 小学老师', pages: ['实验小学的语文老师。爆发那天，她带着三个没被接走的孩子躲进了三楼教室。'] },
    '小豆': { tag: '8 岁 · 小学生', pages: ['话最多的那个。他说长大要当消防员。'] },
    '妞妞': { tag: '7 岁 · 小学生', pages: ['抱着一只少了一只耳朵的兔子玩偶，谁也不给碰。'] },
    '阿宝': { tag: '9 岁 · 小学生', pages: ['最安静的孩子，会把自己的饼干省下来给王老师。'] },
    '小粉丝': { tag: '22 岁 · 你的粉丝', pages: ['看了你的生存视频，提前囤了货，一路找到了这里。他说你是他的偶像。'] },
    azhe: { tag: '25 岁 · 急诊科护士', pages: ['小雅的哥哥。在医院的药房里锁了自己十几天，靠葡萄糖水活了下来。'] },
    mima: { tag: '35 岁 · 小米的妈妈', pages: ['她每天都去学校门口等。第十几天，她终于等到了。'] },
    xiaokai: { tag: '23 岁 · 外卖骑手', pages: ['酸雨里被你们救下来的骑手。他认得这座城市的每一条小路。'] },
    laozhao: { tag: '50 岁 · 流浪汉', pages: ['林姐从楼下扶回来的人。他说自己以前是开出租车的。'] },
    alan: { tag: '27 岁 · 「温暖之家」的幸存者', pages: ['从冷库里被你们救出来的人。她不愿意提起那里发生的事。'] },
    laoqian: { tag: '60 岁 · 「温暖之家」的幸存者', pages: ['被关在冷库最里面的老人。出来的那天，他对着太阳看了很久。'] },
    exlover: { tag: '你的前任', pages: ['你们在一起三年。分手那天，TA 说你「没出息，看不到未来」。'] },
    exnew: { tag: '前任的现任', pages: ['开着宝马来接走你前任的那个人。现在他的皮鞋已经磨破了。'] },
    laoli: { tag: '52 岁 · 跟了你十年的老工人', pages: ['你刚当包工头那年，是他第一个跟着你干。他说你是他见过最讲义气的老板。'] },
    xiaoliu: { tag: '24 岁 · 钢筋工', pages: ['老李的同乡，干活不惜力，一顿能吃四碗饭。'] },
  };

  // ======================= 末日里能救到的幸存者 =======================
  // nature：性格权重；look：第一眼的印象（也是线索）
  D.SURVIVORS = [
    { id: 'dazhuang', name: '大壮', icon: '💪', hp: 110, combat: 4, skill: null, desc: '健身教练', nature: { good: 85, selfish: 15 }, look: '肌肉把 T 恤撑得紧绷绷的，手里攥着一根杠铃杆。' },
    { id: 'suqing', name: '苏晴', icon: '👩‍🍳', hp: 80, combat: 1, skill: 'cook', desc: '私房菜厨师', nature: { good: 85, saint: 15 }, look: '围裙上全是血，腰间别着一把用红绳缠着的菜刀。' },
    { id: 'laoma', name: '老马', icon: '👷', hp: 95, combat: 3, skill: 'handy', desc: '建筑工人', nature: { good: 80, selfish: 20 }, look: '安全帽上有个凹坑，手里还拎着一把瓦刀。' },
    { id: 'xiaoya', name: '小雅', icon: '👩‍🎓', hp: 80, combat: 1, skill: 'medic', desc: '医学院学生', nature: { good: 85, saint: 15 }, look: '白大褂下面穿着运动服，背包上挂着一个听诊器。' },
    { id: 'afeng', name: '阿峰', icon: '🧑‍🚒', hp: 100, combat: 4, skill: null, desc: '消防员', nature: { good: 95, selfish: 5 }, look: '消防服被撕了一道口子，眼神很稳。' },
    { id: 'aqiang', name: '阿强', icon: '🧑‍🌾', hp: 95, combat: 2, skill: 'farmer', desc: '城郊菜农', nature: { good: 80, thief: 20 }, look: '晒得黝黑，口袋里装着几包皱巴巴的种子。' },
    { id: 'leo', name: 'Leo', icon: '🧑‍💻', hp: 80, combat: 1, skill: 'tech', desc: '无线电爱好者', nature: { good: 75, coward: 25 }, look: '背着一根比他还高的天线，嘴里念念有词。' },
    { id: 'liu', name: '刘警官', icon: '👮', hp: 100, combat: 5, skill: 'soldier', desc: '派出所民警', nature: { good: 90, selfish: 10 }, look: '警服皱巴巴的，警号擦得很亮。' },
    { id: 'xiaomi', name: '小米', icon: '🧒', hp: 60, combat: 0, skill: null, desc: '走散的小学生', nature: { good: 100 }, look: '背着一个粉色书包，攥着一张折成小方块的纸。' },
    { id: 'chenge', name: '陈哥', icon: '🧔‍♂️', hp: 95, combat: 3, skill: null, desc: '自称货车司机', nature: { spy: 75, good: 25 }, look: '他笑得很和善，说话滴水不漏。手上没有一点老茧。' },
    { id: 'linjie', name: '林姐', icon: '👩‍🦳', hp: 80, combat: 1, skill: 'cook', desc: '社区志愿者', nature: { saint: 80, good: 20 }, look: '胳膊上还戴着社区志愿者的红袖章。她第一句话是问你们有没有受伤。' },
    { id: 'huangmao', name: '黄毛', icon: '🧑‍🎤', hp: 90, combat: 3, skill: null, desc: '被帮派赶出来的小混混', nature: { thief: 60, good: 40 }, look: '一头黄毛，胳膊上有个没纹完的老虎，眼神躲躲闪闪。' },
    { id: 'sun', name: '孙经理', icon: '👔', hp: 85, combat: 1, skill: null, desc: '超市经理', nature: { selfish: 70, good: 30 }, look: '西装革履，皮鞋锃亮，开口第一句是「我们可以谈谈条件」。' },
    { id: 'aming', name: '阿明', icon: '🧑‍🔬', hp: 75, combat: 2, skill: 'tech', desc: '理工大学生', nature: { coward: 75, good: 25 }, look: '瘦高个，说话结巴，听到一点响动就缩脖子。' },
    { id: 'qinjie', name: '秦姐', icon: '💂‍♀️', hp: 100, combat: 4, skill: 'soldier', desc: '前保安队长', nature: { good: 90, selfish: 10 }, look: '短发，腰上别着一根伸缩警棍，站得笔直。' },
  ];
  // 事件里加入的人的性格
  D.NAME_NATURE = { laoli: 'good', xiaoliu: 'good', '朵朵': 'good', '小石头': 'good', '小豆': 'good', '妞妞': 'good', '阿宝': 'good', '王老师': 'good', '赵姐': 'good', '老许': 'good', azhe: 'good', mima: 'good', alan: 'good', laoqian: 'good', exlover: 'good', exnew: 'selfish' };

  // ======================= 个人剧情 =======================
  // 每个人一段；忠诚够、相处够久才会出现；「以后再说」三天后会再来
  const Q = (key, loyal, days) => (s, G) => !!G.questReady(key, loyal, days);
  const M = (G, key) => G.mem(key);

  add({ id: 'q_mom', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '📷', title: '妈妈的老相册', cond: Q('mom', 50, 3),
    text: '妈妈坐在窗边发呆。\n\n「城西老房子的五斗柜里，有一本相册。你外婆、你小时候……都在里面。」她顿了顿，「我知道外面危险，就是……想再看一眼。」',
    options: [
      { label: '陪她回去一趟', desc: '消耗 1 行动，路上有风险（战力越高越安全）', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; const m = M(G, 'mom');
        if (G.trial(32)) { G.addFood(6); G.morale(10); G.log('老房子的米缸里还有半缸米。妈妈抱着相册，一页一页地翻，翻到你小学那张奖状时笑出了声。', 'good'); G.questDone(m); }
        else { G.hurt('player', G.rint(10, 20), 'zombie'); if (m) m.hp -= 10; G.log('楼道里涌出一群丧尸，你们只能空手逃回来。妈妈一路都在说「不要紧，不要紧」。', 'bad'); G.questLater(m); } } },
      { label: '「我一个人去，你在家等着」', desc: '消耗 1 行动，只有你冒险', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; const m = M(G, 'mom');
        if (G.trial(28)) { G.addFood(6); G.morale(8); G.log('你把相册揣在怀里带了回来。妈妈什么也没说，只是抱了你很久。', 'good'); G.questDone(m); }
        else { G.hurt('player', G.rint(15, 25), 'zombie'); G.log('你没能走到城西。', 'bad'); G.questLater(m); } } },
      { label: '「现在太危险了，过几天再说」', run: (s, G) => { G.questLater(M(G, 'mom')); G.log('「嗯，妈知道。」她低下头，继续发呆。'); } },
    ] });

  add({ id: 'q_dad', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🔧', title: '老钳工的手艺', cond: Q('dad', 50, 3),
    text: '爸爸把工具箱往地上一放：「光靠木板钉门不行。给我点好钢材，我焊一道真正的门。」',
    options: [
      { label: '给他 2 块钢板', desc: '永久防御 +12，再焊一个拒马', req: s => (!has(s, 'steel', 2) ? '钢板不够' : null), run: (s, G) => {
        G.take('steel', 2); s.flags.dadGate = true; G.add('barricade', 1);
        G.log('电焊的火花响了一整个下午。新门上歪歪扭扭刻着四个字：「平安回家」。', 'good'); G.questDone(M(G, 'dad')); } },
      { label: '给他 3 套木板', desc: '做一个拒马、一个燃烧陷阱', req: s => (!has(s, 'board', 3) ? '木板不够' : null), run: (s, G) => {
        G.take('board', 3); G.add('barricade', 1); G.add('firetrap', 1);
        G.log('爸爸嘴里嫌木头不结实，手上却一点没停。', 'good'); G.questDone(M(G, 'dad')); } },
      { label: '「家里没材料了」', run: (s, G) => { G.questLater(M(G, 'dad')); G.log('他「嗯」了一声，又去擦那把老锉刀。'); } },
    ] });

  add({ id: 'q_ajie', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🛻', title: '末日战车', cond: Q('ajie', 50, 3),
    text: '阿杰围着皮卡转了三圈：「兄弟，给我一桶柴油、一块钢板，我把它改成撞得开尸群的战车！」',
    options: [
      { label: '给他材料', desc: '搜刮战力永久 +8', req: s => (!has(s, 'diesel') || !has(s, 'steel') ? '需要 1 桶柴油 + 1 块钢板' : null), run: (s, G) => {
        G.take('diesel', 1); G.take('steel', 1); s.flags.warCar = true; s.pickup = true;
        G.log('车头焊上了撞角，车窗封上了铁网，车门上喷着一行红字：「末日专线 · 兄弟包邮」。', 'good'); G.questDone(M(G, 'ajie')); } },
      { label: '「先欠着」', run: (s, G) => { G.questLater(M(G, 'ajie')); G.log('「行，记账上！」阿杰拍了拍引擎盖。'); } },
    ] });

  add({ id: 'q_linxiao', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '📓', title: '林晓的笔记', cond: Q('linxiao', 50, 4),
    text: '林晓翻来覆去睡不着：「我在医院值班室的柜子里藏了一本笔记——病毒的潜伏期、发作症状，还有尸检照片。有了它，我能想办法对付感染。」',
    options: [
      { label: '陪她去市二院（一整天）', desc: '需要 2 个行动点，危险', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: (s, G) => {
        s.ap = Math.max(0, s.ap - 2); const m = M(G, 'linxiao');
        if (G.trial(44)) {
          s.flags.cureNotes = true; s.flags.labKnown = true; G.add('antibiotic', 2);
          G.log('笔记还在。最后一页只有一行字：「它不像是自然产生的。编号 0427？」', 'event');
          G.log('从今以后，医生能在没有抗生素的情况下控制住感染。', 'good'); G.questDone(m);
        } else { G.hurt('player', G.rint(15, 28), 'zombie'); if (m) m.hp -= 12; G.log('急诊大厅里全是穿着病号服的丧尸。你们没能上到三楼。', 'bad'); G.questLater(m); } } },
      { label: '「现在去太危险了」', run: (s, G) => G.questLater(M(G, 'linxiao')) },
    ] });

  add({ id: 'q_zhou', phase: 'survival', days: [8, 29], weight: 3, repeat: true, icon: '🎖️', title: '老兵的战友', cond: Q('zhou', 50, 4),
    text: '周叔擦着那枚三等功勋章：「城郊检查站，有我当年一个班的兄弟。我想去看看他……不管是死是活。」',
    options: [
      { label: '陪他去（一整天）', desc: '需要 2 个行动点，可能找到军用物资', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: (s, G) => {
        s.ap = Math.max(0, s.ap - 2); const m = M(G, 'zhou');
        if (G.trial(48)) {
          G.add('armor', 1); G.add('ammo', 2); if (!has(s, 'pistol')) G.add('pistol', 1);
          if (m) m.combat = Math.min(7, m.combat + 1); s.flags.drillMaster = true;
          G.log('值班室里，他的战友已经变成了……周叔敬了个礼，亲手送了他最后一程。', 'event');
          G.log('回来的路上周叔一句话也没说。第二天起，他开始手把手教大家打仗。（训练队员效果翻倍）', 'good'); G.questDone(m);
        } else { G.hurt('player', G.rint(15, 30), 'zombie'); G.log('检查站外面围着上百只丧尸，你们远远看了一眼，只能回头。', 'bad'); G.questLater(m); } } },
      { label: '「等局势好一点」', run: (s, G) => G.questLater(M(G, 'zhou')) },
    ] });

  add({ id: 'q_zhang', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '📻', title: '张伟的广播站', cond: (s, G) => has(s, 'radio') && !!G.questReady('zhangwei', 45, 3),
    text: '张伟抱着电台捣鼓了一晚上：「给我两块蓄电池，我能把它改成广播站——让城里还活着的人知道，这里有人。」',
    options: [
      { label: '给他 2 块蓄电池', desc: '以后会有幸存者循着广播找来（好人坏人都有）', req: s => (!has(s, 'battery', 2) ? '蓄电池不够' : null), run: (s, G) => {
        G.take('battery', 2); s.flags.station = true; G.points(20, '建立广播站');
        G.log('每天晚上八点，张伟都对着话筒念一遍：「这里还有人活着。敲门暗号：三长两短。」', 'good'); G.questDone(M(G, 'zhangwei')); } },
      { label: '「广播会把坏人也引来」', run: (s, G) => { G.questLater(M(G, 'zhangwei')); G.log('张伟张了张嘴，最后什么也没说。'); } },
    ] });

  add({ id: 'q_cousin', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '👦', title: '表弟长大了', cond: Q('cousin', 60, 4),
    text: '表弟突然站到你面前，攥着拳头：「哥，明天出去搜刮……带上我吧。我不想一辈子当废物。」',
    options: [
      { label: '「好，跟紧我」', desc: '他的战斗力 +2，性格变得可靠', run: (s, G) => {
        const m = M(G, 'cousin'); if (m) { m.combat = Math.min(6, m.combat + 2); G.setNature(m, 'good'); }
        G.log('第一次搜刮回来，他的手还在抖，却把抢到的巧克力全塞给了你。', 'good'); G.questDone(m); } },
      { label: '「你还是在家待着吧」', run: (s, G) => { const m = M(G, 'cousin'); G.loyal(m, -5); G.questLater(m); G.log('他「哦」了一声，回去打那台没电的游戏机。'); } },
    ] });

  add({ id: 'q_dazhuang', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🏋️', title: '大壮的训练营', cond: Q('dazhuang', 50, 3),
    text: '大壮把所有人叫到客厅：「都给我起来！末日里没有肌肉，就只能当丧尸的点心！」',
    options: [
      { label: '听教练的', desc: '消耗 1 行动 + 4 份食物；全队战斗力 +1', req: (s, G) => (s.ap < 1 ? '没有行动点' : G.foodTotal() < 4 ? '食物不够' : null), run: (s, G) => {
        s.ap--; G.useFood(4);
        s.team.forEach(m => { if (m.hpMax > 60 && m.combat < 6) m.combat++; });
        G.log('深蹲、俯卧撑、劈砍。所有人累得像狗，晚饭吃得格外香。', 'good'); G.questDone(M(G, 'dazhuang')); } },
      { label: '「改天吧」', run: (s, G) => G.questLater(M(G, 'dazhuang')) },
    ] });

  add({ id: 'q_suqing', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🍲', title: '最后一道菜', cond: Q('suqing', 50, 3),
    text: '苏晴盯着仓库发呆：「如果有一块腊肉，或者一罐蜂蜜……我能做出一桌让所有人都哭出来的菜。」',
    options: [
      { label: '用一串腊肉', desc: '士气 +20，全队忠诚 +8', req: s => (!has(s, 'meat') ? '没有腊肉' : null), run: (s, G) => {
        G.take('meat', 1); G.morale(20); G.loyalAll(8); s.flags.feastRecipe = true;
        G.log('腊肉炒笋干、红烧土豆、一锅热汤。有人吃着吃着就哭了。', 'good'); G.questDone(M(G, 'suqing')); } },
      { label: '用一罐蜂蜜', desc: '士气 +20，全队忠诚 +8', req: s => (!has(s, 'honey') ? '没有蜂蜜' : null), run: (s, G) => {
        G.take('honey', 1); G.morale(20); G.loyalAll(8); s.flags.feastRecipe = true;
        G.log('蜜汁烤饼、拔丝土豆。孩子们舔盘子舔得干干净净。', 'good'); G.questDone(M(G, 'suqing')); } },
      { label: '「省着点吃吧」', run: (s, G) => G.questLater(M(G, 'suqing')) },
    ] });

  add({ id: 'q_laoma', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🏗️', title: '老马的工地', cond: Q('laoma', 45, 2),
    text: '老马蹲在门口抽着最后半根烟：「城南有个烂尾楼工地，我在那儿干过半年。钢筋、木板、铁丝网，堆得像山一样。」',
    options: [{ label: '记下位置', desc: '解锁搜刮地点「烂尾楼工地」', run: (s, G) => { s.flags.siteKnown = true; G.log('解锁搜刮地点：🏗️ 烂尾楼工地（雷达上也能看到）。', 'sys'); G.questDone(M(G, 'laoma')); } }] });

  add({ id: 'q_xiaoya', phase: 'survival', days: [6, 29], weight: 3, repeat: true, icon: '🏥', title: '哥哥在医院', cond: Q('xiaoya', 50, 3),
    text: '小雅攥着一张照片：「我哥是市二院的护士……爆发那天他在上夜班。他答应过我，会等我的。」',
    options: [
      { label: '陪她去找（一整天）', desc: '需要 2 个行动点，危险', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: (s, G) => {
        s.ap = Math.max(0, s.ap - 2); const m = M(G, 'xiaoya');
        if (G.trial(46)) {
          if (G.chance(0.6)) { G.recruit({ key: 'azhe', name: '阿哲', icon: '🧑‍⚕️', hp: 70, combat: 2, skill: 'medic', desc: '急诊科护士' }); G.log('药房的门从里面打开了。兄妹俩抱在一起哭得说不出话。', 'good'); G.points(30, '兄妹重逢'); }
          else { G.morale(-5); G.log('护士站的抽屉里，放着他的工牌和一张没寄出的明信片：「小雅，毕业快乐。」', 'event'); }
          G.questDone(m);
        } else { G.hurt('player', G.rint(15, 28), 'zombie'); G.log('住院部的走廊塌了一半，你们没能过去。', 'bad'); G.questLater(m); } } },
      { label: '「等我们准备好」', run: (s, G) => G.questLater(M(G, 'xiaoya')) },
    ] });

  add({ id: 'q_afeng', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🚒', title: '消防中队', cond: Q('afeng', 45, 2),
    text: '阿峰望着远处冒烟的楼：「我们中队在城东，装备库是锁着的，钥匙我一直带着。灭火器、消防斧、防护服……都在。」',
    options: [{ label: '记下位置', desc: '解锁搜刮地点「消防中队」', run: (s, G) => { s.flags.fireKnown = true; G.log('解锁搜刮地点：🚒 消防中队。', 'sys'); G.questDone(M(G, 'afeng')); } }] });

  add({ id: 'q_aqiang', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🌾', title: '种子库', cond: Q('aqiang', 45, 2),
    text: '阿强说起农科所的时候眼睛在发光：「全市最好的种子都在那儿，耐寒的、高产的……有了它们，菜地能多收一大截！」',
    options: [{ label: '记下位置', desc: '解锁「农科所种子库」；菜地每级多产 1 份', run: (s, G) => { s.flags.seedKnown = true; s.flags.goodSeeds = true; G.log('解锁搜刮地点：🌾 农科所种子库。阿强把自己珍藏的种子也拿了出来。', 'sys'); G.questDone(M(G, 'aqiang')); } }] });

  add({ id: 'q_leo', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '📡', title: '奇怪的频段', cond: (s, G) => has(s, 'radio') && !!G.questReady('leo', 45, 3),
    text: 'Leo 戴着耳机，脸色发白：「有个频段……每天凌晨三点会自动发一串数字：0、4、2、7。不是摩斯码，更像……某种编号。」',
    options: [
      { label: '和他一起破译', desc: '消耗 1 行动', req: s => (s.ap < 1 ? '没有行动点' : null), run: async (s, G) => {
        s.ap--; s.radio += 2; s.flags.labKnown = true;
        G.log('你们守了一整夜。数字之后，是一段不属于任何人类语言的声音。信号源指向城北的生物研究所。', 'event');
        const m = M(G, 'leo'); G.questDone(m);
        if (!s.flags.leoFrag && s.fragments < 3) { s.flags.leoFrag = true; await G.fragment('Leo 破译的信号'); } else G.points(30, '破译信号'); } },
      { label: '「别管了，太邪门」', run: (s, G) => G.questLater(M(G, 'leo')) },
    ] });

  add({ id: 'q_liu', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '🔑', title: '枪械库钥匙', cond: Q('liu', 50, 3),
    text: '刘警官从脖子上摘下一把钥匙：「派出所枪械室的。我走的时候锁上了，里面应该还有东西。」',
    options: [{ label: '收下钥匙', desc: '下次搜刮派出所：手枪、子弹、防刺背心', run: (s, G) => { s.flags.armoryKey = true; G.log('「下次去派出所，直接上二楼，左手第三间。」', 'good'); G.questDone(M(G, 'liu')); } }] });

  add({ id: 'q_xiaomi', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '🎒', title: '小米的妈妈', cond: Q('xiaomi', 50, 4),
    text: '小米半夜哭醒：「我梦见妈妈在学校门口等我……她说好放学来接我的。」',
    options: [
      { label: '去实验小学看看', desc: '消耗 1 行动', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; const m = M(G, 'xiaomi');
        if (G.trial(30)) {
          if (G.chance(0.5)) { G.recruit({ key: 'mima', name: '米妈妈', icon: '👩', hp: 80, combat: 1, skill: 'cook', desc: '小米的妈妈' }); G.morale(15); G.points(30, '母女团聚'); G.log('校门口的台阶上坐着一个女人。小米喊了一声「妈妈」，就再也说不出话了。', 'good'); }
          else { s.flags.xiaomiHope = true; G.morale(5); G.log('公告栏上贴着一张寻人启事：「女儿，妈妈去城东体育场等你。」小米把它小心地叠好，放进书包。', 'event'); }
          G.questDone(m);
        } else { G.hurt('player', G.rint(8, 16), 'zombie'); G.log('学校门口全是丧尸。小米趴在你背上一声没吭。', 'bad'); G.questLater(m); } } },
      { label: '「现在不行」', run: (s, G) => G.questLater(M(G, 'xiaomi')) },
    ] });

  add({ id: 'q_sun', phase: 'survival', days: [2, 29], weight: 3, repeat: true, icon: '🔐', title: '超市的后仓', cond: Q('sun', 25, 2),
    text: '孙经理搓着手：「我知道惠民超市后仓的门禁密码……不过嘛，以后分东西，我要多拿一份。」',
    options: [
      { label: '「成交」', desc: '下次搜刮大型超市收获翻倍；他每天多吃 1 份', run: (s, G) => { s.flags.superCode = true; s.flags.sunShare = true; const m = M(G, 'sun'); G.loyal(m, 10); G.log('「爽快！」他把密码写在了你手心。', 'good'); G.questDone(m); } },
      { label: '「交出密码，不然你就出去」', desc: '他的忠诚 -20', run: (s, G) => { s.flags.superCode = true; const m = M(G, 'sun'); G.questDone(m); G.loyal(m, -40); G.log('他的脸一阵红一阵白，最后还是说了。', 'event'); } },
      { label: '「不需要」', run: (s, G) => G.questLater(M(G, 'sun')) },
    ] });

  add({ id: 'q_qin', phase: 'survival', days: [3, 29], weight: 3, repeat: true, icon: '💂', title: '安保排班', cond: Q('qinjie', 50, 3),
    text: '秦姐检查了一圈门窗：「给我一个下午。巡逻排班、警报铃、退路，我都给你们弄好。」',
    options: [
      { label: '交给你了', desc: '消耗 1 行动；防御永久 +6，装上警报器', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; s.flags.patrol = true; s.shelter.upgrades.camera = true;
        G.log('门背后贴上了一张巡逻表，每个人的名字都写得工工整整。门口的易拉罐串成了一条警报线。', 'good'); G.questDone(M(G, 'qinjie')); } },
      { label: '「下次吧」', run: (s, G) => G.questLater(M(G, 'qinjie')) },
    ] });

  add({ id: 'q_huangmao', phase: 'survival', days: [4, 29], weight: 3, repeat: true, icon: '🐯', title: '黄毛的选择', cond: Q('huangmao', 60, 4),
    text: (s, G) => { const m = G.mem('huangmao'); return m && m.nature === 'thief'
      ? '黄毛把一个布包放在你面前，里面是这些天仓库里少掉的东西。\n\n「……我以前是黑虎帮的，手脚不干净。我不想再这样了。他们的老窝在城南旧冷库，我带你们去端了它。」'
      : '黄毛低着头：「我以前跟过黑虎帮。他们的老窝在城南的旧冷库……我知道怎么进去。」'; },
    options: [{ label: '「我信你」', desc: '雷达上标出黑虎帮据点', run: (s, G) => {
      const m = G.mem('huangmao'); s.flags.gangKnown = true;
      if (m && m.nature === 'thief') { G.addFood(Math.max(3, s.stolenFood || 0)); s.stolenFood = 0; G.setNature(m, 'good'); G.log('他把烫掉的老虎纹身给你看：「以后我就是你的人。」', 'good'); }
      G.log('雷达上多了一个标记：🏴 黑虎帮据点。', 'sys'); G.questDone(m); } }] });

  add({ id: 'q_coward', phase: 'survival', days: [5, 29], weight: 4, repeat: true, icon: '🐭', title: '胆小鬼的勇气',
    cond: s => s.team.some(m => m.nature === 'coward' && m.knownAs === 'coward' && m.loyal >= 65),
    text: s => { const m = s.team.find(x => x.nature === 'coward' && x.knownAs === 'coward' && x.loyal >= 65); s.flags.braveUid = m.uid; return `${m.name}攥着武器站在门口，腿还在抖：\n\n「今晚……让我守前半夜吧。我、我不想再躲在柜子里了。」`; },
    options: [
      { label: '拍拍 TA 的肩膀', desc: '不再胆小，战斗力 +1', run: (s, G) => { const m = G.memUid(s.flags.braveUid); if (m) { G.setNature(m, 'good'); m.combat++; G.loyal(m, 10); m.quest = m.quest || 'done'; } G.morale(5); G.log('那一夜，TA 一直站在门口，一步也没退。', 'good'); } },
      { label: '「你还是去休息吧」', run: (s, G) => { const m = G.memUid(s.flags.braveUid); G.loyal(m, -5); G.log('TA 松了一口气，又好像有点失望。'); } },
    ] });

  // ======================= 内鬼、小偷、圣母、极品亲戚 =======================

  add({ id: 'thief_hunt', phase: 'survival', days: [3, 30], weight: 6, repeat: true, icon: '🕵️', title: '谁动了仓库',
    cond: (s, G) => (s.thefts || 0) >= 2 && !!G.memUid(s.thiefUid) && G.memUid(s.thiefUid).knownAs !== G.memUid(s.thiefUid).nature,
    text: s => `这已经是第 ${s.thefts} 次了。仓库里的东西一点点变少，大家看彼此的眼神都变了。\n\n「肯定有人手脚不干净。」不知道是谁先说了这句话。`,
    options: [
      { label: '半夜蹲守', desc: '体力 -20，大概率抓个现行', run: async (s, G) => {
        G.stam(-20); const m = G.memUid(s.thiefUid);
        if (m && G.chance(0.75)) { G.log(`凌晨三点，仓库的门轻轻响了一声。手电照过去——是${m.name}，怀里抱着两包饼干。`, 'event'); G.reveal(m); await G.caughtThief(m); }
        else G.log('你在黑暗里坐了一夜，什么也没发生。', 'dim'); } },
      { label: '把所有人叫来对质', desc: '心虚的人可能会露馅，也可能冤枉好人', run: async (s, G) => {
        const m = G.memUid(s.thiefUid);
        if (m && (m.loyal < 45 || G.chance(0.5))) { G.log(`${m.name}的脸越来越白，最后低下了头。`, 'event'); G.reveal(m); await G.caughtThief(m); }
        else { const inn = G.pick(s.team.filter(x => x !== m)) || m; G.loyal(inn, -15); G.morale(-8); G.log(`大家的目光落在了${inn.name}身上。TA 委屈得说不出话。真正的小偷还藏在你们中间。`, 'bad'); } } },
      { label: '给仓库加一把锁', desc: '以后被偷得少一些', run: (s, G) => { s.flags.lockedStore = true; G.log('你把仓库钥匙挂在了自己脖子上。', 'dim'); } },
    ] });

  add({ id: 'spy_clue', phase: 'survival', days: [2, 30], weight: 4, repeat: true, icon: '🔦', title: '窗边的手电',
    cond: (s, G) => { const m = G.spy(); return !!m && m.knownAs !== 'spy' && !s.flags.ambush; },
    text: (s, G) => { const m = G.spy(); s.flags.clueUid = m.uid; return `半夜你起来喝水，看见${m.name}站在窗边，手里的手电筒一明一灭。\n\n对面楼顶，也有一点光在回应。`; },
    options: [
      { label: '当场质问', desc: '可能会揭穿 TA', run: (s, G) => {
        const m = G.memUid(s.flags.clueUid); if (!m) return;
        if (G.chance(0.65)) { G.log(`${m.name}的手一抖，手电掉在了地上。「我……我没办法，他们抓了我老婆……」`, 'event'); G.reveal(m); }
        else { G.loyal(m, -5); s.spyClues = (s.spyClues || 0) + 1; G.log(`「我在看外面有没有丧尸啊。」${m.name}笑得很自然。你说不出哪里不对。`, 'dim'); } } },
      { label: '假装没看见，暗中观察', desc: '多留意几次，也许能看出端倪', run: (s, G) => {
        s.spyClues = (s.spyClues || 0) + 1; const m = G.memUid(s.flags.clueUid);
        if (m && s.spyClues >= 2) { G.log(`这已经是你第 ${s.spyClues} 次撞见了。你终于确定：${m.name}在给外面的人报信。`, 'event'); G.reveal(m); }
        else G.log('你悄悄回到床上，一夜没睡着。', 'dim'); } },
      { label: '大概是我想多了', run: (s, G) => G.log('你喝完水，回去睡了。') },
    ] });

  add({ id: 'uncle_power', phase: 'survival', days: [4, 26], weight: 6, icon: '🧔', title: '二舅要管粮',
    cond: (s, G) => { const m = G.mem('uncle'); return !!m && G.joinedDays(m) >= 2; },
    text: '二舅清了清嗓子，当着所有人的面说：\n\n「我是长辈。吃的喝的，以后由我来分。年轻人手脚大，不会过日子。」\n\n屋里一下子安静了。',
    options: [
      { label: '「粮食归你管」', desc: '他的忠诚 +15……', run: (s, G) => { const m = G.mem('uncle'); s.flags.uncleKeeper = s.sDay; G.loyal(m, 15); G.morale(-4); G.log('二舅接过仓库钥匙，腰板一下子挺直了。', 'dim'); } },
      { label: '「这个家我说了算」', desc: '他的忠诚 -12，积分 +10', run: (s, G) => { const m = G.mem('uncle'); G.loyal(m, -12); G.morale(3); G.points(10, '打脸·二舅'); G.log('二舅的脸涨成了猪肝色，摔门回了房间。', 'event'); } },
      { label: '「大家轮流分，公开记账」', desc: '他的忠诚 -4，士气 +4', run: (s, G) => { G.loyal(G.mem('uncle'), -4); G.morale(4); G.log('你在墙上贴了一张账本。谁领了什么，一目了然。', 'good'); } },
    ] });

  add({ id: 'uncle_caught', phase: 'survival', days: [6, 30], weight: 8, icon: '🍱', title: '二舅的床底',
    cond: (s, G) => !!G.mem('uncle') && s.flags.uncleKeeper && s.sDay >= s.flags.uncleKeeper + 3,
    text: s => `表弟偷偷把你拉到一边：「哥……我爸床底下藏了好多吃的。」\n\n你掀开床单——饼干、罐头、矿泉水，整整齐齐码了一排。大概有 ${Math.max(4, s.uncleStash || 0)} 份。`,
    options: [
      { label: '全部收回，钥匙也收回', desc: '他的忠诚 -15', run: (s, G) => { G.addFood(Math.max(4, s.uncleStash || 0)); s.uncleStash = 0; s.flags.uncleKeeper = 0; const m = G.mem('uncle'); G.loyal(m, -15); G.reveal(m); G.log('二舅嘟囔着「我这是替大家存着」，没人理他。', 'event'); } },
      { label: '给他留点面子，私下谈谈', desc: '收回一半，他的忠诚 +5', run: (s, G) => { G.addFood(Math.ceil(Math.max(4, s.uncleStash || 0) / 2)); s.uncleStash = 0; s.flags.uncleKeeper = 0; const m = G.mem('uncle'); G.loyal(m, 5); G.reveal(m); G.log('二舅沉默了很久：「……外甥，二舅老了，怕饿。」', 'event'); } },
    ] });

  add({ id: 'uncle_redeem', phase: 'survival', days: [6, 29], weight: 6, icon: '🗝️', title: '二舅的铁皮箱',
    cond: (s, G) => { const m = G.mem('uncle'); return !!m && m.loyal >= 70 && G.joinedDays(m) >= 4 && m.nature !== 'spy' && !m.quest; },
    text: '二舅半夜把你叫醒，从怀里掏出一把生锈的钥匙：\n\n「小卖部后屋有个铁皮箱……那是我这辈子攒下的东西。以前是二舅混账。你拿去吧。」',
    options: [
      { label: '收下钥匙，去小卖部取', desc: '消耗 1 行动', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; const m = G.mem('uncle'); G.add('gold', 1); G.add('can', 3); G.add('cigarette', 2); G.setNature(m, 'good');
        G.log('铁皮箱里有罐头、烟、一根金条，还有一张你小时候和二舅的合影。', 'good'); G.questDone(m); } },
      { label: '「不用了，二舅。人在就好」', desc: '他的忠诚 +10', run: (s, G) => { const m = G.mem('uncle'); G.loyal(m, 10); G.setNature(m, 'good'); m.quest = 'done'; G.log('二舅转过身去，肩膀抖了很久。', 'good'); } },
    ] });

  add({ id: 'saint_stranger', phase: 'survival', days: [3, 29], weight: 4, repeat: true, icon: '😇', title: '捡回来的人',
    cond: (s, G) => { const m = s.team.find(x => x.nature === 'saint'); return !!m && G.joinedDays(m) >= 2 && s.team.length < 11 && !s.flags.laozhaoIn; },
    text: (s, G) => { const m = s.team.find(x => x.nature === 'saint'); s.flags.saintUid = m.uid; return `${m.name}扶着一个浑身发抖的中年男人进了门：\n\n「他在楼下躺了一整天……我们不能见死不救啊！」\n\n男人的袖子上，有一块深色的污渍。`; },
    options: [
      { label: '先检查他的伤口', desc: '安全第一', run: (s, G) => {
        const m = G.memUid(s.flags.saintUid); G.reveal(m);
        const r = Math.random();
        if (r < 0.35) { G.loyal(m, -5); G.morale(-5); G.log('卷起袖子——是咬痕。男人哭着求你们，最后自己走出了门。', 'bad'); }
        else { s.flags.laozhaoIn = true; G.recruit({ key: 'laozhao', name: '老赵', icon: '🧓', hp: 80, combat: 2, nature: r < 0.6 ? 'thief' : 'good' }); G.log('只是擦伤。他千恩万谢地留了下来。', 'good'); } } },
      { label: '直接让他留下', desc: '圣母会很高兴', run: (s, G) => {
        const m = G.memUid(s.flags.saintUid); G.reveal(m); G.loyal(m, 8);
        if (G.chance(0.35)) { G.hurt('all', G.rint(8, 14), 'zombie'); const p = G.pick(G.people()); if (p.isPlayer) s.pInfected = 1; else p.ref.infected = 1; G.morale(-10); G.log(`半夜，那个男人变了。他扑倒了${p.name}……`, 'bad'); }
        else s.flags.laozhaoIn = true; G.recruit({ key: 'laozhao', name: '老赵', icon: '🧓', hp: 80, combat: 2, nature: G.chance(0.3) ? 'thief' : 'good' }); } },
      { label: '把他请出去', desc: '圣母的忠诚 -12', run: (s, G) => { const m = G.memUid(s.flags.saintUid); G.reveal(m); G.loyal(m, -12); G.morale(-3); G.log(`${m ? m.name : 'TA'}红着眼睛看了你很久，一句话也没说。`, 'bad'); } },
    ] });

  // ======================= 小说里常见的桥段 =======================

  add({ id: 'past_life', phase: 'night', days: [2, 4], weight: 3, icon: '🌀', title: '另一条时间线',
    text: '你做了一个很长的梦。\n\n梦里末日已经过去了半年。你瘦得皮包骨，缩在一间漏雨的地下室里。门口站着一群拿砍刀的人，领头的那个笑嘻嘻地指着你：「就是他，囤了一屋子吃的。」\n\n站在他身边点头哈腰的，是二舅。\n\n你惊醒时，系统面板上闪过一行字：\n【检测到宿主读取了「另一条时间线」的残片。】',
    options: [
      { label: '记住那张脸', desc: '积分 +10；末日后一眼就能看穿二舅', run: (s, G) => { s.flags.pastLife = true; G.points(10, '前世的记忆'); G.log('黑虎帮。你在手机备忘录里写下了这三个字。', 'event'); } },
      { label: '只是个梦', run: (s, G) => G.log('你翻了个身，继续睡。') },
    ] });

  add({ id: 'filmed', phase: 'prep', days: [3, 5], weight: 2, icon: '📱', title: '「囤货狂魔」',
    cond: s => s.stats.hoard >= 30 && (s.shelter.id === 'apartment' || s.shelter.id === 'tower'),
    text: '业主群里突然弹出一段视频：你和一箱箱泡面、你满头大汗地往楼上搬。\n\n标题是：「6 楼囤货狂魔，疑似精神失常」。\n\n下面已经有两百多条评论。',
    options: [
      { label: '发个声明：只是开民宿', desc: '耗时 1 小时', req: (s, G) => (G.slotsLeft() < 1 ? '时间不够' : null), run: (s, G) => { G.useSlots(1); G.log('「哦——」群里一片阴阳怪气。至少没人再追问了。'); } },
      { label: '不解释', desc: '末日后会有人上门', run: (s, G) => { s.flags.filmed = true; G.points(5, '淡定'); } },
      { label: '在群里留一句：「五天后，你们会来求我」', desc: '积分 +15', run: (s, G) => { s.flags.filmed = true; s.flags.vowNeighbors = true; G.points(15, '狂言'); G.log('群里炸了锅。你关掉手机，继续搬货。', 'event'); } },
    ] });

  add({ id: 'owners_group', phase: 'survival', days: [3, 14], weight: 4, icon: '🗣️', title: '业主们的「道德绑架」',
    cond: (s, G) => (s.flags.filmed || G.foodTotal() > 60) && ['apartment', 'tower', 'villa'].indexOf(s.shelter.id) >= 0,
    text: s => `门外挤了七八个人，领头的是楼下的王大妈和 12 楼的刘总：\n\n「大家都是邻居，你囤了那么多，分一点出来怎么了？做人不能太自私！」\n\n「就是！不分，我们就天天堵在这儿！」${s.flags.vowNeighbors ? '\n\n有人小声嘀咕：「他当初在群里说的……是真的。」' : ''}`,
    options: [
      { label: '分出 10 份食物', desc: '圣母会很欣慰；但消息会传出去', req: (s, G) => (G.foodTotal() < 10 ? '食物不够' : null), run: (s, G) => {
        G.useFood(10); G.morale(-3); s.flags.exposed = true; s.team.forEach(m => { if (m.nature === 'saint') G.loyal(m, 10); });
        G.log('人群散了。第二天，门口又多了两拨人。', 'bad'); } },
      { label: '亮出武器：「谁敢动一下试试」', desc: (s, G) => `我方战力 ${G.teamPower()}`, run: (s, G) => {
        if (G.teamPower() >= 28 + s.sDay) { G.points(s.flags.vowNeighbors ? 45 : 30, '打脸·道德绑架'); G.morale(5); G.log('刘总的腿先软了。人群一哄而散。', 'good'); }
        else { s.flags.exposed = true; G.morale(-3); G.log('他们退下去了，但临走时，有人狠狠地记下了你家的门牌号。', 'bad'); } } },
      { label: '装穷：「我也快断粮了」', desc: s => (s.perks.space ? '物资早就收进了随身空间' : '可能被识破'), run: (s, G) => {
        if (s.perks.space || G.chance(0.5)) { G.points(15, '影帝'); G.log('你打开门让他们看了一眼空荡荡的屋子。王大妈骂骂咧咧地走了。', 'good'); }
        else { s.flags.exposed = true; G.log('有人从门缝里瞥见了你的仓库……', 'bad'); } } },
    ] });

  add({ id: 'robbers_tailed', phase: 'survival', days: [5, 30], weight: 7, repeat: true, icon: '🏴', title: '黑虎帮找上门',
    cond: s => s.flags.exposed && !s.flags.gangDone,
    text: s => `${s.shelter.upgrades.camera ? '警报器响了。监控画面里，' : ''}十几个人把门口堵得水泄不通，领头的光头脖子上纹着一只老虎：\n\n「听说你这儿是全城最肥的仓库？兄弟们饿了好几天了。」`,
    options: [
      { label: '交出三成物资', desc: '破财消灾', run: (s, G) => { s.flags.exposed = false; G.loseSupplies(0.3, '被黑虎帮抢走'); G.morale(-10); } },
      { label: '死战', desc: (s, G) => `我方战力约 ${G.teamPower()}，对方约 ${45 + s.sDay * 2}`, run: (s, G) => {
        s.flags.exposed = false; const enemy = 45 + s.sDay * 2; const me = G.teamPower() * (0.7 + Math.random() * 0.6);
        if (me >= enemy) { G.points(50, '血战黑虎帮'); G.morale(12); G.add('cigarette', 2); G.add('ammo', 1); s.stats.kills += 5; s.flags.gangKnown = true; G.log('你们把黑虎帮打得落荒而逃！逃跑时他们暴露了老窝的方向。', 'good'); G.log('雷达上多了一个标记：🏴 黑虎帮据点。', 'sys'); }
        else { G.hurt('all', G.rint(15, 28), 'fight'); G.loseSupplies(0.25, '被抢走'); G.morale(-15); G.log('寡不敌众。他们扬长而去，留下一屋狼藉。', 'bad'); } } },
      { label: '用 1 根金条买平安', req: s => (!has(s, 'gold') ? '没有金条' : null), run: (s, G) => { s.flags.exposed = false; G.take('gold', 1); G.log('光头咬了咬金条，咧嘴一笑：「识相。这条街以后我罩着。」', 'dim'); } },
    ] });

  add({ id: 'tailed', phase: 'survival', days: [4, 27], weight: 3, repeat: true, icon: '👣', title: '被跟踪了',
    cond: s => s.lastScavDay === s.sDay - 1 && !s.flags.gangDone,
    text: '昨天搜刮回来的路上，你总觉得背后有人。\n\n今天早上，你在楼下的墙上发现了一个用红漆画的记号——正对着你们的窗户。',
    options: [
      { label: '设下埋伏，看看是谁', desc: '有风险', run: (s, G) => {
        if (G.trial(34)) { s.stats.kills += 2; G.add('cigarette', 1); s.flags.gangKnown = true; G.points(20, '反跟踪'); G.log('是两个黑虎帮的探子。你们缴了他们的东西，还从他们嘴里问出了老窝的位置。', 'good'); G.log('雷达上多了一个标记：🏴 黑虎帮据点。', 'sys'); }
        else { G.hurt('player', G.rint(10, 18), 'fight'); s.flags.exposed = true; G.log('他们跑了。记号还在墙上。', 'bad'); } } },
      { label: '擦掉记号，以后换条路走', desc: '体力 -15', run: (s, G) => { G.stam(-15); G.log('你用沙子把红漆磨掉了。希望有用。', 'dim'); } },
      { label: '不管它', desc: '他们迟早会上门', run: (s, G) => { s.flags.exposed = true; } },
    ] });

  add({ id: 'cannibal_camp', phase: 'survival', days: [12, 26], weight: 2, icon: '🏮', title: '「温暖之家」',
    text: '一辆挂着大喇叭的面包车在街上慢慢开过：\n\n「……这里是温暖之家！我们有热饭、有药、有发电机！欢迎所有幸存者加入！城南冷库，二十四小时开门！」\n\n喇叭里放着欢快的音乐。车身上画着一个笑脸。',
    options: [
      { label: '带人去看看（一整天）', desc: '需要 2 个行动点', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: (s, G) => {
        s.ap = 0;
        G.log('「温暖之家」的人很热情，给你们端来了热腾腾的肉汤。你借口上厕所，推开了冷库的门——', 'event');
        G.log('挂在钩子上的，不是猪肉。', 'big');
        if (G.trial(46)) {
          G.recruit({ key: 'alan', name: '阿兰', icon: '👩', hp: 70, combat: 1 }); G.recruit({ key: 'laoqian', name: '老钱', icon: '👴', hp: 60, combat: 0 });
          G.add('can', 3); G.points(40, '捣毁食人营地'); G.morale(-6);
          G.log('你们砸开了最里面那间笼子，带着两个奄奄一息的人杀了出来。', 'good');
        } else { G.hurt('player', G.rint(20, 32), 'fight'); G.morale(-12); G.log('你们拼死逃了出来。那锅肉汤的味道，你一辈子都忘不掉。', 'bad'); } } },
      { label: '「天下没有免费的午餐」', desc: '积分 +10', run: (s, G) => { G.points(10, '清醒'); G.log('几天后，那辆面包车再也没出现过。欢快的音乐却一直在你脑子里回响。', 'dim'); } },
    ] });

  add({ id: 'core_trader', phase: 'survival', days: [6, 29], weight: 3, repeat: true, icon: '💎', title: '晶核贩子',
    cond: (s, G) => (s.cores || 0) >= 1 || G.foodTotal() > 16 || has(s, 'gold'),
    text: '一个戴防毒面具的瘦子敲开了门，掀开风衣——里面挂满了发着幽蓝微光的小石头。\n\n「晶核，要吗？丧尸脑子里挖出来的。吸收了能觉醒异能……当然，你有的话，我也收。」',
    options: [
      { label: '8 份食物换 1 颗晶核', req: (s, G) => (G.foodTotal() < 8 ? '食物不够' : null), run: (s, G) => { G.useFood(8); G.gainCores(1, '晶核贩子'); } },
      { label: '1 根金条换 3 颗晶核', req: s => (!has(s, 'gold') ? '没有金条' : null), run: (s, G) => { G.take('gold', 1); G.gainCores(3, '晶核贩子'); G.log('「金子？好东西。」他把金条揣进怀里。', 'dim'); } },
      { label: '卖 1 颗晶核，换 1 盒子弹', req: (s, G) => ((s.cores || 0) < 1 ? '没有晶核' : G.free() < 1 ? '仓库满了' : null), run: (s, G) => { s.cores--; G.add('ammo', 1); G.log('交易完成。', 'dim'); } },
      { label: '不感兴趣', run: (s, G) => G.log('他耸耸肩，消失在街角。') },
    ] });

  add({ id: 'evolved', phase: 'survival', days: [14, 20], weight: 4, icon: '🧬', title: '它们在进化',
    text: '你从窗口看到，一只丧尸绕开了地上的钉板；另一只站在车门边，正在试着拧门把手。\n\n它们……在学习。',
    options: [{ label: '加强戒备', desc: '从今晚起丧尸强度永久 +8%', run: (s, G) => { s.evolve = (s.evolve || 1) * 1.08; G.points(10, '察觉进化'); G.log('你把这件事告诉了所有人。没人睡得着。', 'bad'); } }] });

  add({ id: 'ability_user', phase: 'survival', days: [12, 28], weight: 2, icon: '🔥', title: '觉醒者',
    text: '一个年轻人从街角走来，手掌上燃着一团火——尸群竟然绕着他走。\n\n「我觉醒了火系异能。」他打量着你们的据点，「每天给我 5 份吃的，五天之内，我保你们这条街太平。」',
    options: [
      { label: '成交', desc: '5 天内夜间防御 +20，每晚付 5 份食物', run: (s, G) => { s.flags.protector = s.sDay + 4; G.log('他在门口的台阶上坐了下来，像一尊门神。', 'good'); } },
      { label: '「怎么才能觉醒？」', desc: '积分 +10', run: (s, G) => { G.points(10, '觉醒的秘密'); G.log('「吞晶核啊。」他笑了，「巨尸和变异体的脑子里才有。三颗起步，一颗都不能少。」', 'event'); } },
      { label: '「不需要」', run: (s, G) => { if (G.chance(0.3)) { s.shelter.wear += 6; G.log('他冷笑一声，随手在你们门上烧了个洞。', 'bad'); } else G.log('他耸耸肩走了。'); } },
    ] });

  add({ id: 'space_exposed', phase: 'survival', days: [4, 26], weight: 2, icon: '🌀', title: '被看见了',
    cond: s => s.perks.space && s.team.length >= 1,
    text: (s, G) => { const m = G.pickMember(); s.flags.seeUid = m.uid; return `${m.name}揉了揉眼睛：\n\n「……我刚才看见你从空气里拿出了一箱泡面。」\n\n所有人都看着你。`; },
    options: [
      { label: '坦白：我有一个系统', desc: '大多数人会更信任你；但内鬼也会知道', run: (s, G) => {
        s.team.forEach(m => { if (m.nature === 'spy') m.spyDay = Math.max(s.sDay + 1, (m.spyDay || s.sDay + 3) - 2); else G.loyal(m, 8); });
        G.points(5, '坦诚'); G.log('你讲了很久。系统、倒计时、五天前的那个早上。大家听完沉默了很久，然后有人说：「怪不得。」', 'event'); } },
      { label: '「你看错了」', run: (s, G) => { G.loyal(G.memUid(s.flags.seeUid), -5); G.log('TA 揉揉眼睛，将信将疑。', 'dim'); } },
    ] });

  add({ id: 'ex_return', phase: 'survival', days: [6, 22], weight: 2, icon: '💔', title: '前任',
    cond: s => !!s.seen.ex_call && s.team.length < 10,
    text: '门外站着你的前任，身边是当初开着宝马接走 TA 的那个人。两个人都饿得脱了相。\n\n「……我知道我没资格来找你。可我们真的走投无路了。」',
    options: [
      { label: '收留他们', desc: '+2 人', run: (s, G) => { G.recruit({ key: 'exlover', name: '前任', icon: '🧑', hp: 75, combat: 1 }); G.recruit({ key: 'exnew', name: '宝马哥', icon: '🕴️', hp: 85, combat: 2 }); G.points(20, '格局'); } },
      { label: '给一顿饭，送他们走', desc: '消耗 2 份食物', run: (s, G) => { G.useFood(2); G.points(15, '体面'); G.log('TA 走的时候回头看了一眼。你没有。'); } },
      { label: '「祝你们幸福。」关门', desc: '积分 +35', run: (s, G) => { G.points(35, '打脸·前任'); G.morale(3); G.log('门外安静了很久。', 'event'); } },
    ] });

  add({ id: 'safe_zone', phase: 'survival', days: [13, 22], weight: 3, icon: '🏟️', title: '安全区',
    cond: (s, G) => (has(s, 'radio') || s.flags.rescueKnown) && s.team.some(m => m.combat === 0),
    text: '电台里传来新的通知：\n\n「城东安全区开始接收老人和儿童，每天上午十点在体育场门口登记……成年人请自行坚守……」',
    options: [
      { label: '把孩子们送过去', desc: '不能战斗的人去安全区：少几张嘴，积分 +15/人', run: (s, G) => {
        const kids = s.team.filter(m => m.combat === 0); s.team = s.team.filter(m => m.combat > 0);
        G.points(Math.min(60, kids.length * 15), '护送'); G.morale(-5); s.flags.kidsSafe = kids.length;
        G.log(`你们把${kids.map(m => m.name).join('、')}送到了体育场门口。孩子们走的时候一步三回头。`, 'event'); } },
      { label: '「我们在一起」', desc: '士气 +4', run: (s, G) => { G.morale(4); G.log('「哪儿也不去。」', 'good'); } },
    ] });

  add({ id: 'mutant_vine', phase: 'survival', days: [10, 28], weight: 2, icon: '🌿', title: '变异藤蔓',
    cond: s => s.farm >= 1,
    text: '菜地里一夜之间长出了一种暗红色的藤蔓，缠死了一半菜苗。藤上的花苞像一张张小嘴，一碰就往外喷黏液。',
    options: [
      { label: '烧掉它', desc: '消耗 1 箱木炭', req: s => (!has(s, 'firewood') ? '没有木炭' : null), run: (s, G) => { G.take('firewood', 1); G.log('火烧了半个小时，藤蔓发出尖细的叫声。', 'good'); } },
      { label: '拿刀砍', desc: '体力 -25，有可能被划伤', run: (s, G) => { G.stam(-25); if (G.chance(0.3)) { G.hurt('player', 8, 'zombie'); G.log('黏液溅到了手上，火辣辣地疼。', 'bad'); } else G.log('砍了一下午，总算清干净了。', 'good'); } },
      { label: '不管它', desc: '菜地 -1 级', run: (s, G) => { s.farm = Math.max(0, s.farm - 1); G.log('第二天，藤蔓爬满了半个院子。', 'bad'); } },
    ] });

  add({ id: 'rat_king', phase: 'survival', days: [12, 28], weight: 2, icon: '🐀', title: '变异鼠群',
    cond: (s, G) => G.foodTotal() > 20,
    text: '仓库里传来吱吱声。这次的老鼠有猫那么大，眼睛是红的，咬穿了一整箱罐头。',
    options: [
      { label: '围剿', desc: '消耗 1 行动', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; if (G.trial(24)) G.log('你们堵住了所有洞口，用铁锹拍死了二十多只。', 'good');
        else { G.hurt('player', G.rint(6, 12), 'zombie'); if (G.chance(0.15)) { s.pInfected = 1; G.log('🩸 你被咬了一口……', 'bad'); } else G.log('它们太多了，你们只赶走了一部分。', 'bad'); G.useFood(3); } } },
      { label: '随它去', desc: s => (s.perks.freeze ? '随身空间里的东西它们碰不到' : '损失一些食物'), run: (s, G) => {
        if (s.perks.freeze) G.log('老鼠在仓库里转了一圈，什么也没找到——吃的都在时间静止的空间里。', 'good');
        else if (s.flags.cat) G.log('囤囤一战成名，叼回来三只老鼠王。', 'good');
        else { const n = G.rint(5, 9); G.useFood(n); G.log(`被糟蹋了 ${n} 份食物。`, 'bad'); } } },
    ] });

  add({ id: 'station_arrival', phase: 'survival', days: [5, 29], weight: 3, repeat: true, icon: '📻', title: '循着广播来的人',
    cond: s => s.flags.station && s.team.length < 10,
    text: '门外传来三长两短的敲门声——那是张伟在广播里约定的暗号。\n\n门口站着一个风尘仆仆的人：「我……我听到了你们的广播。」',
    options: [
      { label: '开门', desc: '好人坏人，开了门才知道', run: (s, G) => G.meetSurvivor({ direct: true }) },
      { label: '这次不开', run: (s, G) => G.log('敲门声响了很久，然后停了。') },
    ] });

  // ======================= 天灾事件 =======================

  add({ id: 'acid_cry', phase: 'survival', days: [2, 30], weight: 6, icon: '☣️', title: '酸雨中的呼救',
    cond: (s, G) => G.disaster() === 'acid' && s.team.length < 11,
    text: '酸雨里，有人在楼下哀嚎——一个外卖员打扮的年轻人缩在公交站下，皮肤上全是红色的灼伤。',
    options: [
      { label: '穿上雨衣去救他', desc: '需要雨衣', req: s => (!has(s, 'raincoat') ? '没有雨衣' : null), run: (s, G) => { G.recruit({ key: 'xiaokai', name: '小凯', icon: '🛵', hp: 70, combat: 2, desc: '外卖骑手' }); G.points(20, '雨中救人'); } },
      { label: '从窗口扔下一套雨衣', desc: '消耗 1 套雨衣', req: s => (!has(s, 'raincoat') ? '没有雨衣' : null), run: (s, G) => { G.take('raincoat', 1); G.points(15, '雪中送炭'); G.log('他穿上雨衣，冲你们挥了挥手，一瘸一拐地跑远了。'); } },
      { label: '雨太大了', desc: '士气 -4', run: (s, G) => { G.morale(-4); G.log('哀嚎声渐渐小了下去。', 'bad'); } },
    ] });

  add({ id: 'cold_frozen', phase: 'survival', days: [2, 30], weight: 6, icon: '🧊', title: '冻僵的尸群',
    cond: (s, G) => G.disaster() === 'cold',
    text: '零下二十度，街上的丧尸被冻在了原地，像一尊尊歪歪扭扭的冰雕。',
    options: [
      { label: '趁机清理，挖晶核', desc: '消耗 1 行动，可能滑倒受伤', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; const k = G.rint(6, 12); s.stats.kills += k; G.gainCores(G.rint(1, 2), '冻僵的巨尸');
        if (G.chance(0.2)) { G.hurt('player', G.rint(6, 10), 'fight'); G.log(`砸碎了 ${k} 只冰雕。回来的时候你在冰面上摔了一跤。`, 'bad'); }
        else G.log(`你们砸碎了 ${k} 只冰雕。`, 'good'); } },
      { label: '别冒险', run: (s, G) => G.log('你们缩在屋里烤火。') },
    ] });

  add({ id: 'cold_neighbor', phase: 'survival', days: [2, 30], weight: 5, icon: '🥶', title: '冻僵的邻居',
    cond: (s, G) => G.disaster() === 'cold' && ['apartment', 'tower'].indexOf(s.shelter.id) >= 0,
    text: '隔壁很多天没有声音了。你撬开门——一家三口抱在一起，已经冻僵了。\n\n桌上还摆着半袋大米。',
    options: [
      { label: '带走物资，替他们盖上被子', desc: '+6~10 份食物，士气 -6', run: (s, G) => { G.addFood(G.rint(6, 10)); G.morale(-6); G.log('你给他们盖上了被子，轻轻关上了门。', 'dim'); } },
      { label: '关上门，什么也不拿', desc: '积分 +10', run: (s, G) => { G.points(10, '敬畏'); G.morale(-3); } },
    ] });

  add({ id: 'heat_plague', phase: 'survival', days: [2, 30], weight: 6, icon: '🪰', title: '尸臭与疫病',
    cond: (s, G) => G.disaster() === 'heat' && s.team.length >= 1,
    text: (s, G) => { const m = G.pickMember(); s.flags.sickUid = m.uid; return `高温让街上的尸体迅速腐烂，苍蝇黑压压地扑在窗户上。\n\n${m.name}开始上吐下泻。`; },
    options: [
      { label: '用常用药', req: s => (!has(s, 'coldmed') ? '没有常用药' : null), run: (s, G) => { G.take('coldmed', 1); G.log('吃了药，第二天就好多了。', 'good'); } },
      { label: '焚烧附近的尸体', desc: '消耗 1 行动 + 1 箱木炭', req: s => (s.ap < 1 ? '没有行动点' : !has(s, 'firewood') ? '没有木炭' : null), run: (s, G) => { s.ap--; G.take('firewood', 1); G.morale(3); G.log('黑烟烧了一整天。之后再也没人生病。', 'good'); } },
      { label: '硬扛', desc: 'TA 的健康 -20', run: (s, G) => { G.hurtMember(s.flags.sickUid, 20, 'sick'); G.morale(-3); } },
    ] });
})(typeof window !== 'undefined' ? window : globalThis);
