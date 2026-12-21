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
    noodle:   { gi: 'noodles', name: 'Instant noodles', unit: 'box', icon: '🍜', cat: 'food', price: 60, space: 1, food: 3, desc: 'One box feeds 3 people for a day. Cheap, but eat it long enough and you\'ll cry.' },
    rice:     { gi: 'bowl-of-rice', name: 'Rice', unit: 'bag', icon: '🍚', cat: 'food', price: 150, space: 2, food: 12, desc: '50 jin bag (25 kg), 12 food portions. The cheapest food there is, but bulky.' },
    can:      { gi: 'canned-fish', name: 'Canned luncheon meat', unit: 'box', icon: '🥫', cat: 'food', price: 180, space: 1, food: 5, morale: 1, desc: '5 food portions, three-year shelf life, morale +1 when opened.' },
    biscuit:  { gi: 'cookie', name: 'Compressed biscuits', unit: 'box', icon: '🍪', cat: 'food', price: 300, space: 1, food: 8, desc: 'Military grade: 8 food portions in 1 slot. The most space-efficient food.' },
    hotpot:   { gi: 'hot-meal', name: 'Self-heating hotpot', unit: 'box', icon: '🍲', cat: 'food', price: 240, space: 1, food: 4, morale: 3, desc: 'A hot bite at the end of the world. 4 food portions, morale +3 when opened.' },
    meat:     { gi: 'ham-shank', name: 'Cured sausage', unit: 'string', icon: '🥓', cat: 'food', price: 200, space: 1, food: 5, morale: 2, desc: '5 food portions. Having meat to eat is reassuring: morale +2.' },
    candy:    { gi: 'chocolate-bar', name: 'Chocolate', unit: 'box', icon: '🍫', cat: 'misc', price: 80, space: 1, moraleUse: 8, desc: 'Eaten automatically when morale is low: morale +8.' },
    water:    { gi: 'water-bottle', name: 'Bottled water', unit: 'box', icon: '💧', cat: 'water', price: 36, space: 1, water: 2, desc: '24 bottles, 2 water portions (1 portion = 1 person for 1 day).' },
    bucket:   { gi: 'water-gallon', name: 'Water jug', unit: 'jug', icon: '🚰', cat: 'water', price: 30, space: 1, water: 3, desc: '18.9 liter jug, 3 water portions.' },
    tablet:   { gi: 'vial', name: 'Purification tablets', unit: 'box', icon: '🧪', cat: 'water', price: 120, space: 1, water: 6, desc: 'Use with rain or river water: 6 water portions per slot.' },
    purifier: { gi: 'water-recycling', name: 'Outdoor water purifier', unit: 'unit', icon: '⚗️', cat: 'water', price: 2500, space: 2, desc: 'Makes 2 water portions every day after the outbreak (up to 2 units count).' },
    firstaid: { gi: 'first-aid-kit', name: 'First-aid kit', unit: 'unit', icon: '🩹', cat: 'med', price: 200, space: 1, heal: 35, desc: 'Used when treating: restores 35 health.' },
    antibiotic:{ gi: 'syringe', name: 'Antibiotics', unit: 'box', icon: '💉', cat: 'med', price: 150, space: 1, desc: 'Cures wound infections. Prescription only: pharmacies sell 2 boxes at a time.' },
    coldmed:  { gi: 'medicine-pills', name: 'Common medicine', unit: 'box', icon: '💊', cat: 'med', price: 60, space: 1, heal: 12, desc: 'Cold and fever pills: treat illness, restore 12 health.' },
    bat:      { gi: 'baseball-bat', name: 'Baseball bat', unit: 'unit', icon: '🏏', cat: 'weapon', price: 120, space: 1, weapon: 3, desc: 'Melee, combat +3.' },
    axe:      { gi: 'fire-axe', name: 'Fire axe', unit: 'unit', icon: '🪓', cat: 'weapon', price: 350, space: 1, weapon: 5, desc: 'Melee, combat +5.' },
    crossbow: { gi: 'crossbow', name: 'Compound crossbow', unit: 'unit', icon: '🏹', cat: 'weapon', price: 2800, space: 1, weapon: 10, ranged: 'bolts', desc: 'Ranged, combat +10, uses bolts (you recover half). Without bolts it\'s just a club.' },
    flashlight:{ gi: 'flashlight', name: 'Flashlight', unit: 'unit', icon: '🔦', cat: 'tool', price: 150, space: 1, desc: 'Scavenging power +6.' },
    radio:    { gi: 'pocket-radio', name: 'Shortwave radio', unit: 'unit', icon: '📻', cat: 'tool', price: 1800, space: 1, desc: 'After the outbreak you can use "Radio contact" to listen for military broadcasts.' },
    board:    { gi: 'planks', name: 'Boards & nails', unit: 'set', icon: '🪵', cat: 'build', price: 200, space: 2, mat: 6, desc: 'For reinforcing doors and windows: defense +6 per set.' },
    steel:    { gi: 'metal-plate', name: 'Steel plate', unit: 'sheet', icon: '🔩', cat: 'build', price: 700, space: 3, mat: 10, desc: 'Heavy reinforcement: defense +10 per sheet.' },
    wire:     { gi: 'barbed-wire', name: 'Barbed wire', unit: 'roll', icon: '➰', cat: 'build', price: 400, space: 2, def: 4, desc: 'Laid around the perimeter: defense +4 per roll (up to 5 rolls count).' },
    generator:{ gi: 'power-generator', name: 'Diesel generator', unit: 'unit', icon: '⚙️', cat: 'energy', price: 5000, space: 3, desc: 'You need it to turn diesel into power.' },
    diesel:   { gi: 'jerrycan', name: 'Diesel', unit: 'jug', icon: '⛽', cat: 'energy', price: 450, space: 2, power: 4, desc: 'Needs a generator; 1 barrel powers 4 days.' },
    solar:    { gi: 'solar-power', name: 'Solar panel', unit: 'sheet', icon: '☀️', cat: 'energy', price: 8000, space: 2, desc: 'Steady power for 1 day, every day (up to 2 panels count). Set it and forget it.' },
    battery:  { gi: 'car-battery', name: 'Car battery', unit: 'sheet', icon: '🔋', cat: 'energy', price: 250, space: 1, power: 1, desc: 'No generator needed; powers 1 day.' },
    seeds:    { gi: 'sprout', name: 'Vegetable seeds', unit: 'pack', icon: '🌱', cat: 'misc', price: 100, space: 1, desc: 'Needs a yard to plant. A must for building a base.' },
    tissue:   { gi: 'paper-bag-folded', name: 'Toiletries', unit: 'pack', icon: '🧻', cat: 'misc', price: 120, space: 1, moraleUse: 6, desc: 'Tissues, toothpaste, pads... used automatically when morale is low: morale +6.' },
    cigarette:{ gi: 'cigarette', name: 'Liquor & cigarettes', unit: 'carton', icon: '🚬', cat: 'misc', price: 400, space: 1, moraleUse: 10, desc: 'Hard currency after the end: tradable, and a morale boost of +10.' },
    // ---- 第二批物资 ----
    instant_rice: { gi: 'rice-cooker', name: 'Self-heating rice', unit: 'box', icon: '🍛', cat: 'food', price: 220, space: 1, food: 6, desc: '6 food portions: hot rice without a fire.' },
    honey:     { gi: 'honey-jar', name: 'Honey', unit: 'jar', icon: '🍯', cat: 'food', price: 110, space: 1, food: 4, morale: 1, desc: 'Never spoils. 4 food portions, morale +1 when opened.' },
    coffee:    { gi: 'coffee-mug', name: 'Instant coffee', unit: 'box', icon: '☕', cat: 'misc', price: 70, space: 1, moraleUse: 5, desc: 'Brewed automatically when morale is low: morale +5.' },
    veg:       { gi: 'egg-clutch', name: 'Fresh vegetables, meat and eggs', unit: 'pack', icon: '🥬', cat: 'food', price: 80, space: 1, fresh: 6, food: 6, desc: 'One pack feeds 6 person-days. Eating it raises health and morale; it goes in the fridge and takes no storage space, but spoils within days (best bought on prep day 4 or 5).' },
    serum:     { gi: 'vial', name: 'Immune serum', unit: 'unit', icon: '🧪', cat: 'med', price: 800, space: 1, desc: 'The best medicine: cures infection and restores 40 health. Needs refrigeration; ruined after 3 days without power.' },
    vitamin:   { gi: 'pill', name: 'Multivitamins', unit: 'bottle', icon: '💊', cat: 'med', price: 90, space: 1, desc: 'While you have them, the whole team gains +2 health a day (one bottle lasts 6 days).' },
    painkiller:{ gi: 'pill-drop', name: 'Painkillers', unit: 'box', icon: '💊', cat: 'med', price: 100, space: 1, heal: 20, desc: 'Used when treating: restores 20 health.' },
    gasmask:   { gi: 'gas-mask', name: 'Gas mask', unit: 'unit', icon: '😷', cat: 'tool', price: 600, space: 1, desc: 'Scavenging hospitals and labs is 20% less dangerous; halves the infection chance when hurt outside.' },
    armor:     { gi: 'kevlar-vest', name: 'Stab vest', unit: 'unit', icon: '🦺', cat: 'tool', price: 1200, space: 1, desc: 'Worn: damage you take -30%.' },
    walkie:    { gi: 'walkie-talkie', name: 'Walkie-talkie', unit: 'pair', icon: '📟', cat: 'tool', price: 500, space: 1, desc: 'Stay in touch with home while out: scavenging power +5, find survivors more easily.' },
    drone:     { gi: 'delivery-drone', name: 'Camera drone', unit: 'unit', icon: '🛸', cat: 'tool', price: 2600, space: 1, desc: 'Scouts tonight\'s horde size every morning; scavenging danger -10%.' },
    spear:     { gi: 'spear-hook', name: 'Steel-pipe spear', unit: 'unit', icon: '🔱', cat: 'weapon', price: 150, space: 1, weapon: 4, reach: 14, desc: 'Melee, combat +4. Long reach: can stab zombies outside the wall through the fence.' },
    nailtrap:  { gi: 'caltrops', name: 'Spike board', unit: 'sheet', icon: '📌', cat: 'build', price: 250, space: 1, def: 3, desc: 'Laid on the road in night fights to cripple zombies: defense +3 each (up to 5 count).' },
    fireext:   { gi: 'fire-extinguisher', name: 'Fire extinguisher', unit: 'unit', icon: '🧯', cat: 'tool', price: 260, space: 1, desc: 'Puts out fires; in night fights its white cloud briefly blinds zombies.' },
    sleepbag:  { gi: 'sleeping-bag', name: 'Sleeping bag', unit: 'unit', icon: '🛌', cat: 'misc', price: 260, space: 1, desc: 'In a cold snap, each sleeping bag keeps 2 people from frostbite.' },
    stove:     { gi: 'gas-stove', name: 'Camping stove + gas', unit: 'set', icon: '🔥', cat: 'energy', price: 320, space: 1, desc: 'Hot meals: morale +2 a day (one set lasts 6 days).' },
    lantern:   { gi: 'lantern', name: 'Camping lantern', unit: 'unit', icon: '🏮', cat: 'energy', price: 180, space: 1, desc: 'Light even without power, so nights aren\'t pitch black (each lasts 5 days).' },
    chicken:   { gi: 'chicken', name: 'Laying hen', unit: 'unit', icon: '🐔', cat: 'misc', price: 150, space: 1, desc: 'Needs a yard: every 2 hens lay 1 portion of eggs a day (up to 6 hens count).' },
    raincollector: { gi: 'water-tank', name: 'Rain barrel', unit: 'unit', icon: '🛢️', cat: 'water', price: 800, space: 2, desc: 'Collects 1 portion of rainwater a day (up to 2 count), 6 more when it rains.' },
    // ---- 弹药、枪、近战、防御装备 ----
    bolts:     { gi: 'arrow-cluster', name: 'Crossbow bolts', unit: 'bundle', icon: '🏹', cat: 'weapon', price: 120, space: 1, ammo: 12, desc: '12 bolts per bundle. Used by crossbows and the repeating crossbow; you recover half after a fight.' },
    ammo:      { gi: 'bullets', name: 'Ammo', unit: 'box', icon: '🔫', cat: 'weapon', price: 2000, space: 1, ammo: 20, desc: '20 rounds per box, for both pistols and shotguns. You can\'t buy it legally before the end.' },
    pistol:    { gi: 'pistol-gun', name: 'Pistol', unit: 'unit', icon: '🔫', cat: 'weapon', price: 30000, space: 1, weapon: 12, ranged: 'ammo', desc: 'Ranged, combat +12, uses ammo. Without ammo you can only pistol-whip.' },
    shotgun:   { gi: 'shotgun', name: 'Shotgun', unit: 'unit', icon: '🔫', cat: 'weapon', price: 50000, space: 1, weapon: 16, ranged: 'ammo', spread: true, desc: 'Ranged, combat +16, hits a whole cluster per shot, uses ammo.' },
    machete:   { gi: 'machete', name: 'Machete', unit: 'unit', icon: '🔪', cat: 'weapon', price: 280, space: 1, weapon: 6, desc: 'Melee, combat +6.' },
    barricade: { gi: 'spiked-fence', name: 'Barricade', unit: 'unit', icon: '🚧', cat: 'build', price: 450, space: 3, desc: 'Blocks a lane in night fights; zombies have to hack through it first (up to 3; gone once destroyed).' },
    firetrap:  { gi: 'fire-bowl', name: 'Fire trap', unit: 'unit', icon: '🔥', cat: 'build', price: 380, space: 1, desc: 'A fuel drum with a fuse: ignites as the horde passes (single use, up to 3 per night).' },
    // ---- 天灾物资 / 硬通货 ----
    raincoat:  { gi: 'umbrella', name: 'Raincoat & boots', unit: 'set', icon: '🧥', cat: 'tool', price: 90, space: 1, desc: 'No acid burns when going out in acid rain; one set protects one person.' },
    firewood:  { gi: 'wood-pile', name: 'Charcoal', unit: 'box', icon: '🪵', cat: 'energy', price: 160, space: 1, desc: 'Burn it for heat in deep cold: one box keeps the whole house warm for 2 nights, no power needed.' },
    parts:    { gi: 'toolbox', name: 'Parts', unit: 'box', icon: '⚙️', cat: 'tool', price: 300, space: 1, desc: 'Gears, bearings, wire, screws... everything you need to repair generators, solar panels and weapons.' },
    scrap:    { gi: 'trash-can', name: 'Scrap', unit: 'pile', icon: '♻️', cat: 'build', price: 60, space: 1, desc: 'Scrap iron, broken wood, bits of wire... collect enough and turn it into planks, steel or parts (tap it to process). Kept in the materials yard, so it takes no warehouse space.' },
    cement:   { gi: 'brick-wall', name: 'Cement', unit: 'bag', icon: '🪨', cat: 'build', price: 400, space: 2, desc: 'Advanced building material: needed to take the shelter to Level 4 and beyond. A cement kiln can make it; the Ark Traders and the safe zone trade it too.' },
    pickle:   { gi: 'bowl-of-rice', name: 'Pickles', unit: 'jar', icon: '🥬', cat: 'food', price: 40, space: 1, food: 4, desc: 'From the pickling jars: 4 food portions, never spoils.' },
    gold:      { gi: 'gold-bar', name: 'Gold bar', unit: 'unit', icon: '🪙', cat: 'misc', price: 30000, space: 1, desc: '50 g per bar. You can\'t eat or drink it after the end, but caravans, the black market and core dealers all accept it.' },
  };

  const CAT_NAMES = { food: 'Food', water: 'Water', med: 'Medicine', weapon: 'Weapons', tool: 'Tools', build: 'Building', energy: 'Energy', misc: 'Misc' };
  const CAT_ORDER = ['food', 'water', 'med', 'weapon', 'tool', 'build', 'energy', 'misc'];

  // ---------- 商店 ----------
  const STORES = {
    market:   { name: 'Huimin Supermarket', icon: '🛒', slots: 2, stamina: 10, desc: 'Food, water, toiletries',
      items: ['noodle', 'rice', 'instant_rice', 'can', 'hotpot', 'meat', 'honey', 'veg', 'candy', 'coffee', 'water', 'bucket', 'tissue', 'cigarette', 'raincoat', 'stove', 'lantern', 'battery'] },
    pharmacy: { name: 'Renxin Pharmacy', icon: '💊', slots: 1, stamina: 5, desc: 'Medicine, purification tablets', limits: { antibiotic: 2, serum: 2 },
      items: ['firstaid', 'antibiotic', 'serum', 'painkiller', 'coldmed', 'vitamin', 'tablet'] },
    hardware: { name: 'Xinda Hardware & Building Supplies', icon: '🔨', slots: 2, stamina: 15, desc: 'Building materials, tools, weapons',
      items: ['board', 'steel', 'wire', 'nailtrap', 'barricade', 'firetrap', 'bat', 'spear', 'machete', 'axe', 'fireext', 'raincollector', 'firewood', 'flashlight', 'battery', 'parts'] },
    outdoor:  { name: 'Wild Trail Outdoor Store', icon: '🏕️', slots: 2, stamina: 10, desc: 'Generators, purifiers, crossbows',
      items: ['biscuit', 'tablet', 'purifier', 'crossbow', 'bolts', 'flashlight', 'gasmask', 'raincoat', 'sleepbag', 'firewood', 'stove', 'lantern', 'radio', 'generator', 'diesel', 'solar', 'seeds'] },
    wholesale:{ name: 'Suburban Wholesale Market', icon: '🚚', slots: 3, stamina: 20, mult: 0.7, big: true, desc: '30% off bulk buys; needs a truck or pickup',
      items: ['noodle', 'rice', 'instant_rice', 'can', 'meat', 'biscuit', 'veg', 'water', 'bucket', 'tissue', 'cigarette', 'board', 'seeds'] },
    military: { name: 'Veteran\'s Surplus', icon: '🪖', slots: 2, stamina: 10, desc: 'A shop with no sign upstairs: armor, walkie-talkies, blades',
      items: ['gasmask', 'armor', 'walkie', 'machete', 'spear', 'crossbow', 'bolts', 'sleepbag', 'flashlight'] },
    farm:     { name: 'Suburban Farm Supply', icon: '🐔', slots: 2, stamina: 15, desc: 'Seeds, hens, rain barrels, grain',
      items: ['seeds', 'chicken', 'raincollector', 'firewood', 'honey', 'rice', 'meat', 'veg'] },
    digital:  { name: 'Huaqiang Electronics Mall', icon: '📡', slots: 2, stamina: 5, desc: 'Drones, walkie-talkies, radios, solar',
      items: ['drone', 'walkie', 'radio', 'battery', 'lantern', 'solar'] },
    gold:     { name: 'Lao Feng Xiang Jewelers', icon: '💍', slots: 1, stamina: 0, desc: 'Gold bars: the clerk looks at you like you\'re crazy',
      items: ['gold'] },
    online:   { name: 'Online shopping', icon: '📦', slots: 1, stamina: 0, mult: 1.05, online: true, desc: 'Delivered in two days; buy anything if you have the money and the room',
      items: ['noodle', 'instant_rice', 'can', 'biscuit', 'hotpot', 'water', 'bucket', 'candy', 'coffee', 'tissue', 'firstaid', 'coldmed', 'vitamin', 'raincoat', 'sleepbag', 'firewood', 'lantern', 'flashlight', 'battery', 'board', 'wire', 'seeds'] },
  };

  // ---------- 安全屋 ----------
  // zMult 夜袭丧尸强度倍率；scavMult 搜刮危险倍率；water/food 每天自产；morale 每天士气；fortMult 加固效果；scavStam 外出多耗体力
  // pay：rent 租一年 / buy 买下 / fix 租下再改造 / fix2 修缮加搬家（都是一次付清）
  const PAY = { rent: 'One-year rent', buy: 'Purchase', fix: 'Lease + refit', fix2: 'Repairs + moving' };
  const SHELTERS = {
    apartment: { name: 'Old two-bedroom flat', icon: '🏢', beds: 3, def: 10, cap: 40, desc: '6 th floor, old rusty window bars.', perk: 'Close to the shops, everything\'s convenient' },
    villa:     { name: 'Suburban house with a yard', icon: '🏡', beds: 6, def: 18, cap: 100, yard: true, pay: 'rent', cost: 180000, slots: 6, desc: 'A walled house with a yard where you can grow vegetables. ¥15,000 a month — ¥180,000 for a year.', perk: 'Has a yard: grow vegetables, keep hens' },
    bunker:    { name: 'Civil-defense bunker', icon: '🛖', beds: 6, def: 32, cap: 220, pay: 'fix', cost: 600000, slots: 8, powerExtra: 2, noFarm: true, desc: 'Rent a two-level civil-defense shelter and have a crew renovate it overnight: ¥600,000 in all. Ventilation and lighting use 2 extra power per day, and nothing grows underground without sunlight.', perk: 'Best defense, biggest storage; uses 2 extra power per day, no farming' },
    farmhouse: { name: 'Old village house', icon: '🛖', beds: 5, def: 14, cap: 90, yard: true, pay: 'fix2', cost: 50000, slots: 8, zMult: 0.8, scavMult: 1.15, water: 2, desc: 'Your family\'s old house 80 km out of town, with a yard and a well. Repairs and moving cost ¥50,000.', perk: 'Remote: 20% fewer zombies; the well gives +2 water a day; but it\'s far from the city, so scavenging is riskier' },
    factory:   { name: 'Abandoned factory', icon: '🏭', beds: 6, def: 26, cap: 180, pay: 'rent', cost: 300000, slots: 6, zMult: 1.1, fortMult: 1.3, desc: 'A bankrupt machine factory on the outskirts: over 2,000 m² of workshop floor and high walls. ¥300,000 for a year.', perk: 'Big warehouse; fortifying in the workshop is +30% effective; lots of zombies in the industrial zone 10%' },
    boat:      { name: 'Fishing boat on the river', icon: '🚢', beds: 3, def: 22, cap: 40, pay: 'buy', cost: 380000, slots: 5, zMult: 0.7, scavMult: 1.1, scavStam: 15, water: 3, food: 2, morale: -1, desc: 'Buy a used steel-hulled fishing boat from the fishermen (¥380,000) and anchor it mid-river. Zombies can\'t swim.', perk: '30% fewer zombies, and they have to wade; fishing +2 food a day, river water +3 water; cramped cabin -1 morale a day, rowing ashore to scavenge costs more stamina' },
    tower:     { name: 'High-rise penthouse', icon: '🏙️', beds: 4, def: 20, cap: 80, pay: 'rent', cost: 480000, slots: 6, zMult: 0.75, scavStam: 10, water: 1, solarBonus: 1, desc: 'A 32-story penthouse duplex (worth ¥8 million). The owner is rushing abroad: ¥40,000 a month, ¥480,000 for a year.', perk: '25% fewer zombies; a sunny rooftop: each solar panel makes 1 more power; rainwater +1; climbing the stairs to go out costs more stamina' },
  };

  // 一次性改造（搬家后作废）
  const UPGRADES = {
    door:    { name: 'Install a security door', icon: '🚪', cost: 6000, slots: 2, def: 12, desc: 'Grade-A security door, defense +12' },
    bars:    { name: 'Add iron bars', icon: '🧱', cost: 5000, slots: 3, def: 10, desc: 'Weld steel bars over every window, defense +10' },
    camera:  { name: 'Cameras + alarm', icon: '📹', cost: 3500, slots: 2, def: 5, desc: 'Defense +5, spot raiders before they arrive' },
    shelves: { name: 'Storage shelving', icon: '🗄️', cost: 2000, slots: 2, cap: 15, desc: 'Warehouse +15 slots' },
    tank:    { name: 'Fill a water tank', icon: '🛢️', cost: 3000, slots: 2, water: 24, desc: 'Install a 1-ton tank and fill it: +24 water (takes no warehouse space)' },
    sandbag: { name: 'Sandbag wall', icon: '🧱', cost: 1500, slots: 2, def: 10, desc: 'A ring of sandbags at the door: wall durability +10' },
    holes:   { name: 'Cut firing slits', icon: '🎯', cost: 2500, slots: 2, gear: 6, desc: 'Ranged weapon (crossbow, gun) damage +25%' },
    searchlight: { name: 'Set up a searchlight', icon: '🔦', cost: 3000, slots: 1, gear: 5, desc: 'Needs power: night fights aren\'t pitch black anymore, accuracy goes up' },
    efence:  { name: 'Electric fence', icon: '⚡', cost: 8000, slots: 3, gear: 10, desc: 'Needs power: zombies at the wall keep getting shocked (useless in a blackout)' },
    turret:  { name: 'Homemade repeating crossbow', icon: '🏹', cost: 6000, slots: 3, gear: 10, desc: 'An automatic repeating crossbow, uses bolts (you recover half)' },
    storeroom: { name: 'Expand the storeroom', icon: '🏗️', cost: 50000, slots: 4, cap: 40, desc: 'Have a crew knock out the partitions and build shelves: warehouse +40 slots' },
    blastdoor: { name: 'Custom blast door', icon: '🛡️', cost: 30000, slots: 3, def: 20, desc: 'The same steel blast door used in civil-defense works: defense +20' },
  };

  // ---------- 人物 ----------
  const NPCS = {
    mom:      { name: 'Mom', icon: '👩', rel: 'Family', trust: 45, slots: 2, borrow: 30000, borrowBelieved: 100000,
      desc: 'Lives in an old neighborhood in the west of the city and calls every day to ask if you\'ve eaten.', member: { hp: 80, combat: 1, skill: 'cook' }, bring: { rice: 1, meat: 1 } },
    dad:      { name: 'Dad', icon: '👨', rel: 'Family', trust: 25, slots: 2,
      desc: 'A retired fitter. Stubborn. Only trusts the state news.', member: { hp: 90, combat: 2, skill: 'handy' }, bring: { board: 2 } },
    ajie:     { name: 'A-Jie', icon: '🧑‍🔧', rel: 'Childhood friend', trust: 50, slots: 1, borrow: 30000,
      desc: 'Your childhood friend who runs an auto repair shop. Loyal to a fault, owns a pickup.', member: { hp: 100, combat: 3, skill: 'mechanic' }, bring: { diesel: 1 } },
    linxiao:  { name: 'Lin Xiao', icon: '👩‍⚕️', rel: 'College classmate', trust: 30, slots: 2,
      desc: 'An ER doctor at the No. 2 City Hospital. Rational type.', member: { hp: 85, combat: 1, skill: 'medic' }, bring: { firstaid: 2, antibiotic: 2 } },
    zhou:     { name: 'Uncle Zhou', icon: '🎖️', rel: 'Neighbor across the hall', trust: 35, slots: 1,
      desc: 'An army veteran. Doesn\'t say much, sharp eyes.', member: { hp: 100, combat: 5, skill: 'soldier' }, bring: { axe: 1 } },
    uncle:    { name: 'Second Uncle', icon: '🧔', rel: 'Relative', trust: 5, slots: 2, borrow: 5000, mocker: true,
      desc: 'Wang Jianguo, the self-appointed "life coach" of the family group chat who loves lecturing the younger ones.', member: { hp: 90, combat: 2, skill: null } },
    zhangwei: { name: 'Zhang Wei', icon: '🤓', rel: 'Coworker', trust: 10, slots: 1, mocker: true,
      desc: 'The coworker at the next desk. A gossip who loves watching other people fail.', member: { hp: 80, combat: 1, skill: 'tech' } },
  };

  const SKILLS = {
    cook: 'Cooking: daily morale +3',
    handy: 'Handy: fortifying effect +50%',
    mechanic: 'Mechanic: diesel lasts 1 day longer, scavenging power +5',
    medic: 'Medic: heals the injured every day, medicine effect +50%',
    soldier: 'Veteran: night defense +8',
    tech: 'Tech: radio contact progress doubled',
    farmer: 'Farmer: the vegetable plot makes 2 more food a day',
  };

  // 末日中可以救到的幸存者
  const SURVIVORS = [
    { name: 'Da Zhuang', icon: '💪', hp: 110, combat: 4, skill: null, desc: 'Fitness trainer' },
    { name: 'Su Qing', icon: '👩‍🍳', hp: 80, combat: 1, skill: 'cook', desc: 'Private chef' },
    { name: 'Old Ma', icon: '👷', hp: 95, combat: 3, skill: 'handy', desc: 'Construction worker' },
    { name: 'Xiao Ya', icon: '👩‍🎓', hp: 80, combat: 1, skill: 'medic', desc: 'Medical student' },
    { name: 'A-Feng', icon: '🧑‍🚒', hp: 100, combat: 4, skill: null, desc: 'Firefighter' },
    { name: 'A-Qiang', icon: '🧑‍🌾', hp: 95, combat: 2, skill: 'farmer', desc: 'Suburban vegetable farmer' },
    { name: 'Leo', icon: '🧑‍💻', hp: 80, combat: 1, skill: 'tech', desc: 'Radio hobbyist' },
    { name: 'Officer Liu', icon: '👮', hp: 100, combat: 5, skill: 'soldier', desc: 'Local police officer' },
    { name: 'Xiao Mi', icon: '🧒', hp: 60, combat: 0, skill: null, desc: 'A lost primary-school kid' },
  ];

  // ---------- 系统商城 ----------
  // cat：分类；prepOnly：只在准备期可买；survOnly：只在生存期可买；need：要先买过哪一件；limit：最多购买次数
  const SHOP_CATS = [['all', 'All'], ['supply', 'Supplies'], ['ability', 'Abilities'], ['space', 'Space'], ['intel', 'Intel'], ['special', 'Special'], ['core', 'Cores']];
  const SHOP = [
    // ---- 补给（消耗品，可以反复买） ----
    { id: 'gift',    cat: 'supply', name: 'Starter pack', icon: '🎁', price: 20, limit: 3, desc: 'Canned meat ×2, bottled water ×2, first-aid kit ×1 (needs 5 slots)' },
    { id: 'ration',  cat: 'supply', name: 'System rations', icon: '🍱', price: 25, limit: 99, daily: 1, desc: '10 portions of food straight into your reserves (no storage space). Once per day' },
    { id: 'aqua',    cat: 'supply', name: 'System water', icon: '💧', price: 20, limit: 99, daily: 1, desc: '10 portions of water straight into your reserves (no storage space). Once per day' },
    { id: 'ammopack',cat: 'supply', name: 'Ammo resupply', icon: '🎯', price: 45, limit: 99, desc: '20 rounds + 12 bolts (loose, no warehouse space)' },
    { id: 'box',     cat: 'supply', name: 'Mystery box', icon: '📦', price: 35, limit: 20, desc: 'A random item: could be a box of noodles, could be a shotgun' },
    { id: 'repair',  cat: 'supply', name: 'Total repair', icon: '🔧', price: 40, limit: 6, survOnly: true, desc: 'Every bit of damage to your safehouse fixed instantly' },
    { id: 'stealth', cat: 'supply', name: 'Scent blocker', icon: '🧴', price: 45, limit: 4, survOnly: true, desc: 'Hides your base\'s scent: zombie strength -30% tonight (1 bottle per day)' },
    // ---- 能力（永久） ----
    { id: 'talk',    cat: 'ability', name: 'Silver tongue', icon: '🗣️', price: 50, limit: 1, desc: 'Persuasion success rate with family and friends +25%' },
    { id: 'body',    cat: 'ability', name: 'Body enhancement', icon: '💪', price: 60, limit: 2, desc: 'Max stamina +25, max health +20' },
    { id: 'combat',  cat: 'ability', name: 'Fighting instinct', icon: '🥋', price: 90, limit: 1, desc: 'Your own combat +6' },
    { id: 'scavenger', cat: 'ability', name: 'Scavenger\'s eye', icon: '👁️', price: 90, limit: 1, desc: 'Scavenging loot +30%: you always spot the corners others missed' },
    { id: 'heal',    cat: 'ability', name: 'Healing aura', icon: '💚', price: 110, limit: 1, desc: 'The whole team heals 6 health a day after the outbreak' },
    { id: 'leader',  cat: 'ability', name: 'Leader\'s aura', icon: '👑', price: 120, limit: 1, desc: 'Whole team loyalty +2 per day: united, you can move mountains' },
    { id: 'barrier', cat: 'ability', name: 'Barrier shield', icon: '🛡️', price: 220, limit: 1, desc: 'Safehouse defense +25' },
    // ---- 随身空间 ----
    { id: 'space',   cat: 'space', name: 'Pocket space', icon: '🌀', price: 150, limit: 1, desc: 'Warehouse +50 slots; supplies in the space can\'t be robbed or destroyed' },
    { id: 'space2',  cat: 'space', name: 'Space expansion', icon: '🌀', price: 90, limit: 2, need: 'space', desc: 'Pocket space another +40 slots' },
    { id: 'freeze',  cat: 'space', name: 'Time stasis', icon: '⏸️', price: 60, limit: 1, need: 'space', desc: 'Time stops inside the space: food never spoils and rats can\'t get in' },
    { id: 'spring',  cat: 'space', name: 'Spirit spring', icon: '⛲', price: 140, limit: 1, need: 'space', desc: 'A spring wells up inside the space: +3 water a day, whole team health +3' },
    // ---- 情报 ----
    { id: 'radar',   cat: 'intel', name: 'Doomsday Radar', icon: '📡', price: 100, limit: 1, desc: 'Radar level 2: see hordes, tonight\'s zombie strength and survivors\' life signals; scavenging danger -25%' },
    { id: 'radar3',  cat: 'intel', name: 'Radar · Omniscient mode', icon: '🛰️', price: 150, limit: 1, need: 'radar', desc: 'Radar level 3: picks up hidden caches, disaster fronts and suspicious signals inside your base' },
    { id: 'appraise',cat: 'intel', name: 'Character appraisal card', icon: '🔍', price: 30, limit: 8, desc: 'See through one teammate\'s true nature and loyalty' },
    { id: 'forecast',cat: 'intel', name: 'Disaster forecast', icon: '🌪️', price: 50, limit: 1, desc: 'Know in advance when every disaster (acid rain, deep freeze, heatwave) will hit' },
    { id: 'mind',    cat: 'intel', name: 'Mind reading', icon: '🧠', price: 160, limit: 1, desc: 'See everyone\'s nature and loyalty at a glance, including people who join later' },
    // ---- 特殊 ----
    { id: 'credit',  cat: 'special', name: 'System credit line', icon: '💳', price: 45, limit: 2, prepOnly: true, desc: '¥40,000 appears out of thin air. Money? It\'s waste paper after the end.' },
    { id: 'timecard',cat: 'special', name: 'Time pause card', icon: '⏳', price: 40, limit: 4, prepOnly: true, desc: '3 extra hours today (1 card per day)' },
    { id: 'lottery', cat: 'special', name: 'Lottery number foresight', icon: '🎰', price: 70, limit: 1, prepOnly: true, desc: 'Drawn tonight, paid out tomorrow morning ¥100,000' },
    { id: 'signin',  cat: 'special', name: 'Supply check-in card', icon: '📅', price: 120, limit: 1, desc: '2 food + 2 water delivered automatically every day after the outbreak' },
    { id: 'toolkit', cat: 'special', name: 'Repair toolkit', icon: '🧰', price: 120, limit: 1, desc: 'Devices and weapons wear 25% slower; each repair restores an extra 20%' },
    { id: 'puppet',  cat: 'special', name: 'Stand-in puppet', icon: '🪆', price: 200, limit: 1, desc: 'When the Host takes a fatal blow, the puppet breaks instead, once (restores 40 health)' },
    { id: 'truth',   cat: 'special', name: 'Access Shard', icon: '🧩', price: 300, limit: 1, desc: '??? (System: is the Host sure they want to know?)' },
  ];

  // ---------- 准备期每日系统任务 ----------
  // target(day) 生成目标值；check(s, ds, t) 判断完成；cond(s) 是否可出现
  const TASKS = [
    { id: 'food', reward: d => 20 + d * 5, target: d => [15, 25, 35, 40, 40][d - 1],
      text: t => `Stock up ${t} food portions today`, check: (s, ds, t) => ds.food >= t },
    { id: 'water', reward: d => 18 + d * 4, target: d => [10, 15, 20, 25, 25][d - 1],
      text: t => `Stock up ${t} water portions today`, check: (s, ds, t) => ds.water >= t },
    { id: 'raise', reward: d => 30 + d * 3, target: d => [20000, 30000, 50000, 50000, 30000][d - 1],
      text: t => `Raise ${t / 10000} ×¥10k today`, check: (s, ds, t) => ds.raised >= t },
    { id: 'persuade', reward: () => 50, target: () => 1, cond: s => Object.keys(s.npcs).some(k => !s.npcs[k].believed && !NPCS[k].mocker),
      text: () => 'Convince a friend or relative the end is coming', check: (s, ds) => ds.persuaded >= 1 },
    { id: 'contact', reward: () => 20, target: () => 2,
      text: t => `Contact ${t} ${(t) == 1 ? 'friend' : 'friends'} or relatives today`, check: (s, ds, t) => ds.contacts >= t },
    { id: 'fort', reward: () => 35, target: d => (d < 3 ? 10 : 15),
      text: t => `Raise safehouse defense today by ${t} ${(t) == 1 ? 'point' : 'points'}`, check: (s, ds, t) => ds.def >= t },
    { id: 'train', reward: () => 20, target: () => 1,
      text: () => 'Do a workout or learn a skill', check: (s, ds) => ds.trained >= 1 },
    { id: 'meds', reward: () => 25, target: () => 3,
      text: t => `Buy at least ${t} medical items`, check: (s, ds, t) => ds.meds >= t },
    { id: 'weapon', reward: () => 20, target: () => 1,
      text: () => 'Get a weapon', check: (s, ds) => ds.weapons >= 1 },
    { id: 'storage', reward: () => 30, target: () => 60, cond: s => s._usage < 0.6,
      text: t => `Fill the warehouse to ${t}%`, check: s => s._usage >= 0.6 },
    { id: 'power', reward: () => 40, target: () => 1, cond: s => !s.inv.generator && !s.inv.solar,
      text: () => 'Get a steady power source (generator or solar panel)', check: s => (s.inv.generator || 0) + (s.inv.solar || 0) > 0 },
    { id: 'bulk', reward: () => 30, target: () => 1,
      text: () => 'Make a bulk purchase at the wholesale market', check: (s, ds) => ds.wholesale >= 1 },
    { id: 'move', reward: () => 60, target: () => 1, cond: s => s.shelter.id === 'apartment' && s.day <= 4,
      text: () => 'Move to a safer base', check: s => s.shelter.id !== 'apartment' },
    { id: 'spend', reward: () => 25, target: d => (d < 3 ? 15000 : 25000),
      text: t => `Spend ${t / 10000} ×¥10k today (you won't need it later anyway)`, check: (s, ds, t) => ds.spent >= t },
    { id: 'quit', reward: () => 15, target: () => 1, cond: s => s.job === 'employed',
      text: () => 'Hand your boss your resignation', check: s => s.job !== 'employed' },
    { id: 'online', reward: () => 15, target: () => 1, cond: s => s.day <= 3,
      text: () => 'Place an online order', check: (s, ds) => ds.online >= 1 },
  ];
  const FIXED_TASKS = { 1: ['food', 'raise', 'contact'] };

  // ---------- 生存期系统任务（3 天内完成） ----------
  const STASKS = [
    { id: 'nights', reward: 40, text: 'Hold 3 nights in a row', start: s => 0, check: (s, b) => s.streak >= 3 },
    { id: 'rescue', reward: 50, text: 'Rescue a survivor', start: s => s.stats.rescued, check: (s, b) => s.stats.rescued > b },
    { id: 'scav', reward: 30, text: 'Go scavenging 2 times', start: s => s.stats.scavs, check: (s, b) => s.stats.scavs >= b + 2 },
    { id: 'def', reward: 35, text: 'Raise defense by 15', start: (s, G) => G.defense(), textf: b => `Raise defense to ${b + 15}`, check: (s, b, G) => G.defense() >= b + 15 },
    { id: 'healthy', reward: 30, text: 'Keep everyone\'s health above 60', start: () => 0, check: s => s.hp >= 60 && s.team.every(m => m.hp >= 60) },
    { id: 'stock', reward: 30, text: 'Get your food reserves to 40 portions', start: () => 0, check: (s, b, G) => G.foodTotal() >= 40 },    // 第二幕以后
    { id: 'build', reward: 40, text: 'Finish one base building project', need: s => s.sDay >= 6, start: s => s.stats.builds || 0, check: (s, b) => (s.stats.builds || 0) > b },
    { id: 'craft', reward: 30, text: 'Make 3 things in the workshop', need: s => !!(s.builds && s.builds.workshop), start: s => s.stats.crafts || 0, check: (s, b) => (s.stats.crafts || 0) >= b + 3 },
    { id: 'trade', reward: 30, text: 'Make 2 trades at the black market', need: s => !!s.flags.marketKnown, start: s => s.stats.trades || 0, check: (s, b) => (s.stats.trades || 0) >= b + 2 },
    { id: 'kills', reward: 40, text: 'Kill 60 zombies', need: s => s.sDay >= 10, start: s => s.stats.kills, textf: () => 'Kill 60 zombies', check: (s, b) => s.stats.kills >= b + 60 },
    { id: 'cores', reward: 45, text: 'Get 3 cores', need: s => s.sDay >= 12, start: s => s.stats.cores || 0, check: (s, b) => (s.stats.cores || 0) >= b + 3 },
    { id: 'morale', reward: 30, text: 'Keep morale above 70', start: () => 0, check: s => s.morale >= 70 },
    { id: 'research', reward: 50, text: 'Vaccine research progress +15%', need: s => !!s.flags.cureLab && !s.flags.cure, start: s => s.cure || 0, check: (s, b) => (s.cure || 0) >= b + 15 },
  ];

  // ---------- 外出搜刮地点 ----------
  const SCAV = {
    shop:      { name: 'Neighborhood corner store', icon: '🏪', danger: 12, ap: 1, unlock: 1, food: [2, 5], water: [2, 4], decay: 0.04,
      loot: [['candy', 0, 1], ['battery', 0, 1], ['tissue', 0, 1]], desc: 'Close, low danger, not much stock' },
    super:     { name: 'Big supermarket', icon: '🛒', danger: 26, ap: 1, unlock: 2, food: [5, 12], water: [3, 8], decay: 0.05,
      loot: [['can', 0, 2], ['hotpot', 0, 1], ['instant_rice', 0, 1], ['coffee', 0, 1], ['tissue', 0, 1], ['cigarette', 0, 1]], desc: 'Lots of supplies, lots of zombies' },
    clinic:    { name: 'Community hospital', icon: '🏥', danger: 30, ap: 1, unlock: 3, food: [0, 2], water: [0, 3], decay: 0.03,
      loot: [['firstaid', 1, 2], ['antibiotic', 0, 2], ['coldmed', 1, 2], ['vitamin', 0, 1], ['painkiller', 0, 1], ['gasmask', 0, 1]], desc: 'Medicine, and... some things that are hard to explain' },
    hardware:  { name: 'Hardware & building supplies', icon: '🔨', danger: 26, ap: 1, unlock: 2, food: [0, 1], water: [0, 1], decay: 0.02,
      loot: [['parts', 0, 1], ['board', 1, 3], ['steel', 0, 1], ['wire', 0, 1], ['nailtrap', 0, 2], ['spear', 0, 1], ['machete', 0, 1], ['firetrap', 0, 1], ['bat', 0, 1]], desc: 'Fortification materials' },
    gas:       { name: 'Gas station', icon: '⛽', danger: 28, ap: 1, unlock: 3, food: [0, 2], water: [0, 2], decay: 0.03,
      loot: [['parts', 0, 1], ['diesel', 1, 2], ['battery', 0, 2], ['candy', 0, 1]], desc: 'Diesel and car batteries' },
    police:    { name: 'Police station', icon: '🚓', danger: 46, ap: 2, unlock: 8, food: [0, 3], water: [0, 3], decay: 0.01,
      loot: [['parts', 0, 1], ['pistol', 0, 1], ['ammo', 1, 2], ['axe', 0, 1], ['crossbow', 0, 1], ['armor', 0, 1], ['walkie', 0, 1], ['flashlight', 0, 1], ['firstaid', 0, 2]], desc: 'Far, takes a whole day. The armory might not be cleaned out yet' },
    warehouse: { name: 'Logistics warehouse', icon: '🏭', danger: 52, ap: 2, unlock: 10, food: [12, 26], water: [8, 18], decay: 0.02,
      loot: [['biscuit', 1, 3], ['instant_rice', 0, 2], ['tissue', 0, 2], ['cigarette', 0, 2], ['lantern', 0, 1]], desc: 'Far, takes a whole day. Tons of supplies' },
    lab:       { name: 'Bio research institute', icon: '🧬', danger: 72, ap: 2, unlock: 1, needFlag: 'labKnown', food: [0, 2], water: [0, 2], decay: 0,
      loot: [['firstaid', 1, 3], ['antibiotic', 1, 2]], desc: 'Where it all began?' },
    // ---- 第二批地点 ----
    estate:    { name: 'Next-door estate', icon: '🏘️', danger: 15, ap: 1, unlock: 1, food: [2, 6], water: [1, 4], decay: 0.03,
      loot: [['tissue', 0, 1], ['coldmed', 0, 1], ['candy', 0, 1], ['bat', 0, 1]], desc: 'Knock door to door; empty flats always turn up something' },
    pharmacy:  { name: 'Corner pharmacy', icon: '💊', danger: 20, ap: 1, unlock: 1, food: [0, 1], water: [0, 2], decay: 0.05,
      loot: [['coldmed', 1, 2], ['painkiller', 0, 2], ['firstaid', 0, 1], ['vitamin', 0, 1], ['tablet', 0, 1]], desc: 'Close; medicine gets looted fast' },
    school:    { name: 'Experimental Primary School', icon: '🏫', danger: 22, ap: 1, unlock: 2, food: [3, 8], water: [2, 6], decay: 0.02,
      loot: [['candy', 0, 2], ['firstaid', 0, 1], ['tissue', 0, 1]], desc: 'A canteen and a nurse\'s office, maybe people hiding too', survivor: 0.3 },
    restaurant:{ name: 'Food street', icon: '🍜', danger: 24, ap: 1, unlock: 2, food: [4, 10], water: [1, 4], decay: 0.06,
      loot: [['meat', 0, 2], ['rice', 0, 1], ['stove', 0, 1], ['cigarette', 0, 1]], desc: 'Stuff in the kitchen freezers spoils fast' },
    outdoorshop:{ name: 'Outdoor gear store', icon: '🏕️', danger: 34, ap: 1, unlock: 4, food: [1, 4], water: [1, 4], decay: 0.03,
      loot: [['biscuit', 0, 2], ['sleepbag', 0, 1], ['gasmask', 0, 1], ['lantern', 0, 1], ['flashlight', 0, 1], ['tablet', 0, 2], ['crossbow', 0, 1], ['bolts', 0, 2]], desc: 'Survival gear; everyone who knows their stuff comes here' },
    waterplant:{ name: 'Waterworks', icon: '🚰', danger: 32, ap: 1, unlock: 4, food: [0, 2], water: [8, 18], decay: 0.01,
      loot: [['tablet', 1, 2], ['bucket', 0, 2], ['purifier', 0, 1]], desc: 'There\'s still water in the settling tanks, and purification chemicals' },
    farmland:  { name: 'Suburban farm', icon: '🌾', danger: 26, ap: 2, unlock: 5, food: [6, 14], water: [2, 6], decay: 0.02,
      loot: [['seeds', 1, 2], ['chicken', 0, 2], ['rice', 0, 2], ['honey', 0, 1], ['raincollector', 0, 1]], desc: 'Far, takes a whole day. Seeds, grain, live chickens' },
    mall:      { name: 'Wanda Plaza mall', icon: '🏬', danger: 42, ap: 2, unlock: 6, food: [6, 16], water: [4, 10], decay: 0.04,
      loot: [['coffee', 0, 2], ['candy', 0, 2], ['tissue', 0, 2], ['cigarette', 0, 2], ['sleepbag', 0, 1], ['lantern', 0, 1], ['battery', 0, 2]], desc: 'Far, takes a whole day. Has everything, and the biggest hordes' },
    hospital:  { name: 'No. 2 City Hospital', icon: '🏨', danger: 56, ap: 2, unlock: 9, food: [0, 3], water: [2, 6], decay: 0.02,
      loot: [['firstaid', 1, 4], ['antibiotic', 1, 3], ['painkiller', 0, 2], ['vitamin', 0, 2], ['gasmask', 0, 1]], desc: 'Far, takes a whole day. Where the outbreak started' },
    checkpoint:{ name: 'Military checkpoint', icon: '🪖', danger: 70, ap: 2, unlock: 14, food: [4, 10], water: [4, 10], decay: 0.01,
      loot: [['parts', 0, 1], ['biscuit', 1, 3], ['shotgun', 0, 1], ['pistol', 0, 1], ['ammo', 1, 3], ['armor', 0, 1], ['walkie', 0, 1], ['drone', 0, 1], ['axe', 0, 2], ['firstaid', 0, 2]], desc: 'Far, takes a whole day. A fallen checkpoint full of military supplies' },
    // ---- 后几幕才出现的地方 ----
    furniture: { name: 'Red Star furniture factory', icon: '🪑', danger: 30, ap: 1, unlock: 15, food: [0, 2], water: [0, 2], decay: 0.02,
      loot: [['board', 2, 4], ['firewood', 1, 3], ['nailtrap', 0, 1], ['tissue', 0, 1]], desc: 'Boards and charcoal; come here before winter' },
    dock:      { name: 'Riverside docks', icon: '⚓', danger: 40, ap: 2, unlock: 20, food: [6, 14], water: [2, 6], decay: 0.02,
      loot: [['parts', 0, 1], ['diesel', 1, 3], ['battery', 0, 1], ['raincoat', 0, 1], ['wire', 0, 1]], desc: 'Far, takes a whole day. Fishing boats, diesel, and fish in the river' },
    granary:   { name: 'State grain reserve', icon: '🏯', danger: 58, ap: 2, unlock: 28, food: [22, 40], water: [4, 10], decay: 0.015,
      loot: [['rice', 1, 3], ['biscuit', 0, 2], ['seeds', 0, 1]], desc: 'Far, takes a whole day. The biggest granary in the city; everyone wants it' },
    subway:    { name: 'Subway tunnels', icon: '🚇', danger: 48, ap: 1, unlock: 30, food: [2, 6], water: [2, 6], decay: 0.03, survivor: 0.35,
      loot: [['battery', 0, 2], ['flashlight', 0, 1], ['tissue', 0, 2], ['coldmed', 0, 1], ['lantern', 0, 1]], desc: 'Pitch black. Lots of people hide in there, and lots of stuff' },
    stadium:   { name: 'Stadium ruins', icon: '🏟️', danger: 66, ap: 2, unlock: 31, needFlag: 'stadiumFell', food: [8, 18], water: [8, 16], decay: 0.02,
      loot: [['biscuit', 1, 3], ['firstaid', 1, 2], ['ammo', 0, 2], ['armor', 0, 1], ['shotgun', 0, 1], ['walkie', 0, 1], ['antibiotic', 0, 2]], desc: 'Far, takes a whole day. Where the first evacuation fell; military supplies everywhere' },
    barracks:  { name: 'Northern barracks', icon: '🎖️', danger: 80, ap: 2, unlock: 30, needFlag: 'barracksKnown', food: [6, 14], water: [6, 12], decay: 0.01,
      loot: [['parts', 0, 1], ['ammo', 1, 3], ['shotgun', 0, 1], ['pistol', 0, 1], ['armor', 0, 1], ['steel', 1, 2], ['drone', 0, 1], ['biscuit', 1, 2]], desc: 'Far, takes a whole day. An armory, and the densest hordes around' },
    airport:   { name: 'International airport', icon: '✈️', danger: 86, ap: 2, unlock: 76, food: [10, 22], water: [10, 20], decay: 0.02,
      loot: [['parts', 0, 1], ['biscuit', 1, 3], ['coffee', 0, 2], ['firstaid', 0, 2], ['diesel', 1, 2], ['gold', 0, 1], ['sleepbag', 0, 1]], desc: 'Far, takes a whole day. Where the last evacuation leaves from; the runway is covered in bodies' },
    nest:      { name: 'Zombie Nest', icon: '🕸️', danger: 96, ap: 2, unlock: 1, needFlag: 'nestKnown', food: [0, 2], water: [0, 2], decay: 0,
      loot: [['antibiotic', 0, 1]], desc: 'Far, takes a whole day. The Zombie King\'s lair. Cores everywhere, and corpses everywhere' },
    // ---- 队友带路才知道的地方 ----
    site:      { name: 'Unfinished construction site', icon: '🏗️', danger: 30, ap: 1, unlock: 1, needFlag: 'siteKnown', food: [0, 2], water: [1, 3], decay: 0.01,
      loot: [['parts', 0, 1], ['steel', 1, 2], ['board', 1, 3], ['wire', 0, 1], ['barricade', 0, 1], ['spear', 0, 1], ['firewood', 0, 2]], desc: 'Old Ma shows the way: rebar, boards, barbed wire' },
    firest:    { name: 'Fire brigade', icon: '🚒', danger: 34, ap: 1, unlock: 1, needFlag: 'fireKnown', food: [1, 3], water: [3, 8], decay: 0.01,
      loot: [['fireext', 1, 2], ['axe', 0, 1], ['firstaid', 0, 2], ['gasmask', 0, 1], ['armor', 0, 1], ['raincoat', 0, 2]], desc: 'A-Feng\'s old station: extinguishers, fire axes, protective suits' },
    seedbank:  { name: 'Agricultural institute seed bank', icon: '🌾', danger: 28, ap: 2, unlock: 1, needFlag: 'seedKnown', food: [2, 6], water: [1, 4], decay: 0.01,
      loot: [['seeds', 2, 4], ['chicken', 0, 2], ['honey', 0, 1], ['raincollector', 0, 1]], desc: 'Far, takes a whole day. A-Qiang says it has the best seeds in the city' },
  };

  // ---------- 准备期每天开场 ----------
  const DAY_STORIES = {
    2: ['Early in the morning, your phone pushes an unremarkable news item:', '"Several rabies attacks reported in a southern city. Experts say there is no need to panic."', 'Someone in the comments says the bitten people\'s "eyes were grey-white". The comment is deleted soon after.', 'You know it\'s not rabies.'],
    3: ['Prices start creeping up. The rice at the supermarket downstairs jumped 20% overnight.', 'Someone in your feed shares a "lockdown" rumor; it\'s officially denied soon after.', '[sys][System] Countdown: 72 hours. Host, please speed up your preparations.'],
    4: ['The fever clinic at the No. 2 City Hospital has a line around the block; several cities have closed their schools.', 'People start lining up outside the supermarket; the instant noodle shelves are visibly emptier.', 'More and more people sense something is wrong — your information advantage is shrinking.'],
    5: ['The last day.', 'The authorities deny the rumors again, but the ambulance sirens in the streets never seem to stop.', 'The supermarket has been stripped bare; the pharmacy has a sign: "Fever medicine sold out."', '[sys][System] Less than 24 hours until the end. Good luck, Host.'],
  };

  const OPENING = [
    '[dim] Monday, 7:58 a.m.',
    'The alarm goes off for the third time. You lie limp in bed, counting how many times your boss will yell at you today.',
    'The mortgage, the credit app, the weekly report you haven\'t finished... an ordinary office worker\'s day, no different from the thousand before it.',
    'Until —',
  ];

  const OUTBREAK = [
    '[big] Day 6 · 08:00',
    'Every app on your phone pops up the same national emergency broadcast:',
    '"...All residents must stay home immediately, close doors and windows, do not go outside... repeat..."',
    'The first scream comes from outside the window.',
    'Then a second, a third...',
    'Car alarms everywhere. Someone runs wildly down the street below, chased by a crowd of staggering figures.',
    '[dim] Your phone\'s signal bars disappear one by one.',
    '[sys][DING! Doomsday Survival System · Survival phase activated]',
    '[sys][Main quest: survive 100 days]',
  ];

  // ---------- 结局 ----------
  const ENDINGS = {
    // kind：win 活到最后 / exit 中途离开 / lose 死亡；hint：结局图鉴里没解锁时的提示
    rescue: { name: 'Dawn Rescue', icon: '🚁', bonus: 250, kind: 'win', hint: 'Survive past day 100 and wait for the last evacuation.',
      text: s => `On the morning of day 100, ${s.flags.runway ? 'On the airport runway you cleared,' : 'On the distant horizon,'} the thrum of rotor blades.\n\n${s.flags.rescueKnown ? 'You light a smoke signal at the coordinates from the radio.' : 'You climb to the roof and wave a bedsheet with everything you\'ve got.'} A dark green helicopter settles down slowly, and fully armed soldiers salute you.\n\n"Well done. You're among the longest-holding survivors in this district."\n\n${s.team.length ? `You look back at the ${s.team.length} ${(s.team.length) == 1 ? 'companion' : 'companions'} behind you,` : 'Standing alone on the roof,'} and suddenly these hundred days feel like one very, very long dream.\n\n[DING! Main quest complete. The Host survived 100 days. The System will now unbind.]` },
    evac30: { name: 'First Evacuation', icon: '🛫', bonus: 150, kind: 'exit', hint: 'On day 30, leave the city with the military\'s first evacuation.',
      text: s => `Day 30, the stadium in the east of the city.\n\nThe crowd has bent the wire fence out of shape. Soldiers shout through megaphones again and again: "Healthy people only! No weapons!"\n\nYou ${s.team.length ? `with ${s.team.length} ${(s.team.length) == 1 ? 'companion' : 'companions'}` : ''} squeeze onto the first transport plane. Through the window the city gets smaller and smaller, quieter and quieter.\n\nThree days later, at the rear base, you hear it on the radio: the stadium fell the very night you left.\n\nYou survived in half the time. Only sometimes you wonder: if you had stayed, could you have saved more people?\n\n[DING! Main quest ended early. The Host survived 30 days.]` },
    safezone: { name: 'Inside the Walls', icon: '🏟️', bonus: 180, kind: 'exit', hint: 'In Act 2, move your whole team into the official safe zone.',
      text: s => `The iron gate of the safe zone closes behind you.\n\nRegistration, disinfection, a number. Your supplies are "pooled for distribution"; in exchange, each person gets two steamed buns a day and a work-point card.\n\nThere's power, hot water and patrolling soldiers; there are also endless lines, invisible rules, and people taken away at night who never come back.\n\n${(s.karma || 0) >= 20 ? 'Luckily the reputation you built outside followed you in — a few months later you were elected to the safe zone\'s management committee and began changing those rules, bit by bit.' : 'You learned to keep your head down, to wait in line, and not to ask questions.'}\n\nAt least tonight, nobody has to keep watch.\n\n[DING! The Host has entered a human safe zone. Survived ${s.sDay} ${(s.sDay) == 1 ? 'day' : 'days'}.]` },
    base: { name: 'Wasteland Lord', icon: '🏰', bonus: 350, kind: 'win', hint: 'Day 100: 6+ teammates, vegetable plot level 2+, 3+ base buildings, defense 200+.',
      text: s => `The rescue team arrives, but you shake your head.\n\nGreen shoots are coming up in the vegetable plot, sentries rotate on the watchtower, and ${s.team.length} ${(s.team.length) == 1 ? 'companion' : 'companions'} are all looking at you.\n\n"This is our home."\n\nWord spreads among the survivors: on the edge of the city there's a base with food, with power, and with a leader who saw it all coming before the end. More and more people come to join.\n\nMany years later, when people talk about how this land was reborn, they always mention your name —${s.name}.\n\n[DING! Hidden ending "Wasteland Lord" achieved.]` },
    alliance: { name: 'Sparks of Alliance', icon: '🤝', bonus: 380, kind: 'win', hint: 'Ally with at least 3 survivor factions and make it to day 100 together.',
      text: s => `On day 100, the rescue helicopters circle over the city but can't find anyone who needs rescuing.\n\nBecause the city has an order of its own now. ${s._allyNames || 'The neighbors\' squad, the caravan, the fishermen'}...flags fly from the rooftops, the radio checks in on schedule every day, caravans travel between bases, and children carry schoolbags again.\n\nPeople call it the "Sparks of Alliance". And you were the one who struck the first spark.\n\nThe military's envoy shakes your hand: "We came here to save you. Looks like you saved the city."\n\n[DING! Hidden ending "Sparks of Alliance" achieved.]` },
    cure: { name: 'Dawn of Humanity', icon: '🧪', bonus: 450, kind: 'win', hint: 'Find the clues in the bio research institute and develop a vaccine.',
      text: s => `The liquid in the petri dish shimmers a faint gold.\n\n${s._cureBy || 'You'}, eyes red from sleepless nights, writes the last set of numbers into the notebook: "...The antibodies work. We did it."\n\nOn day 100, you hand the vaccine samples and every lab record to the military team that came for you. Three months later, the first vaccinations begin in the safe zone; a year later, a bite no longer means death.\n\nThe textbooks won't have your names in them. But everyone who was saved owes you one.\n\n[DING! Hidden ending "Dawn of Humanity" achieved.]` },
    island: { name: 'The Faraway Island', icon: '⛵', bonus: 300, kind: 'exit', hint: 'Repair a boat at the riverside docks, get a sea chart and diesel, and set sail after day 60.',
      text: s => `The diesel engine chugs to life.\n\n${s.team.length ? `${s.team.length} ${(s.team.length) == 1 ? 'companion' : 'companions'} crowded into the cabin,` : ''} You take the wheel and follow the route traced in red on the chart, out of the muddy river mouth. Behind you, the city's outline slowly sinks into the fog.\n\nOn the evening of the third day you see the island: no zombies, fresh water, and a grove of trees bent by the sea wind.\n\nYou build your first cabin on the beach. At night there's only the sound of the waves.\n\n[DING! The Host has left the main quest area. Survived ${s.sDay} ${(s.sDay) == 1 ? 'day' : 'days'}.]` },
    evolve: { name: 'The New Humans', icon: '🧬', bonus: 330, kind: 'win', hint: 'Raise your ability to Lv3 and answer "The Call of Evolution".',
      text: s => `The energy of the cores surges through your veins. For the first time you "see" the whole city — every zombie, every survivor, every stray radio wave.\n\nThe Awakened are waiting for you on top of the ruins. "The virus isn't the end," they say. "It's a door."\n\nOn day 100 you don't board the rescue helicopter. Together with those they call "the New Humans", you walk to the other side of the city — where evolution is only beginning.\n\n${s.team.length ? 'Your companions watch you go from the rooftop. You promised you\'d come back to see them.\n\n' : ''}[DING! The Host's gene sequence has been rewritten. Hidden ending "The New Humans" achieved.]` },
    tyrant: { name: 'Wasteland Tyrant', icon: '👑', bonus: 200, kind: 'win', hint: 'Let your karma drop below -30, or take over what\'s left of the Black Tiger Gang.',
      text: s => `The Black Tiger Gang's flag is torn down and replaced with yours.\n\n${s.flags.gangLord ? 'The gang members who surrendered' : 'People who fear you'} guard the cold-storage plant in the south for you, and every base nearby pays you "protection food" every week. No one dares say no.\n\nOn day 100 the rescue helicopter comes. From the rooftop you watch it circle once over your territory, then fly away.\n\nYou have more food than you can eat and a crew that answers only to you. Only at night, you never seem to sleep.\n\nThe end of the world didn't turn you into a zombie. It turned you into the kind of person you used to hate most.\n\n[DING! Karma ${s.karma || 0}. Hidden ending "Wasteland Tyrant" achieved.]` },
    lone: { name: 'Lone Wolf', icon: '🐺', bonus: 320, kind: 'win', hint: 'Survive to day 100 alone, without a single companion.',
      text: s => `Day 100.\n\nYou climb to the roof alone and light your last smoke signal. When the helicopter lands, the soldiers freeze — on the registered survivor list for this district, there's only one name: yours.\n\n"Just you?"\n"Just me."\n\nA hundred nights. You guarded the door yourself, scavenged yourself, dressed your own wounds. No one to talk to, and no one to stab you in the back.\n\n[DING! Hidden ending "Lone Wolf" achieved. A lone wolf can make it to dawn too.]` },
    hidden: { name: 'The System\'s Truth', icon: '👁️', bonus: 500, kind: 'win', hint: 'Collect 3 Access Shards and survive to the final night.',
      text: s => `At midnight on day 100, the three shards fit together in your palm and give off a deep blue glow.\n\n[DING... Access verified.]\n[Experiment #0427 · Civilizational Resilience Test · Concluded.]\n\nFor the first time, the System's voice doesn't sound mechanical:\n"Hello, ${s.name}. This planet is observation sample No. 427. We released the virus, we gave you the countdown — we wanted to know what an ordinary person becomes when they know the end is coming."\n\n"You hoarded, you planned, you ${s.stats.rescued > 0 ? `saved ${s.stats.rescued} ${(s.stats.rescued) == 1 ? 'stranger' : 'strangers'}` : 'survived'}."\n\n"Test result: ${(s.karma || 0) >= 0 ? 'PASS' : '...UNDER REVIEW'}."\n\nA pillar of light comes down from the sky. You can choose to leave, for somewhere higher; or stay, and use the access the System left you to make this world better, little by little.\n\nYou look at your companions asleep beside you, and smile.\n\n[DING! Hidden ending "The Observer" unlocked.]` },
    starve: { name: 'Cold and Hungry', icon: '🦴', bonus: 0, kind: 'lose', hint: 'Starve or die of thirst.',
      text: s => `The last pack of biscuits ran out three days ago.\n\nYou curl up in the corner, listening to zombie nails scrape the iron door, and slowly drift away.\n\nIf only you'd bought more... if only...\n\n[DING! The Host's vital signs are gone. Days survived: ${Math.max(0, s.sDay - 1)}.]\n[System tip: hoarding is the simplest truth of the apocalypse.]` },
    frozen: { name: 'Frozen', icon: '🧊', bonus: 0, kind: 'lose', hint: 'Freeze to death on a cold night.',
      text: s => `The blizzard has sealed the windows; the stove went out long ago.\n\nYou wrap every piece of clothing around yourself and still can't stop shaking. Later, you don't feel cold anymore...\n\nThe next day, the snow buries the whole building. It's very quiet.\n\n[DING! The Host's vital signs are gone. Days survived: ${Math.max(0, s.sDay - 1)}.]\n[System tip: charcoal, sleeping bags, power — on a cold night you need at least one.]` },
    overrun: { name: 'The Line Falls', icon: '🧟', bonus: 0, kind: 'lose', hint: 'Fall during a night attack.',
      text: s => `That night, the horde came like a black wave.\n\n${s.shelter.id === 'apartment' ? 'The old window bars' : 'The wall'} gave way on the third surge, then the door...\n\nYou gripped your weapon and stood at the front, to the very last moment.\n\n[DING! The Host's vital signs are gone. Days survived: ${Math.max(0, s.sDay - 1)}.]\n[System tip: the walls should be a bit thicker.]` },
    betrayed: { name: 'The Wolf Within', icon: '🗡️', bonus: 0, kind: 'lose', hint: 'Die on the night the mole opens the door.',
      text: s => `The door was opened from the inside.\n\n${s._traitor || 'That person'} stands by the door and won't look at you. As the Black Tiger Gang pours in, you finally understand what those flickering flashlights at the window late at night meant.\n\n[DING! The Host's vital signs are gone. Days survived: ${Math.max(0, s.sDay - 1)}.]\n[System tip: people are harder to guard against than zombies.]` },
    turned: { name: 'Turned', icon: '🩸', bonus: 0, kind: 'lose', hint: 'Die of an infected wound.',
      text: s => `The wound stopped hurting a long time ago.\n\nYou're just getting colder and hungrier — and not the kind of hungry that biscuits fix.\n\nThe last time you look in the mirror, your eyes have turned grey-white. You lock yourself in the storeroom and slide the key out under the door.\n\n[DING! The Host is infected. Days survived: ${Math.max(0, s.sDay - 1)}.]\n[System tip: you can never have too many antibiotics.]` },
    collapse: { name: 'Abandoned by All', icon: '🕯️', bonus: 0, kind: 'lose', hint: 'Morale hits 0 three nights in a row.',
      text: s => `Nobody talks. Nobody has talked for days.\n\nDespair creeps into every corner like mold. One morning you wake up and find the door open, ${s.team.length ? 'your companions have all gone,' : ''} and the storeroom ransacked.\n\nSitting in the empty room, you finally understand — at the end of the world, the first thing to break is never the wall.\n\n[DING! The Host has suffered a mental collapse; the System has force-unbound. Days survived: ${s.sDay}.]` },
  };

  // ---------- 行动 ----------
  // phase: prep / survival；slots: 消耗时间点；ap: 生存期行动点；stamina: 体力；cost: 金钱
  // req 返回字符串表示不可用原因；run 返回 false 表示取消（不扣时间）
  const has = (s, id, n = 1) => (s.inv[id] || 0) >= n;
  const ACTION_GROUPS = [
    { id: 'work', name: '🏢 Work', phase: 'prep' },
    { id: 'finance', name: '🏦 Money', phase: 'prep' },
    { id: 'shop', name: '🛍️ Shopping', phase: 'prep' },
    { id: 'home', name: '🏠 Safehouse', phase: 'prep' },
    { id: 'people', name: '👥 People', phase: 'prep' },
    { id: 'train', name: '💪 Train / learn skills', phase: 'prep' },
    { id: 'rest', name: '🌙 Rest', phase: 'prep' },
    { id: 'outside', name: '🧭 Outside', phase: 'survival' },
    { id: 'base', name: '🏠 Base', phase: 'survival' },
    { id: 'srest', name: '🌙 Time', phase: 'survival' },
  ];

  const ACTIONS = [
    // ===== 工作（按职业不同：上班的有上司，包工头、骑手、作者、富二代没有） =====
    { id: 'work', group: 'work', name: 'Go to work', icon: '💼', slots: 4, stamina: 15,
      dyn: (s, G) => { const w = G.workInfo(); return { name: w.act, desc: `${w.desc} · about ${G.fmt(w.pay + (w.type === 'employee' ? G.mod('salary') : 0))}${w.type === 'employee' ? '. You need a job to get a bank loan' : ''}` }; },
      dynCost: (s, G) => { const w = G.workInfo(); return { slots: w.slots, stamina: w.stamina }; },
      maxf: (s, G) => G.workInfo().max, show: s => s.job !== 'quit', run: (s, G) => G.doWork() },
    { id: 'resign', group: 'work', name: 'Resign', icon: '📝', slots: 1,
      dyn: (s, G) => ({ desc: `Hand your resignation to your ${G.workInfo().boss.replace(/\s*[「"].*[」"]/, '')} and leave with your final pay. Banks won't lend to you after you quit` }),
      show: s => s.job === 'employed', run: (s, G) => G.doResign() },
    { id: 'collect', group: 'work', name: 'Go collect from the client', icon: '🧾', slots: 3, stamina: 10, max: 1,
      desc: 'A final payment that\'s been overdue for half a year. How much you get back is up to you', dyn: (s, G) => ({ desc: `An overdue final payment of ${G.fmt(G.finance().receivable)}. How much you get back is up to you` }), show: (s, G) => !!G.finance().receivable, run: (s, G) => G.doCollect() },

    // ===== 搞钱（额度看职业和家境） =====
    { id: 'credit', group: 'finance', name: 'Max out credit cards', icon: '💳', slots: 1, max: 1,
      dyn: (s, G) => ({ name: G.hasOrigin('heir') ? 'Max out the black card' : 'Max out credit cards', desc: `Cash out ${G.fmt(G.finance().credit)}. Repayment date? That's after the end of the world` }),
      run: (s, G) => { G.raise(G.finance().credit, 'Credit card cash-out'); G.log(G.hasOrigin('heir') ? 'You drain the black card\'s limit in one go. Your private banker calls to ask if you\'re buying an island.' : 'You cash out the full limit on several credit cards. Your phone won\'t stop buzzing with bank texts.'); } },
    { id: 'loan', group: 'finance', name: 'Online loans', icon: '📱', slots: 2,
      maxf: (s, G) => G.finance().online[0], show: (s, G) => G.finance().online[0] > 0 && G.finance().online[1] > 0,
      dyn: (s, G) => { const f = G.finance(); return { desc: `Each ${G.fmt(f.online[1])} (up to ${f.online[0]} ${(f.online[0]) == 1 ? 'app' : 'apps'}). Debt collectors will call` }; },
      run: (s, G) => { G.raise(G.finance().online[1], 'Online loan received'); s.loans++; G.log(`Lending app # ${s.loans} paid out. You didn't even look at the APR in the contract.`); } },
    { id: 'bank', group: 'finance', name: 'Apply for a bank loan', icon: '🏦', slots: 3, max: 1,
      dyn: (s, G) => { const f = G.finance(); return f.bank ? { name: `Apply: ${f.bankName}`, desc: `${G.fmt(f.bank)}, paid tomorrow morning. ${G.workInfo().type === 'employee' ? 'Needs a job,' : ''} Apply before day 4` } : { desc: f.bankWhy || 'The bank says no' }; },
      req: (s, G) => { const f = G.finance(); if (!f.bank) return f.bankWhy || 'The bank says no'; if (G.workInfo().type === 'employee' && s.job !== 'employed') return 'You quit; the bank says no'; return s.day > 4 ? 'No time for approval' : null; },
      run: (s, G) => { const f = G.finance(); s.pending.push({ day: s.day + 1, amount: f.bank, why: `${f.bankName} received` });
        G.log(G.hasOrigin('heir') ? 'Your private banker comes to your door in person; signing takes five minutes.' : G.workInfo().type === 'self' ? 'You spend three hours at the bank with your business license and contracts. The loan officer says: "Funds tomorrow morning."' : 'You put on your best shirt and sit at the bank counter for three hours. The loan officer smiles: "The money will be there tomorrow morning."'); } },
    { id: 'stock', group: 'finance', name: 'Sell all stocks and funds', icon: '📉', slots: 1, max: 1,
      dyn: (s, G) => ({ desc: `Sell at a loss for ${G.fmt(G.finance().stock)}; doesn't matter how red it is` }),
      run: (s, G) => { G.raise(G.finance().stock, 'Stocks sold'); G.log('You liquidate every stock and fund in your account in one click. Down 30%, but you\'re grinning.'); } },
    { id: 'sellcar', group: 'finance', name: 'Sell the car', icon: '🚗', slots: 3, max: 1, show: s => s.hasCar,
      dyn: (s, G) => ({ name: `Sell ${s.carName || 'Car'}`, desc: `${G.fmt(s.carValue || 40000)}. After selling, you can only haul with ${s.truck ? 'Rented truck' : s.pickup && !(G.finance().car || {}).pickup ? 'Pickup' : 'your own two legs (6 slots per trip)'}` }),
      run: (s, G) => G.doSellCar() },
    { id: 'sellhouse', group: 'finance', name: 'Quick-sell the property', icon: '🏚️', slots: 8, max: 1,
      show: (s, G) => { const h = G.finance().home; return (h.type === 'own' || h.type === 'mortgage') && !s.flags.mortgaged; },
      dyn: (s, G) => { const h = G.finance().home; return { desc: `${h.name}. ${h.note || ''}: ${G.fmt(h.value)}, paid tomorrow morning. Takes a whole day; before day 4` }; },
      req: s => (s.day > 4 ? 'No time to transfer the title' : null),
      run: (s, G) => { const h = G.finance().home; s.pending.push({ day: s.day + 1, amount: h.value, why: 'Sale proceeds received' }); s.flags.soldHouse = true; G.log('Agent, bank, housing bureau — you run around all day. The buyer got a steal; their hand shakes as they sign.'); G.log('The contract says: handover in one month. Silently you think: enjoy the place — if you get the chance.', 'dim'); } },
    { id: 'mortgage', group: 'finance', name: 'Mortgage the house', icon: '🏦', slots: 3, max: 1,
      show: (s, G) => !!G.finance().home.mortgage && !s.flags.soldHouse,
      dyn: (s, G) => { const h = G.finance().home; return { desc: `${h.name}: mortgage it to the bank for ${G.fmt(h.mortgage)}, paid the day after tomorrow; you keep living there` }; },
      req: s => (s.day > 3 ? 'No time for the paperwork' : null),
      run: (s, G) => { s.pending.push({ day: s.day + 2, amount: G.finance().home.mortgage, why: 'Mortgage loan received' }); s.flags.mortgaged = true; G.log('Appraisal, notary, signatures. The bank staff say: "It usually takes two business days."'); } },
    { id: 'unrent', group: 'finance', name: 'End the lease, get the deposit back', icon: '🔑', slots: 1, max: 1,
      show: (s, G) => G.finance().home.type === 'rent' && s.shelter.id === 'apartment',
      desc: 'Deposit plus unused rent back: ¥8,000. The landlord says just be out by the end of the month',
      run: (s, G) => { G.raise(8000, 'Lease deposit'); G.log('The landlord mutters while counting the money: "Why stop renting all of a sudden?" You smile: "I\'ll be out by the end of the month."'); } },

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
      req: s => (s.day >= 5 ? 'All deliveries have stopped' : null) },
    { id: 'buycar', group: 'shop', name: 'Buy a used pickup', icon: '🛻', slots: 3, cost: 80000, max: 1,
      desc: 'Hauls 30 slots per trip, gets you into the wholesale market; still drivable after the end', show: s => !s.pickup, run: (s, G) => { s.pickup = true; s.ownPickup = true; G.log('You pick out a pickup that\'s 80% new at the used car lot and pay in full on the spot. The dealer says you\'re the easiest customer he\'s had all year.', 'good'); } },
    { id: 'truck', group: 'shop', name: 'Rent a truck', icon: '🚛', slots: 1, cost: 2000, max: 1,
      desc: 'Haul 45 slots per trip for the rest of the prep phase', show: s => !s.truck, run: (s, G) => { s.truck = true; G.log('You leave your ID at the rental counter and drive off in a 4.2-meter box truck.'); } },

    // ===== 安全屋 =====
    ...Object.keys(UPGRADES).map(k => ({
      id: 'up_' + k, group: 'home', name: UPGRADES[k].name, icon: UPGRADES[k].icon, slots: UPGRADES[k].slots, cost: UPGRADES[k].cost,
      desc: UPGRADES[k].desc, show: s => !s.shelter.upgrades[k], run: (s, G) => G.doUpgrade(k),
    })),
    { id: 'fort_board', group: 'home', name: 'Board up doors and windows', icon: '🪵', slots: 2, stamina: 20,
      desc: 'Uses 2 board sets, defense +12 (fortification cap 45)', req: s => (!has(s, 'board', 2) ? 'Needs 2 board sets' : s.shelter.fort >= CONFIG.fortCap ? 'Fortification is maxed' : null),
      run: (s, G) => G.doFortify('board', 2) },
    { id: 'fort_steel', group: 'home', name: 'Steel-plate the windows', icon: '🔩', slots: 3, stamina: 25,
      desc: 'Uses 2 steel plates, defense +20 (fortification cap 45)', req: s => (!has(s, 'steel', 2) ? 'Needs 2 steel plates' : s.shelter.fort >= CONFIG.fortCap ? 'Fortification is maxed' : null),
      run: (s, G) => G.doFortify('steel', 2) },
    ...Object.keys(SHELTERS).filter(k => SHELTERS[k].cost).map(k => ({
      id: 'move_' + k, group: 'home', name: `Move to ${SHELTERS[k].name}`, icon: SHELTERS[k].icon, slots: SHELTERS[k].slots, cost: SHELTERS[k].cost,
      desc: `${PAY[SHELTERS[k].pay] || ''} ¥${SHELTERS[k].cost.toLocaleString('en-US')} (${SHELTERS[k].pay === 'buy' ? 'bought outright' : 'paid up front; this is not the property price'}) · defense ${SHELTERS[k].def} · warehouse ${SHELTERS[k].cap} ${(SHELTERS[k].cap) == 1 ? 'slot' : 'slots'} · ${SHELTERS[k].perk}. Upgrades at your old place are lost`,
      show: s => s.shelter.id !== k, run: (s, G) => G.doMove(k),
    })),

    // ===== 人际（按人物生成） =====
    ...Object.keys(NPCS).map(k => ({
      id: 'npc_' + k, group: 'people', npc: k, name: `Contact ${NPCS[k].name}`, icon: NPCS[k].icon, slots: NPCS[k].slots,
      desc: `${NPCS[k].rel} · ${NPCS[k].desc}`, show: (s, G) => G.npcUseful(k),
      run: (s, G) => G.doContact(k),
    })),

    // ===== 锻炼 =====
    { id: 'gym', group: 'train', name: 'Lift weights at the gym', icon: '🏋️', slots: 2, stamina: 30, cost: 200, max: 3,
      desc: 'Max stamina +10, max health +10', run: (s, G) => G.doTrain('fitness') },
    { id: 'firstaidc', group: 'train', name: 'Red Cross first-aid course', icon: '⛑️', slots: 3, cost: 600, max: 2,
      desc: 'First aid +1: medicine effect +30%', run: (s, G) => G.doTrain('firstaid') },
    { id: 'fight', group: 'train', name: 'Crash course in fighting', icon: '🥊', slots: 3, stamina: 25, cost: 1500, max: 2,
      desc: 'Fighting +1: your own combat +3', run: (s, G) => G.doTrain('combat') },
    { id: 'drive', group: 'train', name: 'Off-road driving practice', icon: '🛞', slots: 2, cost: 800, max: 2,
      desc: 'Driving +1: scavenging power +3, easier to get away', run: (s, G) => G.doTrain('driving') },

    // ===== 休息 =====
    { id: 'nap', group: 'rest', name: 'Take a nap', icon: '😪', slots: 1, noEvent: true,
      desc: 'Stamina +30', run: (s, G) => { G.stam(30); G.log('You set an alarm and fall asleep instantly.'); } },
    { id: 'sleep', group: 'rest', name: 'End the day', icon: '🌙', slots: 0, noEvent: true,
      desc: 'Go straight to night', run: (s, G) => G.endPrepDay() },

    // ===== 生存期 =====
    { id: 'scav', group: 'outside', name: 'Go scavenging', icon: '🎒', ap: 1, stamina: 35,
      desc: 'Pick a place to scavenge for supplies. Risky; you might rescue survivors', run: (s, G) => G.doScavenge() },
    { id: 'sfort', group: 'base', name: 'Fortify', icon: '🔨', ap: 1, stamina: 15,
      desc: 'Reinforce with boards/steel, or patch damage by hand', run: (s, G) => G.doSurvFortify() },
    { id: 'guard', group: 'base', name: 'Set up night defenses', icon: '🔥', ap: 1, stamina: 10,
      desc: 'Defense tonight +12', req: s => (s.guard ? 'Already set up tonight' : null), run: (s, G) => { s.guard = 12; G.log('You pile junk at the door, string tripwires in the stairwell, and set the watch rotation.'); } },
    { id: 'heal', group: 'base', name: 'Treat the wounded', icon: '🩹', ap: 1,
      desc: 'Use medicine on the injured, sick or infected', req: (s, G) => (G.people().some(p => p.hp < p.hpMax || p.infected) ? null : 'Everyone is healthy'),
      run: (s, G) => G.doHeal() },
    { id: 'farm', group: 'base', name: 'Dig a vegetable plot', icon: '🌱', ap: 1, stamina: 20,
      desc: 'Uses 1 pack of seeds, plot level +1 (max 3, or 4 with a greenhouse); harvests start 5 days later', show: s => SHELTERS[s.shelter.id].yard || !!(s.builds && s.builds.greenhouse),
      req: s => (!has(s, 'seeds') ? 'No seeds' : s.farm >= (s.builds && s.builds.greenhouse ? 4 : 3) ? 'The plot is maxed' : null), run: (s, G) => G.doFarm() },
    { id: 'radio', group: 'base', name: 'Radio contact', icon: '📻', ap: 1,
      desc: 'Tune the shortwave radio and search for outside signals', show: s => has(s, 'radio'), run: (s, G) => G.doRadio() },
    { id: 'drill', group: 'base', name: 'Train a teammate', icon: '🥋', ap: 1, stamina: 20,
      desc: 'One teammate\'s combat +1 (max 5)', req: s => (!s.team.some(m => m.combat < 5) ? 'No one left to train' : null), run: (s, G) => G.doDrill() },
    { id: 'factions', group: 'outside', name: 'Factions', icon: '🤝', ap: 0, noEvent: true,
      dyn: (s, G) => ({ desc: `The factions in the city: quests, trading, gifts, tribute, raids (known: ${G.facKnown ? G.facKnown().length : 0})` }), show: s => s.sDay >= 1, run: (s, G) => { G.io.factions && G.io.factions(); return false; } },
    { id: 'salvage', group: 'outside', name: 'Salvage ruins', icon: '🏚️', ap: 1, stamina: 20,
      dyn: (s, G) => ({ desc: `Strip the empty houses and wrecked cars nearby: scrap and planks, with luck steel and parts (salvage left nearby: ${Math.round(G.ruins() * 100)}%)` }), run: (s, G) => G.doSalvage() },
    { id: 'market', group: 'outside', name: 'Black market', icon: '⚖️', ap: 1, stamina: 15,
      desc: 'A barter market in the old freight station: liquor and cigarettes, gold and cores are hard currency', show: s => !!s.flags.marketKnown, run: (s, G) => G.doMarket() },
    { id: 'repairboat', group: 'outside', name: 'Repair the fishing boat', icon: '🔧', ap: 1, stamina: 25,
      dyn: (s, G) => ({ desc: `The fishing boat stranded at the docks (progress ${s.boatRepair || 0}/3). Each repair uses 1 steel plate + 1 board set` }),
      show: s => !!s.flags.boatFound && !s.flags.boatReady, req: s => (!has(s, 'steel') || !has(s, 'board') ? 'Needs one steel plate and one board set 1' : null), run: (s, G) => G.doBoat() },
    { id: 'sail', group: 'outside', name: 'Set sail', icon: '⛵', ap: 0, noEvent: true,
      desc: 'Leave the city with your team (ending)', show: s => !!s.flags.boatReady,
      req: (s, G) => (s.sDay < 60 ? `You can only sail after day 60 (waiting for the monsoon, ${60 - s.sDay} ${(60 - s.sDay) == 1 ? 'day' : 'days'} left)` : !s.flags.chart ? 'No sea chart yet' : G.count('diesel') < 8 ? `Needs 8 barrels of diesel (you have ${G.count('diesel')})` : null), run: (s, G) => G.doSail() },
    { id: 'build', group: 'base', name: 'Base building', icon: '🏗️', ap: 1, stamina: 25,
      dyn: (s, G) => ({ desc: `Build a watchtower, greenhouse, infirmary, workshop... with building materials (built: ${G.buildCount()}). Or tap "Assign" on the Base page to have teammates build it` }), req: (s, G) => G.buildWhy(), run: (s, G) => G.doBuild() },
    { id: 'hangout', group: 'base', name: 'Spend time', icon: '💞', ap: 1, noEvent: true,
      dyn: (s, G) => ({ desc: `Spend time with someone to deepen your bond (${G.bondList ? G.bondList().length : 0} people you can get close to). Each rank brings a scene and an ability` }), show: (s, G) => !!(G.bondList && G.bondList().length), run: (s, G) => G.doHangout() },
    { id: 'oversee', group: 'base', name: 'Supervise', icon: '📋', ap: 1, stamina: 15, noEvent: true,
      desc: 'Keep an eye on today\'s workers: work speed ×1.5, fatigue rises half as fast, foragers bring back one more thing',
      show: s => (s.team || []).some(m => m.work && m.work !== 'trip' && !m.away), req: s => (s.today && s.today.oversee ? 'Already supervising today' : null), run: (s, G) => G.doOversee() },
    { id: 'craft', group: 'base', name: 'Workshop crafting', icon: '🛠️', ap: 1, stamina: 10,
      desc: 'Make several things at once: bolts, barricades, traps, charcoal, reloaded ammo, first-aid kits', show: s => !!(s.builds && s.builds.workshop), run: (s, G) => G.doCraft() },
    { id: 'research', group: 'base', name: 'Research a vaccine', icon: '🧪', ap: 1, stamina: 10,
      dyn: s => ({ desc: `Progress ${s.cure || 0}%. Each session uses 1 box of antibiotics or 1 core as test material; medics and techs help a lot` }),
      show: s => !!s.flags.cureLab && !s.flags.cure, req: (s, G) => G.researchWhy(), run: (s, G) => G.doResearch() },
    { id: 'allies', group: 'base', name: 'Contact allies', icon: '🤝', ap: 1,
      dyn: (s, G) => ({ desc: `Allies: ${G.allyList().length} — ask them for supplies, or for people to help keep watch tonight` }),
      show: s => !!(s.allies && Object.keys(s.allies).some(k => s.allies[k])), req: (s, G) => G.allyWhy(), run: (s, G) => G.doAllies() },
    { id: 'srest', group: 'srest', name: 'Rest', icon: '🛏️', ap: 1,
      desc: 'Stamina +45, team health +8, morale +4', run: (s, G) => G.doRest() },
    { id: 'send', group: 'srest', name: 'End the day', icon: '🌙', ap: 0, noEvent: true,
      desc: 'Skip remaining actions and go to night', run: (s, G) => G.endSurvivalDay() },
  ];

  // ===== 物资大类：商店按类买、仓库按类看 =====
  // per：显示「约 ¥X / 份」时用的字段（food 口粮 / water 饮水 / 空 = 按件）
  const SUPPLY = [
    { id: 'fast', name: 'Instant food', icon: '🍜', per: 'food', tip: 'Instant noodles, canned meat, compressed biscuits, self-heating rice: never spoils, saves space. Eat nothing else and after ten days everyone\'s sick of it', items: ['noodle', 'can', 'biscuit', 'hotpot', 'instant_rice'] },
    { id: 'staple', name: 'Staples', icon: '🍚', per: 'food', tip: 'Rice, cured meat, pickles, honey: the cheapest, keeps for ages, but bulky', items: ['rice', 'meat', 'pickle', 'honey'] },
    { id: 'fresh', name: 'Fresh food', icon: '🥬', per: 'food', tip: 'Vegetables, meat and eggs: raise health and morale. Kept in the fridge, no storage space, but spoils within days', items: ['veg'] },
    { id: 'drink', name: 'Water', icon: '💧', per: 'water', tip: 'Bottled water, water barrels, purification tablets', items: ['water', 'bucket', 'tablet'] },
    { id: 'med_basic', name: 'Everyday medicine', icon: '💊', per: '', tip: 'Cold medicine, painkillers, first-aid kits, vitamins: for minor illness and injury; keeps for a long time', items: ['coldmed', 'painkiller', 'firstaid', 'vitamin'] },
    { id: 'med_rx', name: 'Prescription drugs', icon: '💉', per: '', tip: 'Antibiotics: cure infection; the pharmacy limits each purchase', items: ['antibiotic'] },
    { id: 'med_cold', name: 'Refrigerated medicine', icon: '🧪', per: '', tip: 'Immune serum: the strongest, but ruined after 3 days without power', items: ['serum'] },
  ];
  const SUPPLY_OF = {}; SUPPLY.forEach(c => c.items.forEach(k => { SUPPLY_OF[k] = c.id; }));

  // ===== 伙食标准：每人每天吃多少（rate），和每天的影响 =====
  const RATIONS = {
    feast:   { name: 'All you can eat', icon: '🍖', rate: 1.5, morale: 3, loyal: 1, stress: -2, heal: 1, desc: 'Morale and loyalty rise, injuries heal faster. Cut back after getting used to it and morale takes a hit' },
    normal:  { name: 'Full meals', icon: '🍚', rate: 1, morale: 0, loyal: 0, stress: 0, desc: 'One portion per person per day; no other effect' },
    save:    { name: 'Economize', icon: '🥣', rate: 0.75, morale: -1, loyal: 0, stress: 1, desc: 'Saves a quarter of the food; morale dips slightly' },
    half:    { name: 'Tight rations', icon: '🍞', rate: 0.5, morale: -4, loyal: -1, stress: 3, sick: 0.05, desc: 'Saves half the food; morale and loyalty drop noticeably, stress rises, people get sick more easily' },
    survive: { name: 'Starvation rations', icon: '💀', rate: 0.25, morale: -6, loyal: -2, stress: 5, hurt: 4, desc: 'Lasts the longest; everyone loses health every day and morale collapses fast. Short-term only' },
  };
  const RATION_ORDER = ['feast', 'normal', 'save', 'half', 'survive'];
  const WATER_RULES = {
    plenty: { name: 'Use freely', icon: '🚿', rate: 1.3, hyg: 3, morale: 1, desc: 'Everyone can wash up; hygiene improves, morale rises a little' },
    normal: { name: 'Normal', icon: '💧', rate: 1, hyg: 0, morale: 0, desc: 'One portion per person per day' },
    save:   { name: 'Save water', icon: '🏜️', rate: 0.7, hyg: -4, morale: -1, desc: 'Saves 30% of the water; hygiene drops, people get sick more easily' },
  };

  root.GameData = {
    CONFIG, ITEMS, CAT_NAMES, CAT_ORDER, STORES, SHELTERS, UPGRADES, NPCS, SKILLS, SURVIVORS,
    PAY, SUPPLY, SUPPLY_OF, RATIONS, RATION_ORDER, WATER_RULES, SHOP, SHOP_CATS, TASKS, FIXED_TASKS, STASKS, SCAV, DAY_STORIES, OPENING, OUTBREAK, ENDINGS, ACTION_GROUPS, ACTIONS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
