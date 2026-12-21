/* villa（郊区独栋小院）的斜视角配置：家具、路网、能做的事、各人的习惯（格式见 js/room3d.js 里的 ROOMS）
 * 画面：左边是围墙外的马路和铁艺院门，进门是 L 形的院子（侧院养鸡、堆货、放发电机；前院种菜、晾衣、停车），右后方是剖开的平房。
 */
(function () {
  const ROOMS = window.GameIsoRooms = window.GameIsoRooms || {};
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const road = () => [0.5 + Math.random() * 2.1, 0.6 + Math.random() * 14.8];
  ROOMS.villa = {
    STATIC: {
      counter: ['kitchen', 'Stove and sink'], fridge: ['kitchen', 'Two-door fridge'], dining: ['table', 'Dining table'], bathtub: ['bath', 'Bathtub'], toilet: ['bath', 'Toilet'], basin: ['bath', 'Washbasin'], washer: ['bath', 'Washing machine'],
      bed1: ['bed', 'The big bed in the master bedroom'], nightstand: ['cabinet', 'Nightstand'], wardrobe: ['cabinet', 'Wardrobe'], desk: ['desk', 'Desk'], chair: ['desk', 'Chair'], medcab: ['cabinet', 'Medicine cabinet'], rug: [null, 'Rug'],
      tvstand: ['cabinet', 'TV console'], sofa: ['sofa', 'Sofa'], coffee: ['table', 'Coffee table: newspapers spread on top'], armchair: ['sofa', 'Armchair'], shoes: ['cabinet', 'Shoe cabinet'], bookshelf: ['cabinet', 'Bookshelf'], plant1: ['plant', 'Plant'],
      bunk0: ['bed', 'Bunk bed in the second bedroom'], bunk1: ['bed', 'Bunk bed in the second bedroom'], locker: ['cabinet', 'Low cabinet'], shelf: ['store', 'Storeroom shelves'],
      car: [null, 'The family car: parked in the yard'], veg: ['plant', 'Vegetable beds: home-grown greens and tomatoes'], watercan: ['plant', 'Watering can'], clothesline: [null, 'Clothesline'], basket: [null, 'Laundry basket'], bench: [null, 'Bench by the door'],
      gate: ['door', 'Wrought-iron gate'], mailbox: [null, 'Mailbox'],
    },
    // 路口：屋里 + 院子（S* 是侧院，Y* 是前院）
    NAV: { K: [11.3, 1.6], K0: [9.7, 1.75], K1: [9.7, 4.55], KD: [10.9, 5.0], KBo: [8.0, 1.9], S2: [7.4, 3.6], S1: [7.4, 7.0], S0: [7.4, 10.4],
      L1: [11.3, 6.05], L2: [11.5, 7.58], LC: [13.8, 7.58], LA: [14.95, 7.58], LT: [14.75, 6.05], BaD: [14.75, 5.0], Ba: [14.75, 4.0], LE: [16.85, 7.6], MD: [16.85, 5.0], M1: [16.85, 4.1], M2: [20.2, 3.7], M3: [22.0, 3.6],
      BD: [17.4, 7.8], BR: [18.6, 7.8], BR2: [19.2, 9.85], SD: [21.0, 9.85], ST: [21.45, 9.6], ST2: [21.4, 5.95],
      L3: [11.2, 9.3], FDi: [11.2, 10.5], FD: [11.2, 11.5], Y1: [8.6, 11.7], GT: [6.0, 11.7], Y2: [14.4, 12.1], Y3: [18.6, 12.3], YS: [8.5, 13.0], YS2: [11.6, 13.2] },
    EDGES: 'K-K0 K0-K1 K1-KD K0-KBo KBo-S2 S2-S1 S1-S0 S0-Y1 KD-L1 L1-L2 L2-LC LC-LA L1-LT LT-BaD BaD-Ba LT-LA LA-LE LE-MD MD-M1 M1-M2 M2-M3 LE-BD BD-BR BR-BR2 BR2-SD SD-ST ST-ST2 L2-L3 L3-FDi FDi-FD FD-Y1 Y1-GT FD-Y2 Y2-Y3 Y1-YS YS-YS2 FD-YS2 Y2-YS2',
    // 能做的事：[列, 行, 姿势, 朝向, 从哪个路口过去, 最短秒, 最长秒, 遮挡微调]
    ACTS: {
      cook: [11.95, 1.4, 'work', 'b', 'K', 10, 22], sink: [10.95, 1.4, 'work', 'b', 'K', 6, 12], fridge: [12.95, 1.45, 'work', 'b', 'K', 4, 8], seat1: [10.7, 2.6, 'sit', 'f', 'K', 14, 30], seat2: [11.7, 2.6, 'sit', 'f', 'K', 14, 30], seat3: [10.7, 4.2, 'sit', 'b', 'K1', 14, 30, 4],
      wash: [14.6, 3.05, 'work', 'F', 'Ba', 5, 10], washer: [14.7, 4.1, 'work', 'F', 'Ba', 5, 10],
      tv: [13.2, 6.1, 'idle', 'b', 'L1', 8, 18], sofa: [13.2, 8.25, 'sit', 'b', 'LC', 16, 36, -4], sofa2: [14.4, 8.25, 'sit', 'b', 'LC', 16, 36, -4], armchair: [15.9, 6.62, 'sit', 'F', 'LA', 16, 36, 6],
      books: [10.05, 6.15, 'work', 'F', 'L1', 6, 12], shoes: [10.05, 9.2, 'work', 'F', 'L3', 4, 8],
      desk: [17.1, 1.3, 'sit', 'b', 'M1', 12, 26, 4], radio: [16.6, 1.6, 'work', 'b', 'M1', 8, 16], med: [22.95, 3.9, 'work', 'B', 'M3', 8, 18], wardrobe: [22.9, 1.3, 'work', 'b', 'M3', 5, 10], bedwin: [23.3, 2.2, 'idle', 'B', 'M3', 8, 16],
      bedsit: [20.2, 2.75, 'sit', 'f', 'M2', 16, 34, 8], bedside: [18.95, 1.7, 'sit', 'F', 'M2', 16, 34],
      bunk0: [19.6, 6.2, 'sit', 'F', 'BR', 16, 34], bunk1: [19.6, 8.3, 'sit', 'F', 'BR', 16, 34], locker: [18.3, 6.05, 'work', 'b', 'BR', 5, 10],
      stock: [22.4, 9.3, 'work', 'b', 'ST', 6, 14], rack: [22.1, 5.95, 'work', 'b', 'ST2', 6, 12], shelf: [22.95, 9.1, 'work', 'B', 'ST', 6, 12],
      guard: [5.8, 11.7, 'idle', 'F', 'GT', 10, 24], gatelook: [4.1, 12.1, 'idle', 'F', 'GT', 6, 14], patrol: [7.2, 5.6, 'idle', 'F', 'S1', 6, 14],
      gen: [5.0, 10.15, 'work', 'b', 'S0', 8, 16], pallet: [6.8, 6.4, 'work', 'F', 'S1', 6, 14], feed: [7.0, 2.95, 'work', 'F', 'S2', 6, 12],
      laundry: [8.5, 13.6, 'work', 'f', 'YS', 6, 12], garden: [14.0, 12.85, 'work', 'f', 'Y2', 8, 18], garden2: [12.45, 13.95, 'work', 'B', 'YS2', 8, 16],
      bench: [14.0, 11.1, 'sit', 'f', 'Y2', 14, 30], bench2: [14.9, 11.1, 'sit', 'f', 'Y2', 14, 30], car: [19.2, 14.2, 'work', 'B', 'Y3', 6, 12],
      w1: [12.6, 9.4, 'idle', 'f', 'L3', 4, 9], w2: [16.0, 9.0, 'idle', 'F', 'LE', 4, 9], w3: [18.4, 9.0, 'idle', 'f', 'BR', 4, 9], w4: [9.6, 12.4, 'idle', 'f', 'Y1', 4, 9], w5: [17.0, 12.5, 'idle', 'F', 'Y3', 4, 9], w6: [19.0, 4.2, 'idle', 'f', 'M2', 4, 9],
    },
    HABIT: {
      mom: 'cook cook cook sink sink fridge laundry laundry feed garden washer seat1 bench',
      dad: 'sofa sofa sofa armchair armchair tv garden2 garden2 bench2 books car seat2',
      ajie: 'guard guard guard gatelook patrol patrol rack gen pallet car w4',
      linxiao: 'med med med desk desk books wash locker bedside seat2 garden',
      player: 'guard desk stock rack gen pallet radio garden2 sofa2 seat3 w1 w5 tv',
      any: 'seat1 seat2 seat3 sofa sofa2 bench bench2 bunk0 bunk1 bedsit books laundry garden feed stock pallet w1 w2 w3 w4 w5 w6 tv',
    },
    REST: 'bedsit bedside bunk0 bunk1 sofa sofa2 armchair seat1 seat2 bench',
    SPOTS: [[12.5, 9.4], [15.8, 9.2], [12.3, 12.0], [16.5, 12.0], [9.2, 12.3], [18.2, 3.7], [19.4, 4.3], [14.0, 9.4], [18.4, 9.0], [7.4, 6.0], [10.2, 13.0], [17.4, 12.4], [12.4, 1.7]],
    STORE: [[21.7, 6.3, 1.5, 2.6], [3.95, 4.4, 2.4, 3.1, 0.1]],
    tipTrash: 'Piled-up trash: heaped in a corner of the yard, too risky to take out',
    cal: [14.1, 0, 2.2], nail: i => [1.3 + (i % 2) * 1.0, 9.4 + i * 0.9], bag: i => i < 2 ? [18.1 + i * 0.85, 6.75] : [19.5 + (i - 2) * 1.0, 3.7],
    crack: i => [9.6 + i * 4.4, 0, 2.3 + rnd(i) * 0.25], blood: i => [3.9 + i * 0.25, 11.2 + rnd(i) * 1.0],
    efence: [3.4, 6.6, 1.5], holes: [3.4, 14.3, 1.0], trash: [12.6, 9.2], moreC: [22.6, 9.3, 1.4], moreP: [20.5, 12.0, 0], iso: i => [6.9 + (i % 2) * 0.8, 5.0 + (i % 3) * 0.8],
    sky: [[0, 0, 3], [9, 0, 3], [9, 10.5, 0], [24, 10.5, 0], [24, 16, 0], [0, 16, 0]],
    out: { z: 0, tipZ: 'Zombies outside the courtyard wall', tipN: 'Passing neighbor: has no idea yet', peds: [['manBrown', 1.2, 3.2], ['womanGreen', 2.0, 9.6], ['manOld', 0.9, 13.5]],
      start: (i, d) => [0.5 + rnd(i + d) * 2.1, 0.8 + rnd(i * 3 + 1) * 14.4],
      zone: k => k === 'z' && Math.random() < 0.45 ? [2.0 + Math.random() * 0.7, 10.8 + Math.random() * 1.8] : road() },
  };
})();
