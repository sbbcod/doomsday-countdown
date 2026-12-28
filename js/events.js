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

  add({ id: 'boss_call', phase: 'prep', days: [1, 4], weight: 3, icon: '📞', title: '上司来电',
    cond: (s) => s.job === 'employed' && !s.ds.worked && s.slot >= 3,
    text: (s, G) => { const w = G.workInfo(); return `手机疯狂震动，屏幕上是「${w.boss.replace(/.*[「"]|[」"]/g, '') || w.boss}」。\n\n「${s.name}！你今天怎么没来${w.place}？这个月全勤奖还要不要了？！下午给我滚回来！」`; },
    options: [
      { label: '「马上到！」认怂回去', desc: '耗时 3 小时，+¥300', req: (s, G) => (G.slotsLeft() < 3 ? '时间不够' : null),
        run: (s, G) => { G.useSlots(3); G.money(300); s.ds.worked = true; G.log('你灰溜溜地回到工位，听老板训了一下午。'); } },
      { label: '「老子不干了！」当场辞职', desc: '积分 +20，没有结算工资', run: (s, G) => {
        s.job = 'quit'; s.flags.bossTold = true; G.points(20, '说走就走');
        G.log('「我不干了。」你平静地说完，挂断电话。', 'event');
        G.log('电话那头沉默了三秒，然后爆出一连串脏话。你把他拉黑了，神清气爽。', 'good'); } },
      { label: '直接挂断', desc: '老板会更生气', run: (s, G) => { s.flags.bossAngry = true; G.log('你按下挂断键，把手机扣在桌上。'); } },
    ] });

  add({ id: 'limit_buy', phase: 'prep', days: [3, 5], weight: 2, icon: '🚫', title: '超市限购',
    text: '惠民超市门口贴出告示：\n「因近期客流量过大，即日起每位顾客每种商品限购 3 件。」\n\n排队的大妈们骂骂咧咧。',
    options: [{ label: '知道了', desc: '今天超市每种商品限购 3 件', run: (s, G) => { s.limits.market = 3; G.log('今天超市每种商品限购 3 件。', 'bad'); } }] });

  add({ id: 'police', phase: 'prep', days: [2, 5], weight: 2, icon: '👮', title: '民警上门',
    cond: s => s.stats.hoard >= 35,
    text: '「咚咚咚。」\n\n门口站着两名民警：「你好，有群众反映你最近大量囤积物资，我们来了解一下情况。」',
    options: [
      { label: '老实解释：家里准备开民宿', desc: '耗时 1 小时，稳妥', run: (s, G) => { G.useSlots(1); G.log('民警看了看你的仓库，叮嘱几句「不要囤积居奇」就走了。'); } },
      { label: '说自己在拍「囤货挑战」短视频', desc: '60% 糊弄过去，失败要去做笔录', run: (s, G) => {
        if (G.chance(0.6)) { G.points(10, '急中生智'); G.log('「现在的年轻人啊……」民警摇摇头走了。', 'good'); }
        else { G.useSlots(3); G.log('民警不太信，请你回所里做了个笔录。白白耽误三个小时。', 'bad'); } } },
      { label: '「其实，五天后会有丧尸。」', desc: '你确定？', run: (s, G) => {
        G.useSlots(2); s.flags.rumor = true;
        G.log('两位民警对视了一眼，客客气气地对你进行了两个小时的「普法教育」。', 'bad');
        G.log('消息不知怎么传开了：楼里都知道 6 楼有个「末日神经病」。', 'dim'); } },
    ] });

  add({ id: 'aunt_gossip', phase: 'prep', days: [1, 5], weight: 2, icon: '👵', title: '楼下的王大妈',
    cond: s => s.shelter.id === 'apartment' && s.stats.hoard >= 12,
    text: '你扛着一箱箱物资爬楼，楼下王大妈嗑着瓜子，嗓门大得整栋楼都能听见：\n\n「哟，小伙子囤这么多泡面，脑子有病吧？要打仗啦？」\n\n周围几个邻居都笑了。',
    options: [
      { label: '笑而不语', desc: '记下这一笔', run: (s, G) => { s.flags.auntMocked = true; G.points(5, '隐忍'); G.log('你笑了笑，什么也没说。有些账，过几天再算。'); } },
      { label: '好心劝她也囤一点', desc: '她大概不会听', run: (s, G) => {
        s.flags.auntMocked = true; s.flags.auntWarned = true;
        G.log('「大妈，最近不太平，您也多备点米。」王大妈白了你一眼：「你咒谁呢？」'); } },
    ] });

  add({ id: 'colleague_mock', phase: 'prep', days: [1, 4], weight: 4, icon: '🤓', title: '同事的嘲讽',
    cond: s => s.ds.worked && !s.npcs.zhangwei.mocked,
    text: '午休时，张伟把你朋友圈里囤货的照片投到了部门群里：\n\n「家人们谁懂啊，咱们部门出了个末日战士😂😂😂」\n\n群里一排「哈哈哈」。',
    options: [
      { label: '「到时候别来求我。」', desc: '立个 flag', run: (s, G) => { s.npcs.zhangwei.mocked = true; s.flags.vowZhang = true; G.log('你在群里回了一句，然后退出了部门群。'); } },
      { label: '无视', run: (s, G) => { s.npcs.zhangwei.mocked = true; G.log('你没理他。他又嘚瑟了一下午。'); } },
    ] });

  add({ id: 'discount', phase: 'prep', days: [1, 3], weight: 2, icon: '🏷️', title: '超市会员日',
    text: '手机收到一条短信：「惠民超市会员日，今日全场 8 折！」\n\n你从来没觉得超市短信这么顺眼过。',
    options: [{ label: '好耶', desc: '今天超市 8 折', run: (s, G) => { s.discount.market = 0.8; G.log('今天惠民超市全场 8 折。', 'good'); } }] });

  add({ id: 'cheap_gen', phase: 'prep', days: [2, 5], weight: 2, icon: '⚙️', title: '二手发电机',
    cond: s => !has(s, 'generator'),
    text: '二手平台上有人急出一台柴油发电机：「九成新，搬家急出，¥2,000 自提，先到先得。」\n\n原价要五千。',
    options: [
      { label: '马上去提货', desc: '¥2,000，耗时 2 小时，占 3 格', req: (s, G) => (s.money < 2000 ? '钱不够' : G.free() < 3 ? '仓库放不下' : G.slotsLeft() < 2 ? '时间不够' : null),
        run: (s, G) => { G.money(-2000); G.useSlots(2); G.add('generator', 1); G.log('卖家是个憨厚的大叔，还送了你一根延长线。', 'good'); } },
      { label: '算了', run: (s, G) => G.log('你划走了这条信息。') },
    ] });

  add({ id: 'pickpocket', phase: 'prep', days: [1, 5], weight: 1, icon: '👛', title: '地铁小偷',
    cond: s => s.money > 4000,
    text: '早高峰的地铁挤得像沙丁鱼罐头。你忽然感觉口袋一轻——一只手正从你兜里往外抽！',
    options: [
      { label: '一把抓住他', desc: '需要格斗或健身经验', req: s => (s.skills.combat + s.skills.fitness < 1 ? '你没这个身手' : null),
        run: (s, G) => { G.points(10, '见义勇为'); G.log('你反手扣住他的手腕，小偷疼得嗷嗷叫。周围响起掌声。', 'good'); } },
      { label: '大喊「抓小偷」', desc: '大概率追不回来', run: (s, G) => {
        const n = Math.min(3000, Math.round(s.money * 0.1)); G.money(-n); G.log(`小偷钻进人群不见了。你损失了 ¥${n}。`, 'bad'); } },
    ] });

  add({ id: 'debt_call', phase: 'prep', days: [1, 5], weight: 3, icon: '☎️', title: '催收电话', repeat: true,
    cond: s => s.loans >= 1,
    text: '「您好，这里是××金融，您的借款……」\n\n「您好，这里是××数科……」\n\n你的手机被打爆了。明明还没到还款日。',
    options: [
      { label: '耐心周旋', desc: '耗时 1 小时', run: (s, G) => { G.useSlots(1); G.log('你跟客服扯了一个小时皮。'); } },
      { label: '开飞行模式', desc: '体力 -10（心烦）', run: (s, G) => { G.stam(-10); G.log('世界清静了，但你总觉得心里发毛。'); } },
    ] });

  add({ id: 'meet_doctor', phase: 'prep', days: [2, 4], weight: 2, icon: '👩‍⚕️', title: '药店偶遇',
    cond: s => !s.npcs.linxiao.believed,
    text: '你在药店门口撞见了大学同学林晓。她穿着白大褂，眼圈发黑：\n\n「最近急诊收了好几个怪病人，高烧、咬人，血液报告也很奇怪……你怎么买这么多药？」',
    options: [
      { label: '趁机告诉她真相', desc: '她亲眼见过病人，更容易相信', run: (s, G) => { G.tryPersuade('linxiao', 30); } },
      { label: '「家里老人要用。」', run: (s, G) => { s.npcs.linxiao.trust += 15; G.log('林晓点点头：「最近注意安全。」她留了你的新号码。'); } },
    ] });

  add({ id: 'zhou_help', phase: 'prep', days: [1, 5], weight: 3, icon: '🎖️', title: '对门的周叔',
    cond: s => s.shelter.id === 'apartment' && s.stats.hoard >= 15 && !s.npcs.zhou.believed,
    text: '你在楼道里扛着第五箱水喘粗气，对门的周叔一言不发地接过一箱，帮你搬上了 6 楼。\n\n放下箱子，他盯着你看了很久：\n「小伙子，你是不是知道些什么？」',
    options: [
      { label: '对他说实话', desc: '老兵的直觉很准，成功率更高', run: (s, G) => { G.tryPersuade('zhou', 25); } },
      { label: '「没什么，就是囤点货。」', run: (s, G) => { s.npcs.zhou.trust += 10; G.log('周叔「嗯」了一声，回了屋。'); } },
    ] });

  add({ id: 'car_scratch', phase: 'prep', days: [1, 5], weight: 1, icon: '🚗', title: '车被刮了',
    cond: s => s.hasCar,
    text: '你刚从超市出来，就看见一辆电动车把你的车门刮出一道长痕。车主一脸无辜：「我赶时间，私了吧？」',
    options: [
      { label: '算了，让他走', desc: '反正这车也开不了几天', run: (s, G) => { G.points(5, '格局'); G.log('你挥挥手让他走了。末日面前，一道划痕算什么。'); } },
      { label: '报警处理', desc: '耗时 2 小时', run: (s, G) => { G.useSlots(2); G.money(500); G.log('交警来了，对方赔了你 ¥500。'); } },
    ] });

  add({ id: 'refund', phase: 'prep', days: [1, 4], weight: 1, icon: '💸', title: '意外之财',
    text: '前同事突然转账给你 ¥3,000：「去年借你的钱，一直忘了还，不好意思啊！」\n\n你早就忘了这回事。',
    options: [{ label: '收下', run: (s, G) => { G.money(3000); G.log('意外之财 ¥3,000 到账。', 'good'); } }] });

  add({ id: 'group_buy', phase: 'prep', days: [1, 3], weight: 2, icon: '🍚', title: '小区团购',
    text: '小区团购群里在拼大米：「东北新米 50 斤一袋，5 袋起拼，¥600 送货上门！」',
    options: [
      { label: '拼 5 袋', desc: '¥600，60 份口粮，占 10 格', req: (s, G) => (s.money < 600 ? '钱不够' : G.free() < 10 ? '仓库放不下' : null),
        run: (s, G) => { G.money(-600); G.add('rice', 5); s.ds.food += 60; G.log('团长亲自把大米送到了门口。', 'good'); } },
      { label: '不拼', run: (s, G) => G.log('你关掉了群聊。') },
    ] });

  add({ id: 'gas_queue', phase: 'prep', days: [5, 5], weight: 3, icon: '⛽', title: '加油站长队',
    cond: s => s.hasCar || s.truck,
    text: '加油站排起了几百米的长队，每辆车限加 200 元。',
    options: [
      { label: '排队加满', desc: '耗时 2 小时，生存期搜刮战力 +4', req: (s, G) => (G.slotsLeft() < 2 ? '时间不够' : null),
        run: (s, G) => { G.useSlots(2); s.flags.fullTank = true; G.log('油箱满了。末日之后，这箱油能带你去很远的地方。', 'good'); } },
      { label: '不排了', run: (s, G) => G.log('你掉头离开。') },
    ] });

  add({ id: 'landlord', phase: 'prep', days: [2, 5], weight: 2, icon: '📋', title: '物业警告',
    cond: s => s.shelter.id === 'apartment' && s._usage >= 0.8,
    text: '物业在你门上贴了张通知：「楼道属于公共消防通道，禁止堆放杂物，限期清理，否则罚款。」',
    options: [
      { label: '交罚款 ¥500', run: (s, G) => { G.money(-500); G.log('你交了罚款，箱子继续堆着。'); } },
      { label: '花时间整理收纳', desc: '耗时 2 小时，仓库 +5 格', req: (s, G) => (G.slotsLeft() < 2 ? '时间不够' : null),
        run: (s, G) => { G.useSlots(2); s.shelter.bonusCap = (s.shelter.bonusCap || 0) + 5; G.log('你把东西重新码了一遍，居然多挤出 5 格空间。', 'good'); } },
    ] });

  add({ id: 'headhunter', phase: 'prep', days: [1, 2], weight: 1, icon: '👔', title: '猎头电话', cond: s => s.job === 'employed',
    text: '「您好，我是××猎头。有一家大厂想挖您，年薪翻倍，下个月入职，考虑一下吗？」',
    options: [{ label: '「抱歉，我在忙着拯救世界。」', run: (s, G) => { G.points(5, '人间清醒'); G.log('猎头愣了一下：「……啊？」'); } }] });

  add({ id: 'courier_delay', phase: 'prep', days: [2, 5], weight: 3, icon: '📦', title: '快递延误',
    cond: s => s.orders.length > 0,
    text: '快递小哥打来电话：「最近单子爆了，你那单可能要晚一天，别催了啊。」',
    options: [
      { label: '加 ¥300 小费求他优先送', desc: '订单不再延误', req: s => (s.money < 300 ? '钱不够' : null),
        run: (s, G) => { G.money(-300); s.orders.forEach(o => { o.safe = true; }); G.log('小哥爽快地答应了。', 'good'); } },
      { label: '「好的，辛苦了。」', run: (s, G) => { s.orders.forEach(o => { if (!o.safe) o.day++; }); G.log('你的网购订单推迟一天送达。', 'bad'); } },
    ] });

  add({ id: 'elevator', phase: 'prep', days: [1, 5], weight: 1, icon: '🛗', title: '电梯坏了',
    cond: s => s.shelter.id === 'apartment' && s.stats.hoard >= 8,
    text: '「电梯维修中，请走楼梯。」\n\n你看着脚边的物资，又看了看 6 楼。',
    options: [{ label: '咬牙扛上去', desc: '体力 -20', run: (s, G) => { G.stam(-20); G.log('爬到 6 楼的时候，你的腿在发抖。'); } }] });

  add({ id: 'rival', phase: 'prep', days: [3, 5], weight: 2, icon: '🧍', title: '另一个囤货的人',
    text: '超市货架上只剩最后几箱压缩饼干。一个戴鸭舌帽的男人和你同时伸出了手。\n\n他压低声音：「……你也听到了那个声音？」\n\n你愣住了。他转身就走，消失在人群里。',
    options: [{ label: '（难道系统宿主不止我一个？）', run: (s, G) => { s.flags.otherHost = true; G.log('你心里发凉。系统没有回应你的追问。', 'dim'); } }] });

  add({ id: 'cough', phase: 'prep', days: [3, 5], weight: 2, icon: '😷', title: '药店里的病人',
    text: '药店排队时，前面的男人一直在咳嗽，口罩上渗出了暗红色的血点。他的眼白是灰色的。\n\n店员皱着眉往后退了一步。',
    options: [
      { label: '远离他', run: (s, G) => G.log('你默默退出了队伍，换了个时间再来。') },
      { label: '劝他赶紧去医院', desc: '你知道没用，但还是想试试', run: (s, G) => { G.points(8, '善意'); G.log('他看了你一眼，眼神空洞。你后背的汗毛全竖起来了。'); } },
    ] });

  // ======================= 准备期 · 夜晚 =======================

  add({ id: 'uncle_borrow', phase: 'night', days: [1, 3], weight: 3, icon: '🧔', title: '二舅上门',
    cond: s => !s.npcs.uncle.asked,
    text: '晚上九点，二舅王建国拎着一袋水果上门了。\n\n「大外甥，你表弟要买车，还差五千，你先借点？我听你妈说你最近乱花钱，年轻人要懂得存钱啊……」',
    options: [
      { label: '借他 ¥5,000', desc: '反正末日后钱就是废纸', req: s => (s.money < 5000 ? '钱不够' : null),
        run: (s, G) => { G.money(-5000); s.npcs.uncle.owe = true; s.npcs.uncle.asked = true; G.log('二舅接过钱，又教育了你半个小时「理财观念」才走。'); } },
      { label: '拒绝', run: (s, G) => { s.npcs.uncle.mocked = true; s.npcs.uncle.asked = true; G.log('「白眼狼！」二舅摔门而去。第二天，整个家族群都知道你「发达了就不认亲戚」。', 'bad'); } },
      { label: '告诉他末日要来了', run: (s, G) => { G.tryPersuade('uncle', 0); s.npcs.uncle.asked = true; } },
    ] });

  add({ id: 'price_hike', phase: 'night', days: [2, 4], weight: 2, icon: '📈', title: '物价上涨',
    text: '晚间新闻：「受物流影响，近期部分生活物资价格出现上涨，有关部门表示供应充足……」\n\n你看着购物车里的商品价格一个个跳涨。',
    options: [{ label: '得抓紧了', desc: '所有商品额外涨价 10%', run: (s, G) => { s.priceMod += 0.1; G.log('全部商品额外涨价 10%。', 'bad'); } }] });

  add({ id: 'black_market', phase: 'night', days: [3, 5], weight: 2, icon: '🕶️', title: '神秘卖家',
    text: '一个陌生号码加了你的微信：「听说你在收户外装备？我这有些货，不走正规渠道，便宜。」\n\n照片里是一把复合弩，和两把锃亮的消防斧。',
    options: [
      { label: '买复合弩', desc: '¥1,800（原价 ¥2,800）', req: (s, G) => (s.money < 1800 ? '钱不够' : G.free() < 1 ? '仓库满了' : null),
        run: (s, G) => { G.money(-1800); G.add('crossbow', 1); s.ds.weapons++; G.log('你们在小区后门「一手交钱一手交货」。', 'good'); } },
      { label: '买两把消防斧', desc: '¥500', req: (s, G) => (s.money < 500 ? '钱不够' : G.free() < 2 ? '仓库满了' : null),
        run: (s, G) => { G.money(-500); G.add('axe', 2); s.ds.weapons += 2; G.log('斧头沉甸甸的，很有安全感。', 'good'); } },
      { label: '「有没有更硬的家伙？」', desc: '¥40,000：手枪 + 2 盒子弹（40 发）', req: (s, G) => (s.money < 40000 ? '钱不够' : G.free() < 3 ? '仓库满了' : null),
        run: (s, G) => { G.money(-40000); G.add('pistol', 1); G.add('ammo', 2); s.ds.weapons++; s.flags.boughtGun = true; G.log('对方沉默了很久，最后发来一个地址。那天晚上，你在一个废弃车库里拿到了一个油纸包。', 'event'); } },
      { label: '删掉好友', run: (s, G) => G.log('你觉得不太靠谱，删了好友。') },
    ] });

  add({ id: 'mom_call', phase: 'night', days: [2, 4], weight: 3, icon: '👩', title: '妈妈的电话',
    cond: s => !s.flags.noFamily && !s.npcs.mom.believed && !s.npcs.mom.hinted,
    text: '「喂，儿子，吃饭了没？最近新闻说南方有怪病，你注意点啊……」\n\n妈妈的声音和平时一样，絮絮叨叨的。',
    options: [
      { label: '告诉她真相', run: (s, G) => { G.tryPersuade('mom', 5); } },
      { label: '叮嘱她多囤点米和药', desc: '她会自己做些准备', run: (s, G) => { s.npcs.mom.hinted = true; s.npcs.dad.hinted = true; G.log('「好好好，知道了。」妈妈答应得很爽快。你不知道她有没有放在心上。'); } },
      { label: '只是聊聊家常', desc: '体力 +10', run: (s, G) => { G.stam(10); G.log('你们聊了很久。挂电话之前，你说了一句「妈，我爱你」。电话那头愣住了。'); } },
    ] });

  add({ id: 'blackout', phase: 'night', days: [4, 4], weight: 5, icon: '🔌', title: '小区停电',
    text: '晚上八点，整个小区突然断电。黑暗里，有人在阳台上喊：「怎么回事啊？」\n\n两个小时后才恢复供电。',
    options: [{ label: '……', run: (s, G) => {
      if (has(s, 'generator')) { G.points(15, '发电机测试成功'); G.log('你启动了发电机，屋里亮如白昼。邻居们羡慕地看着你的窗户。', 'good'); }
      else G.log('你在黑暗里坐了两个小时，第一次真切地感受到——电，是会没有的。'); } }] });

  add({ id: 'family_group', phase: 'night', days: [2, 4], weight: 3, icon: '💬', title: '家族群',
    cond: s => s.npcs.uncle.mocked,
    text: '二舅在家族群里发了一条长语音，转成文字是：\n\n「我们家出了个末日先知啊！天天囤货，班也不好好上，我看是脑子出了问题，大家多关心关心他。」\n\n几个长辈跟着发了「😂」。',
    options: [
      { label: '「到时候别来求我。」', desc: '立个 flag，打脸时更爽', run: (s, G) => { s.flags.vowUncle = true; G.log('群里安静了几秒，然后二舅发了一串「呵呵」。'); } },
      { label: '退出群聊', run: (s, G) => G.log('你退出了家族群。眼不见心不烦。') },
    ] });

  add({ id: 'flash_sale', phase: 'night', days: [2, 4], weight: 2, icon: '✨', title: '系统限时特惠',
    cond: s => !s.perks.space,
    text: '[叮！检测到宿主仓库空间紧张。]\n\n[限时特惠：「随身空间」今晚 8 折，仅需 120 积分！过时不候。]',
    options: [
      { label: '立即兑换（120 积分）', req: s => (s.points < 120 ? '积分不足' : null),
        run: (s, G) => { G.points(-120); G.grantPerk('space'); } },
      { label: '下次一定', run: (s, G) => G.log('[系统]：……宿主真是勤俭持家。', 'sys') },
    ] });

  add({ id: 'glitch', phase: 'night', days: [3, 5], weight: 1, icon: '⚠️', title: '系统异常',
    text: '凌晨三点，你被一阵刺耳的电流声惊醒。\n\n【叮……叮…………系统……错…误……】\n【实验编号 #0427……观测样本……情绪数据上传中……】\n【……正在屏蔽……】\n\n脑海里的声音恢复了平静：「宿主，刚才是正常维护。」',
    options: [
      { label: '追问：「实验编号是什么意思？」', run: (s, G) => { G.fragment('系统异常'); G.log('系统沉默了很久，只回了一句：「宿主权限不足。」', 'sys'); } },
      { label: '当作没听见，继续睡', run: (s, G) => G.log('你翻了个身。有些事，知道得越少越好。') },
    ] });

  add({ id: 'doctor_call', phase: 'night', days: [3, 5], weight: 4, icon: '🏥', title: '深夜来电',
    cond: s => s.npcs.linxiao.told > 0 && !s.npcs.linxiao.believed,
    text: '凌晨一点，林晓打来电话，声音在发抖：\n\n「你上次说的……我今天亲眼看见一个死亡两小时的病人坐了起来。保安被他咬掉了半边脸。」\n\n「你到底知道什么？」',
    options: [{ label: '把一切都告诉她', desc: '这次她一定会信', run: (s, G) => { G.tryPersuade('linxiao', 100); } }] });

  add({ id: 'cat', phase: 'night', days: [1, 4], weight: 2, icon: '🐱', title: '楼道里的小猫',
    text: '回家时，楼道里蹲着一只瘦骨嶙峋的橘猫，冲你「喵」了一声。',
    options: [
      { label: '带回家', desc: '生存期能防老鼠，士气 +', run: (s, G) => { s.flags.cat = true; G.log('你给它取名「囤囤」。它吃完一整根火腿肠，在你脚边睡着了。', 'good'); } },
      { label: '给它点吃的就走', run: (s, G) => G.log('你撕开一根火腿肠放在地上。') },
    ] });

  add({ id: 'nightmare', phase: 'night', days: [1, 5], weight: 2, icon: '😱', title: '噩梦',
    text: '你梦见自己被无数灰白色的手拖进黑暗里。惊醒时浑身冷汗，天还没亮。',
    options: [
      { label: '起来看看仓库', desc: '明天体力 -15，积分 +5', run: (s, G) => { s.flags.tired = 15; G.points(5, '居安思危'); G.log('你盯着满屋的物资看了很久，心才慢慢定下来。'); } },
      { label: '喝杯热牛奶接着睡', run: (s, G) => G.log('这一觉睡得很沉。') },
    ] });

  add({ id: 'friend_party', phase: 'night', days: [1, 3], weight: 1, icon: '🍻', title: '朋友聚会',
    text: '大学同学群里有人组局：「周末撸串！好久没聚了！」\n\n你看着群里热闹的消息，忽然有点恍惚——这可能是最后一次了。',
    options: [
      { label: '去，最后放纵一次', desc: '¥500，明天体力 -10，士气储备 +10', run: (s, G) => { G.money(-500); s.flags.tired = 10; s.flags.goodMemory = true; G.log('你喝了很多酒，笑得很大声。没有人知道你为什么突然哭了。'); } },
      { label: '找借口推掉', run: (s, G) => G.log('「下次一定。」你打下这四个字，心里清楚没有下次了。') },
    ] });

  // ======================= 生存期 · 剧情 =======================

  add({ id: 'parents', phase: 'survival', at: 2, icon: '📞', title: '最后一通电话',
    cond: s => (s.npcs.mom.hinted || s.npcs.dad.hinted) && !s.npcs.mom.joined && !s.npcs.dad.joined,
    text: '信号断断续续，你终于打通了妈妈的电话：\n\n「儿子……我们没事，听你的囤了米……可是楼下全是那些东西……你爸说要出去找你……」\n\n电话断了。',
    options: [
      { label: '冒险去城西接他们回来', desc: '消耗今天全部行动；战力越高越安全', run: async (s, G) => {
        s.ap = 0;
        const p = G.scavPower();
        if (G.rint(0, 100) + p > 70) {
          G.log('你穿过三条街，用斧头劈开了两只堵在楼道里的丧尸。妈妈开门的那一刻，一把抱住了你。', 'good');
          G.recruitNpc('mom'); G.recruitNpc('dad'); G.add('rice', 1); G.points(40, '接回家人'); G.morale(15);
        } else {
          G.hurt('player', G.rint(20, 35), 'zombie');
          G.log('你被尸群拦在半路，浑身是血地逃了回来。', 'bad');
          if (G.chance(0.6)) { G.log('第二天，你又试了一次，终于把他们接了回来。', 'good'); G.recruitNpc('mom'); G.recruitNpc('dad'); G.morale(10); }
          else { s.flags.parentsLost = true; G.log('再打过去，已经没有信号了。', 'bad'); G.morale(-20); }
        } } },
      { label: '让他们锁好门，原地坚守', desc: '他们囤了货，或许能撑住', run: (s, G) => { s.flags.parentsHome = true; G.morale(-5); G.log('「锁好门，谁敲都别开。等我。」你一遍遍地说，直到电话里只剩忙音。'); } },
    ] });

  add({ id: 'uncle_beg', phase: 'survival', at: 3, icon: '🧔', title: '二舅来了',
    cond: s => !s.npcs.uncle.joined,
    text: s => `「砰砰砰！」砸门声里夹杂着哭腔：\n\n「大外甥！开开门！是我，你二舅啊！」\n\n猫眼里，二舅王建国瘦了一大圈，身后跟着舅妈和表弟，三个人的衣服上都是血。${s.npcs.uncle.mocked ? '\n\n几天前在家族群里阴阳怪气的人，此刻跪在你门口。' : ''}${s.npcs.uncle.owe ? '\n\n「那五千块……我一定还你！」' : ''}`,
    options: [
      { label: '开门收留他们', desc: '+2 名队员（二舅、表弟），多 2 张嘴', run: (s, G) => {
        G.recruitNpc('uncle'); G.recruit({ key: 'cousin', name: '表弟', icon: '👦', hp: 90, combat: 2 });
        G.points(s.flags.vowUncle ? 50 : 30, '打脸·二舅');
        G.log('二舅进门第一件事，是对着你满屋的物资发呆了整整一分钟。', 'event');
        G.log('「外甥……二舅以前……是二舅不对。」他声音哽咽。', 'good'); G.morale(5); } },
      { label: '从窗口扔两箱泡面下去', desc: '消耗 6 份食物', req: (s, G) => (G.foodTotal() < 6 ? '食物不够' : null), run: (s, G) => {
        G.useFood(6); G.points(s.flags.vowUncle ? 40 : 25, '打脸·二舅');
        G.log('「二舅，拿着，自己保重。」二舅捡起泡面，抬头看你的眼神很复杂。'); } },
      { label: '「二舅，你不是说我脑子有病吗？」', desc: '关门', run: (s, G) => {
        G.points(s.flags.vowUncle ? 70 : 45, '打脸·二舅'); G.morale(5);
        G.log('门外沉默了很久。然后是渐渐远去的脚步声。', 'event');
        G.log('你靠在门上，说不清心里是痛快，还是别的什么。', 'dim'); } },
    ] });

  add({ id: 'zhang_beg', phase: 'survival', at: 5, icon: '🤓', title: '张伟的求救',
    cond: s => !s.npcs.zhangwei.joined,
    text: s => `对讲机里传来张伟沙哑的声音——他不知道从哪弄到了你的频段：\n\n「兄弟……我错了……我在公司楼里困了五天，就剩半瓶水了……求求你，救救我……」${s.npcs.zhangwei.mocked ? '\n\n你想起部门群里那一排「哈哈哈」。' : ''}`,
    options: [
      { label: '去公司把他接出来', desc: '消耗 1 行动，+1 名队员（技术宅，电台联络 ×2）', run: (s, G) => {
        s.ap = Math.max(0, s.ap - 1);
        if (G.chance(0.75)) { G.recruitNpc('zhangwei'); G.points(s.flags.vowZhang ? 45 : 30, '打脸·张伟'); G.log('张伟一见你就哭了：「末日战士……不，末日大佬！以后你说什么我都听！」', 'good'); }
        else { G.hurt('player', G.rint(10, 20), 'zombie'); G.log('写字楼里的丧尸太多了，你没能找到他。', 'bad'); } } },
      { label: '「到时候别来求我——我说过的。」', desc: '关掉对讲机', run: (s, G) => { G.points(s.flags.vowZhang ? 50 : 35, '打脸·张伟'); G.log('你关掉了对讲机。房间里一片安静。'); } },
    ] });

  add({ id: 'hinted_friend', phase: 'survival', at: 4, icon: '🚪', title: '敲门声',
    cond: s => ['ajie', 'linxiao', 'zhou'].some(k => s.npcs[k].hinted && !s.npcs[k].joined),
    text: s => { const k = ['ajie', 'linxiao', 'zhou'].find(k => s.npcs[k].hinted && !s.npcs[k].joined); return `门外传来三长两短的敲门声。\n\n是${GameData.NPCS[k].name}。\n\n「你那天说的话，我想了很久，还是多买了点东西……现在家里守不住了。能收留我吗？」`; },
    options: [
      { label: '快进来！', run: (s, G) => { const k = ['ajie', 'linxiao', 'zhou'].find(k => s.npcs[k].hinted && !s.npcs[k].joined); G.recruitNpc(k); G.addFood(5); G.addWater(4); G.log('TA还带来了一些吃的和水。', 'good'); } },
      { label: '抱歉，这里也养不起更多人了', run: (s, G) => { G.morale(-8); G.log('关上门的那一刻，你不敢回头。'); } },
    ] });

  add({ id: 'broadcast', phase: 'survival', at: 8, icon: '📻', title: '军方广播',
    cond: s => has(s, 'radio') && !s.flags.rescueKnown,
    text: '电台里的杂音中，突然出现了清晰的人声：\n\n「……这里是东部战区应急指挥部……第三十天，将在城东体育场设立救援点……幸存者请坚持……另：城北生物研究所为疫情源头，禁止靠近……重复……」',
    options: [{ label: '记下坐标', desc: '解锁「生物研究所」', run: (s, G) => { s.flags.rescueKnown = true; s.flags.labKnown = true; G.morale(15); G.points(20, '收到军方广播'); G.log('「还有希望！」所有人都欢呼起来。', 'good'); } }] });

  // ======================= 生存期 · 随机 =======================

  add({ id: 'robbers', phase: 'survival', days: [6, 30], weight: 3, repeat: true, icon: '🔪', title: '幸存者团伙', cond: (s, G) => (!s.flags.gangDone || Math.random() < 0.3) && (!G.facHinted || G.facHinted('tiger')),   // 先听说过黑虎帮，他们才会上门
    text: s => `${s.shelter.upgrades.camera ? '警报器响了。监控画面里，' : '楼下传来嚣张的喊声，'}五六个拿着砍刀的男人堵在门口：\n\n「里面的听着！我们是黑虎帮！把一半吃的交出来，饶你们不死！」`,
    options: [
      { label: '交出一部分物资', desc: '失去约 25% 的物资', run: (s, G) => { G.loseSupplies(0.25, '被黑虎帮抢走'); G.morale(-8); } },
      { label: '正面迎战', desc: (s, G) => `我方战力约 ${G.teamPower()}，对方约 ${35 + s.sDay * 2}`, run: (s, G) => {
        const enemy = 35 + s.sDay * 2; const me = G.teamPower() * (0.7 + Math.random() * 0.6);
        if (me >= enemy) { G.points(40, '击退黑虎帮'); G.morale(12); G.add('cigarette', 1); G.add('axe', G.chance(0.4) ? 1 : 0); s.stats.kills += 3; G.log('你们把黑虎帮打得落荒而逃，还缴获了他们的东西！', 'good'); }
        else { G.hurt('all', G.rint(12, 25), 'fight'); G.loseSupplies(0.2, '被抢走'); G.morale(-12); G.log('寡不敌众，你们被打伤，物资也被抢走了一部分。', 'bad'); } } },
      { label: '用 2 条烟酒打发他们', req: s => (!has(s, 'cigarette', 2) ? '烟酒不够' : null), run: (s, G) => { G.take('cigarette', 2); G.log('领头的掂了掂烟酒，咧嘴一笑：「懂事。」他们走了。'); } },
    ] });

  add({ id: 'rain', phase: 'survival', days: [1, 30], weight: 3, repeat: true, icon: '🌧️', title: '下雨了', cond: (s, G) => !G.disaster(),
    text: '暴雨倾盆而下。你们把所有的锅碗瓢盆都摆到了阳台上。',
    options: [{ label: '接雨水', desc: '+5 份饮水（有净水片、雨水桶更多）', run: (s, G) => { s.today.rain = 1; const n = (has(s, 'tablet') ? 9 : 5) + (has(s, 'raincollector') ? 6 : 0); G.addWater(n); G.morale(3); G.log(`接到了 ${n} 份可饮用的水。`, 'good'); } }] });

  add({ id: 'cold', phase: 'survival', days: [10, 30], weight: 2, repeat: true, icon: '🥶', title: '寒潮', cond: (s, G) => !G.disaster(),
    text: '气温骤降到零度。没有暖气的夜晚格外难熬。',
    options: [{ label: '想办法取暖', desc: '今晚多耗 1 份电，否则全队健康 -10', run: (s, G) => { s.flags.coldTonight = true; G.log('今晚会多消耗 1 份电力用来取暖。'); } }] });

  add({ id: 'flu', phase: 'survival', days: [3, 30], weight: 2, repeat: true, icon: '🤒', title: '有人发烧了',
    cond: s => s.team.length > 0,
    text: (s, G) => { const m = G.pickMember(); s.flags.fluWho = m.uid; return `${m.name}发起了高烧，浑身滚烫，说着胡话。`; },
    options: [
      { label: '用一盒常用药', req: s => (!has(s, 'coldmed') ? '没有常用药' : null), run: (s, G) => { G.take('coldmed', 1); G.log('吃了药，烧慢慢退了。', 'good'); } },
      { label: '用急救包', req: s => (!has(s, 'firstaid') ? '没有急救包' : null), run: (s, G) => { G.take('firstaid', 1); G.log('勉强压了下去。', 'good'); } },
      { label: '硬扛', desc: 'TA 的健康 -25', run: (s, G) => { G.hurtMember(s.flags.fluWho, 25, 'sick'); G.log('TA 在床上躺了一整天。', 'bad'); } },
    ] });

  add({ id: 'dog', phase: 'survival', days: [2, 20], weight: 2, icon: '🐕', title: '流浪狗',
    text: '一只脏兮兮的金毛在门口转悠了好几天，看见你就摇尾巴。',
    options: [
      { label: '收养它', desc: '夜间防御 +3（会报警），士气 +10', run: (s, G) => { s.flags.dog = true; G.morale(10); G.log('你给它取名「末末」。它第一晚就冲着窗外狂吠，提前预警了丧尸。', 'good'); } },
      { label: '赶走它', run: (s, G) => G.log('它呜咽了一声，消失在废墟里。') },
    ] });

  add({ id: 'mother_daughter', phase: 'survival', days: [3, 25], weight: 2, icon: '🆘', title: '对面楼的求救',
    text: '对面楼的阳台上，一位母亲抱着女儿拼命挥舞着一块写着「救命」的床单。她们楼道里挤满了丧尸。',
    options: [
      { label: '冒险营救', desc: '消耗 1 行动，失败会受伤', run: (s, G) => {
        s.ap = Math.max(0, s.ap - 1);
        if (G.scavPower() * (0.6 + Math.random() * 0.8) > 30) { G.recruit({ name: '赵姐', icon: '👩', hp: 85, combat: 2, skill: 'cook' }); G.recruit({ name: '朵朵', icon: '👧', hp: 60, combat: 0 }); G.points(40, '英雄救美'); G.morale(10); G.log('你们从天台架了一块木板过去，把母女俩接了过来。', 'good'); }
        else { G.hurt('player', G.rint(20, 30), 'zombie'); G.log('丧尸冲上了天台，你们只能撤退。那块床单，第二天再也没有出现。', 'bad'); G.morale(-10); } } },
      { label: '用绳子吊一袋物资过去', desc: '消耗 4 份食物 + 4 份饮水', req: (s, G) => (G.foodTotal() < 4 || G.waterTotal() < 4 ? '物资不够' : null),
        run: (s, G) => { G.useFood(4); G.useWater(4); G.points(15, '雪中送炭'); G.log('那位母亲隔着楼冲你们深深鞠了一躬。'); } },
      { label: '拉上窗帘', run: (s, G) => { G.morale(-10); G.log('你拉上了窗帘，可哭声还是透了进来。', 'bad'); } },
    ] });

  add({ id: 'trader', phase: 'survival', days: [4, 25], weight: 2, icon: '🎒', title: '富豪的请求',
    text: '一个穿着名牌西装、浑身脏污的中年人在门外举着一捆现金：\n\n「十万！十万块换一箱泡面！求你了！我是××集团的老总！」',
    options: [
      { label: '收下钱，给他一箱泡面', desc: '钱已经没用了……但是很爽', req: (s, G) => (!has(s, 'noodle') && G.foodTotal() < 3 ? '没有泡面' : null),
        run: (s, G) => { if (has(s, 'noodle')) G.take('noodle', 1); else G.useFood(3); G.money(100000); G.points(20, '信息差的胜利'); G.log('你拿着十万现金，随手扔在角落里。五天前，这是你两年的工资。', 'event'); } },
      { label: '用他的手表换他背包里的药', desc: '他背包里有急救包', run: (s, G) => { G.useFood(2); G.add('firstaid', 2); G.log('你给了他两份口粮，换来两个急救包。手表你没要——要它干嘛？', 'good'); } },
      { label: '让他走', run: (s, G) => G.log('他在门外骂了很久，最后哭着走了。') },
    ] });

  add({ id: 'mutant', phase: 'survival', days: [8, 30], weight: 2, repeat: true, icon: '👹', title: '变异体',
    text: '你从望远镜里看到一只格外高大的丧尸，它跑得飞快，一爪就撕开了一辆汽车的车门。\n\n它在往你们这个方向张望。',
    options: [{ label: '做好准备', desc: '今晚丧尸强度 +30%', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.3); s.flags.mutantTonight = true; G.log('今晚的袭击会格外凶猛。', 'bad'); } }] });

  add({ id: 'heli', phase: 'survival', days: [6, 25], weight: 1, icon: '🚁', title: '直升机',
    text: '轰鸣声从头顶掠过——是一架军用直升机！它没有停留，向东飞去。',
    options: [{ label: '还有人在！', desc: '士气 +10', run: (s, G) => { G.morale(10); G.log('所有人都跑到窗边，直到它消失在天际线。', 'good'); } }] });

  add({ id: 'wheel', phase: 'survival', days: [2, 30], weight: 2, repeat: true, icon: '🎡', title: '系统幸运转盘',
    cond: s => s.points >= 20,
    text: '[叮！生存期福利：幸运转盘已开启。花费 20 积分即可抽奖一次！]',
    options: [
      { label: '抽一次（20 积分）', run: (s, G) => {
        G.points(-20); const r = Math.random();
        if (r < 0.25) { G.points(60, '转盘大奖'); }
        else if (r < 0.5) { G.addFood(8); G.log('[系统] 获得 8 份食物。', 'sys'); }
        else if (r < 0.7) { G.addWater(8); G.log('[系统] 获得 8 份饮水。', 'sys'); }
        else if (r < 0.85) { G.add('firstaid', 2); G.log('[系统] 获得急救包 ×2。', 'sys'); }
        else { G.log('[系统] 谢谢惠顾，欢迎下次再来~', 'sys'); } } },
      { label: '不抽', run: (s, G) => G.log('[系统]：宿主真是理性。', 'sys') },
    ] });

  add({ id: 'rats', phase: 'survival', days: [3, 30], weight: 2, repeat: true, icon: '🐀', title: '鼠患',
    cond: (s, G) => G.foodTotal() > 15 && !s.perks.freeze,
    text: '仓库里传来窸窸窣窣的声音——老鼠咬破了好几个包装袋。',
    options: [{ label: '查看损失', run: (s, G) => {
      if (s.flags.cat) { G.log('囤囤一晚上抓了三只老鼠，骄傲地摆在你床头。没有损失！', 'good'); }
      else { const n = G.rint(3, 6); G.useFood(n); G.log(`老鼠糟蹋了 ${n} 份食物。`, 'bad'); } } }] });

  add({ id: 'gen_break', phase: 'survival', days: [5, 30], weight: 2, icon: '🔧', title: '发电机故障',
    cond: s => has(s, 'generator'),
    text: '发电机咳嗽了几声，冒出一股黑烟，停了。',
    options: [{ label: '修理', run: (s, G) => {
      if (s.team.some(m => m.skill === 'mechanic')) { G.log('阿杰叼着烟鼓捣了半小时：「小毛病，搞定。」', 'good'); }
      else if (G.chance(0.5)) { G.stam(-20); G.log('你照着说明书折腾了一下午，终于修好了。', 'good'); }
      else { s.opened.power = 0; G.stam(-20); G.log('修是修好了，但油箱里剩下的柴油漏光了。', 'bad'); } } }] });

  add({ id: 'couple', phase: 'survival', days: [4, 25], weight: 2, icon: '👫', title: '带着物资的情侣',
    text: '一对年轻情侣背着鼓鼓囊囊的登山包来到门前：「我们有吃的，只想找个安全的地方。可以加入吗？」',
    options: [
      { label: '欢迎加入', desc: '+2 名队员，+8 食物 +6 饮水', run: (s, G) => {
        const bad = G.chance(0.25);
        G.recruit({ name: '小周', icon: '🧑', hp: 90, combat: 2, nature: bad ? 'thief' : 'good' }); G.recruit({ name: '小林', icon: '👩', hp: 85, combat: 1, skill: G.chance(0.5) ? 'medic' : 'cook', nature: bad ? 'thief' : 'good' });
        G.addFood(8); G.addWater(6); G.log('你们多了两个伙伴。', 'good'); } },
      { label: '拒绝', run: (s, G) => G.log('他们失望地离开了。') },
    ] });

  add({ id: 'empty_house', phase: 'survival', days: [2, 20], weight: 2, icon: '🏚️', title: '隔壁的空屋',
    text: '你发现隔壁那户人家的门虚掩着。里面没有人，也没有丧尸。',
    options: [{ label: '进去看看', run: (s, G) => { G.addFood(G.rint(3, 6)); G.addWater(G.rint(2, 5)); if (G.chance(0.5)) G.add('coldmed', 1); G.log('你在柜子里找到了一些吃的和水。', 'good'); } }] });

  add({ id: 'child', phase: 'survival', days: [3, 25], weight: 1, icon: '🧒', title: '敲门的小孩',
    text: '门口传来很轻的敲门声。是一个七八岁的小男孩，脸上脏兮兮的：「叔叔，我饿……」',
    options: [
      { label: '收留他', desc: '+1 名队员（不能战斗），士气 +10', run: (s, G) => { G.recruit({ name: '小石头', icon: '🧒', hp: 60, combat: 0 }); G.morale(10); G.log('他吃完一碗泡面，抱着你的腿睡着了。', 'good'); } },
      { label: '给他吃的，送他去安全的地方', desc: '消耗 2 份食物', run: (s, G) => { G.useFood(2); G.points(10, '善良'); G.log('你把他送到了附近一个幸存者聚集点。'); } },
    ] });

  add({ id: 'bitten', phase: 'survival', days: [5, 30], weight: 1, icon: '🩸', title: '隐瞒的伤口',
    cond: s => s.team.length > 0,
    text: (s, G) => { const m = G.pickMember(); s.flags.bitWho = m.uid; return `你发现${m.name}一直把袖子拉得很低。掀开一看——手臂上有一道发黑的抓痕。\n\nTA 低着头：「我怕你们赶我走……」`; },
    options: [
      { label: '立刻用抗生素', req: s => (!has(s, 'antibiotic') ? '没有抗生素' : null), run: (s, G) => { G.take('antibiotic', 1); G.morale(5); G.log('及时用了药，伤口没有恶化。TA 哭着说谢谢。', 'good'); } },
      { label: '隔离观察', desc: '50% 会恶化', run: (s, G) => { if (G.chance(0.5)) { G.hurtMember(s.flags.bitWho, 40, 'infect'); G.log('伤口还是恶化了……', 'bad'); } else G.log('三天后，伤口结痂了。虚惊一场。', 'good'); } },
    ] });

  add({ id: 'quarrel', phase: 'survival', days: [4, 30], weight: 3, repeat: true, icon: '💢', title: '争吵',
    cond: s => s.morale < 50 && s.team.length >= 2,
    text: '为了一包饼干，两个队员吵了起来，差点动手。所有人都看着你。',
    options: [
      { label: '出面调解', desc: '消耗 1 行动，士气 +12', req: s => (s.ap < 1 ? '没有行动点了' : null), run: (s, G) => { s.ap--; G.morale(12); G.log('你把大家叫到一起，说了很久。气氛终于缓和下来。', 'good'); } },
      { label: '不管', desc: '士气 -10，可能有人离开', run: (s, G) => { G.morale(-10); if (G.chance(0.3)) G.memberLeaves(); } },
    ] });

  add({ id: 'alliance', phase: 'survival', days: [10, 25], weight: 1, icon: '🤝', title: '邻楼小队',
    text: '对面楼的幸存者用镜子反光给你们打信号，约定了交换物资和互相预警。',
    options: [
      { label: '结成同盟', desc: '防御永久 +8', run: (s, G) => { s.flags.ally = true; G.log('从此每到夜里，对面楼会用手电筒给你们打信号。', 'good'); } },
      { label: '用 1 条烟换他们 6 份饮水', req: s => (!has(s, 'cigarette') ? '没有烟酒' : null), run: (s, G) => { G.take('cigarette', 1); G.addWater(6); G.log('交易完成。', 'good'); } },
    ] });

  add({ id: 'airdrop', phase: 'survival', days: [12, 28], weight: 2, icon: '🪂', title: '空投',
    text: '一个挂着降落伞的箱子落在了两条街外的停车场。周围的丧尸也被吸引了过去。',
    options: [
      { label: '去抢空投', desc: '消耗 1 行动，有风险', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; G.add('biscuit', 3); G.add('firstaid', 1);
        if (G.scavPower() < G.rint(20, 45)) { G.hurt('player', G.rint(10, 25), 'zombie'); G.log('你抢到了空投，但被抓伤了。', 'bad'); } else G.log('压缩饼干和急救包！', 'good'); } },
      { label: '太危险了', run: (s, G) => G.log('你看着别人冲了过去。') },
    ] });

  add({ id: 'aunt_beg', phase: 'survival', days: [4, 15], weight: 3, icon: '👵', title: '王大妈',
    cond: s => s.flags.auntMocked && s.shelter.id === 'apartment',
    text: s => `楼下的王大妈扶着楼梯爬上 6 楼，手里攥着一个空碗：\n\n「小伙子……大妈之前嘴欠……${s.flags.auntWarned ? '你让我囤米，我没听……' : ''}能给口吃的吗？」`,
    options: [
      { label: '给她 3 份食物', run: (s, G) => { G.useFood(3); G.points(25, '以德报怨'); G.log('王大妈抹着眼泪走了。第二天，她给你送来了一瓶自己腌的咸菜。'); } },
      { label: '「大妈，囤货有病吗？」', run: (s, G) => { G.points(30, '打脸·王大妈'); G.log('王大妈老脸一红，讪讪地下楼了。'); } },
    ] });

  add({ id: 'boss_beg', phase: 'survival', days: [5, 20], weight: 3, icon: '👔', title: '前老板',
    cond: s => s.flags.bossTold || s.flags.bossAngry,
    text: (s, G) => `你在搜刮途中遇到了以前的${G.workInfo().boss}。他蜷缩在一辆废弃的奔驰里，衣服上全是污渍。\n\n「小……小${s.name.slice(0, 1)}？救救我！我给你涨工资！双倍！不，十倍！」`,
    options: [
      { label: '「全勤奖还要不要了？」', desc: '转身离开', run: (s, G) => { G.points(35, '打脸·老板'); G.log('你学着他当初的语气说完这句话，扬长而去。', 'event'); } },
      { label: '给他指一条去救援点的路', run: (s, G) => { G.points(15, '格局'); G.log('他千恩万谢地走了。你忽然觉得，这个人也没那么可恨。'); } },
    ] });

  add({ id: 'whisper', phase: 'survival', days: [18, 28], weight: 1, icon: '👁️', title: '系统低语',
    cond: s => s.fragments === 2,
    text: '深夜，你听见脑海里有两个声音在对话：\n\n「……0427 号样本的数据很有趣……」\n「……继续观测……不要干预……」\n\n然后一片寂静。你的手心里，多了一块发着微光的碎片。',
    options: [{ label: '握紧碎片', run: (s, G) => { G.fragment('系统低语'); } }] });


  // ======================= 第二批事件：职业专属 =======================

  add({ id: 'job_coder', phase: 'prep', days: [1, 4], weight: 4, icon: '💻', title: '服务器日志',
    cond: (s, G) => G.hasOrigin('coder'),
    text: '你在公司排查线上故障，日志里有一串奇怪的请求，来源 IP 显示在南极，参数里反复出现同一个字符串：\n\n「OBS-0427」\n\n你后背发凉——这和你脑子里系统的编号一模一样。',
    options: [
      { label: '写个脚本追踪它', desc: '耗时 2 小时，积分 +25', req: (s, G) => (G.slotsLeft() < 2 ? '时间不够' : null), run: (s, G) => { G.useSlots(2); G.points(25, '技术宅的直觉'); s.flags.coderTrace = true; G.log('脚本跑了两个小时，最后只返回了一行字：「观测者正在看着你。」', 'event'); } },
      { label: '删掉日志，假装没看见', run: (s, G) => G.log('你关掉了终端。有些 bug，修不得。') },
    ] });

  add({ id: 'job_rider', phase: 'prep', days: [2, 5], weight: 4, icon: '🛵', title: '最后一单',
    cond: (s, G) => G.hasOrigin('rider'),
    text: '你接了一单外卖，送到城中村一栋旧楼。开门的男人脸色青灰，接过外卖的手冰凉。\n\n他忽然抓住你的手腕，张开了嘴——',
    options: [
      { label: '一脚踹开他，骑车就跑', desc: '健康 -10，但你提前见识了它们', run: (s, G) => { G.hurt('player', 10, 'fight'); G.points(20, '死里逃生'); s.flags.sawZombie = true; G.log('你骑出三条街才敢回头。那个人站在楼道口，一动不动地「看」着你。', 'bad'); } },
      { label: '把外卖箱砸过去', desc: '损失外卖箱，平台罚款 ¥200', run: (s, G) => { G.money(-200); G.log('滚烫的麻辣烫泼了他一脸，他连眼都没眨。你知道，那已经不是人了。', 'event'); } },
    ] });

  add({ id: 'job_nurse', phase: 'prep', days: [2, 4], weight: 4, icon: '🏥', title: '加班调令',
    cond: (s, G) => G.hasOrigin('nurse'),
    text: '护士长打来电话：「急诊人手不够，今天必须回来加班！」\n\n你知道急诊室里现在都是什么病人。',
    options: [
      { label: '回去加班，顺手「拿」点药', desc: '耗时 4 小时，+¥800，急救包 ×2、抗生素 ×2', req: (s, G) => (G.slotsLeft() < 4 ? '时间不够' : null),
        run: (s, G) => { G.useSlots(4); G.money(800); G.add('firstaid', 2); G.add('antibiotic', 2); s.npcs.linxiao.trust += 20; G.log('你在药房和林晓擦肩而过。她看着你塞满药品的背包，什么都没说。'); } },
      { label: '请病假', run: (s, G) => G.log('「我发烧了。」你说。这倒也不完全是谎话——这几天你一直在发冷。') },
    ] });

  add({ id: 'job_heir', phase: 'prep', days: [1, 4], weight: 4, icon: '🤵', title: '管家的建议',
    cond: (s, G) => G.hasOrigin('heir'),
    text: '老管家推了推金丝眼镜：「少爷，您最近的消费习惯……很特别。需要我帮您联系瑞士那家做私人避难所的公司吗？」',
    options: [
      { label: '「钢板，越多越好，今天送到。」', desc: '¥30,000，钢板 ×4 直接送货上门', req: (s, G) => (s.money < 30000 ? '钱不够' : G.free() < 12 ? '仓库放不下' : null),
        run: (s, G) => { G.money(-30000); G.receive('steel', 4); G.log('下午，一辆卡车停在楼下，四块军工级钢板被吊进了你家。', 'good'); } },
      { label: '「先不用了，谢谢福伯。」', run: (s, G) => G.log('管家微微鞠躬退下。你忽然想把他也带上。') },
    ] });

  add({ id: 'job_expert', phase: 'prep', days: [1, 4], weight: 4, icon: '📹', title: '粉丝提问',
    cond: (s, G) => G.hasOrigin('expert'),
    text: '直播间里，有粉丝刷屏问：「博主，要是真有丧尸末日，第一件事该干嘛？」\n\n两百万人在等你回答。',
    options: [
      { label: '认真讲一期「末日囤货指南」', desc: '积分 +30；你可能救了很多人', run: (s, G) => { G.points(30, '传播火种'); s.flags.warnedFans = true; G.log('那期视频播放量破了千万。评论区一半说你「整活」，一半在默默下单。', 'good'); } },
      { label: '直播带货：户外装备专场', desc: '+¥25,000', run: (s, G) => { G.raise(25000, '直播带货佣金'); G.log('三分钟售罄。你看着订单数，心情复杂。'); } },
    ] });

  add({ id: 'job_veteran', phase: 'prep', days: [1, 4], weight: 4, icon: '🎖️', title: '老战友',
    cond: (s, G) => G.hasOrigin('veteran'),
    text: '老班长打来电话，声音压得很低：「南边部队昨晚全员集结了，说是演习，可配的是实弹……你那边，小心点。」',
    options: [
      { label: '请他帮忙弄点「好东西」', desc: '复合弩 ×1，消防斧 ×1', req: (s, G) => (G.free() < 2 ? '仓库满了' : null), run: (s, G) => { G.add('crossbow', 1); G.add('axe', 1); s.ds.weapons += 2; G.log('第二天，一个没有寄件人的包裹放在了你门口。', 'good'); } },
      { label: '「班长，你也保重。」', desc: '积分 +10', run: (s, G) => { G.points(10, '战友情'); G.log('电话那头沉默了一下：「放心，我们是兵。」'); } },
    ] });

  add({ id: 'job_writer', phase: 'prep', days: [1, 4], weight: 4, icon: '✍️', title: '编辑催稿',
    cond: (s, G) => G.hasOrigin('writer'),
    text: '编辑：「新书大纲呢？最近末世题材又火了，你不是最擅长这个吗？」\n\n你看着窗外，笑出了声。',
    options: [
      { label: '连夜写一本《末世倒计时》', desc: '耗时 3 小时，+¥5,000 预付稿费，积分 +20', req: (s, G) => (G.slotsLeft() < 3 ? '时间不够' : null), run: (s, G) => { G.useSlots(3); G.raise(5000, '预付稿费'); G.points(20, '本色出演'); G.log('「主角提前五天知道末日……」编辑说这个开头太老套了，但还是给了钱。'); } },
      { label: '「这本，我要亲自演。」', run: (s, G) => G.log('编辑发来一串问号。你把她拉黑了——等等，要不要提醒她囤点货？') },
    ] });

  add({ id: 'job_chef', phase: 'prep', days: [1, 4], weight: 4, icon: '🔪', title: '冷库转让',
    cond: (s, G) => G.hasOrigin('chef'),
    text: '隔壁餐馆老板要回老家，冷库里的腊肉香肠想低价处理：「老弟，一千块全拿走！」',
    options: [
      { label: '全拿走', desc: '¥1,000，腊肉香肠 ×6', req: (s, G) => (s.money < 1000 ? '钱不够' : G.free() < 6 ? '仓库放不下' : null), run: (s, G) => { G.money(-1000); G.receive('meat', 6); G.log('满满六大串，油光锃亮。', 'good'); } },
      { label: '不要了', run: (s, G) => G.log('你摆摆手。') },
    ] });

  add({ id: 'job_foreman', phase: 'prep', days: [1, 4], weight: 4, icon: '👷', title: '工人们',
    cond: (s, G) => G.hasOrigin('foreman'),
    text: '几个跟了你多年的工人来找你：「老大，听说你最近在搞装修？我们闲着也是闲着。」',
    options: [
      { label: '请他们帮忙加固', desc: '¥3,000，防御 +12（不耗时间）', req: s => (s.money < 3000 ? '钱不够' : null), run: (s, G) => { G.money(-3000); s.shelter.fort = Math.min(45, s.shelter.fort + 12); s.ds.def += 12; G.log('一下午的工夫，门窗都被焊得结结实实。', 'good'); } },
      { label: '给他们放假，让他们回家陪家人', desc: '积分 +15', run: (s, G) => { G.points(15, '有情有义'); G.log('「最近……多陪陪家里人。」你说。他们没听懂，但都点了点头。'); } },
    ] });

  add({ id: 'foreman_wages', phase: 'prep', days: [2, 4], weight: 4, icon: '👷', title: '工人的工资',
    cond: (s, G) => G.hasOrigin('foreman') && !s.flags.paidWorkers,
    text: '老李带着几个工人站在你家楼下，搓着手：\n\n「老大，这个月的工资……家里孩子要交学费了。」\n\n一共 ¥12,000。甲方的钱还没到，可你知道，五天后这些钱就什么都不是了。',
    options: [
      { label: '把工资结清', desc: '¥12,000；末日后他们会记得', req: s => (s.money < 12000 ? '钱不够' : null), run: (s, G) => { G.money(-12000); s.flags.paidWorkers = true; G.points(15, '有情有义'); G.log('老李把钱揣进怀里，冲你鞠了一躬：「老大，以后有事你说话。」', 'good'); } },
      { label: '「等甲方结了款再说」', run: (s, G) => { s.flags.owedWorkers = true; G.log('工人们低着头走了。老李回头看了你一眼。', 'dim'); } },
    ] });

  add({ id: 'job_clerk', phase: 'prep', days: [1, 4], weight: 4, icon: '🏪', title: '临期食品',
    cond: (s, G) => G.hasOrigin('clerk'),
    text: '店长让你清点库存：「这批快过期的泡面和罐头，你要的话直接拿走吧，反正也要报损。」',
    options: [{ label: '全部带走', desc: '方便面 ×3、罐头 ×2', run: (s, G) => { G.receive('noodle', 3); G.receive('can', 2); G.log('「过期？」你心想，「末日里没有保质期。」', 'good'); } }] });

  add({ id: 'job_electrician', phase: 'prep', days: [2, 5], weight: 4, icon: '🔌', title: '对门的电路',
    cond: (s, G) => G.hasOrigin('electrician'),
    text: '对门周叔家跳闸了，敲门问你会不会修。',
    options: [{ label: '顺手帮他修好', desc: '耗时 1 小时；周叔信任 +20', run: (s, G) => { G.useSlots(1); s.npcs.zhou.trust += 20; G.log('周叔递给你一根烟：「小伙子手艺不错。以后有事，说一声。」', 'good'); } }] });

  // ======================= 第二批事件：准备期通用 =======================

  add({ id: 'scalper', phase: 'prep', days: [3, 5], weight: 2, icon: '🧥', title: '黄牛',
    text: '药店门口，一个穿军大衣的黄牛拉开衣襟：「净水片，最后几盒，一盒五百，要不要？」',
    options: [
      { label: '买 3 盒', desc: '¥1,500，净水片 ×3', req: (s, G) => (s.money < 1500 ? '钱不够' : G.free() < 3 ? '仓库满了' : null), run: (s, G) => { G.money(-1500); G.receive('tablet', 3); G.log('黄牛数钱的手速比你见过的任何柜员都快。'); } },
      { label: '「抢钱啊？」', run: (s, G) => G.log('黄牛翻了个白眼：「过两天你求我我都不卖。」') },
    ] });

  add({ id: 'grain_shop', phase: 'prep', days: [1, 3], weight: 2, icon: '🌾', title: '粮油店清仓',
    text: '巷口的粮油店老板在门口挂了块牌子：「店面到期，清仓甩卖，大米 ¥100 一袋。」',
    options: [
      { label: '买 4 袋', desc: '¥400，大米 ×4（占 8 格）', req: (s, G) => (s.money < 400 ? '钱不够' : G.free() < 8 ? '仓库放不下' : null), run: (s, G) => { G.money(-400); G.receive('rice', 4); G.log('老板帮你把米扛上了车：「小伙子，家里人多啊？」', 'good'); } },
      { label: '不买', run: (s, G) => G.log('你路过了。') },
    ] });

  add({ id: 'streamer', phase: 'prep', days: [3, 5], weight: 2, icon: '📱', title: '网红囤货直播',
    text: '一个百万粉网红在超市直播「末日囤货挑战」，身后跟着一群举着手机抢货的粉丝。\n\n你眼看着货架被一扫而空。',
    options: [{ label: '……', desc: '今天超市涨价 15%', run: (s, G) => { s.discount.market = (s.discount.market || 1) * 1.15; G.log('今天超市的东西又贵了。', 'bad'); } }] });

  add({ id: 'metro', phase: 'prep', days: [4, 5], weight: 2, icon: '🚇', title: '地铁停运',
    cond: s => !s.hasCar && !s.truck && !s.pickup,
    text: '「因设备故障，地铁 2 号线全线停运。」\n\n站台上挤满了人。你只能走路。',
    options: [{ label: '步行', desc: '体力 -15', run: (s, G) => { G.stam(-15); G.log('你走了四十分钟。路上救护车鸣笛声一直没断。'); } }] });

  add({ id: 'lost_dog', phase: 'prep', days: [1, 5], weight: 1, icon: '🐕', title: '走失的狗',
    cond: s => !s.flags.dog,
    text: '小区门口贴着寻狗启事，可那只金毛就蹲在你脚边，项圈上的电话打不通。',
    options: [
      { label: '先带回家养着', desc: '末日后它会帮你看家（夜间防御 +3）', run: (s, G) => { s.flags.dog = true; G.log('你给它取名「末末」。它好像知道些什么，总是盯着窗外。', 'good'); } },
      { label: '送去宠物医院', run: (s, G) => G.log('你把它交给了宠物医院。') },
    ] });

  add({ id: 'ex_call', phase: 'night', days: [1, 4], weight: 2, icon: '💔', title: '前任来电',
    text: '凌晨一点，你的前任打来电话，声音带着醉意：「你……最近还好吗？」',
    options: [
      { label: '「去囤点吃的，别问为什么。」', desc: '积分 +5', run: (s, G) => { G.points(5, '放下'); G.log('那边沉默了很久，然后挂断了。你不知道 TA 会不会听。'); } },
      { label: '挂断', run: (s, G) => G.log('你把手机调成了静音。') },
    ] });

  add({ id: 'bank_limit', phase: 'prep', days: [4, 5], weight: 2, icon: '🏧', title: 'ATM 限额',
    cond: s => s.money > 20000,
    text: '银行发来短信：「因系统升级，即日起单日取现及转账限额 ¥20,000。」\n\n门口排队取钱的人已经拐过了街角。',
    options: [{ label: '还好我早有准备', desc: '积分 +10', run: (s, G) => { G.points(10, '先人一步'); G.log('你的钱早就换成了物资。你看着长队，心里一片平静。'); } }] });

  add({ id: 'kid_drawing', phase: 'prep', days: [1, 5], weight: 1, icon: '🖍️', title: '楼下的小女孩',
    cond: s => s.shelter.id === 'apartment',
    text: '楼下的小女孩塞给你一张画：一个小人扛着好多箱子，旁边写着「搬家叔叔加油」。',
    options: [{ label: '收下', desc: '末日后士气 +5', run: (s, G) => { s.flags.drawing = true; G.log('你把画贴在了门背后。'); } }] });

  add({ id: 'water_notice', phase: 'night', days: [3, 5], weight: 2, icon: '🚰', title: '停水通知',
    text: '物业群：「接自来水公司通知，后天起供水可能不稳定，请业主提前储水。」',
    options: [{ label: '把浴缸放满', desc: '+6 份饮水（不占仓库）', run: (s, G) => { G.addWater(6); s.ds.water += 6; G.log('浴缸、水桶、锅碗瓢盆，你把能装水的都装满了。', 'good'); } }] });

  // ======================= 第二批事件：生存期 =======================

  add({ id: 'fridge_rot', phase: 'survival', days: [2, 30], weight: 2, repeat: true, icon: '🤢', title: '食物变质',
    cond: (s, G) => s.dark && G.foodTotal() > 10 && !s.perks.freeze,
    text: '停电让屋里闷得像蒸笼。一股酸臭味从角落传来——开封的食物馊了。',
    options: [{ label: '扔掉', run: (s, G) => { const n = Math.min(s.opened.food, G.rint(2, 5)); s.opened.food -= n; G.log(`扔掉了 ${n} 份变质的食物。没有电，什么都存不住。`, 'bad'); } }] });

  add({ id: 'leak', phase: 'survival', days: [5, 30], weight: 2, icon: '💦', title: '屋顶漏水',
    text: '昨夜的雨从天花板的裂缝渗了下来，滴在仓库的箱子上。',
    options: [
      { label: '抢救物资', desc: '消耗 1 行动', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => { s.ap--; G.addWater(3); G.log('你们把箱子挪开，还顺便接了一桶雨水。', 'good'); } },
      { label: '不管了', desc: '可能损失一些物资', run: (s, G) => G.loseSupplies(0.06, '泡水了') },
    ] });

  add({ id: 'migration', phase: 'survival', days: [6, 27], weight: 2, icon: '🌊', title: '尸群迁徙',
    text: '从楼顶望去，远处的高架桥上，一股望不到头的尸群正缓缓移动——朝着你们的方向。',
    options: [{ label: '加强戒备', desc: '今晚丧尸强度 +35%', run: (s, G) => { s.tonight = Math.round(s.tonight * 1.35); G.log('今晚会很难熬。', 'bad'); } }] });

  add({ id: 'garage', phase: 'survival', days: [4, 25], weight: 1, icon: '🚙', title: '地下车库',
    text: '你们在地下车库发现了一辆几乎全新的越野车，油箱是满的，钥匙就插在上面——车主不知去向。',
    options: [{ label: '开走它', desc: '搜刮战力 +6', run: (s, G) => { s.flags.fullTank = true; s.skills.driving += 1; G.log('有了这辆车，你们能去更远的地方了。', 'good'); } }] });

  add({ id: 'drone', phase: 'survival', days: [5, 25], weight: 1, icon: '🛸', title: '无人机传单',
    text: '一架军用无人机低空掠过，撒下一片传单：\n「坚持住。救援正在推进。不要靠近城北。」',
    options: [{ label: '捡起传单', desc: '士气 +8', run: (s, G) => { G.morale(8); s.flags.labKnown = true; G.log('传单背面印着一张简易地图。城北那个被红圈标出的地方，是一座生物研究所。', 'event'); } }] });

  add({ id: 'arson', phase: 'survival', days: [8, 28], weight: 2, icon: '🔥', title: '纵火',
    text: '半夜，楼下有人点燃了一辆汽车，火光把整条街照得通红。尸群被引了过来，堵在你们门口。',
    options: [
      { label: '用灭火器', desc: '消耗 1 个灭火器', req: s => (!has(s, 'fireext') ? '没有灭火器' : null), run: (s, G) => { G.take('fireext', 1); G.log('白雾喷涌而出，火很快灭了。', 'good'); } },
      { label: '用水灭火', desc: '消耗 5 份饮水', req: (s, G) => (G.waterTotal() < 5 ? '水不够' : null), run: (s, G) => { G.useWater(5); G.log('火灭了，尸群渐渐散去。'); } },
      { label: '躲着不出声', desc: '防御工事受损', run: (s, G) => { s.shelter.wear += 10; G.log('火烧了一整夜，烤坏了你们的门窗。', 'bad'); } },
    ] });

  add({ id: 'song', phase: 'survival', days: [7, 28], weight: 1, icon: '🎵', title: '诡异的歌声',
    text: '午夜，城市所有残存的广播喇叭同时响起一首童谣，循环播放了整整一个小时。\n\n没有人知道是谁放的。',
    options: [{ label: '捂住耳朵', desc: '士气 -6', run: (s, G) => { G.morale(-6); G.log('歌词只有一句：「零四二七，快快长大……」', 'event'); } }] });

  add({ id: 'zombie_dog', phase: 'survival', days: [4, 25], weight: 2, icon: '🐺', title: '丧尸犬',
    text: '一只浑身溃烂的大型犬撞破了院门，龇着发黑的牙朝你们扑来！',
    options: [{ label: '迎战', run: (s, G) => {
      if (G.teamPower() > 20 + s.sDay) { s.stats.kills++; G.log('你们合力把它砸倒在地。', 'good'); }
      else { G.hurt('player', G.rint(10, 20), 'zombie'); if (G.chance(0.3)) { s.pInfected = 1; G.log('🩸 你被咬伤了……', 'bad'); } else G.log('你被它扑倒在地，好不容易才把它砸死。', 'bad'); } } }] });

  add({ id: 'doctor_survivor', phase: 'survival', days: [5, 25], weight: 1, icon: '🧑‍⚕️', title: '受伤的医生',
    cond: s => s.team.length < 8,
    text: '一个穿着染血白大褂的中年男人倒在你们门口，腿上有一道很深的伤口——不是咬伤。\n\n「我是外科医生……求你，给我一点抗生素。」',
    options: [
      { label: '救他，收留他', desc: '消耗 1 盒抗生素，+1 名医生队员', req: s => (!has(s, 'antibiotic') ? '没有抗生素' : null), run: (s, G) => { G.take('antibiotic', 1); G.recruit({ name: '老许', icon: '🧑‍⚕️', hp: 70, combat: 1, skill: 'medic', desc: '外科医生' }); G.points(25, '仁心'); } },
      { label: '给他一个急救包，让他走', req: s => (!has(s, 'firstaid') ? '没有急救包' : null), run: (s, G) => { G.take('firstaid', 1); G.points(10, '善意'); G.log('他一瘸一拐地走了，回头冲你点了点头。'); } },
      { label: '关上门', run: (s, G) => { G.morale(-5); G.log('门外安静下来的时候，比他喊叫的时候更可怕。'); } },
    ] });

  add({ id: 'rooftop', phase: 'survival', days: [3, 25], weight: 1, icon: '🏢', title: '天台上的人',
    text: '对面写字楼的天台上，几个人用手电筒打着 SOS。他们已经在上面困了好几天。',
    options: [
      { label: '去救他们', desc: '消耗今天全部行动，结果看战力', req: s => (s.ap < 2 ? '需要 2 个行动点' : null), run: (s, G) => {
        s.ap = 0;
        if (G.scavPower() * (0.6 + Math.random() * 0.8) > 38) { G.recruit({ name: '阿琳', icon: '👩‍💼', hp: 80, combat: 1 }); G.recruit({ name: '老高', icon: '👨‍💼', hp: 85, combat: 2 }); G.points(40, '天台救援'); G.morale(10); }
        else { G.hurt('player', G.rint(15, 30), 'zombie'); G.log('楼梯间里全是丧尸，你们只救下了一个人。', 'bad'); G.recruit({ name: '阿琳', icon: '👩‍💼', hp: 60, combat: 1 }); } } },
      { label: '用镜子回信号，告诉他们坚持住', run: (s, G) => G.log('他们的手电闪了三下。你不知道他们能不能撑到救援。') },
    ] });

  add({ id: 'birthday', phase: 'survival', days: [5, 28], weight: 1, icon: '🎂', title: '生日',
    cond: s => s.team.length >= 2,
    text: (s, G) => `今天是${G.pickMember().name}的生日。TA 自己都忘了。`,
    options: [
      { label: '用巧克力做个「蛋糕」', desc: '消耗巧克力 ×1，士气 +15', req: s => (!has(s, 'candy') ? '没有巧克力' : null), run: (s, G) => { G.take('candy', 1); G.morale(15); G.log('一盒巧克力插着一根蜡烛。大家唱着跑调的生日歌，有人哭了。', 'good'); } },
      { label: '说声生日快乐', desc: '士气 +4', run: (s, G) => { G.morale(4); G.log('「生日快乐。」「……谢谢。」'); } },
    ] });

  add({ id: 'caravan', phase: 'survival', days: [8, 28], weight: 2, icon: '🐫', title: '幸存者商队',
    text: '一支全副武装的幸存者商队路过，他们愿意用物资交换「硬通货」。',
    options: [
      { label: '1 条烟酒 → 1 桶柴油', req: (s, G) => (!has(s, 'cigarette') ? '没有烟酒' : G.free() < 2 ? '仓库满了' : null), run: (s, G) => { G.take('cigarette', 1); G.add('diesel', 1); G.log('交易完成。'); } },
      { label: '1 条烟酒 → 8 份食物', req: s => (!has(s, 'cigarette') ? '没有烟酒' : null), run: (s, G) => { G.take('cigarette', 1); G.addFood(8); G.log('交易完成。', 'good'); } },
      { label: '2 个急救包 → 1 把消防斧', req: (s, G) => (!has(s, 'firstaid', 2) ? '急救包不够' : null), run: (s, G) => { G.take('firstaid', 2); G.add('axe', 1); G.log('交易完成。'); } },
      { label: '不交易', run: (s, G) => G.log('商队头领点点头，带着人走了。') },
    ] });

  add({ id: 'ex_colleague_z', phase: 'survival', days: [6, 25], weight: 1, icon: '🧟', title: '熟悉的身影',
    cond: s => !s.npcs.zhangwei.joined,
    text: '搜刮回来的路上，你看见一个穿着公司工牌的丧尸在马路中间游荡。\n\n工牌上的名字是：张伟。',
    options: [{ label: '……', desc: '士气 -5', run: (s, G) => { G.morale(-5); G.log('你从他身边绕了过去。他的手机还挂在脖子上，屏幕碎了。', 'dim'); } }] });

  add({ id: 'school', phase: 'survival', days: [9, 25], weight: 1, icon: '🏫', title: '小学里的灯光',
    cond: s => s.team.length < 7,
    text: '附近的小学教学楼里亮着微弱的烛光。你用望远镜看到——一位老师带着三个孩子，躲在三楼的教室里。',
    options: [
      { label: '去接他们', desc: '消耗 1 行动；+4 人，其中 3 个孩子不能战斗', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--; G.recruit({ name: '王老师', icon: '👩‍🏫', hp: 80, combat: 1, skill: 'cook' });
        ['小豆', '妞妞', '阿宝'].forEach(n => G.recruit({ name: n, icon: '🧒', hp: 55, combat: 0 }));
        G.points(50, '守护孩子'); G.morale(12); } },
      { label: '给他们送一些物资', desc: '消耗 6 份食物', req: (s, G) => (G.foodTotal() < 6 ? '食物不够' : null), run: (s, G) => { G.useFood(6); G.points(15, '雪中送炭'); G.log('孩子们在窗口冲你们挥手。'); } },
      { label: '先记下位置，离开', run: (s, G) => G.log('那盏灯在你身后亮了很久。', 'dim') },
    ] });

  add({ id: 'fans_find', phase: 'survival', days: [6, 20], weight: 3, icon: '📺', title: '粉丝',
    cond: s => s.flags.warnedFans && s.team.length < 8,
    text: '一个年轻人敲开了门：「你是那个生存博主吧？我看了你那期视频，提前囤了货……我想跟着你。」',
    options: [{ label: '欢迎', desc: '+1 队员，+6 食物', run: (s, G) => { G.recruit({ name: '小粉丝', icon: '🧑‍🎤', hp: 85, combat: 2, desc: '你的粉丝' }); G.addFood(6); } }] });

  add({ id: 'nightwatch', phase: 'survival', days: [3, 30], weight: 2, repeat: true, icon: '🌙', title: '守夜闲聊',
    cond: s => s.team.length >= 1,
    text: (s, G) => { const m = G.pickMember(); return `轮到你和${m.name}守夜。月光下，${m.name}忽然开口：\n\n「${G.pick(['你说，等这一切结束了，你想干嘛？', '我总梦见以前上班挤地铁的日子。那时候觉得是地狱，现在想想……', '谢谢你。那天要不是你，我早就死了。', '你是怎么知道末日要来的？……算了，我不问了。'])}」`; },
    options: [
      { label: '陪 TA 聊到天亮', desc: '士气 +6，体力 -10', run: (s, G) => { G.morale(6); G.stam(-10); G.log('你们聊了很多。关于过去，关于以后。'); } },
      { label: '「早点睡吧。」', run: (s, G) => G.log('夜很长。') },
    ] });

  add({ id: 'police_car', phase: 'survival', days: [6, 26], weight: 2, icon: '🚓', title: '翻倒的警车',
    text: '路口有一辆翻倒的警车，车门半开，驾驶座上的人已经不动了。后备箱的锁坏了。',
    options: [
      { label: '去后备箱看看', desc: '消耗 1 行动，可能有枪和子弹', req: s => (s.ap < 1 ? '没有行动点' : null), run: (s, G) => {
        s.ap--;
        if (G.chance(0.55)) { G.add(has(s, 'pistol') ? 'ammo' : 'pistol', 1); G.add('ammo', 1); G.points(15, '缴获警械'); G.log('你在后备箱里找到了一个枪械箱。', 'good'); }
        else { G.add('bolts', 1); G.addFood(2); G.hurt('player', G.rint(6, 14), 'zombie'); G.log('驾驶座上的「人」突然动了！你挨了一下，只抢出几样东西。', 'bad'); } } },
      { label: '绕开它', run: (s, G) => G.log('你们没有冒险。') },
    ] });

  add({ id: 'workers_come', phase: 'survival', days: [3, 12], weight: 5, icon: '👷', title: '工地的兄弟',
    cond: (s, G) => G.hasOrigin('foreman') && (s.flags.paidWorkers || s.flags.owedWorkers) && s.team.length < 11,
    text: s => (s.flags.paidWorkers ? '门外传来熟悉的大嗓门：「老大！是我，老李！」\n\n老李和小刘扛着钢管、拎着工具箱站在门口，浑身是灰。\n\n「工地守不住了。老大，我们跟你干！」'
      : '门外站着老李和小刘，两个人都饿得脱了相。\n\n「老大……工资我们不要了。给口吃的就行。」'),
    options: [
      { label: '「进来！」', desc: '+2 名工人（手巧、能打）', run: (s, G) => { G.recruit({ key: 'laoli', name: '老李', icon: '👷', hp: 100, combat: 3, skill: 'handy', desc: '跟了你十年的老工人' }); G.recruit({ key: 'xiaoliu', name: '小刘', icon: '👷‍♂️', hp: 95, combat: 3, desc: '工地的钢筋工' }); if (s.flags.owedWorkers) { G.points(20, '还了人情'); } G.add('board', 2); G.log('他们还带来了两套木板。', 'good'); } },
      { label: '给点吃的，让他们走', desc: '消耗 4 份食物', run: (s, G) => { G.useFood(4); G.log('老李接过吃的，什么也没说。'); } },
    ] });

  add({ id: 'bolt_salvage', phase: 'survival', days: [3, 28], weight: 1, icon: '🏹', title: '回收弩箭',
    cond: (s, G) => has(s, 'crossbow'),
    text: '天亮后，墙外的尸体上插着不少弩箭。拔出来洗一洗，还能用。',
    options: [{ label: '去回收', desc: '弩箭 +1 捆，有一点风险', run: (s, G) => { G.add('bolts', 1); if (G.chance(0.2)) { G.hurt('player', G.rint(5, 12), 'zombie'); G.log('一具「尸体」突然抓住了你的脚踝。', 'bad'); } else G.log('收获一捆弩箭。', 'good'); } }] });

  root.GameEvents = E;
})(typeof window !== 'undefined' ? window : globalThis);
