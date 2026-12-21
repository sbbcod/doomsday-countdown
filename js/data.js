/* 末世倒计时：系统觉醒 —— 游戏数据配置
 * 想加内容：在这里添加物资 / 商店 / 商城商品 / 任务 / 搜刮地点即可。
 * 随机事件在 events.js。
 */
(function (root) {
  'use strict';

  const CONFIG = {
    startMoney: 8000,
    slotsPerDay: 12,          // 每天 12 个时间点（08:00-20:00）
    startHour: 8,
    prepDays: 5,
    surviveDays: 100,         // 四幕：1-25 崩塌 / 26-50 秩序 / 51-75 寒冬 / 76-100 进化
    evacDay: 30,              // 军方第一批撤离
    dayPrice: [1, 1, 1.15, 1.35, 1.7],   // 越接近末日物价越高
    carry: { foot: 6, car: 16, pickup: 30, truck: 45 },
    eventChance: 0.3,          // 准备期每次行动后触发随机事件的概率
    nightEventChance: 0.75,
    survivalEventChance: 0.6,
    survivalAP: 2,
    fortCap: 45,
    saveKey: 'doomsday_save_v1',
  };

  // ---------- 物资（29 种） ----------
  // cat: food 食物 / water 饮水 / med 药品 / weapon 武器 / tool 工具 / build 建材 / energy 能源 / misc 杂物
  const ITEMS = {
    noodle:   { gi: 'noodles', name: '方便面', unit: '箱', icon: '🍜', cat: 'food', price: 60, space: 1, food: 3, desc: '一箱够 3 人·天。便宜，就是吃久了想哭。' },
    rice:     { gi: 'bowl-of-rice', name: '大米', unit: '袋', icon: '🍚', cat: 'food', price: 150, space: 2, food: 12, desc: '50 斤装，12 份口粮。最便宜的口粮，就是占地方。' },
    can:      { gi: 'canned-fish', name: '午餐肉罐头', unit: '箱', icon: '🥫', cat: 'food', price: 180, space: 1, food: 5, morale: 1, desc: '5 份口粮，保质期三年，开箱士气 +1。' },
    biscuit:  { gi: 'cookie', name: '压缩饼干', unit: '箱', icon: '🍪', cat: 'food', price: 300, space: 1, food: 8, desc: '军用级，1 格 8 份口粮，最省空间。' },
    hotpot:   { gi: 'hot-meal', name: '自热火锅', unit: '箱', icon: '🍲', cat: 'food', price: 240, space: 1, food: 4, morale: 3, desc: '末日里的一口热乎。4 份口粮，开箱士气 +3。' },
    meat:     { gi: 'ham-shank', name: '腊肉香肠', unit: '串', icon: '🥓', cat: 'food', price: 200, space: 1, food: 5, morale: 2, desc: '5 份口粮，有肉吃心里就踏实，士气 +2。' },
    candy:    { gi: 'chocolate-bar', name: '巧克力', unit: '盒', icon: '🍫', cat: 'misc', price: 80, space: 1, moraleUse: 8, desc: '士气低落时自动食用，士气 +8。' },
    water:    { gi: 'water-bottle', name: '矿泉水', unit: '箱', icon: '💧', cat: 'water', price: 36, space: 1, water: 2, desc: '24 瓶，2 份饮水（1 份 = 1 人·天）。' },
    bucket:   { gi: 'water-gallon', name: '桶装水', unit: '桶', icon: '🚰', cat: 'water', price: 30, space: 1, water: 3, desc: '18.9 升大桶，3 份饮水。' },
    tablet:   { gi: 'vial', name: '净水片', unit: '盒', icon: '🧪', cat: 'water', price: 120, space: 1, water: 6, desc: '配合雨水/河水使用，1 格 6 份饮水。' },
    purifier: { gi: 'water-recycling', name: '户外净水器', unit: '台', icon: '⚗️', cat: 'water', price: 2500, space: 2, desc: '生存期每天自动产出 2 份饮水（最多算 2 台）。' },
    firstaid: { gi: 'first-aid-kit', name: '急救包', unit: '个', icon: '🩹', cat: 'med', price: 200, space: 1, heal: 35, desc: '治疗时使用，恢复 35 健康。' },
    antibiotic:{ gi: 'syringe', name: '抗生素', unit: '盒', icon: '💉', cat: 'med', price: 150, space: 1, desc: '治愈伤口感染。处方药，药店每次限购 2 盒。' },
    coldmed:  { gi: 'medicine-pills', name: '常用药', unit: '盒', icon: '💊', cat: 'med', price: 60, space: 1, heal: 12, desc: '感冒退烧药，治疗生病，恢复 12 健康。' },
    bat:      { gi: 'baseball-bat', name: '棒球棍', unit: '根', icon: '🏏', cat: 'weapon', price: 120, space: 1, weapon: 3, desc: '近战，战斗力 +3。' },
    axe:      { gi: 'fire-axe', name: '消防斧', unit: '把', icon: '🪓', cat: 'weapon', price: 350, space: 1, weapon: 5, desc: '近战，战斗力 +5。' },
    crossbow: { gi: 'crossbow', name: '复合弩', unit: '把', icon: '🏹', cat: 'weapon', price: 2800, space: 1, weapon: 10, ranged: 'bolts', desc: '远程，战斗力 +10，消耗弩箭（打完能捡回一半）。没箭时只能当棍子用。' },
    flashlight:{ gi: 'flashlight', name: '强光手电', unit: '支', icon: '🔦', cat: 'tool', price: 150, space: 1, desc: '外出搜刮时战力 +6。' },
    radio:    { gi: 'pocket-radio', name: '短波电台', unit: '台', icon: '📻', cat: 'tool', price: 1800, space: 1, desc: '生存期可「电台联络」，收听军方广播。' },
    board:    { gi: 'planks', name: '木板钉子', unit: '套', icon: '🪵', cat: 'build', price: 200, space: 2, mat: 6, desc: '加固门窗用，每套防御 +6。' },
    steel:    { gi: 'metal-plate', name: '钢板', unit: '块', icon: '🔩', cat: 'build', price: 700, space: 3, mat: 10, desc: '重型加固材料，每块防御 +10。' },
    wire:     { gi: 'barbed-wire', name: '铁丝网', unit: '卷', icon: '➰', cat: 'build', price: 400, space: 2, def: 4, desc: '布置在外围，每卷防御 +4（最多算 5 卷）。' },
    generator:{ gi: 'power-generator', name: '柴油发电机', unit: '台', icon: '⚙️', cat: 'energy', price: 5000, space: 3, desc: '有了它，柴油才能发电。' },
    diesel:   { gi: 'jerrycan', name: '柴油', unit: '桶', icon: '⛽', cat: 'energy', price: 450, space: 2, power: 4, desc: '需要发电机，1 桶供电 4 天。' },
    solar:    { gi: 'solar-power', name: '太阳能板', unit: '块', icon: '☀️', cat: 'energy', price: 8000, space: 2, desc: '每天稳定供电 1 天份（最多算 2 块），一劳永逸。' },
    battery:  { gi: 'car-battery', name: '蓄电池', unit: '块', icon: '🔋', cat: 'energy', price: 250, space: 1, power: 1, desc: '不需要发电机，供电 1 天。' },
    seeds:    { gi: 'sprout', name: '蔬菜种子', unit: '包', icon: '🌱', cat: 'misc', price: 100, space: 1, desc: '有院子才能种。建立基地的必需品。' },
    tissue:   { gi: 'paper-bag-folded', name: '日用品', unit: '包', icon: '🧻', cat: 'misc', price: 120, space: 1, moraleUse: 6, desc: '纸巾牙膏卫生巾……士气低落时自动使用，士气 +6。' },
    cigarette:{ gi: 'cigarette', name: '烟酒', unit: '条', icon: '🚬', cat: 'misc', price: 400, space: 1, moraleUse: 10, desc: '末日硬通货，可交易，也能提振士气 +10。' },
    // ---- 第二批物资 ----
    instant_rice: { gi: 'rice-cooker', name: '自热米饭', unit: '箱', icon: '🍛', cat: 'food', price: 220, space: 1, food: 6, desc: '6 份口粮，不用火就能吃上米饭。' },
    honey:     { gi: 'honey-jar', name: '蜂蜜', unit: '罐', icon: '🍯', cat: 'food', price: 110, space: 1, food: 4, morale: 1, desc: '永不变质的食物，4 份口粮，开罐士气 +1。' },
    coffee:    { gi: 'coffee-mug', name: '速溶咖啡', unit: '盒', icon: '☕', cat: 'misc', price: 70, space: 1, moraleUse: 5, desc: '士气低落时自动冲一杯，士气 +5。' },
    veg:       { gi: 'egg-clutch', name: '新鲜蔬果肉蛋', unit: '份', icon: '🥬', cat: 'food', price: 80, space: 1, fresh: 6, food: 6, desc: '一份够 6 人·天。吃了加健康和士气；放冰箱不占仓库，但几天就坏（准备期第 4、5 天买最划算）。' },
    serum:     { gi: 'vial', name: '免疫血清', unit: '支', icon: '🧪', cat: 'med', price: 800, space: 1, desc: '最好的药：治好感染并恢复 40 健康。要冷藏，断电 3 天就失效。' },
    vitamin:   { gi: 'pill', name: '复合维生素', unit: '瓶', icon: '💊', cat: 'med', price: 90, space: 1, desc: '持有时全队每天健康 +2（每 6 天吃完一瓶）。' },
    painkiller:{ gi: 'pill-drop', name: '止痛药', unit: '盒', icon: '💊', cat: 'med', price: 100, space: 1, heal: 20, desc: '治疗时使用，恢复 20 健康。' },
    gasmask:   { gi: 'gas-mask', name: '防毒面具', unit: '个', icon: '😷', cat: 'tool', price: 600, space: 1, desc: '搜刮医院、研究所危险 -20%；外出受伤时感染几率减半。' },
    armor:     { gi: 'kevlar-vest', name: '防刺背心', unit: '件', icon: '🦺', cat: 'tool', price: 1200, space: 1, desc: '穿在身上：你受到的伤害 -30%。' },
    walkie:    { gi: 'walkie-talkie', name: '对讲机', unit: '对', icon: '📟', cat: 'tool', price: 500, space: 1, desc: '外出时和家里保持联络：搜刮战力 +5，更容易发现幸存者。' },
    drone:     { gi: 'delivery-drone', name: '航拍无人机', unit: '台', icon: '🛸', cat: 'tool', price: 2600, space: 1, desc: '每天早上侦察今晚尸群规模；搜刮危险 -10%。' },
    spear:     { gi: 'spear-hook', name: '钢管长矛', unit: '根', icon: '🔱', cat: 'weapon', price: 150, space: 1, weapon: 4, reach: 14, desc: '近战，战斗力 +4。够得远：隔着栅栏也能捅到墙外的丧尸。' },
    nailtrap:  { gi: 'caltrops', name: '钉板陷阱', unit: '块', icon: '📌', cat: 'build', price: 250, space: 1, def: 3, desc: '夜战时铺在路上扎伤丧尸，每块防御 +3（最多算 5 块）。' },
    fireext:   { gi: 'fire-extinguisher', name: '灭火器', unit: '个', icon: '🧯', cat: 'tool', price: 260, space: 1, desc: '能扑灭火灾；夜战中喷出白雾，让丧尸短暂失明。' },
    sleepbag:  { gi: 'sleeping-bag', name: '睡袋', unit: '个', icon: '🛌', cat: 'misc', price: 260, space: 1, desc: '寒潮时每个睡袋护住 2 个人不被冻伤。' },
    stove:     { gi: 'gas-stove', name: '卡式炉+气罐', unit: '套', icon: '🔥', cat: 'energy', price: 320, space: 1, desc: '能吃上热饭：每天士气 +2（每 6 天用完 1 套）。' },
    lantern:   { gi: 'lantern', name: '露营灯', unit: '盏', icon: '🏮', cat: 'energy', price: 180, space: 1, desc: '停电时也有光，夜里不再漆黑（每盏够用 5 天）。' },
    chicken:   { gi: 'chicken', name: '下蛋母鸡', unit: '只', icon: '🐔', cat: 'misc', price: 150, space: 1, desc: '有院子才能养：每 2 只每天下 1 份蛋（最多算 6 只）。' },
    raincollector: { gi: 'water-tank', name: '雨水收集桶', unit: '个', icon: '🛢️', cat: 'water', price: 800, space: 2, desc: '每天收集 1 份雨水（最多算 2 个），下雨时多接 6 份。' },
    // ---- 弹药、枪、近战、防御装备 ----
    bolts:     { gi: 'arrow-cluster', name: '弩箭', unit: '捆', icon: '🏹', cat: 'weapon', price: 120, space: 1, ammo: 12, desc: '12 支一捆。弩和连弩机要用，打完能捡回一半。' },
    ammo:      { gi: 'bullets', name: '子弹', unit: '盒', icon: '🔫', cat: 'weapon', price: 2000, space: 1, ammo: 20, desc: '20 发一盒，手枪和霰弹枪通用。末日前正规渠道买不到。' },
    pistol:    { gi: 'pistol-gun', name: '手枪', unit: '把', icon: '🔫', cat: 'weapon', price: 30000, space: 1, weapon: 12, ranged: 'ammo', desc: '远程，战斗力 +12，消耗子弹。没子弹时只能拿枪托砸。' },
    shotgun:   { gi: 'shotgun', name: '霰弹枪', unit: '把', icon: '🔫', cat: 'weapon', price: 50000, space: 1, weapon: 16, ranged: 'ammo', spread: true, desc: '远程，战斗力 +16，一枪打中一片，消耗子弹。' },
    machete:   { gi: 'machete', name: '开山刀', unit: '把', icon: '🔪', cat: 'weapon', price: 280, space: 1, weapon: 6, desc: '近战，战斗力 +6。' },
    barricade: { gi: 'spiked-fence', name: '拒马', unit: '个', icon: '🚧', cat: 'build', price: 450, space: 3, desc: '夜战中堵住一条路，丧尸得先把它砍烂才能过来（最多摆 3 个，烂了就没了）。' },
    firetrap:  { gi: 'fire-bowl', name: '燃烧陷阱', unit: '个', icon: '🔥', cat: 'build', price: 380, space: 1, desc: '汽油桶加引线：尸群经过时自动引燃（一次性，每晚最多用 3 个）。' },
    // ---- 天灾物资 / 硬通货 ----
    raincoat:  { gi: 'umbrella', name: '雨衣雨靴', unit: '套', icon: '🧥', cat: 'tool', price: 90, space: 1, desc: '酸雨天外出不被灼伤；一套护住一个人。' },
    firewood:  { gi: 'wood-pile', name: '木炭', unit: '箱', icon: '🪵', cat: 'energy', price: 160, space: 1, desc: '极寒天烧来取暖，一箱够全屋暖 2 夜，不用电。' },
    parts:    { gi: 'toolbox', name: '零件', unit: '盒', icon: '⚙️', cat: 'tool', price: 300, space: 1, desc: '齿轮、轴承、电线、螺丝……修理发电机、太阳能板和武器全靠它。' },
    scrap:    { gi: 'trash-can', name: '废料', unit: '堆', icon: '♻️', cat: 'build', price: 60, space: 1, desc: '废铁、碎木、电线头……攒多了能加工成木板、钢板、零件（点开它就能加工）。放在建材堆放区，不占仓库。' },
    cement:   { gi: 'brick-wall', name: '水泥', unit: '袋', icon: '🪨', cat: 'build', price: 400, space: 2, desc: '高级建材：避难所升到 Level 4 以上要用。水泥窑能烧，方舟商会、安全区也换得到。' },
    pickle:   { gi: 'bowl-of-rice', name: '咸菜', unit: '坛', icon: '🥬', cat: 'food', price: 40, space: 1, food: 4, desc: '腌菜缸里出来的，4 份口粮，放多久都不坏。' },
    gold:      { gi: 'gold-bar', name: '金条', unit: '根', icon: '🪙', cat: 'misc', price: 30000, space: 1, desc: '50 克一根。末日后吃不了也喝不了，但商队、黑市和晶核贩子都认它。' },
  };

  const CAT_NAMES = { food: '食物', water: '饮水', med: '药品', weapon: '武器', tool: '工具', build: '建材', energy: '能源', misc: '杂物' };
  const CAT_ORDER = ['food', 'water', 'med', 'weapon', 'tool', 'build', 'energy', 'misc'];

  // ---------- 商店 ----------
  const STORES = {
    market:   { name: '惠民超市', icon: '🛒', slots: 2, stamina: 10, desc: '食物、饮水、日用品',
      items: ['noodle', 'rice', 'instant_rice', 'can', 'hotpot', 'meat', 'honey', 'veg', 'candy', 'coffee', 'water', 'bucket', 'tissue', 'cigarette', 'raincoat', 'stove', 'lantern', 'battery'] },
    pharmacy: { name: '仁心大药房', icon: '💊', slots: 1, stamina: 5, desc: '药品、净水片', limits: { antibiotic: 2, serum: 2 },
      items: ['firstaid', 'antibiotic', 'serum', 'painkiller', 'coldmed', 'vitamin', 'tablet'] },
    hardware: { name: '鑫达五金建材城', icon: '🔨', slots: 2, stamina: 15, desc: '建材、工具、武器',
      items: ['board', 'steel', 'wire', 'nailtrap', 'barricade', 'firetrap', 'bat', 'spear', 'machete', 'axe', 'fireext', 'raincollector', 'firewood', 'flashlight', 'battery', 'parts'] },
    outdoor:  { name: '野行户外用品店', icon: '🏕️', slots: 2, stamina: 10, desc: '发电机、净水器、复合弩',
      items: ['biscuit', 'tablet', 'purifier', 'crossbow', 'bolts', 'flashlight', 'gasmask', 'raincoat', 'sleepbag', 'firewood', 'stove', 'lantern', 'radio', 'generator', 'diesel', 'solar', 'seeds'] },
    wholesale:{ name: '城郊批发市场', icon: '🚚', slots: 3, stamina: 20, mult: 0.7, big: true, desc: '大宗采购打七折，需要货车或皮卡',
      items: ['noodle', 'rice', 'instant_rice', 'can', 'meat', 'biscuit', 'veg', 'water', 'bucket', 'tissue', 'cigarette', 'board', 'seeds'] },
    military: { name: '老兵军品店', icon: '🪖', slots: 2, stamina: 10, desc: '二楼没招牌的小店：防具、对讲机、冷兵器',
      items: ['gasmask', 'armor', 'walkie', 'machete', 'spear', 'crossbow', 'bolts', 'sleepbag', 'flashlight'] },
    farm:     { name: '城郊农资市场', icon: '🐔', slots: 2, stamina: 15, desc: '种子、母鸡、雨水桶、粮食',
      items: ['seeds', 'chicken', 'raincollector', 'firewood', 'honey', 'rice', 'meat', 'veg'] },
    digital:  { name: '华强数码城', icon: '📡', slots: 2, stamina: 5, desc: '无人机、对讲机、电台、太阳能',
      items: ['drone', 'walkie', 'radio', 'battery', 'lantern', 'solar'] },
    gold:     { name: '老凤祥金店', icon: '💍', slots: 1, stamina: 0, desc: '金条：店员看你的眼神像在看疯子',
      items: ['gold'] },
    online:   { name: '网购平台', icon: '📦', slots: 1, stamina: 0, mult: 1.05, online: true, desc: '两天后送货上门，钱够、仓库放得下就能买',
      items: ['noodle', 'instant_rice', 'can', 'biscuit', 'hotpot', 'water', 'bucket', 'candy', 'coffee', 'tissue', 'firstaid', 'coldmed', 'vitamin', 'raincoat', 'sleepbag', 'firewood', 'lantern', 'flashlight', 'battery', 'board', 'wire', 'seeds'] },
  };

  // ---------- 安全屋 ----------
  // zMult 夜袭丧尸强度倍率；scavMult 搜刮危险倍率；water/food 每天自产；morale 每天士气；fortMult 加固效果；scavStam 外出多耗体力
  // pay：rent 租一年 / buy 买下 / fix 租下再改造 / fix2 修缮加搬家（都是一次付清）
  const PAY = { rent: '租一年', buy: '买下', fix: '租下加改造', fix2: '修缮加搬家' };
  const SHELTERS = {
    apartment: { name: '老小区两居室', icon: '🏢', beds: 3, def: 10, cap: 40, desc: '6 楼，老式防盗窗锈迹斑斑。', perk: '离商圈近，什么都方便' },
    villa:     { name: '郊区独栋小院', icon: '🏡', beds: 6, def: 18, cap: 100, yard: true, pay: 'rent', cost: 180000, slots: 6, desc: '带院子和围墙，能种菜。月租一万五，租一年 18 万。', perk: '有院子：能种菜、养鸡' },
    bunker:    { name: '人防地下室', icon: '🛖', beds: 6, def: 32, cap: 220, pay: 'fix', cost: 600000, slots: 8, powerExtra: 2, noFarm: true, desc: '租下一处上下两层的人防工程，再请施工队连夜改造：一共 60 万。通风和照明每天多耗 2 份电，地下不见光，种不了菜。', perk: '防御最高、仓库最大；每天多耗 2 份电，不能种菜' },
    farmhouse: { name: '山村老屋', icon: '🛖', beds: 5, def: 14, cap: 90, yard: true, pay: 'fix2', cost: 50000, slots: 8, zMult: 0.8, scavMult: 1.15, water: 2, desc: '离城八十公里的老家祖屋，有院子和一口井。修缮加搬家 5 万。', perk: '偏远：丧尸少 20%；水井每天 +2 水；但离城远，搜刮更危险' },
    factory:   { name: '废弃工厂', icon: '🏭', beds: 6, def: 26, cap: 180, pay: 'rent', cost: 300000, slots: 6, zMult: 1.1, fortMult: 1.3, desc: '城郊倒闭的机械厂，两千多平米的厂房，围墙很高。租一年 30 万。', perk: '仓库很大；车间里加固效果 +30%；工业区丧尸多 10%' },
    boat:      { name: '江心渔船', icon: '🚢', beds: 3, def: 22, cap: 40, pay: 'buy', cost: 380000, slots: 5, zMult: 0.7, scavMult: 1.1, scavStam: 15, water: 3, food: 2, morale: -1, desc: '从渔民手里买一条二手钢壳渔船（38 万），锚在江心。丧尸不会游泳。', perk: '丧尸少 30%、还得涉水；每天打鱼 +2 食物、江水 +3 水；船舱拥挤士气 -1/天，划船上岸搜刮多耗体力' },
    tower:     { name: '高层顶楼', icon: '🏙️', beds: 4, def: 20, cap: 80, pay: 'rent', cost: 480000, slots: 6, zMult: 0.75, scavStam: 10, water: 1, solarBonus: 1, desc: '三十二层顶楼复式（市值八百万），房主急着出国，月租四万，租一年 48 万。', perk: '丧尸少 25%；天台阳光足：每块太阳能板多发 1 份电；接雨水 +1；爬楼外出多耗体力' },
  };

  // 一次性改造（搬家后作废）
  const UPGRADES = {
    door:    { name: '安装防盗门', icon: '🚪', cost: 6000, slots: 2, def: 12, desc: '甲级防盗门，防御 +12' },
    bars:    { name: '加装铁栅栏', icon: '🧱', cost: 5000, slots: 3, def: 10, desc: '窗户全部焊上钢筋，防御 +10' },
    camera:  { name: '监控 + 警报器', icon: '📹', cost: 3500, slots: 2, def: 5, desc: '防御 +5，能提前发现来抢劫的人' },
    shelves: { name: '储物架改造', icon: '🗄️', cost: 2000, slots: 2, cap: 15, desc: '仓库容量 +15 格' },
    tank:    { name: '储水罐蓄水', icon: '🛢️', cost: 3000, slots: 2, water: 24, desc: '装 1 吨储水罐并蓄满，+24 份饮水（不占仓库）' },
    sandbag: { name: '沙袋掩体', icon: '🧱', cost: 1500, slots: 2, def: 10, desc: '门口垒一圈沙袋，工事耐久 +10' },
    holes:   { name: '开射击孔', icon: '🎯', cost: 2500, slots: 2, gear: 6, desc: '远程武器（弩、枪）伤害 +25%' },
    searchlight: { name: '架设探照灯', icon: '🔦', cost: 3000, slots: 1, gear: 5, desc: '需要电：夜战不再漆黑，命中率提高' },
    efence:  { name: '通电铁丝网', icon: '⚡', cost: 8000, slots: 3, gear: 10, desc: '需要电：贴墙的丧尸持续触电（停电时无效）' },
    turret:  { name: '自制连弩机', icon: '🏹', cost: 6000, slots: 3, gear: 10, desc: '自动射击的连弩，消耗弩箭（打完能捡回一半）' },
    storeroom: { name: '扩建储藏室', icon: '🏗️', cost: 50000, slots: 4, cap: 40, desc: '请施工队打通隔间、砌货架：仓库 +40 格' },
    blastdoor: { name: '定制防爆门', icon: '🛡️', cost: 30000, slots: 3, def: 20, desc: '人防工程同款钢制防爆门：防御 +20' },
  };

  // ---------- 人物 ----------
  const NPCS = {
    mom:      { name: '妈妈', icon: '👩', rel: '家人', trust: 45, slots: 2, borrow: 30000, borrowBelieved: 100000,
      desc: '住在城西老小区，每天打电话问你吃没吃饭。', member: { hp: 80, combat: 1, skill: 'cook' }, bring: { rice: 1, meat: 1 } },
    dad:      { name: '爸爸', icon: '👨', rel: '家人', trust: 25, slots: 2,
      desc: '退休钳工，固执，只信新闻联播。', member: { hp: 90, combat: 2, skill: 'handy' }, bring: { board: 2 } },
    ajie:     { name: '阿杰', icon: '🧑‍🔧', rel: '发小', trust: 50, slots: 1, borrow: 30000,
      desc: '开汽修店的发小，讲义气，有一辆皮卡。', member: { hp: 100, combat: 3, skill: 'mechanic' }, bring: { diesel: 1 } },
    linxiao:  { name: '林晓', icon: '👩‍⚕️', rel: '大学同学', trust: 30, slots: 2,
      desc: '市二院急诊科医生，理性派。', member: { hp: 85, combat: 1, skill: 'medic' }, bring: { firstaid: 2, antibiotic: 2 } },
    zhou:     { name: '周叔', icon: '🎖️', rel: '对门邻居', trust: 35, slots: 1,
      desc: '退伍老兵，话不多，眼神很利。', member: { hp: 100, combat: 5, skill: 'soldier' }, bring: { axe: 1 } },
    uncle:    { name: '二舅', icon: '🧔', rel: '亲戚', trust: 5, slots: 2, borrow: 5000, mocker: true,
      desc: '王建国，家族群里的「人生导师」，最爱教育晚辈。', member: { hp: 90, combat: 2, skill: null } },
    zhangwei: { name: '张伟', icon: '🤓', rel: '同事', trust: 10, slots: 1, mocker: true,
      desc: '工位隔壁的同事，嘴碎，最爱看别人笑话。', member: { hp: 80, combat: 1, skill: 'tech' } },
  };

  const SKILLS = {
    cook: '厨艺：每天士气 +3',
    handy: '手巧：加固效果 +50%',
    mechanic: '机修：柴油多发 1 天电，搜刮战力 +5',
    medic: '医生：每天为伤员恢复健康，药效 +50%',
    soldier: '老兵：夜间防御 +8',
    tech: '技术：电台联络进度翻倍',
    farmer: '农活：菜地每天多产 2 份食物',
  };

  // 末日中可以救到的幸存者
  const SURVIVORS = [
    { name: '大壮', icon: '💪', hp: 110, combat: 4, skill: null, desc: '健身教练' },
    { name: '苏晴', icon: '👩‍🍳', hp: 80, combat: 1, skill: 'cook', desc: '私房菜厨师' },
    { name: '老马', icon: '👷', hp: 95, combat: 3, skill: 'handy', desc: '建筑工人' },
    { name: '小雅', icon: '👩‍🎓', hp: 80, combat: 1, skill: 'medic', desc: '医学院学生' },
    { name: '阿峰', icon: '🧑‍🚒', hp: 100, combat: 4, skill: null, desc: '消防员' },
    { name: '阿强', icon: '🧑‍🌾', hp: 95, combat: 2, skill: 'farmer', desc: '城郊菜农' },
    { name: 'Leo', icon: '🧑‍💻', hp: 80, combat: 1, skill: 'tech', desc: '无线电爱好者' },
    { name: '刘警官', icon: '👮', hp: 100, combat: 5, skill: 'soldier', desc: '派出所民警' },
    { name: '小米', icon: '🧒', hp: 60, combat: 0, skill: null, desc: '走散的小学生' },
  ];

  // ---------- 系统商城 ----------
  // cat：分类；prepOnly：只在准备期可买；survOnly：只在生存期可买；need：要先买过哪一件；limit：最多购买次数
  const SHOP_CATS = [['all', '全部'], ['supply', '补给'], ['ability', '能力'], ['space', '空间'], ['intel', '情报'], ['special', '特殊'], ['core', '晶核']];
  const SHOP = [
    // ---- 补给（消耗品，可以反复买） ----
    { id: 'gift',    cat: 'supply', name: '新手物资包', icon: '🎁', price: 20, limit: 3, desc: '罐头×2、矿泉水×2、急救包×1（需 5 格空间）' },
    { id: 'ration',  cat: 'supply', name: '系统口粮', icon: '🍱', price: 25, limit: 99, daily: 1, desc: '10 份食物直接放进储备（不占仓库）。每天限兑 1 次' },
    { id: 'aqua',    cat: 'supply', name: '系统净水', icon: '💧', price: 20, limit: 99, daily: 1, desc: '10 份饮水直接放进储备（不占仓库）。每天限兑 1 次' },
    { id: 'ammopack',cat: 'supply', name: '弹药补给', icon: '🎯', price: 45, limit: 99, desc: '子弹 20 发 + 弩箭 12 支（散装，不占仓库）' },
    { id: 'box',     cat: 'supply', name: '物资盲盒', icon: '📦', price: 35, limit: 20, desc: '随机开出一份物资：可能是一箱泡面，也可能是一把霰弹枪' },
    { id: 'repair',  cat: 'supply', name: '万能修复', icon: '🔧', price: 40, limit: 6, survOnly: true, desc: '安全屋所有破损瞬间修复如新' },
    { id: 'stealth', cat: 'supply', name: '屏息药剂', icon: '🧴', price: 45, limit: 4, survOnly: true, desc: '把据点的气味藏起来：今晚丧尸强度 -30%（每天限 1 瓶）' },
    // ---- 能力（永久） ----
    { id: 'talk',    cat: 'ability', name: '话术精通', icon: '🗣️', price: 50, limit: 1, desc: '说服亲友成功率 +25%' },
    { id: 'body',    cat: 'ability', name: '体质强化', icon: '💪', price: 60, limit: 2, desc: '体力上限 +25，健康上限 +20' },
    { id: 'combat',  cat: 'ability', name: '格斗本能', icon: '🥋', price: 90, limit: 1, desc: '自身战斗力 +6' },
    { id: 'scavenger', cat: 'ability', name: '拾荒者之眼', icon: '👁️', price: 90, limit: 1, desc: '搜刮收获 +30%：总能看见别人漏掉的角落' },
    { id: 'heal',    cat: 'ability', name: '治愈光环', icon: '💚', price: 110, limit: 1, desc: '生存期全队每天恢复 6 健康' },
    { id: 'leader',  cat: 'ability', name: '领袖光环', icon: '👑', price: 120, limit: 1, desc: '全队忠诚每天 +2：人心齐，泰山移' },
    { id: 'barrier', cat: 'ability', name: '结界护盾', icon: '🛡️', price: 220, limit: 1, desc: '安全屋防御 +25' },
    // ---- 随身空间 ----
    { id: 'space',   cat: 'space', name: '随身空间', icon: '🌀', price: 150, limit: 1, desc: '仓库 +50 格；空间里的物资不会被抢、不会被毁' },
    { id: 'space2',  cat: 'space', name: '空间扩容', icon: '🌀', price: 90, limit: 2, need: 'space', desc: '随身空间再 +40 格' },
    { id: 'freeze',  cat: 'space', name: '时间静止', icon: '⏸️', price: 60, limit: 1, need: 'space', desc: '空间里的时间停止了：食物永不变质，老鼠也进不去' },
    { id: 'spring',  cat: 'space', name: '空间灵泉', icon: '⛲', price: 140, limit: 1, need: 'space', desc: '空间里涌出一眼泉水：每天 +3 饮水，全队健康 +3' },
    // ---- 情报 ----
    { id: 'radar',   cat: 'intel', name: '末日雷达', icon: '📡', price: 100, limit: 1, desc: '雷达升到二级：看得见尸群和今晚的丧尸强度、幸存者的生命信号；搜刮危险 -25%' },
    { id: 'radar3',  cat: 'intel', name: '雷达·全知模式', icon: '🛰️', price: 150, limit: 1, need: 'radar', desc: '雷达升到三级：扫得到隐藏物资点、天灾前锋，以及据点里的可疑信号' },
    { id: 'appraise',cat: 'intel', name: '人物鉴定卡', icon: '🔍', price: 30, limit: 8, desc: '看穿一名队员的真实性格和忠诚度' },
    { id: 'forecast',cat: 'intel', name: '天灾预报', icon: '🌪️', price: 50, limit: 1, desc: '提前知道末日里每一场天灾（酸雨、极寒、酷暑）的时间' },
    { id: 'mind',    cat: 'intel', name: '读心术', icon: '🧠', price: 160, limit: 1, desc: '所有人的性格和忠诚一目了然，包括以后加入的人' },
    // ---- 特殊 ----
    { id: 'credit',  cat: 'special', name: '系统信用额度', icon: '💳', price: 45, limit: 2, prepOnly: true, desc: '凭空到账 ¥40,000。钱？末日后就是废纸。' },
    { id: 'timecard',cat: 'special', name: '时间暂停卡', icon: '⏳', price: 40, limit: 4, prepOnly: true, desc: '今天额外获得 3 小时（每天限用 1 张）' },
    { id: 'lottery', cat: 'special', name: '彩票号码预知', icon: '🎰', price: 70, limit: 1, prepOnly: true, desc: '今晚开奖，明早到账 ¥100,000' },
    { id: 'signin',  cat: 'special', name: '物资签到卡', icon: '📅', price: 120, limit: 1, desc: '生存期每天自动送 2 份食物 + 2 份饮水' },
    { id: 'toolkit', cat: 'special', name: '维修工具箱', icon: '🧰', price: 120, limit: 1, desc: '设备和武器磨损慢 25%；每次修理多修 20%' },
    { id: 'puppet',  cat: 'special', name: '替身木偶', icon: '🪆', price: 200, limit: 1, desc: '宿主受到致命伤时，木偶代你碎掉一次（恢复 40 健康）' },
    { id: 'truth',   cat: 'special', name: '权限碎片', icon: '🧩', price: 300, limit: 1, desc: '？？？（系统：宿主确定要知道吗？）' },
  ];

  // ---------- 准备期每日系统任务 ----------
  // target(day) 生成目标值；check(s, ds, t) 判断完成；cond(s) 是否可出现
  const TASKS = [
    { id: 'food', reward: d => 20 + d * 5, target: d => [15, 25, 35, 40, 40][d - 1],
      text: t => `今日囤积 ${t} 份食物`, check: (s, ds, t) => ds.food >= t },
    { id: 'water', reward: d => 18 + d * 4, target: d => [10, 15, 20, 25, 25][d - 1],
      text: t => `今日囤积 ${t} 份饮水`, check: (s, ds, t) => ds.water >= t },
    { id: 'raise', reward: d => 30 + d * 3, target: d => [20000, 30000, 50000, 50000, 30000][d - 1],
      text: t => `在今天之内筹到 ${t / 10000} 万元`, check: (s, ds, t) => ds.raised >= t },
    { id: 'persuade', reward: () => 50, target: () => 1, cond: s => Object.keys(s.npcs).some(k => !s.npcs[k].believed && !NPCS[k].mocker),
      text: () => '说服一名亲友相信末日', check: (s, ds) => ds.persuaded >= 1 },
    { id: 'contact', reward: () => 20, target: () => 2,
      text: t => `今天联系 ${t} 位亲友`, check: (s, ds, t) => ds.contacts >= t },
    { id: 'fort', reward: () => 35, target: d => (d < 3 ? 10 : 15),
      text: t => `今日提升安全屋防御 ${t} 点`, check: (s, ds, t) => ds.def >= t },
    { id: 'train', reward: () => 20, target: () => 1,
      text: () => '完成一次锻炼或技能学习', check: (s, ds) => ds.trained >= 1 },
    { id: 'meds', reward: () => 25, target: () => 3,
      text: t => `购入至少 ${t} 件药品`, check: (s, ds, t) => ds.meds >= t },
    { id: 'weapon', reward: () => 20, target: () => 1,
      text: () => '获得一件武器', check: (s, ds) => ds.weapons >= 1 },
    { id: 'storage', reward: () => 30, target: () => 60, cond: s => s._usage < 0.6,
      text: t => `仓库使用率达到 ${t}%`, check: s => s._usage >= 0.6 },
    { id: 'power', reward: () => 40, target: () => 1, cond: s => !s.inv.generator && !s.inv.solar,
      text: () => '获得稳定电力来源（发电机或太阳能板）', check: s => (s.inv.generator || 0) + (s.inv.solar || 0) > 0 },
    { id: 'bulk', reward: () => 30, target: () => 1,
      text: () => '去批发市场完成一次大宗采购', check: (s, ds) => ds.wholesale >= 1 },
    { id: 'move', reward: () => 60, target: () => 1, cond: s => s.shelter.id === 'apartment' && s.day <= 4,
      text: () => '搬入更安全的据点', check: s => s.shelter.id !== 'apartment' },
    { id: 'spend', reward: () => 25, target: d => (d < 3 ? 15000 : 25000),
      text: t => `今天花掉 ${t / 10000} 万元（反正以后也用不上）`, check: (s, ds, t) => ds.spent >= t },
    { id: 'quit', reward: () => 15, target: () => 1, cond: s => s.job === 'employed',
      text: () => '向老板递交辞呈', check: s => s.job !== 'employed' },
    { id: 'online', reward: () => 15, target: () => 1, cond: s => s.day <= 3,
      text: () => '下一笔网购订单', check: (s, ds) => ds.online >= 1 },
  ];
  const FIXED_TASKS = { 1: ['food', 'raise', 'contact'] };

  // ---------- 生存期系统任务（3 天内完成） ----------
  const STASKS = [
    { id: 'nights', reward: 40, text: '连续守住 3 个夜晚', start: s => 0, check: (s, b) => s.streak >= 3 },
    { id: 'rescue', reward: 50, text: '救下一名幸存者', start: s => s.stats.rescued, check: (s, b) => s.stats.rescued > b },
    { id: 'scav', reward: 30, text: '完成 2 次外出搜刮', start: s => s.stats.scavs, check: (s, b) => s.stats.scavs >= b + 2 },
    { id: 'def', reward: 35, text: '把防御值提升 15 点', start: (s, G) => G.defense(), textf: b => `把防御值提升到 ${b + 15}`, check: (s, b, G) => G.defense() >= b + 15 },
    { id: 'healthy', reward: 30, text: '让全队健康都保持在 60 以上', start: () => 0, check: s => s.hp >= 60 && s.team.every(m => m.hp >= 60) },
    { id: 'stock', reward: 30, text: '食物储备达到 40 份', start: () => 0, check: (s, b, G) => G.foodTotal() >= 40 },    // 第二幕以后
    { id: 'build', reward: 40, text: '完成一项据点建设', need: s => s.sDay >= 6, start: s => s.stats.builds || 0, check: (s, b) => (s.stats.builds || 0) > b },
    { id: 'craft', reward: 30, text: '在工坊制作 3 件东西', need: s => !!(s.builds && s.builds.workshop), start: s => s.stats.crafts || 0, check: (s, b) => (s.stats.crafts || 0) >= b + 3 },
    { id: 'trade', reward: 30, text: '在黑市集市完成 2 笔交易', need: s => !!s.flags.marketKnown, start: s => s.stats.trades || 0, check: (s, b) => (s.stats.trades || 0) >= b + 2 },
    { id: 'kills', reward: 40, text: '击杀 60 只丧尸', need: s => s.sDay >= 10, start: s => s.stats.kills, textf: () => '击杀 60 只丧尸', check: (s, b) => s.stats.kills >= b + 60 },
    { id: 'cores', reward: 45, text: '获得 3 颗晶核', need: s => s.sDay >= 12, start: s => s.stats.cores || 0, check: (s, b) => (s.stats.cores || 0) >= b + 3 },
    { id: 'morale', reward: 30, text: '让士气保持在 70 以上', start: () => 0, check: s => s.morale >= 70 },
    { id: 'research', reward: 50, text: '疫苗研究进度 +15%', need: s => !!s.flags.cureLab && !s.flags.cure, start: s => s.cure || 0, check: (s, b) => (s.cure || 0) >= b + 15 },
  ];

  // ---------- 外出搜刮地点 ----------
  const SCAV = {
    shop:      { name: '小区便利店', icon: '🏪', danger: 12, ap: 1, unlock: 1, food: [2, 5], water: [2, 4], decay: 0.04,
      loot: [['candy', 0, 1], ['battery', 0, 1], ['tissue', 0, 1]], desc: '近，危险低，东西不多' },
    super:     { name: '大型超市', icon: '🛒', danger: 26, ap: 1, unlock: 2, food: [5, 12], water: [3, 8], decay: 0.05,
      loot: [['can', 0, 2], ['hotpot', 0, 1], ['instant_rice', 0, 1], ['coffee', 0, 1], ['tissue', 0, 1], ['cigarette', 0, 1]], desc: '物资多，丧尸也多' },
    clinic:    { name: '社区医院', icon: '🏥', danger: 30, ap: 1, unlock: 3, food: [0, 2], water: [0, 3], decay: 0.03,
      loot: [['firstaid', 1, 2], ['antibiotic', 0, 2], ['coldmed', 1, 2], ['vitamin', 0, 1], ['painkiller', 0, 1], ['gasmask', 0, 1]], desc: '药品，以及……一些说不清的东西' },
    hardware:  { name: '五金建材城', icon: '🔨', danger: 26, ap: 1, unlock: 2, food: [0, 1], water: [0, 1], decay: 0.02,
      loot: [['parts', 0, 1], ['board', 1, 3], ['steel', 0, 1], ['wire', 0, 1], ['nailtrap', 0, 2], ['spear', 0, 1], ['machete', 0, 1], ['firetrap', 0, 1], ['bat', 0, 1]], desc: '加固材料' },
    gas:       { name: '加油站', icon: '⛽', danger: 28, ap: 1, unlock: 3, food: [0, 2], water: [0, 2], decay: 0.03,
      loot: [['parts', 0, 1], ['diesel', 1, 2], ['battery', 0, 2], ['candy', 0, 1]], desc: '柴油和蓄电池' },
    police:    { name: '派出所', icon: '🚓', danger: 46, ap: 2, unlock: 8, food: [0, 3], water: [0, 3], decay: 0.01,
      loot: [['parts', 0, 1], ['pistol', 0, 1], ['ammo', 1, 2], ['axe', 0, 1], ['crossbow', 0, 1], ['armor', 0, 1], ['walkie', 0, 1], ['flashlight', 0, 1], ['firstaid', 0, 2]], desc: '远，要花一整天。枪械室也许还没被搬空' },
    warehouse: { name: '物流仓库', icon: '🏭', danger: 52, ap: 2, unlock: 10, food: [12, 26], water: [8, 18], decay: 0.02,
      loot: [['biscuit', 1, 3], ['instant_rice', 0, 2], ['tissue', 0, 2], ['cigarette', 0, 2], ['lantern', 0, 1]], desc: '远，要花一整天。大量物资' },
    lab:       { name: '生物研究所', icon: '🧬', danger: 72, ap: 2, unlock: 1, needFlag: 'labKnown', food: [0, 2], water: [0, 2], decay: 0,
      loot: [['firstaid', 1, 3], ['antibiotic', 1, 2]], desc: '一切开始的地方？' },
    // ---- 第二批地点 ----
    estate:    { name: '隔壁小区', icon: '🏘️', danger: 15, ap: 1, unlock: 1, food: [2, 6], water: [1, 4], decay: 0.03,
      loot: [['tissue', 0, 1], ['coldmed', 0, 1], ['candy', 0, 1], ['bat', 0, 1]], desc: '挨家挨户敲门，空房子里总能翻出点东西' },
    pharmacy:  { name: '街角药店', icon: '💊', danger: 20, ap: 1, unlock: 1, food: [0, 1], water: [0, 2], decay: 0.05,
      loot: [['coldmed', 1, 2], ['painkiller', 0, 2], ['firstaid', 0, 1], ['vitamin', 0, 1], ['tablet', 0, 1]], desc: '近，药品被抢得很快' },
    school:    { name: '实验小学', icon: '🏫', danger: 22, ap: 1, unlock: 2, food: [3, 8], water: [2, 6], decay: 0.02,
      loot: [['candy', 0, 2], ['firstaid', 0, 1], ['tissue', 0, 1]], desc: '食堂和医务室，也许还有躲起来的人', survivor: 0.3 },
    restaurant:{ name: '美食街', icon: '🍜', danger: 24, ap: 1, unlock: 2, food: [4, 10], water: [1, 4], decay: 0.06,
      loot: [['meat', 0, 2], ['rice', 0, 1], ['stove', 0, 1], ['cigarette', 0, 1]], desc: '后厨冷库里的东西坏得很快' },
    outdoorshop:{ name: '户外用品店', icon: '🏕️', danger: 34, ap: 1, unlock: 4, food: [1, 4], water: [1, 4], decay: 0.03,
      loot: [['biscuit', 0, 2], ['sleepbag', 0, 1], ['gasmask', 0, 1], ['lantern', 0, 1], ['flashlight', 0, 1], ['tablet', 0, 2], ['crossbow', 0, 1], ['bolts', 0, 2]], desc: '生存装备，懂行的人都会来' },
    waterplant:{ name: '自来水厂', icon: '🚰', danger: 32, ap: 1, unlock: 4, food: [0, 2], water: [8, 18], decay: 0.01,
      loot: [['tablet', 1, 2], ['bucket', 0, 2], ['purifier', 0, 1]], desc: '沉淀池里还有水，还有净水药剂' },
    farmland:  { name: '城郊农场', icon: '🌾', danger: 26, ap: 2, unlock: 5, food: [6, 14], water: [2, 6], decay: 0.02,
      loot: [['seeds', 1, 2], ['chicken', 0, 2], ['rice', 0, 2], ['honey', 0, 1], ['raincollector', 0, 1]], desc: '远，要花一整天。种子、粮食、活鸡' },
    mall:      { name: '万达广场', icon: '🏬', danger: 42, ap: 2, unlock: 6, food: [6, 16], water: [4, 10], decay: 0.04,
      loot: [['coffee', 0, 2], ['candy', 0, 2], ['tissue', 0, 2], ['cigarette', 0, 2], ['sleepbag', 0, 1], ['lantern', 0, 1], ['battery', 0, 2]], desc: '远，要花一整天。什么都有，尸群也最多' },
    hospital:  { name: '市第二人民医院', icon: '🏨', danger: 56, ap: 2, unlock: 9, food: [0, 3], water: [2, 6], decay: 0.02,
      loot: [['firstaid', 1, 4], ['antibiotic', 1, 3], ['painkiller', 0, 2], ['vitamin', 0, 2], ['gasmask', 0, 1]], desc: '远，要花一整天。疫情最早爆发的地方' },
    checkpoint:{ name: '军方检查站', icon: '🪖', danger: 70, ap: 2, unlock: 14, food: [4, 10], water: [4, 10], decay: 0.01,
      loot: [['parts', 0, 1], ['biscuit', 1, 3], ['shotgun', 0, 1], ['pistol', 0, 1], ['ammo', 1, 3], ['armor', 0, 1], ['walkie', 0, 1], ['drone', 0, 1], ['axe', 0, 2], ['firstaid', 0, 2]], desc: '远，要花一整天。已经失守的检查站，军用物资' },
    // ---- 后几幕才出现的地方 ----
    furniture: { name: '红星家具厂', icon: '🪑', danger: 30, ap: 1, unlock: 15, food: [0, 2], water: [0, 2], decay: 0.02,
      loot: [['board', 2, 4], ['firewood', 1, 3], ['nailtrap', 0, 1], ['tissue', 0, 1]], desc: '木板和木炭，冬天前一定要来' },
    dock:      { name: '江边码头', icon: '⚓', danger: 40, ap: 2, unlock: 20, food: [6, 14], water: [2, 6], decay: 0.02,
      loot: [['parts', 0, 1], ['diesel', 1, 3], ['battery', 0, 1], ['raincoat', 0, 1], ['wire', 0, 1]], desc: '远，要花一整天。渔船、柴油，江里还有鱼' },
    granary:   { name: '国家储备粮库', icon: '🏯', danger: 58, ap: 2, unlock: 28, food: [22, 40], water: [4, 10], decay: 0.015,
      loot: [['rice', 1, 3], ['biscuit', 0, 2], ['seeds', 0, 1]], desc: '远，要花一整天。全城最大的粮仓，谁都想要' },
    subway:    { name: '地铁隧道', icon: '🚇', danger: 48, ap: 1, unlock: 30, food: [2, 6], water: [2, 6], decay: 0.03, survivor: 0.35,
      loot: [['battery', 0, 2], ['flashlight', 0, 1], ['tissue', 0, 2], ['coldmed', 0, 1], ['lantern', 0, 1]], desc: '漆黑一片。很多人躲在里面，也有很多东西' },
    stadium:   { name: '体育场废墟', icon: '🏟️', danger: 66, ap: 2, unlock: 31, needFlag: 'stadiumFell', food: [8, 18], water: [8, 16], decay: 0.02,
      loot: [['biscuit', 1, 3], ['firstaid', 1, 2], ['ammo', 0, 2], ['armor', 0, 1], ['shotgun', 0, 1], ['walkie', 0, 1], ['antibiotic', 0, 2]], desc: '远，要花一整天。第一批撤离失守的地方，军用物资散落一地' },
    barracks:  { name: '城北军营', icon: '🎖️', danger: 80, ap: 2, unlock: 30, needFlag: 'barracksKnown', food: [6, 14], water: [6, 12], decay: 0.01,
      loot: [['parts', 0, 1], ['ammo', 1, 3], ['shotgun', 0, 1], ['pistol', 0, 1], ['armor', 0, 1], ['steel', 1, 2], ['drone', 0, 1], ['biscuit', 1, 2]], desc: '远，要花一整天。军火库，也是尸群最密的地方' },
    airport:   { name: '国际机场', icon: '✈️', danger: 86, ap: 2, unlock: 76, food: [10, 22], water: [10, 20], decay: 0.02,
      loot: [['parts', 0, 1], ['biscuit', 1, 3], ['coffee', 0, 2], ['firstaid', 0, 2], ['diesel', 1, 2], ['gold', 0, 1], ['sleepbag', 0, 1]], desc: '远，要花一整天。最后一班撤离的地方，跑道上全是尸体' },
    nest:      { name: '尸巢', icon: '🕸️', danger: 96, ap: 2, unlock: 1, needFlag: 'nestKnown', food: [0, 2], water: [0, 2], decay: 0,
      loot: [['antibiotic', 0, 1]], desc: '远，要花一整天。尸王出没的地方。晶核遍地，也遍地是死人' },
    // ---- 队友带路才知道的地方 ----
    site:      { name: '烂尾楼工地', icon: '🏗️', danger: 30, ap: 1, unlock: 1, needFlag: 'siteKnown', food: [0, 2], water: [1, 3], decay: 0.01,
      loot: [['parts', 0, 1], ['steel', 1, 2], ['board', 1, 3], ['wire', 0, 1], ['barricade', 0, 1], ['spear', 0, 1], ['firewood', 0, 2]], desc: '老马带路：钢筋、木板、铁丝网' },
    firest:    { name: '消防中队', icon: '🚒', danger: 34, ap: 1, unlock: 1, needFlag: 'fireKnown', food: [1, 3], water: [3, 8], decay: 0.01,
      loot: [['fireext', 1, 2], ['axe', 0, 1], ['firstaid', 0, 2], ['gasmask', 0, 1], ['armor', 0, 1], ['raincoat', 0, 2]], desc: '阿峰的老单位：灭火器、消防斧、防护服' },
    seedbank:  { name: '农科所种子库', icon: '🌾', danger: 28, ap: 2, unlock: 1, needFlag: 'seedKnown', food: [2, 6], water: [1, 4], decay: 0.01,
      loot: [['seeds', 2, 4], ['chicken', 0, 2], ['honey', 0, 1], ['raincollector', 0, 1]], desc: '远，要花一整天。阿强说那里有全市最好的种子' },
  };

  // ---------- 准备期每天开场 ----------
  const DAY_STORIES = {
    2: ['清晨，手机推送了一条不起眼的新闻：', '「南方某市出现多起狂犬病伤人事件，专家提醒市民不必恐慌。」', '评论区有人说，被咬的人「眼睛是灰白色的」。这条评论很快被删除了。', '你知道，那不是狂犬病。'],
    3: ['物价开始悄悄上涨，楼下超市的大米一夜之间贵了两成。', '朋友圈有人转发「封城」的消息，很快又被辟谣。', '[sys]【系统】倒计时 72 小时。请宿主加快准备进度。'],
    4: ['市二院发热门诊排起了长龙，好几个城市宣布学校停课。', '超市门口开始有人排队，货架上的方便面肉眼可见地变少。', '越来越多的人察觉到了异常——你的信息差优势正在缩小。'],
    5: ['最后一天。', '官方再次辟谣，可街上的救护车鸣笛声几乎没有停过。', '超市被抢购一空，药店门口贴出「退烧药售罄」。', '[sys]【系统】距离末日不足 24 小时。宿主，祝你好运。'],
  };

  const OPENING = [
    '[dim]周一，早上 7:58。',
    '闹钟响了第三遍。你瘫在床上，盘算着今天又要被老板骂几次。',
    '房贷、花呗、还没写完的周报……普通打工人的一天，和过去的一千多天没什么两样。',
    '直到——',
  ];

  const OUTBREAK = [
    '[big]第六天 · 早上 08:00',
    '手机里所有 App 同时弹出国家应急广播：',
    '「……全体市民请立即居家，关闭门窗，不要外出……重复……」',
    '窗外传来第一声尖叫。',
    '然后是第二声，第三声……',
    '汽车警报响成一片。楼下有人疯狂地奔跑，身后跟着一群摇摇晃晃的人影。',
    '[dim]手机信号格一格一格地消失。',
    '[sys]【叮！末日生存系统 · 生存阶段已开启】',
    '[sys]【主线任务：存活 100 天】',
  ];

  // ---------- 结局 ----------
  const ENDINGS = {
    // kind：win 活到最后 / exit 中途离开 / lose 死亡；hint：结局图鉴里没解锁时的提示
    rescue: { name: '黎明救援', icon: '🚁', bonus: 250, kind: 'win', hint: '活过第 100 天，等来最后一班撤离。',
      text: s => `第一百天的清晨，${s.flags.runway ? '你们清理过的机场跑道上，' : '远处的天边，'}传来了螺旋桨的轰鸣。\n\n${s.flags.rescueKnown ? '你按照电台里的坐标点燃了信号烟。' : '你爬上楼顶，用尽全力挥舞着床单。'}墨绿色的直升机缓缓降落，全副武装的士兵冲你们敬了个礼。\n\n「辛苦了。你们是这片城区坚持最久的幸存者之一。」\n\n${s.team.length ? `你回头看了看身后的 ${s.team.length} 位同伴，` : '你一个人站在楼顶，'}忽然觉得这一百天像一场很长很长的梦。\n\n【叮！主线任务完成。宿主存活 100 天，系统即将解绑。】` },
    evac30: { name: '第一班撤离', icon: '🛫', bonus: 150, kind: 'exit', hint: '第 30 天，跟着军方第一批撤离离开这座城。',
      text: s => `第三十天，城东体育场。\n\n人潮把铁丝网挤得变了形，士兵举着喇叭一遍遍地喊：「只登记健康人员！不许带武器！」\n\n你${s.team.length ? `带着 ${s.team.length} 位同伴` : ''}挤上了第一批运输机。舷窗外，城市越来越小，越来越安静。\n\n三天后，你在后方基地的广播里听到：体育场在你们离开的当晚就失守了。\n\n你用一半的时间活了下来。只是偶尔会想：如果当初留下，是不是能救下更多的人？\n\n【叮！主线任务提前结束。宿主存活 30 天。】` },
    safezone: { name: '围墙之内', icon: '🏟️', bonus: 180, kind: 'exit', hint: '第二幕里，带着队伍搬进官方安全区。',
      text: s => `安全区的铁门在身后关上。\n\n登记、消毒、领编号。你们带来的物资被「统一调配」，换来每人每天两个馒头和一张工分卡。\n\n这里有电，有热水，有巡逻的士兵；也有排不完的队、看不见的规矩，和半夜被带走、再也没回来的人。\n\n${(s.karma || 0) >= 20 ? '好在你在外面攒下的名声跟着你进了门——几个月后，你被选进了安全区的管理委员会，开始一点点改那些规矩。' : '你学会了低头，学会了排队，学会了不多问。'}\n\n至少，今晚不用再守夜了。\n\n【叮！宿主进入人类安全区。存活 ${s.sDay} 天。】` },
    base: { name: '末世领主', icon: '🏰', bonus: 350, kind: 'win', hint: '第 100 天：队员 ≥ 6、菜地 ≥ 2 级、据点建筑 ≥ 3 座、防御 ≥ 200。',
      text: s => `救援队来了，你却摇了摇头。\n\n菜地里的青菜冒了新芽，瞭望塔上站着轮岗的哨兵，${s.team.length} 位同伴都在看着你。\n\n「这里就是我们的家。」\n\n消息在幸存者之间传开：城郊有一座据点，有吃的，有电，还有一个早在末日前就看穿一切的领袖。越来越多的人前来投奔。\n\n很多年后，人们说起这片土地的重生，都会提到你的名字——${s.name}。\n\n【叮！隐藏结局「末世领主」达成。】` },
    alliance: { name: '星火同盟', icon: '🤝', bonus: 380, kind: 'win', hint: '和至少 3 支幸存者势力结盟，一起活到第 100 天。',
      text: s => `第一百天，救援的直升机在城市上空盘旋，却找不到需要救的人。\n\n因为城里已经有了自己的秩序。${s._allyNames || '邻楼小队、商队、渔民'}……一面面旗子插在楼顶，电台每天准点报平安，商队在据点之间往来，孩子们重新背上了书包。\n\n人们叫它「星火同盟」。而你，是点燃第一颗火星的人。\n\n军方的代表握着你的手：「我们本来是来救你们的。现在看来，是你们救了这座城。」\n\n【叮！隐藏结局「星火同盟」达成。】` },
    cure: { name: '人类曙光', icon: '🧪', bonus: 450, kind: 'win', hint: '在生物研究所找到线索，研究出疫苗。',
      text: s => `培养皿里的液体泛着淡淡的金色。\n\n${s._cureBy || '你'}熬红了眼睛，把最后一组数据填进本子：「……抗体有效。我们做到了。」\n\n第一百天，你们把疫苗样本和全部实验记录交给了前来接应的军方。三个月后，第一批疫苗在安全区开始接种；一年后，被咬伤不再意味着死亡。\n\n教科书上不会写你们的名字。但每一个被救回来的人，都欠你们一次。\n\n【叮！隐藏结局「人类曙光」达成。】` },
    island: { name: '远方的岛', icon: '⛵', bonus: 300, kind: 'exit', hint: '在江边码头修好一条船，备齐海图和柴油，第 60 天后出海。',
      text: s => `柴油机突突地响了起来。\n\n${s.team.length ? `${s.team.length} 位同伴挤在船舱里，` : ''}你握着舵，沿着海图上那条用红笔描过的航线，驶出了浑浊的江口。身后，城市的轮廓慢慢沉进了雾里。\n\n第三天傍晚，你们看见了那座岛：没有丧尸，有淡水，有一片被海风吹弯了腰的树林。\n\n你们在沙滩上搭起了第一间木屋。夜里，只有海浪的声音。\n\n【叮！宿主脱离主线区域。存活 ${s.sDay} 天。】` },
    evolve: { name: '新人类', icon: '🧬', bonus: 330, kind: 'win', hint: '把异能升到 Lv3，回应「进化的召唤」。',
      text: s => `晶核的能量在血管里奔涌。你第一次「看见」了整座城市——每一只丧尸、每一个幸存者、每一缕游荡的电波。\n\n觉醒者们在废墟顶上等你。「病毒不是终点，」他们说，「是一扇门。」\n\n第一百天，你没有登上救援的直升机。你和那些被称作「新人类」的人一起，走向了城市的另一边——那里，进化才刚刚开始。\n\n${s.team.length ? '同伴们站在楼顶目送你。你答应过，会回来看他们。\n\n' : ''}【叮！宿主基因序列已改写。隐藏结局「新人类」达成。】` },
    tyrant: { name: '末世暴君', icon: '👑', bonus: 200, kind: 'win', hint: '善恶值跌破 -30，或者收编黑虎帮的残部。',
      text: s => `黑虎帮的旗子被扯了下来，换上了你的。\n\n${s.flags.gangLord ? '投降的帮众' : '怕你的人'}替你守着城南的冷库，附近每一座据点每周都要交上「保护粮」。没有人敢说不。\n\n第一百天，救援的直升机来了。你站在楼顶，看着它在你的地盘上空盘旋了一圈，然后飞走了。\n\n你有吃不完的粮食，有一支只听你的队伍。只是夜里，你总是睡不着。\n\n末日没有把你变成丧尸。它把你变成了你曾经最恨的那种人。\n\n【叮！善恶值 ${s.karma || 0}。隐藏结局「末世暴君」达成。】` },
    lone: { name: '独行者', icon: '🐺', bonus: 320, kind: 'win', hint: '一个同伴也不带，独自活到第 100 天。',
      text: s => `第一百天。\n\n你一个人走上楼顶，点燃了最后一支信号烟。直升机降落的时候，士兵们愣住了——这片城区登记的幸存者名单上，只有你一个名字。\n\n「就你一个？」\n「就我一个。」\n\n一百个夜晚，你自己守门，自己搜刮，自己给自己包扎伤口。没有人陪你说话，也没有人在背后捅你一刀。\n\n【叮！隐藏结局「独行者」达成。孤狼，也能活到天亮。】` },
    hidden: { name: '系统真相', icon: '👁️', bonus: 500, kind: 'win', hint: '集齐 3 块权限碎片，活到最后一夜。',
      text: s => `第一百天的午夜，三块碎片在你掌心拼合，发出幽蓝的光。\n\n【叮……权限验证通过。】\n【实验编号 #0427 · 文明韧性测试 · 已结束。】\n\n系统的声音第一次没有了机械感：\n「你好，${s.name}。这颗星球是第 427 号观测样本。病毒是我们投放的，倒计时是我们给的——我们想知道，当一个普通人提前知道末日，他会成为怎样的人。」\n\n「你囤积，你筹谋，你${s.stats.rescued > 0 ? `救下了 ${s.stats.rescued} 个陌生人` : '活了下来'}。」\n\n「测试结果：${(s.karma || 0) >= 0 ? '合格' : '……需要复核'}。」\n\n天空中，一道光柱落下。你可以选择离开，去更高的地方；也可以留下，用系统留给你的权限，让这个世界慢慢变好。\n\n你看了看身边熟睡的同伴，笑了。\n\n【叮！隐藏结局「观测者」解锁。】` },
    starve: { name: '饥寒交迫', icon: '🦴', bonus: 0, kind: 'lose', hint: '饿死，或者渴死。',
      text: s => `最后一包饼干在三天前就吃完了。\n\n你蜷缩在墙角，听着门外丧尸指甲刮擦铁门的声音，意识渐渐模糊。\n\n如果当初多买一些就好了……如果……\n\n【叮！宿主生命体征消失。存活天数：${Math.max(0, s.sDay - 1)} 天。】\n【系统提示：囤货，是末日里最朴素的真理。】` },
    frozen: { name: '冰封', icon: '🧊', bonus: 0, kind: 'lose', hint: '冻死在寒夜里。',
      text: s => `暴雪封住了窗户，炉子早就灭了。\n\n你把所有的衣服都裹在身上，还是止不住地发抖。再后来，就不觉得冷了……\n\n第二天，雪把整栋楼都埋了起来。很安静。\n\n【叮！宿主生命体征消失。存活天数：${Math.max(0, s.sDay - 1)} 天。】\n【系统提示：木炭、睡袋、电——寒夜里，总得有一样。】` },
    overrun: { name: '防线失守', icon: '🧟', bonus: 0, kind: 'lose', hint: '在夜袭中倒下。',
      text: s => `那一夜，尸潮像黑色的浪一样涌来。\n\n${s.shelter.id === 'apartment' ? '老旧的防盗窗' : '围墙'}在第三次冲击时就塌了，接着是门……\n\n你握紧手里的武器，挡在最前面，直到最后一刻。\n\n【叮！宿主生命体征消失。存活天数：${Math.max(0, s.sDay - 1)} 天。】\n【系统提示：墙，要更厚一点。】` },
    betrayed: { name: '引狼入室', icon: '🗡️', bonus: 0, kind: 'lose', hint: '死在内鬼开门的那一夜。',
      text: s => `门，是从里面打开的。\n\n${s._traitor || '那个人'}站在门边，没有看你。黑虎帮的人涌进来的时候，你终于明白那些深夜窗边一闪一闪的手电光是什么意思。\n\n【叮！宿主生命体征消失。存活天数：${Math.max(0, s.sDay - 1)} 天。】\n【系统提示：人心，比丧尸更难防。】` },
    turned: { name: '尸变', icon: '🩸', bonus: 0, kind: 'lose', hint: '死于伤口感染。',
      text: s => `伤口早就不疼了。\n\n你只是越来越冷，越来越饿——不是想吃饼干的那种饿。\n\n最后一次照镜子的时候，你看见自己的眼睛变成了灰白色。你把自己锁进了储藏室，把钥匙从门缝里塞了出去。\n\n【叮！宿主已被感染。存活天数：${Math.max(0, s.sDay - 1)} 天。】\n【系统提示：抗生素，永远不嫌多。】` },
    collapse: { name: '众叛亲离', icon: '🕯️', bonus: 0, kind: 'lose', hint: '士气连续 3 晚归零。',
      text: s => `没有人说话。已经很多天没有人说话了。\n\n绝望像霉菌一样爬满了每一个角落。某天早上醒来，你发现门开着，${s.team.length ? '同伴们都走了，' : ''}仓库被翻得一片狼藉。\n\n你坐在空荡荡的屋子里，终于明白——末日里最先崩溃的，从来不是墙。\n\n【叮！宿主精神崩溃，系统强制解绑。存活天数：${s.sDay} 天。】` },
  };

  // ---------- 行动 ----------
  // phase: prep / survival；slots: 消耗时间点；ap: 生存期行动点；stamina: 体力；cost: 金钱
  // req 返回字符串表示不可用原因；run 返回 false 表示取消（不扣时间）
  const has = (s, id, n = 1) => (s.inv[id] || 0) >= n;
  const ACTION_GROUPS = [
    { id: 'work', name: '🏢 工作', phase: 'prep' },
    { id: 'finance', name: '🏦 搞钱', phase: 'prep' },
    { id: 'shop', name: '🛍️ 采购', phase: 'prep' },
    { id: 'home', name: '🏠 安全屋', phase: 'prep' },
    { id: 'people', name: '👥 人际', phase: 'prep' },
    { id: 'train', name: '💪 锻炼 / 学技能', phase: 'prep' },
    { id: 'rest', name: '🌙 休息', phase: 'prep' },
    { id: 'outside', name: '🧭 外出', phase: 'survival' },
    { id: 'base', name: '🏠 据点', phase: 'survival' },
    { id: 'srest', name: '🌙 时间', phase: 'survival' },
  ];

  const ACTIONS = [
    // ===== 工作（按职业不同：上班的有上司，包工头、骑手、作者、富二代没有） =====
    { id: 'work', group: 'work', name: '上班', icon: '💼', slots: 4, stamina: 15,
      dyn: (s, G) => { const w = G.workInfo(); return { name: w.act, desc: `${w.desc} · 约 ${G.fmt(w.pay + (w.type === 'employee' ? G.mod('salary') : 0))}${w.type === 'employee' ? '。在职才能申请银行贷款' : ''}` }; },
      dynCost: (s, G) => { const w = G.workInfo(); return { slots: w.slots, stamina: w.stamina }; },
      maxf: (s, G) => G.workInfo().max, show: s => s.job !== 'quit', run: (s, G) => G.doWork() },
    { id: 'resign', group: 'work', name: '辞职', icon: '📝', slots: 1,
      dyn: (s, G) => ({ desc: `向${G.workInfo().boss.replace(/\s*[「"].*[」"]/, '')}递辞呈，拿结算工资走人。辞职后银行不再借钱给你` }),
      show: s => s.job === 'employed', run: (s, G) => G.doResign() },
    { id: 'collect', group: 'work', name: '去甲方那儿讨工程款', icon: '🧾', slots: 3, stamina: 10, max: 1,
      desc: '拖了半年的工程尾款。能要回多少，看你的本事', dyn: (s, G) => ({ desc: `拖了半年的工程尾款 ${G.fmt(G.finance().receivable)}。能要回多少，看你的本事` }), show: (s, G) => !!G.finance().receivable, run: (s, G) => G.doCollect() },

    // ===== 搞钱（额度看职业和家境） =====
    { id: 'credit', group: 'finance', name: '刷爆信用卡', icon: '💳', slots: 1, max: 1,
      dyn: (s, G) => ({ name: G.hasOrigin('heir') ? '刷爆黑卡' : '刷爆信用卡', desc: `套现 ${G.fmt(G.finance().credit)}。还款日？那是末日之后的事了` }),
      run: (s, G) => { G.raise(G.finance().credit, '信用卡套现'); G.log(G.hasOrigin('heir') ? '你把黑卡的额度一口气刷空。私人银行的客户经理打来电话，问你是不是要买岛。' : '你把几张信用卡的额度全部套现。银行短信「叮叮叮」地响个不停。'); } },
    { id: 'loan', group: 'finance', name: '借网贷', icon: '📱', slots: 2,
      maxf: (s, G) => G.finance().online[0], show: (s, G) => G.finance().online[0] > 0 && G.finance().online[1] > 0,
      dyn: (s, G) => { const f = G.finance(); return { desc: `每家 ${G.fmt(f.online[1])}（最多 ${f.online[0]} 家）。会被催收电话骚扰` }; },
      run: (s, G) => { G.raise(G.finance().online[1], '网贷到账'); s.loans++; G.log(`第 ${s.loans} 家网贷平台放款成功。合同上的年化利率你连看都没看。`); } },
    { id: 'bank', group: 'finance', name: '申请银行贷款', icon: '🏦', slots: 3, max: 1,
      dyn: (s, G) => { const f = G.finance(); return f.bank ? { name: `申请${f.bankName}`, desc: `${G.fmt(f.bank)}，明早到账。${G.workInfo().type === 'employee' ? '需要在职，' : ''}第 4 天前申请` } : { desc: f.bankWhy || '银行不批' }; },
      req: (s, G) => { const f = G.finance(); if (!f.bank) return f.bankWhy || '银行不批'; if (G.workInfo().type === 'employee' && s.job !== 'employed') return '已辞职，银行不批'; return s.day > 4 ? '来不及审批了' : null; },
      run: (s, G) => { const f = G.finance(); s.pending.push({ day: s.day + 1, amount: f.bank, why: `${f.bankName}到账` });
        G.log(G.hasOrigin('heir') ? '私人银行的客户经理亲自上门，签字只用了五分钟。' : G.workInfo().type === 'self' ? '你拿着营业执照和工程合同，在银行磨了三个小时。客户经理说：「明早放款。」' : '你穿上最体面的衬衫，在银行柜台坐了三个小时。客户经理笑着说：「明早就能放款。」'); } },
    { id: 'stock', group: 'finance', name: '清仓股票基金', icon: '📉', slots: 1, max: 1,
      dyn: (s, G) => ({ desc: `割肉 ${G.fmt(G.finance().stock)}，绿得发慌也无所谓了` }),
      run: (s, G) => { G.raise(G.finance().stock, '股票清仓'); G.log('你把账户里所有股票基金一键清仓。亏了 30%，但你笑得很开心。'); } },
    { id: 'sellcar', group: 'finance', name: '卖车', icon: '🚗', slots: 3, max: 1, show: s => s.hasCar,
      dyn: (s, G) => ({ name: `卖掉${s.carName || '车'}`, desc: `${G.fmt(s.carValue || 40000)}。卖了之后搬货只能靠${s.truck ? '租来的货车' : s.pickup && !(G.finance().car || {}).pickup ? '皮卡' : '两条腿（每次 6 格）'}` }),
      run: (s, G) => G.doSellCar() },
    { id: 'sellhouse', group: 'finance', name: '急售房产', icon: '🏚️', slots: 8, max: 1,
      show: (s, G) => { const h = G.finance().home; return (h.type === 'own' || h.type === 'mortgage') && !s.flags.mortgaged; },
      dyn: (s, G) => { const h = G.finance().home; return { desc: `${h.name}。${h.note || ''}：${G.fmt(h.value)}，明早到账。要花一整天，第 4 天前` }; },
      req: s => (s.day > 4 ? '过户来不及了' : null),
      run: (s, G) => { const h = G.finance().home; s.pending.push({ day: s.day + 1, amount: h.value, why: '卖房款到账' }); s.flags.soldHouse = true; G.log('中介、银行、房管局，你跑了一整天。买家捡了个大漏，签字时手都在抖。'); G.log('合同上写着：一个月后交房。你在心里默默说：祝你住得愉快——如果还有机会的话。', 'dim'); } },
    { id: 'mortgage', group: 'finance', name: '房屋抵押贷款', icon: '🏦', slots: 3, max: 1,
      show: (s, G) => !!G.finance().home.mortgage && !s.flags.soldHouse,
      dyn: (s, G) => { const h = G.finance().home; return { desc: `把${h.name}抵押给银行：${G.fmt(h.mortgage)}，后天到账；房子照住` }; },
      req: s => (s.day > 3 ? '来不及走流程了' : null),
      run: (s, G) => { s.pending.push({ day: s.day + 2, amount: G.finance().home.mortgage, why: '抵押贷款到账' }); s.flags.mortgaged = true; G.log('评估、公证、签字。银行的人说：「一般要两个工作日。」'); } },
    { id: 'unrent', group: 'finance', name: '退租拿押金', icon: '🔑', slots: 1, max: 1,
      show: (s, G) => G.finance().home.type === 'rent' && s.shelter.id === 'apartment',
      desc: '押一付三：拿回押金和没住完的房租 ¥8,000。房东说月底前搬走就行',
      run: (s, G) => { G.raise(8000, '退租押金'); G.log('房东数钱的时候嘀咕：「好好的怎么不租了？」你笑笑：「月底前一定搬。」'); } },

    // ===== 采购 =====
    { id: 'shop_market', group: 'shop', store: 'market', run: (s, G) => G.doStore('market') },
    { id: 'shop_pharmacy', group: 'shop', store: 'pharmacy', run: (s, G) => G.doStore('pharmacy') },
    { id: 'shop_hardware', group: 'shop', store: 'hardware', run: (s, G) => G.doStore('hardware') },
    { id: 'shop_outdoor', group: 'shop', store: 'outdoor', run: (s, G) => G.doStore('outdoor') },
    { id: 'shop_wholesale', group: 'shop', store: 'wholesale', run: (s, G) => G.doStore('wholesale') },
    { id: 'shop_military', group: 'shop', store: 'military', run: (s, G) => G.doStore('military') },
    { id: 'shop_farm', group: 'shop', store: 'farm', run: (s, G) => G.doStore('farm') },
    { id: 'shop_digital', group: 'shop', store: 'digital', run: (s, G) => G.doStore('digital') },
    { id: 'shop_gold', group: 'shop', store: 'gold', run: (s, G) => G.doStore('gold') },
    { id: 'shop_online', group: 'shop', store: 'online', run: (s, G) => G.doStore('online'),
      req: s => (s.day >= 5 ? '快递已全面停运' : null) },
    { id: 'buycar', group: 'shop', name: '二手车市场买皮卡', icon: '🛻', slots: 3, cost: 80000, max: 1,
      desc: '每次搬运 30 格，能去批发市场；末日后也能开', show: s => !s.pickup, run: (s, G) => { s.pickup = true; s.ownPickup = true; G.log('你在二手车市场挑了一辆八成新的皮卡，当场全款提车。车贩子说你是他今年见过最爽快的客户。', 'good'); } },
    { id: 'truck', group: 'shop', name: '租一辆货车', icon: '🚛', slots: 1, cost: 2000, max: 1,
      desc: '剩下的准备期每次可搬 45 格', show: s => !s.truck, run: (s, G) => { s.truck = true; G.log('你在租车行押了身份证，开走一辆 4.2 米的厢式货车。'); } },

    // ===== 安全屋 =====
    ...Object.keys(UPGRADES).map(k => ({
      id: 'up_' + k, group: 'home', name: UPGRADES[k].name, icon: UPGRADES[k].icon, slots: UPGRADES[k].slots, cost: UPGRADES[k].cost,
      desc: UPGRADES[k].desc, show: s => !s.shelter.upgrades[k], run: (s, G) => G.doUpgrade(k),
    })),
    { id: 'fort_board', group: 'home', name: '用木板加固门窗', icon: '🪵', slots: 2, stamina: 20,
      desc: '消耗 2 套木板，防御 +12（加固上限 45）', req: s => (!has(s, 'board', 2) ? '需要 2 套木板' : s.shelter.fort >= CONFIG.fortCap ? '加固已到上限' : null),
      run: (s, G) => G.doFortify('board', 2) },
    { id: 'fort_steel', group: 'home', name: '钢板封窗', icon: '🔩', slots: 3, stamina: 25,
      desc: '消耗 2 块钢板，防御 +20（加固上限 45）', req: s => (!has(s, 'steel', 2) ? '需要 2 块钢板' : s.shelter.fort >= CONFIG.fortCap ? '加固已到上限' : null),
      run: (s, G) => G.doFortify('steel', 2) },
    ...Object.keys(SHELTERS).filter(k => SHELTERS[k].cost).map(k => ({
      id: 'move_' + k, group: 'home', name: `搬去${SHELTERS[k].name}`, icon: SHELTERS[k].icon, slots: SHELTERS[k].slots, cost: SHELTERS[k].cost,
      desc: `${PAY[SHELTERS[k].pay] || ''} ¥${SHELTERS[k].cost.toLocaleString('en-US')}（${SHELTERS[k].pay === 'buy' ? '一次买断' : '一次付清，不是房价'}）· 防御 ${SHELTERS[k].def} · 仓库 ${SHELTERS[k].cap} 格 · ${SHELTERS[k].perk}。原住处的改造作废`,
      show: s => s.shelter.id !== k, run: (s, G) => G.doMove(k),
    })),

    // ===== 人际（按人物生成） =====
    ...Object.keys(NPCS).map(k => ({
      id: 'npc_' + k, group: 'people', npc: k, name: `联系${NPCS[k].name}`, icon: NPCS[k].icon, slots: NPCS[k].slots,
      desc: `${NPCS[k].rel} · ${NPCS[k].desc}`, show: (s, G) => G.npcUseful(k),
      run: (s, G) => G.doContact(k),
    })),

    // ===== 锻炼 =====
    { id: 'gym', group: 'train', name: '健身房撸铁', icon: '🏋️', slots: 2, stamina: 30, cost: 200, max: 3,
      desc: '体力上限 +10，健康上限 +10', run: (s, G) => G.doTrain('fitness') },
    { id: 'firstaidc', group: 'train', name: '红十字急救培训', icon: '⛑️', slots: 3, cost: 600, max: 2,
      desc: '急救 +1：用药效果 +30%', run: (s, G) => G.doTrain('firstaid') },
    { id: 'fight', group: 'train', name: '格斗速成班', icon: '🥊', slots: 3, stamina: 25, cost: 1500, max: 2,
      desc: '格斗 +1：自身战斗力 +3', run: (s, G) => G.doTrain('combat') },
    { id: 'drive', group: 'train', name: '越野驾驶练习', icon: '🛞', slots: 2, cost: 800, max: 2,
      desc: '驾驶 +1：搜刮战力 +3，更容易脱身', run: (s, G) => G.doTrain('driving') },

    // ===== 休息 =====
    { id: 'nap', group: 'rest', name: '小睡一会儿', icon: '😪', slots: 1, noEvent: true,
      desc: '体力 +30', run: (s, G) => { G.stam(30); G.log('你定了个闹钟，倒头就睡。'); } },
    { id: 'sleep', group: 'rest', name: '结束今天', icon: '🌙', slots: 0, noEvent: true,
      desc: '直接进入夜晚', run: (s, G) => G.endPrepDay() },

    // ===== 生存期 =====
    { id: 'scav', group: 'outside', name: '外出搜刮', icon: '🎒', ap: 1, stamina: 35,
      desc: '选择地点搜刮物资，有风险，可能救到幸存者', run: (s, G) => G.doScavenge() },
    { id: 'sfort', group: 'base', name: '加固防御', icon: '🔨', ap: 1, stamina: 15,
      desc: '用木板/钢板加固，或徒手修补破损', run: (s, G) => G.doSurvFortify() },
    { id: 'guard', group: 'base', name: '布置夜间防线', icon: '🔥', ap: 1, stamina: 10,
      desc: '今晚防御 +12', req: s => (s.guard ? '今晚已经布置过了' : null), run: (s, G) => { s.guard = 12; G.log('你们在门口堆上杂物、在楼道里拉上绊线，排好了守夜班次。'); } },
    { id: 'heal', group: 'base', name: '治疗伤员', icon: '🩹', ap: 1,
      desc: '使用药品治疗受伤、生病或感染的人', req: (s, G) => (G.people().some(p => p.hp < p.hpMax || p.infected) ? null : '大家都很健康'),
      run: (s, G) => G.doHeal() },
    { id: 'farm', group: 'base', name: '开垦菜地', icon: '🌱', ap: 1, stamina: 20,
      desc: '消耗 1 包种子，菜地等级 +1（最高 3 级，有温室 4 级），5 天后开始收获', show: s => SHELTERS[s.shelter.id].yard || !!(s.builds && s.builds.greenhouse),
      req: s => (!has(s, 'seeds') ? '没有种子' : s.farm >= (s.builds && s.builds.greenhouse ? 4 : 3) ? '菜地已满' : null), run: (s, G) => G.doFarm() },
    { id: 'radio', group: 'base', name: '电台联络', icon: '📻', ap: 1,
      desc: '调试短波电台，搜索外界信号', show: s => has(s, 'radio'), run: (s, G) => G.doRadio() },
    { id: 'drill', group: 'base', name: '训练队员', icon: '🥋', ap: 1, stamina: 20,
      desc: '一名队员战斗力 +1（上限 5）', req: s => (!s.team.some(m => m.combat < 5) ? '没有可训练的队员' : null), run: (s, G) => G.doDrill() },
    { id: 'factions', group: 'outside', name: '势力往来', icon: '🤝', ap: 0, noEvent: true,
      dyn: (s, G) => ({ desc: `城里的势力：委托、交易、送礼、进贡、袭击（已知 ${G.facKnown ? G.facKnown().length : 0} 股）` }), show: s => s.sDay >= 1, run: (s, G) => { G.io.factions && G.io.factions(); return false; } },
    { id: 'salvage', group: 'outside', name: '拆解废墟', icon: '🏚️', ap: 1, stamina: 20,
      dyn: (s, G) => ({ desc: `拆附近的空房子和废车：废料、木板，运气好有钢板和零件（附近还能拆 ${Math.round(G.ruins() * 100)}%）` }), run: (s, G) => G.doSalvage() },
    { id: 'market', group: 'outside', name: '黑市集市', icon: '⚖️', ap: 1, stamina: 15,
      desc: '旧货运站里的以物易物市场：烟酒、金条、晶核都是硬通货', show: s => !!s.flags.marketKnown, run: (s, G) => G.doMarket() },
    { id: 'repairboat', group: 'outside', name: '修理渔船', icon: '🔧', ap: 1, stamina: 25,
      dyn: (s, G) => ({ desc: `码头那条搁浅的渔船（进度 ${s.boatRepair || 0}/3）。每次消耗 1 块钢板 + 1 套木板` }),
      show: s => !!s.flags.boatFound && !s.flags.boatReady, req: s => (!has(s, 'steel') || !has(s, 'board') ? '需要钢板和木板各 1' : null), run: (s, G) => G.doBoat() },
    { id: 'sail', group: 'outside', name: '扬帆出海', icon: '⛵', ap: 0, noEvent: true,
      desc: '带着队伍离开这座城（结局）', show: s => !!s.flags.boatReady,
      req: (s, G) => (s.sDay < 60 ? `第 60 天后才能出海（等季风，还有 ${60 - s.sDay} 天）` : !s.flags.chart ? '还没有海图' : G.count('diesel') < 8 ? `需要 8 桶柴油（现有 ${G.count('diesel')}）` : null), run: (s, G) => G.doSail() },
    { id: 'build', group: 'base', name: '据点建设', icon: '🏗️', ap: 1, stamina: 25,
      dyn: (s, G) => ({ desc: `用建材盖瞭望塔、温室、医务室、工坊……（已建 ${G.buildCount()} 座）。也能在据点页「派人建」，让队员去盖` }), req: (s, G) => G.buildWhy(), run: (s, G) => G.doBuild() },
    { id: 'hangout', group: 'base', name: '共度时光', icon: '💞', ap: 1, noEvent: true,
      dyn: (s, G) => ({ desc: `陪一个人，推进羁绊（${G.bondList ? G.bondList().length : 0} 个能深交的人）。每升一级有一段剧情和一个能力` }), show: (s, G) => !!(G.bondList && G.bondList().length), run: (s, G) => G.doHangout() },
    { id: 'oversee', group: 'base', name: '督工', icon: '📋', ap: 1, stamina: 15, noEvent: true,
      desc: '今天亲自盯着干活的队员：效率 ×1.5，疲劳只涨一半，拾荒多带回一样东西',
      show: s => (s.team || []).some(m => m.work && m.work !== 'trip' && !m.away), req: s => (s.today && s.today.oversee ? '今天已经在督工了' : null), run: (s, G) => G.doOversee() },
    { id: 'craft', group: 'base', name: '工坊制作', icon: '🛠️', ap: 1, stamina: 10,
      desc: '一次做好几样：弩箭、拒马、陷阱、木炭、复装子弹、急救包', show: s => !!(s.builds && s.builds.workshop), run: (s, G) => G.doCraft() },
    { id: 'research', group: 'base', name: '研究疫苗', icon: '🧪', ap: 1, stamina: 10,
      dyn: s => ({ desc: `进度 ${s.cure || 0}%。每次消耗 1 盒抗生素或 1 颗晶核作实验材料；医生、技术员能帮大忙` }),
      show: s => !!s.flags.cureLab && !s.flags.cure, req: (s, G) => G.researchWhy(), run: (s, G) => G.doResearch() },
    { id: 'allies', group: 'base', name: '联络盟友', icon: '🤝', ap: 1,
      dyn: (s, G) => ({ desc: `盟友 ${G.allyList().length} 支：请他们送点物资，或者今晚派人来帮忙守夜` }),
      show: s => !!(s.allies && Object.keys(s.allies).some(k => s.allies[k])), req: (s, G) => G.allyWhy(), run: (s, G) => G.doAllies() },
    { id: 'srest', group: 'srest', name: '休整', icon: '🛏️', ap: 1,
      desc: '体力 +45，全队健康 +8，士气 +4', run: (s, G) => G.doRest() },
    { id: 'send', group: 'srest', name: '结束白天', icon: '🌙', ap: 0, noEvent: true,
      desc: '跳过剩余行动，进入夜晚', run: (s, G) => G.endSurvivalDay() },
  ];

  // ===== 物资大类：商店按类买、仓库按类看 =====
  // per：显示「约 ¥X / 份」时用的字段（food 口粮 / water 饮水 / 空 = 按件）
  const SUPPLY = [
    { id: 'fast', name: '速食', icon: '🍜', per: 'food', tip: '泡面、罐头、压缩饼干、自热饭：不会坏，省地方。只吃这个，十天以后大家会吃到想吐', items: ['noodle', 'can', 'biscuit', 'hotpot', 'instant_rice'] },
    { id: 'staple', name: '耐储主粮', icon: '🍚', per: 'food', tip: '大米、腊肉、咸菜、蜂蜜：最便宜，放很久不坏，就是占地方', items: ['rice', 'meat', 'pickle', 'honey'] },
    { id: 'fresh', name: '新鲜食物', icon: '🥬', per: 'food', tip: '蔬果肉蛋：吃了加健康和士气。放冰箱不占仓库，但几天就坏', items: ['veg'] },
    { id: 'drink', name: '饮水', icon: '💧', per: 'water', tip: '矿泉水、桶装水、净水片', items: ['water', 'bucket', 'tablet'] },
    { id: 'med_basic', name: '常备药', icon: '💊', per: '', tip: '感冒药、止痛药、急救包、维生素：治小病小伤，放很久', items: ['coldmed', 'painkiller', 'firstaid', 'vitamin'] },
    { id: 'med_rx', name: '处方药', icon: '💉', per: '', tip: '抗生素：治感染，药店每次限购', items: ['antibiotic'] },
    { id: 'med_cold', name: '需冷藏的药', icon: '🧪', per: '', tip: '免疫血清：效果最强，但断电 3 天就失效', items: ['serum'] },
  ];
  const SUPPLY_OF = {}; SUPPLY.forEach(c => c.items.forEach(k => { SUPPLY_OF[k] = c.id; }));

  // ===== 伙食标准：每人每天吃多少（rate），和每天的影响 =====
  const RATIONS = {
    feast:   { name: '敞开吃', icon: '🍖', rate: 1.5, morale: 3, loyal: 1, stress: -2, heal: 1, desc: '士气、忠诚上升，养伤更快。吃惯了再降档，士气会掉一截' },
    normal:  { name: '吃饱', icon: '🍚', rate: 1, morale: 0, loyal: 0, stress: 0, desc: '每人每天一份，没有额外影响' },
    save:    { name: '节省', icon: '🥣', rate: 0.75, morale: -1, loyal: 0, stress: 1, desc: '省四分之一的粮；士气小降' },
    half:    { name: '紧缩', icon: '🍞', rate: 0.5, morale: -4, loyal: -1, stress: 3, sick: 0.05, desc: '省一半的粮；士气、忠诚明显下降，压力上升，容易生病' },
    survive: { name: '断粮保命', icon: '💀', rate: 0.25, morale: -6, loyal: -2, stress: 5, hurt: 4, desc: '撑得最久；每天所有人掉健康，士气很快崩掉。只能短期用' },
  };
  const RATION_ORDER = ['feast', 'normal', 'save', 'half', 'survive'];
  const WATER_RULES = {
    plenty: { name: '敞开用', icon: '🚿', rate: 1.3, hyg: 3, morale: 1, desc: '能擦洗身子，卫生变好，士气小涨' },
    normal: { name: '正常', icon: '💧', rate: 1, hyg: 0, morale: 0, desc: '每人每天一份' },
    save:   { name: '节水', icon: '🏜️', rate: 0.7, hyg: -4, morale: -1, desc: '省三成的水；卫生下降，容易生病' },
  };

  root.GameData = {
    CONFIG, ITEMS, CAT_NAMES, CAT_ORDER, STORES, SHELTERS, UPGRADES, NPCS, SKILLS, SURVIVORS,
    PAY, SUPPLY, SUPPLY_OF, RATIONS, RATION_ORDER, WATER_RULES, SHOP, SHOP_CATS, TASKS, FIXED_TASKS, STASKS, SCAV, DAY_STORIES, OPENING, OUTBREAK, ENDINGS, ACTION_GROUPS, ACTIONS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
