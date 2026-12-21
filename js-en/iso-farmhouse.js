/* 山村老屋的斜视角配置：家具、路网、能做的事、各人的习惯（格式见 js/room3d.js 里的 ROOMS） */
(function () {
  const ROOMS = window.GameIsoRooms = window.GameIsoRooms || {};
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const road = () => [0.6 + Math.random() * 10.8, 0.25 + Math.random() * 1.0];        // 屋子后面的路被高墙挡住，只在院墙外这一段活动
  const CRACK = [[14.7, 2.7, 1.7], [18.6, 2.7, 1.1], [22.6, 2.7, 1.4], [10.6, 2.7, 0.4]];
  ROOMS.farmhouse = {
    STATIC: {
      well: ['well', 'Well: +2 water per day'], woodpile: [null, 'Woodpile'], chopblock: [null, 'Chopping block'], vegpatch: ['farm', 'Vegetable plot'], haystack: [null, 'Haystack'], trays: [null, 'Bamboo trays of drying chilies and corn'],
      millstone: [null, 'Stone mill'], jars: ['kitchen', 'Sauce crock and pickle jars'], altar: ['cabinet', 'Altar table: thermos and enamel mugs'], medcab: ['cabinet', 'Medicine box on the cabinet'], table8: ['table', 'Square dining table'],
      bench_n: ['table', 'Long bench'], bench_s: ['table', 'Long bench'], bench_w: ['table', 'Long bench'], bench_e: ['table', 'Long bench'], kang: ['bed', 'Brick kang bed in the east room'], chest: ['cabinet', 'Camphor-wood chest'],
      bed1: ['bed', 'Old wooden bed'], bed2: ['bed', 'Old wooden bed'], nightstand: ['cabinet', 'Kerosene lamp by the bed'], dresser: ['cabinet', 'Chest of drawers'], zaotai: ['kitchen', 'Wood-fired stove and big iron wok'], vat: ['kitchen', 'Water vat'],
      board: ['kitchen', 'Chopping board'], cupboard: ['cabinet', 'Cupboard'], shelf: ['store', 'Granary shelves'], grainbin: ['store', 'Grain bin'], farmtools: [null, 'Hoe and rake'],
    },
    // 路口：院子（G 院门里、WL 井边、Y* 院坝）、堂屋 H*、东屋 E*、灶房 K*、西屋 B2*、谷仓 B*
    NAV: { G: [6.3, 4.3], GW: [4.4, 5.0], GW2: [4.3, 8.0], WL: [5.8, 8.7], VG: [6.0, 11.4], YA: [9.2, 5.6], HO: [12.2, 5.3], HI: [13.8, 5.3], YB: [9.6, 9.2], KO: [12.2, 10.2], KI: [13.8, 10.2], YC: [8.6, 13.0], BO: [12.2, 14.1], BI: [13.8, 14.1],
      HW: [14.4, 5.3], HN: [14.4, 3.9], HNE: [18.6, 3.9], HE: [18.7, 5.6], HSE: [18.7, 7.3], HS: [14.2, 7.3], ED2: [20.3, 5.6], ER: [21.0, 5.6], HK: [14.0, 8.8], K: [15.8, 10.2], B2a: [18.75, 8.7], B2: [20.6, 10.0],
      BN: [14.1, 12.95], BB: [20.6, 13.05], BC: [21.6, 14.2] },
    EDGES: 'G-GW GW-GW2 GW2-WL G-YA YA-HO HO-HI YA-YB WL-YB YB-KO KO-KI YB-YC YC-BO BO-BI WL-VG VG-YC HI-HW HW-HN HN-HNE HNE-HE HE-HSE HSE-HS HS-HW HE-ED2 ED2-ER HS-HK HK-K KI-K HSE-B2a B2a-B2 BI-BN BN-BB BB-BC',
    ACTS: {
      cook: [15.7, 9.55, 'work', 'b', 'K', 10, 22], fire: [16.8, 9.55, 'work', 'b', 'K', 6, 14], vat: [14.45, 11.2, 'work', 'F', 'K', 5, 10], chopv: [16.2, 10.95, 'work', 'f', 'K', 6, 12], cupb: [16.95, 10.4, 'work', 'B', 'K', 4, 8],
      tv: [15.7, 3.95, 'idle', 'b', 'HN', 8, 18], radio: [17.6, 3.9, 'work', 'b', 'HNE', 8, 16], med: [13.9, 3.8, 'work', 'b', 'HN', 6, 14],
      seat_s: [16.25, 6.65, 'sit', 'b', 'HS', 14, 30, 6], seat_w: [15.25, 5.65, 'sit', 'B', 'HW', 14, 30, 6], seat_e: [17.25, 5.65, 'sit', 'F', 'HE', 14, 30], seat_n: [16.25, 4.65, 'sit', 'f', 'HN', 14, 30],
      kang1: [21.75, 4.4, 'sit', 'F', 'ER', 16, 34, 6], kang2: [21.75, 6.3, 'sit', 'F', 'ER', 16, 34, 6], chest: [20.5, 3.9, 'work', 'b', 'ER', 5, 10],
      bed1: [21.7, 8.9, 'sit', 'F', 'B2', 16, 34, 6], bed2: [21.7, 11.2, 'sit', 'F', 'B2', 16, 34, 6], dresser: [18.95, 10.75, 'work', 'f', 'B2', 5, 10],
      stock: [15.5, 12.95, 'work', 'f', 'BN', 6, 14], stock2: [18.5, 12.95, 'work', 'f', 'BB', 6, 14], rack: [20.6, 13.1, 'work', 'b', 'BB', 6, 12], shelf: [22.75, 13.6, 'work', 'B', 'BC', 6, 12], grain: [21.8, 14.7, 'work', 'f', 'BC', 5, 10],
      well: [5.8, 8.15, 'work', 'b', 'WL', 8, 16], chop: [9.9, 4.7, 'work', 'B', 'YA', 10, 20], wood: [9.6, 3.9, 'work', 'b', 'YA', 5, 10], veg: [5.6, 12.0, 'work', 'F', 'VG', 8, 18], veg2: [5.6, 13.8, 'work', 'F', 'VG', 8, 16],
      hens: [3.0, 4.3, 'work', 'F', 'GW', 6, 12], trays: [4.0, 6.4, 'work', 'F', 'GW', 5, 10], mill: [9.4, 11.9, 'work', 'B', 'YC', 6, 12], jars: [11.8, 8.5, 'work', 'B', 'KO', 5, 10], gen: [11.2, 13.95, 'work', 'f', 'BO', 8, 16],
      guard: [6.3, 4.2, 'idle', 'b', 'G', 10, 24], guard2: [5.0, 4.0, 'idle', 'B', 'G', 8, 18], look: [3.4, 3.1, 'idle', 'b', 'GW', 8, 16],
      w1: [10.6, 7.6, 'idle', 'f', 'YB', 4, 9], w2: [7.4, 10.8, 'idle', 'F', 'VG', 4, 9], w3: [14.8, 6.9, 'idle', 'f', 'HS', 4, 9], w4: [19.0, 6.5, 'idle', 'F', 'HSE', 4, 9], w5: [20.2, 9.2, 'idle', 'f', 'B2', 4, 9], w6: [8.0, 13.8, 'idle', 'f', 'YC', 4, 9],
    },
    HABIT: {
      mom: 'cook cook cook fire fire chopv vat hens hens cupb veg seat_n kang1',
      dad: 'seat_s seat_s seat_s chop chop wood tv kang2 mill w1',
      ajie: 'guard guard guard guard2 look rack rack gen chop stock2 w6',
      linxiao: 'med med med well well vat chest shelf seat_e veg2 trays',
      player: 'guard2 well stock rack gen seat_w veg tv radio look w3 w1',
      any: 'seat_s seat_n seat_w seat_e kang1 kang2 bed1 bed2 well wood veg veg2 hens trays mill stock stock2 jars dresser w1 w2 w3 w4 w5 w6 tv',
    },
    REST: 'kang1 kang2 bed1 bed2 seat_s seat_n seat_w seat_e',
    SPOTS: [[10.6, 7.6], [7.4, 10.8], [14.8, 6.9], [19.0, 6.5], [20.2, 9.2], [8.0, 13.8], [10.8, 9.6], [7.2, 12.6], [14.6, 4.4], [20.6, 6.6], [9.0, 7.2], [16.5, 10.4], [6.8, 9.6]],
    STORE: [[14.6, 13.2, 5.4, 2.4]],
    door: 'Courtyard gate', tipTrash: 'Piled-up trash: heaped by the wall, too risky to take out',
    cal: [18.9, 2.7, 1.65], nail: i => [9.2 + i * 0.8, 0.9], bag: i => i < 3 ? [19.3 + i * 0.85, 10.2] : [20.4, 4.3], crack: i => CRACK[i % CRACK.length], blood: i => [5.6 + i * 0.5, 3.9 + rnd(i) * 0.8],
    efence: [10.5, 2.4, 1.0], holes: [9.0, 2.55, 0.45], trash: [16.2, 7.4], moreC: [19.5, 15.9, 1.0], moreP: [8, 15, 0], iso: i => [6.8 + (i % 2) * 0.9, 14 + (i % 3) * 0.6],
    sky: [[-0.3, -0.3, 3], [13, -0.3, 3], [13, 16.3, 3], [13, 16.3, 0], [-0.3, 16.3, 0], [-0.3, -0.3, 0]],
    out: { z: 0, tipZ: 'Zombies outside the courtyard wall', tipN: 'Villager: has no idea yet', peds: [['manOld', 3.5, 0.8], ['womanGreen', 10.5, 0.6]], start: (i, d) => [0.8 + rnd(i + d) * 10.5, 0.25 + rnd(i * 3 + 1) * 1.0],
      zone: k => k === 'z' && Math.random() < 0.45 ? [4.8 + Math.random() * 3.2, 0.4 + Math.random() * 0.6] : road() },
  };
})();
