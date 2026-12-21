/* boat 的斜视角配置：家具、路网、能做的事、各人的习惯（格式见 js/room3d.js 里的 ROOMS）
 * 船横在江心：船头甲板（左）→ 甲板下的船舱 → 鱼舱 → 船尾抬高的驾驶室（右上）；左舷朝岸，右舷朝镜头。人只在船上走，丧尸只在岸上晃。
 */
(function () {
  const ROOMS = window.GameIsoRooms = window.GameIsoRooms || {};
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const CZ = -0.6;          // 船舱地板比甲板低这么多
  const WZ = 1.2;           // 驾驶室比甲板高这么多
  const WL = -1.25;         // 水面
  const SH = -0.5;          // 江岸
  const N = 4.6, S = 13.0;  // 左舷、右舷
  const SR = -2.5;          // 江岸在远处：岸边 r≈-0.2，和左舷之间隔着四格多的水
  const bank = () => [0.6 + Math.random() * 22.8, SR + 0.2 + Math.random() * 1.6];
  ROOMS.boat = {
    STATIC: {
      rail_s: [null, 'Starboard rail: old tires hung along it'], rail_bow: [null, 'Bow rail'], wrail: [null, 'Wheelhouse railing and life ring'],
      winch: [null, 'Windlass: the anchor chain stays taut'], ropes: [null, 'Mooring rope'], netpile: [null, 'Nets and floats: +2 fish per day'], rods: [null, 'Fishing rod and folding stool'], baskets: ['kitchen', 'Fish basket'],
      roller: [null, 'Net drum'], drawbucket: ['bath', 'Bucket on a rope: draws river water, +3 water per day'],
      bunk0: ['bed', 'Bunk bed in the cabin'], bunk1: ['bed', 'Narrow berth in the cabin'], galley: ['kitchen', 'The boat\'s tiny galley'], clocker: ['cabinet', 'Locker'], ftable: ['table', 'Folding table and stools'], medbox: ['cabinet', 'Medicine box'], vests: [null, 'Life jackets'], fishcrates: [null, 'Plastic fish crates'],
      helm: ['desk', 'Helm and wheel'], wchair: ['desk', 'Pilot\'s chair'], chart: ['desk', 'Chart table'], wbench: ['sofa', 'Wheelhouse bench'], skiff: [null, 'Dinghy: the only way ashore to scavenge'],
    },
    // 路口：[列, 行, 高]，没写高的在甲板上；CT-CB 是下船舱的台阶，WB-WT 是上驾驶室的台阶
    NAV: { BW: [3.5, 8.8], BN: [5.0, 6.4], BS: [5.2, 10.8], G: [6.1, 11.5], CT: [7.1, 8.75], CB: [8.7, 8.75, CZ], C1: [9.2, 7.75, CZ], C2: [11.8, 7.75, CZ], C3: [11.8, 9.9, CZ], C4: [9.2, 9.9, CZ],
      N0: [7.2, 5.6], N1: [10.5, 5.6], N2: [14.5, 5.6], N3: [16.5, 5.6], S0: [7.2, 12.2], S1: [10.4, 12.3], S2: [14.6, 12.4], S3: [16.5, 12.3], X: [16.3, 9.0], WB: [16.3, 7.2], WT: [17.9, 7.2, WZ],
      W1: [19.6, 7.2, WZ], W2: [19.6, 6.3, WZ], W3: [19.4, 8.1, WZ], A1: [18.7, 11.1], A2: [20.0, 11.3] },
    EDGES: 'BW-CT BW-BN BW-BS BN-N0 BS-G G-S0 BS-S0 CT-N0 CT-S0 CT-CB CB-C1 C1-C2 C2-C3 CB-C4 C4-C3 N0-N1 N1-N2 N2-N3 N3-WB WB-X X-S3 S0-S1 S1-S2 S2-S3 S3-A1 A1-A2 WB-WT WT-W1 W1-W2 W1-W3',
    // 能做的事：[列, 行, 姿势, 朝向, 从哪个路口过去, 最短秒, 最长秒, 遮挡微调]
    ACTS: {
      fish: [2.7, 10.45, 'sit', 'F', 'BW', 18, 40], net: [4.95, 10.7, 'work', 'F', 'BS', 8, 18], anchor: [3.4, 8.8, 'work', 'F', 'BW', 5, 10], baskets: [5.6, 6.6, 'work', 'B', 'BN', 8, 16],
      guard: [6.1, 11.6, 'idle', 'f', 'G', 10, 24], watch: [13.1, 5.35, 'idle', 'b', 'N1', 8, 18], lookout: [19.9, 9.0, 'idle', 'f', 'W3', 8, 18],
      cook: [12.05, 8.0, 'work', 'B', 'C2', 10, 22], sink: [12.05, 9.1, 'work', 'B', 'C3', 6, 12], med: [12.05, 10.2, 'work', 'B', 'C3', 8, 16],
      bunk0: [9.4, 7.4, 'sit', 'f', 'C1', 16, 34], bunk1: [11.3, 7.4, 'sit', 'f', 'C2', 16, 34], stoolA: [9.2, 9.0, 'sit', 'B', 'C4', 14, 30], stoolB: [11.4, 9.0, 'sit', 'F', 'C3', 14, 30],
      haul: [9.3, 12.4, 'work', 'f', 'S1', 8, 18], draw: [11.6, 12.4, 'work', 'f', 'S1', 6, 12], water: [14.6, 12.35, 'work', 'b', 'S2', 6, 12],
      stock: [14.7, 5.85, 'work', 'f', 'N2', 6, 14], stock2: [16.15, 9.5, 'work', 'F', 'X', 6, 14], rack: [18.75, 10.75, 'work', 'b', 'A1', 6, 12], gen: [20.2, 11.25, 'work', 'B', 'A2', 8, 16],
      helm: [20.75, 7.3, 'sit', 'B', 'W1', 14, 30, -3], chart: [19.4, 5.95, 'work', 'b', 'W2', 8, 18], radio: [18.75, 5.95, 'work', 'b', 'W2', 8, 16], tv: [21.0, 6.5, 'idle', 'B', 'W2', 6, 14],
      wbench1: [18.2, 8.75, 'sit', 'b', 'W3', 16, 34, -4], wbench2: [19.1, 8.75, 'sit', 'b', 'W3', 16, 34, -4],
      w1: [8.0, 12.3, 'idle', 'f', 'S0', 4, 9], w2: [4.4, 9.3, 'idle', 'F', 'BW', 4, 9], w3: [16.3, 10.4, 'idle', 'F', 'X', 4, 9], w4: [7.3, 6.6, 'idle', 'f', 'N0', 4, 9], w5: [18.4, 7.7, 'idle', 'F', 'WT', 4, 9], w6: [10.5, 10.0, 'idle', 'f', 'C4', 4, 9],
    },
    HABIT: {
      mom: 'cook cook cook sink sink baskets baskets haul stoolA bunk1 draw',
      dad: 'fish fish fish net net anchor haul wbench1 stoolB w2',
      ajie: 'guard guard guard watch watch lookout rack gen w1',
      linxiao: 'med med med draw draw water water sink bunk0 stock',
      player: 'helm helm chart radio tv lookout stock stock2 watch gen net w3',
      any: 'stoolA stoolB bunk0 bunk1 wbench1 wbench2 watch draw haul stock stock2 net w1 w2 w3 w4 w5 w6',
    },
    REST: 'bunk0 bunk1 stoolA stoolB wbench1 wbench2',
    SPOTS: [[6.6, 9.0], [8.0, 12.3], [12.6, 12.3], [16.3, 10.2], [10.0, 5.6], [5.0, 6.4], [18.8, 11.2], [14.6, 5.7], [4.3, 9.4], [16.3, 8.2], [7.2, 6.8], [6.2, 10.4], [20.2, 12.3]],
    STORE: [[13.7, 6.3, 2.0, 4.9, CZ]],
    door: 'Boarding gate', tipTrash: 'Piled-up trash: can\'t dump it in the river, we still drink that water',
    cal: [18.25, N + 0.2, WZ + 1.5], nail: i => [8.4 + i * 1.0, 5.05], bag: i => [4.0 + i * 0.9, 8.0], crack: i => [8 + i * 4.2, S + 0.03, -0.8 + rnd(i) * 0.3], blood: i => [5.2 + i * 0.8, 11.0 + rnd(i) * 0.6],
    efence: [9.0, N, 0.9], holes: [13.5, N, 0.6], trash: [8.4, 12.2], moreC: [14.7, 10.6, 0.9], moreP: [20, 14.6, WL], iso: i => [3.4 + (i % 2) * 0.8, 6.3 + (i % 3) * 0.6],
    sky: [[-0.3, SR - 0.3, 2], [24.3, SR - 0.3, 2], [24.3, 16.3, WL], [-0.3, 16.3, WL]],
    tv: ['Fish finder: school after school on the screen', 'Fish finder: now and then something walks slowly across the bottom'],
    extra: [['dryfish', null, 'Drying rack: fish we can\'t finish, dried for later', 'surv'], ['laundry', null, 'Laundry drying on the port side', 'prep']],
    out: { z: SH, tipZ: 'Zombies on the bank: they can\'t swim, so they just stare across the water', tipN: 'Angler on the bank: has no idea yet', peds: [['manOld', 3.6, SR + 1.5], ['manBrown', 10.3, SR + 1.5], ['womanGreen', 18.2, SR + 1.6]],
      start: (i, d) => [0.8 + rnd(i + d) * 22.4, SR + 0.2 + rnd(i * 3 + 1) * 1.6],
      zone: k => k === 'z' ? (Math.random() < 0.45 ? [9.0 + Math.random() * 3, SR + 0.9 + Math.random() * 0.9] : bank()) : [0.8 + Math.random() * 22, SR + 1.0 + Math.random() * 0.8] },
  };
})();
