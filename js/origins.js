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
    { id: 'coder', name: '程序员', icon: '💻', rarity: 'N', mods: { salary: 200, radio: 1 },
      intro: '你是一名互联网大厂的程序员。996 是福报，头发是代价。', desc: '月薪两万五、银行肯借钱；生存期电台联络进度翻倍',
      morning: ['闹钟响了第三遍。你瘫在床上，盘算着今天又要被项目经理催几次进度。', '房贷、花呗、还没写完的周报……打工人的一天，和过去的一千多天没什么两样。'],
      fin: { savings: 80000, credit: 80000, bank: 300000, bankName: '大厂员工信用贷', online: [3, 50000], car: { name: '二手轿车', value: 80000, carry: 16 } },
      work: { type: 'employee', boss: '项目经理「周扒皮」', place: '公司', group: '🏢 公司', act: '上班摸鱼', slots: 4, stamina: 15, pay: 900, desc: '月薪两万五，按天算 + 加班费',
        lines: ['你坐在工位上，看着同事们为了一个 PPT 吵得面红耳赤，心里只觉得荒诞。', '项目经理在会上画了半小时的饼，你在笔记本上列了一页囤货清单。', '你一边改需求，一边用公司的打印机打了一份《末日生存手册》。'] } },
    { id: 'rider', name: '外卖骑手', icon: '🛵', rarity: 'N', mods: { carry: 4, scav: 5 },
      intro: '你是一名外卖骑手，这座城市的每一条小巷你都闭着眼睛能骑。', desc: '没有老板，跑一单挣一单；搬运 +4 格、搜刮战力 +5、体能 +1',
      morning: ['手机里的接单提示音把你吵醒。早高峰的单子最多，晚一分钟就少挣一块钱。', '电动车的电池、平台的差评、这个月的房租……骑手的一天，从来没什么两样。'],
      start: s => { s.skills.fitness += 1; s.staminaMax += 10; s.hpMax += 10; s.hp += 10; },
      fin: { savings: 10000, credit: 10000, bank: 0, bankWhy: '灵活就业，没有社保流水，银行不批', online: [3, 10000], ebike: true },
      work: { type: 'freelance', place: '街头', group: '🛵 跑单', act: '跑外卖', slots: 3, stamina: 25, pay: 300, tips: 200, desc: '跑三个小时，按单结算，运气好有打赏',
        lines: ['你一口气送了十一单。有个小区保安拦着不让进，你翻了栅栏。', '暴雨天单价翻倍。你浑身湿透，手机屏幕上全是「准时送达」。', '你在等餐的时候看了一眼超市的货架——方便面已经空了一半。'] } },
    { id: 'clerk', name: '便利店店员', icon: '🏪', rarity: 'N', mods: { marketPrice: -0.15 },
      intro: '你在一家 24 小时便利店上夜班，见过这座城市凌晨四点的样子。', desc: '超市 85 折；开局有 2 箱泡面、2 箱水',
      morning: ['你刚下夜班，眼睛干得像砂纸。收银台的扫码声还在脑子里响。', '时薪二十三块，一个月四千出头。你想过换工作，可一直没换。'],
      start: (s, G) => { G.add('noodle', 2); G.add('water', 2); },
      fin: { savings: 6000, credit: 8000, bank: 30000, bankName: '工薪小额贷', online: [3, 8000], ebike: true },
      work: { type: 'employee', boss: '店长', place: '便利店', group: '🏪 便利店', act: '上夜班', slots: 4, stamina: 15, pay: 200, desc: '时薪二十三块，偶尔能拿点临期食品', bonus: 'noodle',
        lines: ['凌晨两点，一个醉汉买了二十包烟。你什么都没问。', '你把临期的面包和泡面登记报损，顺手塞进了自己的包里。', '夜班的收银台很安静，只有冷柜嗡嗡作响。'] } },
    { id: 'sales', name: '房产销售', icon: '📈', rarity: 'N', mods: { persuade: 15 },
      intro: '你是一名房产销售，嘴皮子是你吃饭的家伙。', desc: '说服亲友成功率 +15%；带客户看房可能签单拿提成',
      morning: ['你被客户的微信吵醒：「今天下午能再看一次房吗？」', '这个月还差两单完成任务。你对着镜子练习了三遍微笑。'],
      fin: { savings: 30000, credit: 50000, bank: 150000, bankName: '工薪信用贷', online: [3, 30000], car: { name: '轿车', value: 60000, carry: 16 } },
      work: { type: 'employee', boss: '销售总监', place: '售楼处', group: '🏢 售楼处', act: '带客户看房', slots: 3, stamina: 10, pay: 450, deal: [0.2, 20000], desc: '底薪 + 提成，运气好能签一单',
        lines: ['客户摸着样板间的墙问你：「这房子能住一辈子吗？」你笑着说当然。', '你陪一对小夫妻看了五套房。他们说要再考虑考虑。', '售楼处的沙盘上，整座城市灯火通明。'] } },
    { id: 'nurse', name: '急诊护士', icon: '💉', rarity: 'R', mods: {},
      intro: '你是市二院急诊科的护士，和林晓是同事。最近，急诊室里的病人越来越奇怪。', desc: '急救 2 级；开局有急救包 ×2、抗生素 ×1；林晓更信任你',
      morning: ['你下了一个二十四小时的大夜班，倒在床上，护士服都没脱。', '最近急诊的病人越来越多，症状也越来越奇怪。你不敢细想。'],
      start: (s, G) => { s.skills.firstaid = 2; G.add('firstaid', 2); G.add('antibiotic', 1); s.npcs.linxiao.trust += 25; },
      fin: { savings: 40000, credit: 40000, bank: 200000, bankName: '医护专属贷', online: [3, 30000], car: { name: '小轿车', value: 50000, carry: 16 } },
      work: { type: 'employee', boss: '护士长', place: '医院', group: '🏥 医院', act: '回医院值班', slots: 4, stamina: 20, pay: 450, desc: '值班费，偶尔能「顺」点药', bonus: 'firstaid',
        lines: ['急诊大厅里挤满了发烧的病人。你给一个老人量体温时，他的眼睛是灰白色的。', '你在护士站写交班记录，一抬头，走廊尽头有个病人在用头撞墙。', '护士长让你别多问。你把一盒急救包塞进了自己的柜子。'] } },
    { id: 'chef', name: '川菜主厨', icon: '👨‍🍳', rarity: 'R', mods: { morale: 3, combat: 2 },
      intro: '你是一家川菜馆的主厨，颠勺的手臂比谁都稳，菜刀比谁都快。', desc: '生存期每天士气 +3；菜刀在手，战力 +2',
      morning: ['你凌晨四点就去了菜市场，回来补觉还没两个小时。', '后厨的油烟、老板的抱怨、学徒又切坏的萝卜丝……颠勺的一天就要开始了。'],
      fin: { savings: 40000, credit: 30000, bank: 100000, bankName: '工薪信用贷', online: [3, 20000], car: { name: '送货面包车', value: 30000, carry: 22 } },
      work: { type: 'employee', boss: '餐馆老板', place: '后厨', group: '🔪 后厨', act: '后厨上班', slots: 4, stamina: 20, pay: 550, desc: '工资日结，还能带点腊肉回家', bonus: 'meat',
        lines: ['今天的客人少了一半。老板骂骂咧咧，说是被什么「狂犬病」吓的。', '你炒了一百二十盘回锅肉，手腕都酸了。', '收工时，老板把冷库里快过期的腊肉往你怀里一塞：「拿回去吃。」'] } },
    { id: 'electrician', name: '物业电工', icon: '🔌', rarity: 'R', mods: { diesel: 1 },
      intro: '你是小区物业的电工，什么电路都能接，什么电器都能修。', desc: '每桶柴油多发 1 天电；开局有蓄电池 ×2；有辆五菱面包车',
      morning: ['物业群里一早就有人@你：「3 号楼又跳闸了！」', '修灯泡、通下水道、给业主赔笑脸。你的工具包比你的钱包还鼓。'],
      start: (s, G) => { G.add('battery', 2); },
      fin: { savings: 20000, credit: 20000, bank: 50000, bankName: '工薪信用贷', online: [3, 15000], car: { name: '五菱面包车', value: 25000, carry: 22 } },
      work: { type: 'employee', boss: '物业经理', place: '物业', group: '🔧 物业', act: '物业值班', slots: 3, stamina: 15, pay: 280, desc: '修修补补，库房里的蓄电池没人点数', bonus: 'battery',
        lines: ['你给 6 楼的老太太换了灯泡，她非要塞给你两个苹果。', '配电房里，你看着整个小区的电表，心想：再过几天，这些都会停。', '物业经理让你写检讨，因为你在业主群里说「最好囤点水」。'] } },
    { id: 'coach', name: '健身教练', icon: '🏋️', rarity: 'R', mods: {},
      intro: '你是一名健身教练，每天的工作就是举铁和喊「再来一组」。', desc: '体能 2、格斗 1；体力和健康上限更高',
      morning: ['你六点起床，空腹跑了五公里。今天有四节私教课。', '会员卡续费率又没完成。店长说再完不成就扣提成。'],
      start: s => { s.skills.fitness = 2; s.skills.combat = 1; s.staminaMax += 20; s.stamina += 20; s.hpMax += 20; s.hp += 20; },
      fin: { savings: 25000, credit: 30000, bank: 80000, bankName: '工薪信用贷', online: [3, 20000], car: { name: '轿车', value: 70000, carry: 16 } },
      work: { type: 'employee', boss: '健身房店长', place: '健身房', group: '🏋️ 健身房', act: '上私教课', slots: 3, stamina: 25, pay: 500, desc: '课时费按节结',
        lines: ['学员问你练这么壮有什么用。你说：「跑得快。」', '你喊了一下午「再来一组」，嗓子都哑了。', '跑步机前的电视在放辟谣新闻。所有人都在低头刷手机。'] } },
    { id: 'veteran', name: '退伍军人', icon: '🎖️', rarity: 'SR', mods: { nightDef: 8 },
      intro: '你当过五年侦察兵，退伍后在写字楼当保安。你的身体还记得一切。', desc: '格斗 3；夜间防御 +8；周叔把你当战友；手里有退伍费，能贷退役军人优待贷',
      morning: ['你习惯性地在五点五十九分睁开眼睛，叠好被子，像在部队一样。', '写字楼的保安，一个月三千八。你偶尔会想起以前握枪的日子。'],
      start: s => { s.skills.combat = 3; s.skills.fitness = 1; s.staminaMax += 10; s.stamina += 10; s.npcs.zhou.trust += 25; },
      fin: { savings: 60000, credit: 20000, bank: 100000, bankName: '退役军人优待贷', online: [3, 15000], car: { name: '二手越野车', value: 60000, carry: 18 } },
      work: { type: 'employee', boss: '保安队长', place: '写字楼', group: '🛡️ 写字楼', act: '写字楼站岗', slots: 4, stamina: 10, pay: 200, desc: '站一天岗',
        lines: ['你在大堂站了一整天。来来往往的人里，咳嗽的越来越多。', '保安队长让你把一个闹事的醉汉请出去。你只用了一只手。', '监控室的屏幕上，地下车库有个人影一动不动地站了三个小时。'] } },
    { id: 'writer', name: '网文作者', icon: '✍️', rarity: 'SR', mods: { points: 0.3, persuade: 10 },
      intro: '你是一名扑街网文作者，写过三本末世囤货文，没一本火的。现在，你成了主角。', desc: '「这套路我熟」：积分获取 +30%、说服 +10%；自由职业，银行不借钱',
      morning: ['你下午一点才醒。昨晚码字到凌晨四点，订阅还是只有十七个。', '后台的催更评论、编辑的催稿消息、三个月没交的房租……扑街作者的日常。'],
      fin: { savings: 5000, credit: 20000, bank: 0, bankWhy: '自由职业，收入不稳定，银行不批', online: [3, 15000], car: null },
      work: { type: 'freelance', place: '书桌前', group: '✍️ 码字', act: '码字更新', slots: 3, stamina: 10, pay: 100, points: 3, desc: '全勤奖 + 打赏，聊胜于无；写着写着还能理清思路',
        lines: ['你写了六千字。读者在评论区说：「主角囤货囤得太少了，不真实。」', '你把这五天的计划写成了大纲。编辑说：「这开头不错。」', '你写到主角被亲戚背刺的那一章，停下来想了很久。'] } },
    { id: 'foreman', name: '包工头', icon: '👷', rarity: 'SR', mods: { fortMult: 0.5 },
      intro: '你是一名包工头，手底下管着二十几号工人，工地上什么材料都弄得到。', desc: '自己当老板：加固效果 +50%；开局有木板 ×2；能去甲方那儿讨工程款',
      morning: ['工地上的电话天不亮就打进来：「老大，钢筋到了，卸不卸？」', '甲方的工程款拖了半年，工人的工资月底要发。包工头的日子，看着风光，其实全靠周转。'],
      start: (s, G) => { G.add('board', 2); },
      fin: { savings: 150000, credit: 100000, bank: 500000, bankName: '小微企业经营贷', online: [3, 50000], car: { name: '工地皮卡', value: 80000, carry: 30, pickup: true }, receivable: 300000 },
      work: { type: 'self', place: '工地', group: '🏗️ 工地', act: '去工地盯工', slots: 3, stamina: 15, pay: 3000, desc: '收一笔进度款，顺手从工地拉点材料', bonus: 'board',
        lines: ['你在工地转了一圈，让工人们把剩下的钢筋都码整齐——你自己要用。', '监理又来挑刺。你递了一根烟，事情就过去了。', '你站在脚手架上往远处看，城市的天际线后面，有一缕黑烟。'] } },
    { id: 'heir', name: '富二代', icon: '💎', rarity: 'SSR', mods: {},
      intro: '你是本市首富的独生子，平时最大的烦恼是跑车颜色不够多。', desc: '钱多到花不完；但养尊处优：体力上限 -20，超跑后备箱只放得下一箱泡面',
      morning: ['你在三米宽的大床上醒来。管家在门外轻声说，早餐和今天的三辆新车都准备好了。', '昨晚的派对、今天的游艇、下周的拍卖会……你的人生从来不缺什么，除了意义。'],
      start: s => { s.staminaMax -= 20; s.stamina = s.staminaMax; },
      fin: { savings: 1000000, credit: 1000000, bank: 3000000, bankName: '私人银行授信', online: [0, 0], car: { name: '超跑', value: 1500000, carry: 6 } },
      work: { type: 'idle', place: '家族', group: '💎 家族', act: '找家里要零花钱', slots: 1, stamina: 0, pay: 200000, max: 2, desc: '每次二十万（爸爸会问你最近在干什么）',
        lines: ['爸爸在电话里沉默了三秒：「……行吧，别又去赌。」', '妈妈二话没说转了钱，还问你要不要回家吃饭。'] } },
    { id: 'expert', name: '生存专家', icon: '🧭', rarity: 'SSR', mods: { carry: 6, scav: 10 },
      intro: '你是一名荒野求生博主，粉丝两百万。你教了别人十年怎么活下去，这次轮到你自己了。', desc: '搜刮战力 +10、搬运 +6；开局有复合弩、净水器、强光手电',
      morning: ['你在帐篷里醒来——昨晚在郊外拍了一期「荒野生存七十二小时」。', '两百万粉丝、一个月三场直播、无数条「博主你这是摆拍吧」。'],
      start: (s, G) => { s.skills.driving = 1; G.add('crossbow', 1); G.add('purifier', 1); G.add('flashlight', 1); },
      fin: { savings: 500000, credit: 100000, bank: 500000, bankName: '网红经济贷', online: [3, 50000], car: { name: '改装越野车', value: 250000, carry: 22 } },
      work: { type: 'freelance', place: '直播间', group: '📹 直播', act: '直播带货', slots: 3, stamina: 10, pay: 20000, desc: '佣金按单结算',
        lines: ['你在直播间里卖压缩饼干，三分钟卖空了五千箱。', '弹幕里有人问：「博主，你自己囤了多少？」你笑了笑，没回答。', '你直播演示净水片的用法。在线人数比平时多了三倍。'] } },
  ];

  // ---------- 家境 ----------
  // home：rent 租房 / mortgage 自住房还背着房贷 / own 全款房 / estate 祖宅（住进独栋）；value 急售能拿到的钱；mortgage 抵押贷款额度
  const BG = [
    { id: 'normal', name: '普通家庭', icon: '🏠', rarity: 'N', mods: {}, desc: '平平无奇。父母健在，自己住的两居室还背着二十年房贷。',
      home: { type: 'mortgage', name: '老小区两居室（市值 130 万，房贷还剩 65 万）', worth: 1300000, value: 260000, note: '买家的首付先替你还了一部分房贷，五天里你只能拿到 26 万，尾款要一个月后才到' } },
    { id: 'moonlight', name: '月光族', icon: '💸', rarity: 'N', mods: { credit: 30000 }, desc: '存款只剩 ¥1,500，租房住；但信用卡额度 +3 万，网贷多两家',
      start: s => { s.money = 1500; }, home: { type: 'rent', name: '租的老小区两居室' }, online: 2 },
    { id: 'loner', name: '独居青年', icon: '🧍', rarity: 'N', mods: {}, desc: '租房独居，父母远在外地无法拉入队伍；独来独往，体力上限 +20',
      start: s => { s.flags.noFamily = true; s.staminaMax += 20; s.stamina += 20; }, home: { type: 'rent', name: '租的老小区两居室' } },
    { id: 'wealthy', name: '小康之家', icon: '🏡', rarity: 'R', mods: {}, desc: '房子是全款买的；存款 +10 万；父母更信任你，借钱也更大方',
      start: s => { s.money += 100000; s.npcs.mom.trust += 10; s.npcs.dad.trust += 10; }, home: { type: 'own', name: '全款买的两居室（市值 150 万）', worth: 1500000, value: 450000, mortgage: 600000, note: '急售：五天里只能先拿到买家的首付 45 万' }, borrow: 2 },
    { id: 'social', name: '人缘王', icon: '🤝', rarity: 'R', mods: {}, desc: '租房住；所有人对你的初始信任 +15，找人借钱多借一半',
      start: s => { Object.keys(s.npcs).forEach(k => { s.npcs[k].trust += 15; }); }, home: { type: 'rent', name: '租的老小区两居室' }, borrow: 1.5 },
    { id: 'demolish', name: '拆迁户', icon: '🏗️', rarity: 'SR', mods: {}, desc: '老家拆迁：拆迁款 +80 万，还分了两套安置房',
      start: s => { s.money += 800000; }, home: { type: 'own', name: '拆迁分的安置房（每套市值 120 万）', worth: 1200000, value: 360000, mortgage: 500000, note: '急售一套：五天里只能先拿到首付 36 万' }, borrow: 1.5 },
    { id: 'pickup', name: '有辆皮卡', icon: '🛻', rarity: 'SR', mods: {}, desc: '租房住，但开局就有皮卡：每次搬运 30 格，能去批发市场',
      start: s => { s.pickup = true; }, home: { type: 'rent', name: '租的老小区两居室' } },
    { id: 'estate', name: '郊区祖宅', icon: '🏞️', rarity: 'SSR', mods: {}, desc: '开局就住爷爷留下的郊区独栋（防御 18、仓库 100、能种菜）；祖宅不能卖，能抵押',
      start: s => { s.shelter.id = 'villa'; }, home: { type: 'estate', name: '郊区祖宅（市值 200 万）', worth: 2000000, value: 0, mortgage: 500000 } },
  ];

  const TRAIT = [
    { id: 'owl', name: '夜猫子', icon: '🦉', rarity: 'N', mods: { slots: 1 }, desc: '准备期每天多 1 小时' },
    { id: 'iron', name: '铁胃', icon: '🍖', rarity: 'N', mods: { foodSave: 0.5 }, desc: '末日里你自己的口粮消耗减半' },
    { id: 'optimist', name: '乐天派', icon: '😄', rarity: 'N', mods: { morale: 2 }, desc: '生存期士气每天 +2，初始士气 85',
      start: s => { s.morale = 85; } },
    { id: 'shy', name: '社恐', icon: '😶', rarity: 'N', mods: { persuade: -15, scav: 6 }, desc: '说服 -15%，但独处让你更警觉：搜刮战力 +6' },
    { id: 'hoarder', name: '囤积癖', icon: '📦', rarity: 'R', mods: { cap: 15 }, desc: '天生会收纳：仓库 +15 格' },
    { id: 'bargain', name: '砍价王', icon: '🏷️', rarity: 'R', mods: { price: -0.1 }, desc: '所有商店 9 折' },
    { id: 'lucky', name: '欧皇', icon: '🍀', rarity: 'R', mods: { points: 0.2 }, desc: '积分获取 +20%' },
    { id: 'strong', name: '天生神力', icon: '💪', rarity: 'SR', mods: { combat: 6, carry: 4 }, desc: '自身战力 +6，搬运 +4 格' },
    { id: 'memory', name: '过目不忘', icon: '🧠', rarity: 'SR', mods: {}, desc: '开局额外获得 120 积分',
      start: s => { s.points += 120; s.stats.pointsTotal += 120; } },
    { id: 'favored', name: '系统亲儿子', icon: '✨', rarity: 'SSR', mods: { shopDisc: 0.25 }, desc: '系统商城 75 折；开局额外 150 积分',
      start: s => { s.points += 150; s.stats.pointsTotal += 150; } },
    { id: 'prophet', name: '预知梦', icon: '🔮', rarity: 'SSR', mods: {}, desc: '开局获得「末日雷达」和 1 块权限碎片',
      start: s => { s.perks.radar = true; s.fragments += 1; } },
  ];

  const CATS = [
    { key: 'job', name: '职业', list: JOB },
    { key: 'bg', name: '家境', list: BG },
    { key: 'trait', name: '天赋', list: TRAIT },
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
  const W = n => (root.GAME_LANG === 'en' ? (n >= 1e6 ? `¥${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `¥${Math.round(n / 1000)}k` : `¥${n}`) : n >= 10000 ? `${+(n / 10000).toFixed(1)} 万` : `¥${n}`);
  // 卡面上的「钱」那一行
  function finLine(key, id) {
    const c = find(key, id); if (!c) return '';
    if (key === 'job' && c.fin) {
      const f = c.fin; const car = f.car ? f.car.name : f.ebike ? '电动车' : '没车';
      return `存款 ${W(f.savings)} · 信用卡 ${W(f.credit)} · ${f.bank ? `银行可贷 ${W(f.bank)}` : '银行不贷'} · ${car}`;
    }
    if (key === 'bg' && c.home) {
      const h = c.home;
      return h.type === 'rent' ? '租房住：没有房子可卖' : h.type === 'mortgage' ? `房子市值 ${W(h.worth)}，背着房贷：急售先拿 ${W(h.value)}` : h.type === 'estate' ? `祖宅市值 ${W(h.worth)}：可抵押 ${W(h.mortgage)}` : `房子市值 ${W(h.worth)}：急售先拿 ${W(h.value)}，或抵押 ${W(h.mortgage)}`;
    }
    return '';
  }

  root.GameData.ORIGINS = { RARITY, JOB, BG, TRAIT, CATS, draw, find, finLine };
})(typeof window !== 'undefined' ? window : globalThis);
