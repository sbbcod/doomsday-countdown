/* 废弃工厂的斜视角配置：家具、路网、能做的事、各人的习惯（格式见 js/room3d.js 里的 ROOMS）
 * 左边是厂外的路和围墙大铁门，进门是院子，再往里是车间：北边机加工区、南边托盘储物区、东南角隔出来的生活区；东北角集装箱顶上是二层办公室（钢楼梯 S0-S1）。
 */
(function () {
  const ROOMS = window.GameIsoRooms = window.GameIsoRooms || {};
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const MZ = 2.4;                                    // 二层办公室比车间地面高这么多
  const road = () => [0.5 + Math.random() * 2.2, 0.6 + Math.random() * 14.8];
  ROOMS.factory = {
    // 家具 → [互动, 提示]
    STATIC: {
      lathe1: [null, 'Lathe: still turning when the power went out'], lathe2: [null, 'Lathe'], press: [null, 'Punch press'], bench: [null, 'Fitter\'s bench: vise and tool wall'], shelf: ['store', 'Pallet racking'], drums: [null, 'Oil drums'],
      crane: [null, 'Overhead crane: five-ton electric hoist'], palletjack: ['store', 'Hand pallet jack'], forklift: [null, 'Forklift: the battery died long ago'],
      bunk0: ['bed', 'Bunk beds'], bunk1: ['bed', 'Bunk beds'], bunk2: ['bed', 'Bunk beds'], locker: ['cabinet', 'Workers\' lockers'], counter: ['kitchen', 'Stove hauled over from the canteen'], ktable: ['table', 'Folding table: thermos and enamel bowls'],
      medbed: ['bed', 'Camp cot: used as a sickbed'], medcab: ['cabinet', 'Infirmary medicine cabinet'], barrel: ['sofa', 'Oil drum for a warming fire'],
      cdesk: ['desk', 'The manager\'s desk'], cchair: ['desk', 'Swivel chair'], files: ['cabinet', 'Filing cabinet: full of ledgers nobody wants'], mapboard: ['desk', 'Site plan on the wall'],
    },
    // 路口：[列, 行, 高]，没写高的在地面；S0-S1 是上二层的钢楼梯
    NAV: { YG: [6.3, 7.5], YN: [6.3, 4.0], YS: [6.3, 12.6], D0: [7.0, 7.5], W0: [8.4, 7.5], A1: [10.7, 7.5], A1b: [11.8, 7.5], A2: [15.9, 7.5], A2n: [15.9, 5.5], A3: [22.2, 7.5],
      M1: [10.7, 5.0], M2: [10.7, 2.2], ME: [14.2, 5.0],
      SA: [11.8, 9.2], SC: [11.8, 12.5], SW: [9.6, 12.5], SE: [14.2, 12.5], LE: [16.1, 12.4],
      L1: [17.4, 12.3], L2: [19.6, 11.5], L3: [22.2, 11.5], LN: [22.2, 8.5], L3b: [22.2, 9.6], L4: [22.2, 14.0], L5: [17.5, 13.3],
      S0: [17.0, 5.5], S1: [22.2, 5.5, MZ], OL: [23.1, 5.5, MZ], O1: [23.1, 3.8, MZ], O2: [20.0, 3.0, MZ] },
    EDGES: 'YG-YN YG-YS YG-D0 D0-W0 W0-A1 A1-A1b A1b-A2 A2-A3 A2-A2n A2n-S0 S0-S1 S1-OL OL-O1 O1-O2 A1-M1 M1-M2 M1-ME A1b-SA SA-SC SC-SW SC-SE SE-LE LE-L1 L1-L2 L2-L3 L3-L3b L3b-LN LN-A3 L3-L4 L1-L5',
    // 能做的事：[列, 行, 姿势, 朝向, 从哪个路口过去, 最短秒, 最长秒, 遮挡微调]
    ACTS: {
      cook: [22.55, 12.5, 'work', 'B', 'L3', 10, 22], sink: [22.55, 10.9, 'work', 'B', 'L3', 6, 12], locker: [22.75, 9.35, 'work', 'B', 'L3b', 5, 10],
      stool1: [18.2, 12.7, 'sit', 'B', 'L1', 14, 30, 6], stool2: [21.0, 12.7, 'sit', 'F', 'L3', 14, 30, 6], stool3: [19.6, 11.9, 'sit', 'f', 'L2', 14, 30],
      bunk0: [17.45, 11.0, 'sit', 'f', 'L1', 16, 34], bunk1: [18.95, 11.0, 'sit', 'f', 'L2', 16, 34], bunk2: [20.45, 11.0, 'sit', 'f', 'L2', 16, 34],
      fire1: [17.6, 13.72, 'sit', 'f', 'L5', 16, 36, 4], fire2: [18.52, 14.62, 'sit', 'F', 'L5', 16, 36, 4], cot: [21.7, 15.75, 'sit', 'f', 'L4', 16, 34, 8],
      med: [22.9, 14.6, 'work', 'B', 'L4', 8, 18], nurse: [21.8, 14.4, 'work', 'f', 'L4', 8, 16],
      lathe: [9.2, 4.35, 'work', 'b', 'M1', 10, 22], lathe2: [12.5, 4.35, 'work', 'b', 'M1', 8, 18], press: [15.2, 4.35, 'work', 'b', 'ME', 8, 16],
      bench: [8.9, 1.65, 'work', 'b', 'M2', 10, 22], rack: [11.9, 1.3, 'work', 'b', 'M2', 6, 12], shelf: [14.6, 1.7, 'work', 'b', 'M2', 6, 12],
      stock: [11.55, 10.9, 'work', 'F', 'SA', 6, 14], stock2: [12.05, 14.2, 'work', 'B', 'SC', 6, 14], stock3: [9.6, 12.45, 'work', 'b', 'SW', 6, 14], count: [14.2, 12.55, 'idle', 'f', 'SE', 6, 12],
      guard: [5.0, 7.5, 'idle', 'F', 'YG', 10, 24], guard2: [4.6, 9.0, 'idle', 'F', 'YG', 8, 18], gen: [5.0, 2.75, 'work', 'b', 'YN', 8, 16], forklift: [5.9, 12.3, 'work', 'F', 'YS', 8, 16], water: [5.3, 14.3, 'work', 'f', 'YS', 6, 12], hens: [6.1, 10.3, 'work', 'F', 'YS', 5, 10],
      cdesk: [19.6, 1.75, 'sit', 'b', 'O2', 14, 30, -3], screens: [20.7, 1.8, 'idle', 'b', 'O2', 8, 16], radio: [18.5, 1.75, 'work', 'b', 'O2', 8, 16], files: [22.8, 1.35, 'work', 'b', 'O1', 6, 12], map: [23.4, 2.8, 'idle', 'B', 'O1', 8, 18], look: [17.55, 3.2, 'idle', 'F', 'O2', 8, 18],
      w1: [9.2, 7.0, 'idle', 'f', 'W0', 4, 9], w2: [13.6, 8.0, 'idle', 'F', 'A1b', 4, 9], w3: [19.2, 7.3, 'idle', 'f', 'A3', 4, 9], w4: [12.6, 5.6, 'idle', 'f', 'M1', 4, 9], w5: [6.2, 5.6, 'idle', 'F', 'YN', 4, 9], w6: [20.6, 13.9, 'idle', 'F', 'L4', 4, 9],
    },
    // 各人的习惯：写在前面的更常做
    HABIT: {
      mom: 'cook cook cook sink sink locker stool1 stool3 hens water bunk1 fire1',
      dad: 'lathe lathe bench bench forklift press fire2 fire2 stool2 gen w4',
      ajie: 'guard guard guard guard2 rack rack look stock2 gen bench w5',
      linxiao: 'med med med nurse nurse cot sink water stool3 stock w6',
      player: 'cdesk cdesk screens map radio look guard2 count stock3 bench files w1',
      any: 'stool1 stool2 stool3 fire1 fire2 bunk0 bunk1 bunk2 shelf stock stock2 stock3 count locker lathe2 look w1 w2 w3 w4 w5 w6',
    },
    REST: 'bunk0 bunk1 bunk2 cot fire1 fire2 stool1 stool2 stool3',
    SPOTS: [[9.2, 7.0], [13.6, 8.0], [19.2, 7.3], [12.6, 5.6], [6.2, 5.6], [20.6, 13.9], [16.0, 9.6], [14.6, 6.9], [8.6, 8.2], [21.4, 9.8], [11.8, 13.0], [6.2, 11.2], [18.4, 7.9]],
    STORE: [[7.7, 9.9, 3.5, 2.0], [12.5, 9.9, 3.0, 2.0], [7.7, 13.1, 3.5, 2.0], [12.5, 13.1, 3.0, 2.0]],
    door: 'Factory main gate', tipTrash: 'Piled-up trash: heaped at the foot of the wall',
    cal: [7.75, 0, 1.75], nail: i => [1.0 + (i % 2) * 1.1, 9.6 + i * 1.0], bag: i => i < 2 ? [19.2 + i * 0.9, 14.9] : [12.4 + (i - 2) * 0.95, 5.6],
    crack: i => [3.2, [1.6, 4.6, 10.2, 12.8][i], 0.45 + rnd(i) * 0.4], blood: i => [2.0 + rnd(i) * 0.9, 6.5 + i * 0.6],
    efence: [3.3, 12.6, 1.7], holes: [3.3, 4.6, 0.9], trash: [14.4, 8.9], moreC: [16.0, 15.7, 1.5], moreP: [20, 16, 0], iso: i => [4.4 + (i % 2) * 0.8, 2.9 + (i % 3) * 0.4],
    sky: [[0, 0, 3], [7, 0, 3], [7, 16, 3], [7, 16, 0], [0, 16, 0], [0, 0, 0]],
    tv: ['Office CCTV: gate, yard, workshop', 'CCTV: only a few feeds left, and nothing but shapes outside the gate'],
    extra: [['fire', 'sofa', 'Broken-up pallets burning in the drum', 'surv', 1]],
    out: { z: 0, tipZ: 'Zombies outside the wall', tipN: 'Passing worker: has no idea yet', peds: [['manBrown', 1.2, 3.4], ['manBlue', 2.2, 11.6], ['manOld', 0.9, 13.4]], start: (i, d) => [0.5 + rnd(i + d) * 2.2, 0.6 + rnd(i * 3 + 1) * 14.8],
      zone: k => k === 'z' && Math.random() < 0.45 ? [1.7 + Math.random() * 1.1, 6.2 + Math.random() * 2.6] : road() },
  };
})();
