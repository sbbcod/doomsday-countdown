/* 我的房间：整套房子的俯视平面图（Kenney Top-down 素材，CC0）
 * 三种据点各有一张平面图；囤的货变成一个个箱子堆进储物区，设备、改造、队友都会出现在对应的房间里。
 */
(function () {
  'use strict';
  const D = window.GameData;
  const { ITEMS, CAT_ORDER, CAT_NAMES, SHELTERS, NPCS, SKILLS } = D;
  const GI = window.GameIcons;
  const ART = window.GameArt;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tip = t => `data-tip="${esc(t)}"`;
  const COLS = 24, ROWS = 16;
  const T = k => ART.url(k);
  const P = (c, r, w, h) => `left:${c / COLS * 100}%;top:${r / ROWS * 100}%;width:${(w || 1) / COLS * 100}%;height:${(h || 1) / ROWS * 100}%`;
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const CAT_HUE = { food: 0, water: 170, med: 300, weapon: 220, tool: 40, build: 20, energy: 60, misc: 120 };
  // 家具贴图 → 点击后的互动（引擎里的 roomOpts）
  const TILE_HOT = { t102: 'bed', t105: 'bed', t296: 'kitchen', t321: 'kitchen', t322: 'kitchen', t323: 'kitchen', t294: 'kitchen', t270: 'bath', t535: 'bath',
    t474: 'sofa', t475: 'sofa', t476: 'sofa', t477: 'sofa', t478: 'sofa', t447: 'sofa', t448: 'sofa', t449: 'sofa', t501: 'sofa', t502: 'sofa', t503: 'sofa',
    t480: 'desk', t481: 'desk', t482: 'desk', t507: 'table', t508: 'table', t506: 'table', t529: 'table', t528: 'desk', t183: 'plant', t181: 'plant', t208: 'plant', t209: 'plant', t453: 'cabinet' };
  const HOT_NAME = { bed: '床', kitchen: '厨房', bath: '卫生间', sofa: '沙发', desk: '书桌', table: '餐桌', plant: '绿植', cabinet: '柜子', tv: '电视', window: '窗户', door: '大门', store: '储物区', gen: '发电机', radio: '电台', weapons: '武器架', farm: '菜地', hens: '鸡舍', pet: '宠物', calendar: '日历', clock: '挂钟', well: '水井', net: '渔网', helipad: '停机坪' };

  // ======================= 三张平面图 =======================
  // rooms: [名称, c, r, w, h, 地砖]；walls 自动沿房间边画；doors: 墙上的门洞
  const WOOD = 'wood', LWOOD = 'lwood', TILE = 'tile', CON = 'con', CARPET = 'carpet', GRASS = 'grass', DIRT = 'dirt', ASPH = 'asph', TERRA = 'terra';
  const FLOOR = { wood: 't44', lwood: 't97', tile: 't272', con: 't8', carpet: 't350', grass: 't1', dirt: 't5', asph: 't86', terra: 't14' };

  const LAYOUTS = {
    apartment: {
      ground: CON, groundName: '楼道',
      outside: [[0, 0, 4, 16]], zombieArea: [[0.3, 0.5, 3.2, 15]],
      rooms: [
        ['厨房', 4, 0, 6, 6, TILE], ['卫生间', 10, 0, 4, 6, TILE], ['主卧', 14, 0, 10, 6, CARPET],
        ['玄关', 4, 6, 4, 3, WOOD], ['次卧·储物', 4, 9, 4, 4, WOOD], ['客厅', 8, 6, 10, 7, WOOD], ['书房', 18, 6, 6, 7, LWOOD],
        ['阳台', 4, 13, 20, 3, TERRA],
      ],
      entrance: { c: 3.85, r: 6.6, w: 0.3, h: 1.8, side: 'v', out: [-1, 0] },
      windows: [[15, 15.85, 3, 0.15], [19, 15.85, 3, 0.15], [7, 15.85, 3, 0.15], [24 - 0.15, 1.5, 0.15, 3], [24 - 0.15, 8, 0.15, 3]],
      furniture: [
        ['t296', 4.2, 0.2], ['t321', 5.2, 0.2], ['t323', 6.2, 0.2], ['t322', 7.2, 0.2], ['t294', 9, 0.2],
        ['t270', 10.3, 0.3, 1.6, 1], ['t535', 12.8, 0.3], ['t323', 12.8, 4.6],
        ['t102', 15, 0.4, 1, 1.7], ['t105', 16.2, 0.4, 1, 1.7], ['t453', 22.6, 0.3], ['t183', 23, 4.8],
        ['t343', 10, 9.5], ['t344', 11, 9.5], ['t345', 12, 9.5], ['t506', 11, 9.5],
        ['t474', 10, 11.6], ['t475', 11, 11.6], ['t476', 12, 11.6], ['t477', 13.2, 10.2],
        ['t507', 14.6, 6.5], ['t508', 15.6, 6.5], ['t529', 14.6, 7.5], ['t529', 15.6, 7.5],
        ['t480', 18.4, 6.3], ['t481', 19.4, 6.3], ['t528', 19, 7.3], ['t181', 17, 14.2],
      ],
      tv: [10.4, 6.15, 2.2, 0.5],
      storage: [[4.25, 9.25, 3.5, 3.5], [16, 10.6, 1.8, 2.2], [20.4, 9.6, 3.4, 3.2], [4.3, 6.2, 1.3, 2.6], [8.3, 13.2, 6, 1.4]],
      spots: [[11.5, 8], [13.5, 8.5], [6, 7.4], [16, 3], [20.5, 8.4], [9.2, 11], [7, 2.8], [12, 2.6], [17, 9], [21, 3.4], [15, 14.2], [10.5, 14.4]],
      anchors: {
        generator: [21, 13.3, 1.4, 1.4], battery: [22.5, 13.5], diesel: [19.6, 13.5], purifier: [5.4, 13.4], tank: [4.5, 13.3, 1, 1.2], radio: [18.7, 6.4, 0.7, 0.7], drone: [19.7, 6.45, 0.7, 0.7], walkie: [20.5, 6.5, 0.6, 0.6],
        weapons: [21.4, 6.3], armor: [23, 7.6], gasmask: [23, 8.5], sleepbag: [14.5, 3], stove: [8.2, 0.25], lantern: [13.8, 8.2], raincollector: [6.8, 13.4, 1.2, 1.2],
        solar: [9, 14.6], nail: [1, 6.2], wire: [0.2, 9.2, 'v'], chickens: [15, 13.5], farm: null, bags: [5, 6.6], clock: [16.8, 6.15], calendar: [8.4, 6.2],
      },
      rain: [4, 13, 20, 3],
      label: '6 楼 · 老小区两居室',
    },
    villa: {
      ground: GRASS, groundName: '院子',
      outside: [[0, 0, 24, 16]], zombieArea: [[0.4, 0.4, 23, 0.8], [0.4, 15, 9, 0.7], [14, 15, 9.6, 0.7], [0.4, 1, 0.8, 14], [22.9, 1, 0.8, 14]],
      rooms: [
        ['厨房', 6, 1, 5, 4, TILE], ['卫生间', 11, 1, 3, 4, TILE], ['卧室', 14, 1, 5, 4, CARPET],
        ['客厅', 6, 5, 7, 6, LWOOD], ['储藏室', 13, 5, 5, 6, WOOD], ['车库', 18, 5, 5, 6, CON],
      ],
      extra: [['菜地', 1.4, 10.2, 4.4, 4.6, DIRT], ['鸡舍', 1.4, 1.6, 3.6, 3.2, DIRT], ['车道', 18.5, 11, 4, 4.9, ASPH], ['小路', 8.4, 11, 2, 4.9, DIRT]],
      fence: true, gate: [8.4, 15.7, 2, 0.3],
      entrance: { c: 8.6, r: 10.85, w: 1.8, h: 0.3, side: 'h', out: [0, 1] },
      windows: [[6, 2, 0.15, 2], [6, 7, 0.15, 2], [15, 1, 2.5, 0.15], [7.5, 1, 2, 0.15]],
      furniture: [
        ['t296', 6.2, 1.2], ['t321', 7.2, 1.2], ['t323', 8.2, 1.2], ['t294', 10, 1.2],
        ['t270', 11.2, 1.3, 1.6, 1], ['t535', 12.8, 3.8],
        ['t102', 14.3, 1.2, 1, 1.7], ['t105', 15.4, 1.2, 1, 1.7], ['t102', 16.5, 1.2, 1, 1.7], ['t453', 18, 3.8],
        ['t346', 7.5, 7], ['t347', 8.5, 7], ['t348', 9.5, 7], ['t506', 8.5, 7],
        ['t447', 7.5, 8.8], ['t448', 8.5, 8.8], ['t449', 9.5, 8.8], ['t478', 11, 7.5], ['t183', 12, 5.2],
        ['t181', 20, 0.4, 1.6, 1.6], ['t183', 1.5, 6.5, 1.4, 1.4], ['t181', 22.3, 7, 1.4, 1.4], ['t208', 13, 13, 1.6, 1.6], ['t209', 15.6, 12.6, 1.4, 1.4],
      ],
      tv: [7.6, 5.15, 2.2, 0.5],
      car: [19.2, 7, 2.4, 3.6],
      storage: [[13.25, 5.25, 4.5, 5.5], [18.2, 5.3, 1.8, 1.6], [6.3, 9.8, 1.2, 1.1]],
      spots: [[9.5, 6.3], [11.5, 9.5], [7.5, 3], [16, 3.4], [20, 6], [9.4, 13], [3.5, 9], [14, 12], [12.5, 3.2], [7.3, 9.8], [21.5, 12.5], [5, 13]],
      anchors: {
        generator: [21.2, 5.3, 1.4, 1.4], battery: [22.4, 6.8], diesel: [22.4, 7.8], purifier: [10.2, 4.1], tank: [11, 11.4, 1, 1.2], radio: [18.1, 3.9, 0.7, 0.7], drone: [17.3, 3.9, 0.7, 0.7], walkie: [16.6, 4, 0.6, 0.6],
        weapons: [11.4, 5.3], armor: [12.4, 10], gasmask: [11.6, 10], sleepbag: [14.4, 2.6], stove: [9.2, 1.25], lantern: [10.8, 6.6], raincollector: [5, 0.4, 1.2, 1.2],
        solar: [15, 12.4], nail: [8.2, 12.2], wire: null, chickens: [1.6, 1.8], farm: [1.5, 10.3, 4.2, 4.4], bags: [9, 11.4], clock: [12.2, 5.15], calendar: [6.2, 5.2],
      },
      rain: [0, 0, 24, 16],
      label: '郊区独栋小院',
    },
    bunker: {
      ground: CON, groundName: '地面',
      outside: [[0, 0, 24, 2.6]], zombieArea: [[0.4, 0.2, 23, 2]],
      rooms: [
        ['入口通道', 9, 2.6, 5, 3.4, CON], ['宿舍', 0, 2.6, 5, 9.4, CON], ['水箱间', 5, 2.6, 4, 3.4, TILE], ['医务室', 14, 2.6, 5, 3.4, TILE],
        ['发电机房', 19, 2.6, 5, 5, CON], ['指挥室', 19, 7.6, 5, 4.4, LWOOD], ['储物大厅', 5, 6, 14, 6, CON],
        ['厨房', 0, 12, 8, 4, TILE], ['厕所', 8, 12, 3, 4, TILE], ['武器库', 11, 12, 13, 4, CON],
      ],
      ramp: [9.5, 0, 4, 2.6],
      entrance: { c: 9.6, r: 2.45, w: 3.8, h: 0.35, side: 'h', blast: true, out: [0, -1] },
      windows: [],
      vents: [[2, 2.5, 1, 0.25], [16, 2.5, 1, 0.25], [21, 2.5, 1, 0.25]],
      furniture: [
        ['t102', 0.3, 3], ['t102', 1.3, 3], ['t102', 2.3, 3], ['t105', 0.3, 5], ['t105', 1.3, 5], ['t105', 2.3, 5], ['t102', 0.3, 7.5], ['t102', 1.3, 7.5],
        ['t102', 15, 3.2], ['t323', 17.6, 3], ['t294', 18, 4.6],
        ['t296', 0.3, 12.2], ['t321', 1.3, 12.2], ['t323', 2.3, 12.2], ['t507', 3.5, 14], ['t508', 4.5, 14], ['t529', 3.5, 15], ['t529', 4.5, 15],
        ['t535', 8.4, 12.3], ['t535', 9.6, 12.3],
        ['t480', 19.5, 8], ['t481', 20.5, 8], ['t482', 21.5, 8], ['t528', 20.5, 9], ['t529', 21.5, 9],
        ['t501', 15.5, 10.4], ['t502', 16.5, 10.4], ['t503', 17.5, 10.4],
      ],
      tv: [20.6, 7.7, 2.2, 0.45],
      storage: [[5.3, 6.3, 9.5, 5.4], [11.3, 12.3, 4, 3.4], [15, 6.3, 3.7, 3.4]],
      spots: [[16.5, 8.5], [11, 4], [2.5, 9.6], [20.5, 10.5], [15.5, 4.4], [6, 14.4], [12.4, 4.6], [22, 4.8], [17.5, 13.6], [4.5, 9.6], [9.6, 14.6], [21, 13.6]],
      anchors: {
        generator: [20.2, 3, 1.6, 1.6], battery: [22.6, 3.1], diesel: [22.6, 4.3], purifier: [6.8, 3], tank: [5.3, 2.9, 1.3, 1.6], radio: [19.6, 8.1, 0.7, 0.7], drone: [21.6, 8.1, 0.7, 0.7], walkie: [22.6, 8.2, 0.6, 0.6],
        weapons: [16.5, 12.3], armor: [22.6, 12.4], gasmask: [21.6, 12.4], sleepbag: [3.5, 7.5], stove: [3.3, 12.25], lantern: [13, 9], raincollector: [14.5, 0.8, 1.2, 1.2],
        solar: [16.5, 0.5], nail: [10, 1.4], wire: [6, 1.6, 'h'], chickens: null, farm: null, bags: [12, 3.2], clock: [10, 6.1], calendar: [5.3, 6.1],
      },
      rain: [0, 0, 24, 2.6],
      label: '人防地下室',
    },
    farmhouse: {
      ground: GRASS, groundName: '山野',
      outside: [[0, 0, 24, 16]], zombieArea: [[0.4, 0.3, 23, 0.6], [0.4, 15.2, 9, 0.6], [14, 15.2, 9.6, 0.6], [0.3, 1, 0.6, 14], [23.1, 1, 0.6, 14]],
      rooms: [
        ['西厢·灶房', 3, 1, 5, 4, TERRA], ['堂屋', 8, 1, 8, 4, LWOOD], ['东厢·卧室', 16, 1, 5, 7, CARPET],
        ['西厢·柴房', 3, 5, 5, 4, WOOD], ['粮仓', 16, 8, 5, 4, WOOD],
      ],
      extra: [['院坝', 8, 5, 8, 6, DIRT], ['菜地', 1, 11, 6, 4, DIRT], ['鸡舍', 17.5, 12.4, 4, 3, DIRT], ['晒谷场', 8.6, 11.6, 6, 3, TERRA]],
      fence: true, fenceStyle: 'stone', gate: [11, 15.7, 2, 0.3],
      entrance: { c: 11, r: 15.55, w: 2, h: 0.35, side: 'h', out: [0, 1] },
      windows: [[9, 4.85, 2, 0.15], [13, 4.85, 2, 0.15], [20.85, 2, 0.15, 3]],
      furniture: [['t296', 3.2, 1.2], ['t321', 4.2, 1.2], ['t507', 10, 2], ['t508', 11, 2], ['t529', 10, 3], ['t529', 11, 3], ['t102', 16.3, 1.3, 1, 1.7], ['t105', 17.5, 1.3, 1, 1.7], ['t181', 1, 1, 1.6, 1.6], ['t183', 21.6, 9, 1.4, 1.4], ['t181', 6.6, 9.4, 1.3, 1.3]],
      props: [['rwell', 11.4, 7.2, 1.3, 1.3, '水井：每天 +2 份水']],
      storage: [[3.25, 5.25, 4.5, 3.5], [16.25, 8.25, 4.5, 3.5]],
      spots: [[12, 3], [10, 7], [14, 8.4], [5, 2.6], [18, 4.4], [4, 12.5], [12, 13], [18.5, 9.5], [9.4, 9.4], [14.5, 2.4], [2, 9], [20, 14]],
      anchors: { generator: [8.4, 9.4, 1.4, 1.4], battery: [9.9, 9.6], diesel: [9.9, 10.5], purifier: [13.4, 6.3], tank: [14.6, 6.2, 1, 1.2], radio: [15, 1.3, 0.7, 0.7], drone: [14.2, 1.3, 0.7, 0.7], walkie: [13.5, 1.35, 0.6, 0.6],
        weapons: [8.3, 1.3], armor: [20.2, 6.8], gasmask: [19.4, 6.8], sleepbag: [16.3, 4.6], stove: [5.3, 1.25], lantern: [12.2, 6.2], raincollector: [7, 0.15, 1.2, 1.2],
        solar: [9.2, 11.8], nail: [11, 13.6], wire: null, chickens: [17.8, 12.7], farm: [1.3, 11.2, 5.4, 3.6], bags: [11.2, 14.2], clock: [12.5, 1.15], calendar: [15, 3.6] },
      rain: [0, 0, 24, 16], label: '山村老屋 · 离城八十公里',
    },
    factory: {
      ground: ASPH, groundName: '厂区',
      outside: [[0, 0, 24, 16]], zombieArea: [[0.4, 0.3, 23, 0.8], [0.4, 14.8, 23, 0.8], [0.3, 1, 0.8, 14], [23, 1, 0.8, 14]],
      rooms: [['车间', 2, 2, 12, 8, CON], ['仓库', 14, 2, 8, 8, CON], ['办公室', 2, 10, 6, 4, LWOOD], ['宿舍', 8, 10, 6, 4, CARPET], ['配电房', 14, 10, 4, 4, TILE], ['食堂', 18, 10, 4, 4, TILE]],
      fence: true, fenceStyle: 'wall', gate: [9, 15.7, 4, 0.3],
      entrance: { c: 1.85, r: 4, w: 0.35, h: 3, side: 'v', out: [-1, 0] },
      windows: [[4, 1.85, 3, 0.15], [9, 1.85, 3, 0.15], [16, 1.85, 3, 0.15]],
      car: [0.3, 10.6, 1.5, 3.2],
      furniture: [['t480', 4, 4], ['t481', 5, 4], ['t482', 6, 4], ['t480', 4, 7], ['t481', 5, 7], ['t482', 6, 7], ['t453', 2.4, 10.4], ['t528', 3.4, 11.3],
        ['t102', 8.3, 10.3, 1, 1.7], ['t102', 9.4, 10.3, 1, 1.7], ['t105', 10.5, 10.3, 1, 1.7], ['t105', 11.6, 10.3, 1, 1.7], ['t296', 21, 10.2], ['t321', 20, 10.2], ['t507', 19, 11.8], ['t508', 20, 11.8]],
      storage: [[14.3, 2.3, 7.4, 7.4], [8.5, 2.6, 5, 2.6]],
      spots: [[7, 8.6], [10, 6], [3.5, 12.6], [12, 12.6], [16, 12], [20, 13.2], [5, 8.8], [12.4, 8.8], [3, 3], [1, 8.4], [22.6, 6], [22.8, 13]],
      anchors: { generator: [14.5, 10.4, 1.5, 1.5], battery: [16.3, 10.5], diesel: [16.3, 11.4], purifier: [21, 12.8], tank: [22.2, 10.4, 1, 1.2], radio: [3.6, 10.4, 0.7, 0.7], drone: [4.4, 10.4, 0.7, 0.7], walkie: [5.2, 10.5, 0.6, 0.6],
        weapons: [2.3, 2.3], armor: [10.6, 7.6], gasmask: [11.5, 7.6], sleepbag: [8.4, 12.4], stove: [21.2, 11.2], lantern: [10, 4.5], raincollector: [0.3, 0.3, 1.2, 1.2],
        solar: [3, 0.3], nail: null, wire: null, chickens: null, farm: null, bags: [3, 8.4], clock: [7, 2.2], calendar: [12.6, 2.2] },
      rain: [0, 0, 24, 16], label: '废弃机械厂',
    },
    boat: {
      ground: 'water', groundName: '江面',
      outside: [[0, 0, 24, 16]], zombieArea: [[0.2, 0.5, 1.8, 15]],
      extra: [['江岸', 0, 0, 2.4, 16, DIRT]],
      hull: [4.6, 2.6, 17.8, 10.8],
      rooms: [['甲板', 4.8, 2.8, 17, 10.4, WOOD], ['船舱·卧铺', 11, 4, 4, 6, CARPET], ['驾驶舱', 15, 4, 4, 4, LWOOD], ['厨房', 15, 8, 4, 4, TILE], ['货舱', 5, 7, 6, 6, CON]],
      entrance: { c: 4.6, r: 7.4, w: 0.35, h: 2, side: 'v', out: [-1, 0] },
      windows: [[15.5, 3.85, 3, 0.15], [11.5, 3.85, 3, 0.15]],
      furniture: [['t102', 11.3, 4.3, 1, 1.7], ['t102', 12.5, 4.3, 1, 1.7], ['t105', 13.7, 4.3, 1, 1.7], ['t296', 15.2, 8.2], ['t323', 16.2, 8.2], ['t453', 17.8, 4.2]],
      props: [['rrow', 2.6, 7.6, 1.8, 0.9, '上岸用的小舢板'], ['rnet', 19.4, 12.2, 2.4, 1, '渔网：每天 +2 份鱼']],
      storage: [[5.25, 7.25, 5.5, 5.5], [5.3, 3.3, 5.4, 3.4]],
      spots: [[8, 5], [13, 8.6], [16.5, 6], [17, 10.5], [9.5, 11.5], [6.4, 4.6], [20, 9.5], [12.2, 11.6], [20.6, 6], [7.6, 10], [14, 12.4], [10.4, 3.4]],
      anchors: { generator: [19.4, 4.2, 1.3, 1.3], battery: [19.6, 5.7], diesel: [20.6, 5.7], purifier: [18, 8.2], tank: [18.2, 10.6, 1, 1.2], radio: [17.9, 5.3, 0.7, 0.7], drone: [18.7, 6.5, 0.7, 0.7], walkie: [16, 4.3, 0.6, 0.6],
        weapons: [11.3, 8.4], armor: [13.5, 8.4], gasmask: [14.3, 8.4], sleepbag: [11.3, 6.3], stove: [17.2, 8.2], lantern: [10, 9], raincollector: [20.6, 11.4, 1.2, 1.2],
        solar: [19.6, 2.9], nail: null, wire: [2.6, 3, 'v'], chickens: [7.2, 3.4], farm: null, bags: [8.6, 3.4], clock: [17, 4.2], calendar: [14, 7.1] },
      rain: [0, 0, 24, 16], label: '江心渔船',
    },
    tower: {
      ground: CON, groundName: '楼梯间',
      outside: [[0, 6, 4, 10]], zombieArea: [[0.3, 8.4, 3.4, 7.2]],
      rooms: [['天台', 4, 0, 20, 6, TERRA], ['玄关', 4, 6, 4, 6, WOOD], ['客厅', 8, 6, 9, 6, LWOOD], ['厨房', 17, 6, 4, 4, TILE], ['卫生间', 21, 6, 3, 4, TILE],
        ['次卧·储物', 4, 12, 6, 4, WOOD], ['书房', 10, 12, 7, 4, LWOOD], ['主卧', 17, 10, 7, 6, CARPET]],
      entrance: { c: 3.85, r: 8, w: 0.35, h: 2, side: 'v', out: [-1, 0] },
      windows: [[23.85, 11, 0.15, 3], [18, 15.85, 3, 0.15], [12, 15.85, 3, 0.15]],
      tv: [10.4, 6.15, 2.2, 0.5],
      furniture: [['t343', 10, 9], ['t344', 11, 9], ['t345', 12, 9], ['t506', 11, 9], ['t474', 10, 10.6], ['t475', 11, 10.6], ['t476', 12, 10.6], ['t296', 17.2, 6.2], ['t321', 18.2, 6.2], ['t323', 19.2, 6.2],
        ['t270', 21.2, 6.3, 1.6, 1], ['t535', 22.8, 8.8], ['t102', 18, 10.4, 1, 1.7], ['t105', 19.2, 10.4, 1, 1.7], ['t480', 13, 12.3], ['t481', 14, 12.3], ['t183', 4.4, 0.4, 1.2, 1.2], ['t181', 22.4, 0.3, 1.4, 1.4]],
      props: [['rhelipad', 16, 0.8, 3.6, 3.6, '天台停机坪：也许有一天直升机会落在这里'], ['rstairs', 0.2, 6.2, 3.4, 2, '往下的楼梯：30 层往下全是丧尸']],
      storage: [[4.25, 12.25, 5.5, 3.5], [4.3, 6.3, 3.4, 1.6], [14.2, 13.6, 2.6, 2.2]],
      spots: [[12, 7.6], [14.5, 10], [6, 10.4], [19, 8], [20, 13.6], [12.5, 14], [9, 3], [14, 3.5], [21, 2.6], [6.5, 8.6], [16, 8.5], [22, 12.2]],
      anchors: { generator: [21.4, 3.6, 1.4, 1.4], battery: [22.9, 3.7], diesel: [22.9, 4.6], purifier: [5.2, 2.6], tank: [6.6, 0.5, 1.2, 1.4], radio: [13.3, 12.4, 0.7, 0.7], drone: [14.2, 12.4, 0.7, 0.7], walkie: [15.1, 12.5, 0.6, 0.6],
        weapons: [8.3, 6.3], armor: [16.2, 6.3], gasmask: [16.2, 7.2], sleepbag: [20.6, 14.3], stove: [20.2, 6.25], lantern: [14.6, 8.6], raincollector: [8.2, 0.4, 1.2, 1.2],
        solar: [10, 0.6], nail: [0.6, 9.4], wire: [0.3, 11.5, 'v'], chickens: [4.6, 3.6], farm: null, bags: [5, 9.4], clock: [16.6, 6.15], calendar: [8.3, 7.3] },
      rain: [4, 0, 20, 6], label: '32 层 · 顶楼复式',
    },
  };

  // ======================= 台词 =======================
  function speech(e, who, m) {
    const s = e.s;
    const days = Math.floor(Math.min(e.foodTotal(), e.waterTotal()) / Math.max(1, 1 + s.team.length));
    if (s.phase === 'prep') {
      if (who === 'player') return [`还剩 ${6 - s.day} 天……`, '这些钱，五天后就是废纸。', e.used() / e.cap() > 0.8 ? '快放不下了……' : '还得再多囤一点。', '真的……会来吗？'][(s.day + s.slot) % 4];
      return '我准备好了。';
    }
    if (days < 3) return who === 'player' ? '吃的快没了……' : '还能撑几天？';
    if (s.morale < 30) return who === 'player' ? '不能倒下。' : '我想回家……';
    if (m && m.infected) return '伤口……好烫……';
    if (m && m.hp < m.hpMax * 0.4) return '我还撑得住。';
    if (who === 'player') return [`第 ${s.sDay} 天了。`, `还有 ${30 - s.sDay} 天。`, '今晚一定要守住。'][s.sDay % 3];
    const bySkill = { cook: '今晚做顿好的。', medic: '受伤了告诉我。', soldier: '我守前半夜。', mechanic: '发电机我再看看。', tech: '电台好像有信号……', handy: '窗户我再钉两块板。', farmer: '菜苗长得不错。' };
    if (m && m.skill && (s.sDay + m.uid) % 2) return bySkill[m.skill];
    return ['外面好安静。', '我梦见以前挤地铁了。', '谢谢你收留我们。', '外面还有活人吗？'][(s.sDay + (m ? m.uid : 0)) % 4];
  }

  // ======================= 绘制工具 =======================
  const img = (k, c, r, w, h, extra, style, hot) => `<img class="rt ${extra || ''} ${hot ? 'hot' : ''}" src="${T(k)}" style="${P(c, r, w, h)};${style || ''}" alt="" draggable="false" ${hot ? `data-hot="${hot}"` : ''}>`;
  const floor = (c, r, w, h, f, cls) => `<div class="rfloor ${cls || ''}" style="${P(c, r, w, h)};background-image:url(${T(FLOOR[f])})"></div>`;
  const dev = (a, ic, t, n, cls, hot) => a ? `<div class="rdev ${cls || ''}" style="${P(a[0], a[1], a[2] || 0.8, a[3] || 0.8)}" ${tip(t)} ${hot ? `data-hot="${hot}"` : ''}>${GI.svg(ic)}${n > 1 ? `<b>${n}</b>` : ''}</div>` : '';

  function render(el, e) {
    const s = e.s; if (!s) return;
    const sh = s.shelter; const S = SHELTERS[sh.id]; const L = LAYOUTS[sh.id];
    const surv = s.phase === 'survival' || s.phase === 'ending';
    const mats = sh.mats || {};
    const hour = 8 + (s.slot || 0);
    const dusk = !surv && hour >= 17;
    const A = L.anchors;
    const out = [];

    // ---------- 地面 / 屋外 ----------
    out.push(L.ground === 'water' ? '<div class="rground g-water"></div>' : `<div class="rground g-${L.ground}" style="background-image:url(${T(FLOOR[L.ground])})"></div>`);
    if (sh.id === 'apartment') {
      out.push('<div class="rstairs" style="' + P(0.2, 11.5, 3.4, 4.3) + '"></div>');
      out.push(`<div class="rlift" style="${P(0.3, 0.3, 2.6, 2.4)}" ${tip('电梯：末日后再也没动过')}><span>电梯</span></div>`);
      out.push(`<div class="rnbdoor" style="${P(0, 6.6, 0.25, 1.8)}" ${tip('对门：周叔家')}></div>`);
      out.push(`<div class="rrail" style="${P(4, 15.8, 20, 0.2)}"></div>`);
    }
    if (sh.id === 'bunker') {
      out.push(`<div class="rsurface" style="${P(0, 0, 24, 2.6)};background-image:url(${T('t1')})"></div>`);
      out.push(`<div class="rramp" style="${P(...L.ramp)}" ${tip('通往地面的坡道')}></div>`);
    }
    (L.extra || []).forEach(([n, c, r, w, h, f]) => { out.push(floor(c, r, w, h, f, 'yard')); out.push(`<span class="rlabel y" style="${P(c, r + h - 0.6, w, 0.6)}">${n}</span>`); });
    if (L.fence) out.push(`<div class="rfence ${L.fenceStyle || ''}" style="${P(0.2, 0.2, 23.6, 15.6)}"></div><div class="rgate" style="${P(...L.gate)}"></div>`);
    if (L.hull) out.push(`<div class="rhull" style="${P(...L.hull)}"></div>`);
    const PROP_HOT = { rwell: 'well', rnet: 'net', rhelipad: 'helipad' };
    (L.props || []).forEach(([cls, c, r, w, h, t]) => out.push(`<div class="rprop ${cls}" style="${P(c, r, w, h)}" ${tip(t)} ${PROP_HOT[cls] ? `data-hot="${PROP_HOT[cls]}"` : ''}></div>`));
    if (L.car && (s.hasCar || s.pickup || s.truck)) out.push(`<div class="rcar ${s.pickup ? 'pickup' : ''}" style="${P(...L.car)}" ${tip(s.truck ? '租来的货车' : s.pickup ? '阿杰的皮卡' : '你的私家车')}>${GI.svg(s.truck ? 'truck' : 'city-car')}</div>`);

    // ---------- 房间 ----------
    L.rooms.forEach(([n, c, r, w, h, f]) => {
      out.push(floor(c, r, w, h, f));
      out.push(`<div class="rroom ${sh.id === 'bunker' ? 'thick' : ''}" style="${P(c, r, w, h)}"></div>`);
      out.push(`<span class="rlabel" style="${P(c, r + h - 0.62, w, 0.6)}">${n}</span>`);
    });
    (L.furniture || []).forEach(([k, c, r, w, h]) => out.push(img(k, c, r, w, h, '', '', TILE_HOT[k])));
    if (L.tv) out.push(`<div class="rtv ${surv ? 'off' : ''}" style="${P(...L.tv)}" ${tip(surv ? '电视：再也没有信号了' : '电视：每天都在辟谣')} data-hot="tv"><i></i></div>`);
    (L.vents || []).forEach(v => out.push(`<div class="rvent" style="${P(...v)}" ${tip('通风口：人防工程每天多耗 1 份电')}></div>`));

    // ---------- 窗户（加固会显示在每一扇窗上） ----------
    const outside = surv ? 'night' : dusk ? 'dusk' : 'day';
    L.windows.forEach(([c, r, w, h]) => {
      const cls = ['rwin', outside, w < h ? 'vert' : '', sh.upgrades.bars ? 'bars' : '', mats.board ? 'planks' : '', mats.steel ? 'steel' : ''].join(' ');
      out.push(`<div class="${cls}" style="${P(c, r, w, h)}" ${tip(mats.steel ? '窗户：钢板封死' : mats.board ? '窗户：钉上了木板' : sh.upgrades.bars ? '窗户：焊了铁栅栏' : '窗户：普通玻璃')} data-hot="window"></div>`);
    });
    const en = L.entrance;
    out.push(`<div class="rdoor ${en.side} ${sh.upgrades.door ? 'steel' : ''} ${en.blast || sh.upgrades.blastdoor ? 'blast' : ''}" style="${P(en.c, en.r, en.w, en.h)}" ${tip(en.blast || sh.upgrades.blastdoor ? '防爆门' : sh.upgrades.door ? '甲级防盗门' : '普通木门')} data-hot="door"></div>`);
    if (sh.upgrades.camera) out.push(dev([en.c + (en.side === 'v' ? 0.4 : en.w + 0.2), en.r - 0.7, 0.6, 0.6], 'radio-tower', '监控 + 警报器', 0, 'cam'));

    // ---------- 储物：一格一个箱子 ----------
    const cap = e.cap(); const used = e.used();
    const crates = [];
    Object.keys(s.inv).sort((a, b) => CAT_ORDER.indexOf(ITEMS[a].cat) - CAT_ORDER.indexOf(ITEMS[b].cat)).forEach(k => {
      const n = s.inv[k] * ITEMS[k].space; for (let i = 0; i < n; i++) crates.push(k);
    });
    const slots = [];
    L.storage.forEach(([c, r, w, h]) => {
      const nx = Math.max(1, Math.floor(w * 2)), ny = Math.max(1, Math.floor(h * 2));
      for (let y = ny - 1; y >= 0; y--) for (let x = 0; x < nx; x++) slots.push([c + x * w / nx, r + y * h / ny, w / nx, h / ny]);
    });
    L.storage.forEach(([c, r, w, h], i) => out.push(`<div class="rstore" style="${P(c, r, w, h)}" ${tip(`储物区 ${i + 1}：仓库共 ${used} / ${cap} 格`)} data-hot="store"></div>`));
    crates.forEach((k, i) => {
      const sl = slots[i % slots.length]; const layer = Math.floor(i / slots.length);
      const I = ITEMS[k];
      out.push(`<div class="rcrate ${layer ? 'stack' : ''}" style="${P(sl[0], sl[1] - layer * 0.12, sl[2], sl[3])};--h:${CAT_HUE[I.cat]}deg" ${tip(`${I.name}（${CAT_NAMES[I.cat]}）×${s.inv[k]}`)} data-hot="store"><img src="${T(I.space >= 2 ? 't129' : 't130')}" alt="">${GI.svg(I.gi)}</div>`);
    });

    // ---------- 设备 & 物品 ----------
    const c = k => e.count(k);
    if (c('generator')) out.push(dev(A.generator, 'power-generator', `柴油发电机 · 柴油 ${c('diesel')} 桶`, 0, 'big', 'gen'));
    if (c('diesel')) out.push(dev(A.diesel, 'jerrycan', `柴油 ×${c('diesel')}`, c('diesel')));
    if (c('battery')) out.push(dev(A.battery, 'car-battery', `蓄电池 ×${c('battery')}`, c('battery')));
    if (c('purifier')) out.push(dev(A.purifier, 'water-recycling', '户外净水器：每天 +2 饮水', c('purifier')));
    if (s.opened.water > 0 || sh.upgrades.tank) out.push(dev(A.tank, 'water-tank', `储水：${s.opened.water} 份`, 0, 'tankd'));
    if (c('radio')) out.push(dev(A.radio, 'pocket-radio', `短波电台${s.radio ? ` · 联络进度 ${s.radio}` : ''}`, 0, '', 'radio'));
    if (c('drone')) out.push(dev(A.drone, 'delivery-drone', '航拍无人机'));
    if (c('walkie')) out.push(dev(A.walkie, 'walkie-talkie', '对讲机'));
    if (c('armor')) out.push(dev(A.armor, 'kevlar-vest', '防刺背心', c('armor'), 'wpn'));
    if (c('gasmask')) out.push(dev(A.gasmask, 'gas-mask', '防毒面具', c('gasmask'), 'wpn'));
    if (c('stove')) out.push(dev(A.stove, 'gas-stove', `卡式炉 ×${c('stove')}`, c('stove'), '', 'kitchen'));
    if (c('lantern')) out.push(dev(A.lantern, 'lantern', `露营灯 ×${c('lantern')}`, c('lantern'), 'lamp'));
    if (c('raincollector')) out.push(dev(A.raincollector, 'water-tank', `雨水收集桶 ×${c('raincollector')}`, c('raincollector'), 'rain'));
    if (c('fireext')) out.push(dev([en.c + (en.side === 'v' ? 0.5 : -0.9), en.r + (en.side === 'v' ? en.h + 0.2 : -0.9), 0.6, 0.6], 'fire-extinguisher', `灭火器 ×${c('fireext')}`, 0, 'red'));
    for (let i = 0; i < Math.min(6, c('sleepbag')); i++) out.push(dev([A.sleepbag[0] + (i % 3) * 0.9, A.sleepbag[1] + Math.floor(i / 3) * 1.1, 0.85, 1], 'sleeping-bag', `睡袋 ×${c('sleepbag')}`, 0, 'bag'));
    ['crossbow', 'axe', 'spear', 'bat'].forEach((k, i) => { if (c(k)) out.push(dev([A.weapons[0] + i * 0.85, A.weapons[1], 0.8, 0.8], ITEMS[k].gi, `${ITEMS[k].name} ×${c(k)}`, c(k), 'wpn', 'weapons')); });
    const solar = Math.min(2, c('solar'));
    for (let i = 0; i < solar; i++) out.push(`<div class="rsolar" style="${P(A.solar[0] + i * 1.6, A.solar[1], 1.5, 1.1)}" ${tip('太阳能板：每天稳定供电')}></div>`);
    if (A.farm && (s.farm || surv)) out.push(`<div class="rhot" style="${P(A.farm[0], A.farm[1], A.farm[2], A.farm[3])}" ${tip(s.farm ? `菜地 ${s.farm} 级` : '菜地：还没开垦')} data-hot="farm"></div>`);
    if (A.farm && s.farm) {
      const ripe = s.sDay >= (s.farmDay || 0) + 5;
      for (let i = 0; i < s.farm * 4; i++) out.push(`<span class="ri farm ${ripe ? 'ripe' : ''}" style="${P(A.farm[0] + (i % 4) * 1.05, A.farm[1] + Math.floor(i / 4) * 1.4, 0.9, 0.9)}" ${tip(`菜地 ${s.farm} 级${ripe ? ' · 可以收获' : ' · 菜苗在长'}`)} data-hot="farm">${GI.svg('sprout')}</span>`);
    } else if (A.farm && c('seeds')) out.push(`<span class="rlabel y" style="${P(A.farm[0], A.farm[1] + 1.5, A.farm[2], 1)}">（生存期用种子开垦）</span>`);
    const hens = c('chicken');
    if (hens) {
      const at = A.chickens || [A.bags[0] + 1, A.bags[1]];
      for (let i = 0; i < Math.min(6, hens); i++) out.push(`<span class="ri hen" style="${P(at[0] + (i % 3) * 1.1, at[1] + Math.floor(i / 3) * 1.2, 0.9, 0.9)};animation-delay:-${i * 0.7}s" ${tip(`下蛋母鸡 ×${hens}${S.yard ? '' : '（没有院子，不下蛋）'}`)} data-hot="hens">${GI.svg('chicken')}</span>`);
    }
    // 门外的陷阱
    if (A.nail) for (let i = 0; i < Math.min(5, c('nailtrap')); i++) out.push(`<span class="ri spike" style="${P(A.nail[0] + (i % 3) * 0.9, A.nail[1] + Math.floor(i / 3) * 0.9 + (sh.id === 'apartment' ? i * 0.5 : 0), 0.8, 0.8)}" ${tip(`钉板陷阱 ×${c('nailtrap')}`)}>${GI.svg('caltrops')}</span>`);
    const wire = Math.min(5, c('wire'));
    if (wire) {
      if (L.fence || !A.wire) out.push(`<div class="rwire ring" style="${P(0.5, 0.5, 23, 15)}" ${tip(`铁丝网 ×${wire}：围了一圈`)}></div>`);
      else for (let i = 0; i < wire; i++) { const hz = A.wire[2] === 'h'; out.push(`<div class="rwire" style="${P(A.wire[0] + (hz ? i * 2.4 : 0), A.wire[1] + (hz ? 0 : i * 0.9), hz ? 2.2 : 3.2, 0.45)}" ${tip(`铁丝网 ×${wire}`)}></div>`); }
    }

    // ---------- 防御装备：围绕大门摆放 ----------
    const up = sh.upgrades;
    const [ox, oy] = en.out || [0, 1];
    const pxv = -oy, pyv = ox;                                    // 门的切线方向
    const mid = [en.c + en.w / 2, en.r + en.h / 2];
    const at = (outD, side, w, h) => {
      w = w || 0.8; h = h || 0.8;
      const x = mid[0] + ox * outD + pxv * side - w / 2, y = mid[1] + oy * outD + pyv * side - h / 2;
      return [Math.max(0.1, Math.min(COLS - w - 0.1, x)), Math.max(0.1, Math.min(ROWS - h - 0.1, y)), w, h];
    };
    if (up.sandbag) for (let i = -1; i <= 1; i++) out.push(`<div class="rsand" style="${P(...at(0.9, i * 0.95, 0.95, 0.7))}" ${tip('沙袋掩体')}></div>`);
    if (up.efence) out.push(`<div class="refence ${surv && s.dark ? 'off' : ''}" style="${P(...at(1.6, 0, Math.abs(oy) ? 4.2 : 0.35, Math.abs(ox) ? 4.2 : 0.35))}" ${tip(surv && s.dark ? '通电铁丝网：停电了，没电' : '通电铁丝网：贴墙的丧尸会被电')}></div>`);
    for (let i = 0; i < Math.min(3, c('barricade')); i++) out.push(`<span class="ri barri" style="${P(...at(2.5, (i - 1) * 1.2, 1, 1))}" ${tip(`拒马 ×${c('barricade')}`)}>${GI.svg('spiked-fence')}</span>`);
    for (let i = 0; i < Math.min(3, c('firetrap')); i++) out.push(`<span class="ri ftrap" style="${P(...at(3.6, (i - 1) * 1.3, 0.7, 0.7))}" ${tip(`燃烧陷阱 ×${c('firetrap')}`)}>${GI.svg('fire-bowl')}</span>`);
    if (up.searchlight) out.push(`<div class="rdev slight ${surv && !s.dark ? 'on' : ''}" style="${P(...at(-0.9, 1.6, 0.8, 0.8))}" ${tip('探照灯（需要电）')}>${GI.svg('flashlight')}</div>`);
    if (up.turret) out.push(`<div class="rdev turret" style="${P(...at(-1.1, -1.6, 1, 1))}" ${tip(`自制连弩机 · 弩箭 ${e.ammoPool('bolts')} 支`)}>${GI.svg('crossbow')}</div>`);
    if (up.holes) [-1.4, 1.4].forEach(d => out.push(`<span class="ri hole" style="${P(...at(0, d, 0.5, 0.5))}" ${tip('射击孔：远程伤害 +25%')}>${GI.svg('crosshair')}</span>`));
    // 弹药堆在武器架旁边
    [['bolts', 'arrow-cluster'], ['ammo', 'bullets']].forEach(([k, ic], i) => {
      const n = e.ammoPool(k);
      if (n > 0) out.push(dev([A.weapons[0] + i * 0.85, A.weapons[1] + 0.9, 0.8, 0.8], ic, `${ITEMS[k].name}：共 ${n} ${k === 'bolts' ? '支' : '发'}`, n, 'ammo', 'weapons'));
    });
    ['shotgun', 'pistol', 'machete'].forEach((k, i) => { if (c(k)) out.push(dev([A.weapons[0] + 1.7 + i * 0.85, A.weapons[1] + 0.9, 0.8, 0.8], ITEMS[k].gi, `${ITEMS[k].name} ×${c(k)}`, c(k), 'wpn', 'weapons')); });

    // ---------- 细节：日历、钟、购物袋、路障、蜡烛、垃圾、血迹 ----------
    out.push(`<div class="rcal ${surv ? '' : 'red'}" style="${P(A.calendar[0], A.calendar[1], 1.2, 1.2)}" ${tip('日历')} data-hot="calendar"><b>${surv ? s.sDay : Math.max(0, 6 - s.day)}</b><small>${surv ? '末日' : '倒计时'}</small></div>`);
    out.push(`<div class="rclock" style="${P(A.clock[0], A.clock[1], 0.8, 0.8)}" ${tip(surv ? '钟停了' : `${hour}:00`)} data-hot="clock"><i style="transform:rotate(${(hour % 12) * 30}deg)"></i><i class="m"></i></div>`);
    if (!surv && s.ds.spent > 0) for (let i = 0; i < Math.min(5, Math.ceil(s.ds.spent / 4000)); i++) out.push(`<span class="ri bagi" style="${P(A.bags[0] + (i % 3) * 0.7, A.bags[1] + Math.floor(i / 3) * 0.7, 0.65, 0.65)}" ${tip('今天刚买回来的东西')}>${GI.svg('hand-bag')}</span>`);
    if (surv) {
      // 堵门的箱子
      const bx = en.side === 'v' ? en.c + 0.4 : en.c + 0.3, by = en.side === 'v' ? en.r : en.r + (en.blast ? 0.5 : -1.1);
      out.push(img('t156', bx, by, 1, 1, 'barric', 'transform:rotate(12deg)'));
      if (en.side === 'v') out.push(img('t157', bx, by + 1, 0.8, 0.8, 'barric', 'transform:rotate(-20deg)'));
      else out.push(img('t157', bx + 1.2, by, 0.8, 0.8, 'barric', 'transform:rotate(-20deg)'));
      if (s.dark) [[A.lantern[0] - 2, A.lantern[1]], [A.calendar[0] + 2, A.calendar[1] + 1.5], [A.bags[0] + 2, A.bags[1] + 2]].forEach(([x, y]) => out.push(`<span class="ri candle" style="${P(x, y, 0.5, 0.5)}">${GI.svg('candle-flame')}</span>`));
      if (s.morale < 40) [[A.bags[0] + 3, A.bags[1] + 3], [A.calendar[0] + 4, A.calendar[1] + 4]].forEach(([x, y], i) => out.push(`<span class="ri trash" style="${P(x, y, 0.7, 0.7)}" ${tip('没人有心思收拾了')}>${GI.svg('trash-can')}</span>`));
    }
    const wear = Math.min(sh.wear || 0, e.structTotal());
    const ex = en.side === 'v' ? en.c - 1.3 : en.c, ey = en.side === 'v' ? en.r : en.r + 0.4;
    for (let i = 0; i < Math.min(5, Math.floor(wear / 6)); i++) out.push(img('t' + (289 + i % 5), ex + (en.side === 'v' ? rnd(i) * 0.8 : i * 0.8), ey + (en.side === 'v' ? i * 0.6 : rnd(i) * 0.6), 0.8, 0.8));
    for (let i = 0; i < Math.min(4, s.stats.nightsLost || 0); i++) out.push(img('t320', ex + (en.side === 'v' ? 1.4 : i * 1.1), ey + (en.side === 'v' ? i * 0.9 : 0.8), 1, 1, 'blood'));

    // ---------- 屋外：白天行人 / 夜里丧尸 ----------
    if (surv) {
      const zs = Math.min(10, Math.ceil((s.tonight || 20) / 18));
      for (let i = 0; i < zs; i++) {
        const z = L.zombieArea[i % L.zombieArea.length];
        out.push(`<img class="rt walker z" src="${T('zombie_hold')}" style="left:${(z[0] + rnd(i + s.sDay) * z[2]) / COLS * 100}%;top:${(z[1] + rnd(i * 3 + 1) * z[3]) / ROWS * 100}%;width:${1 / COLS * 100 * 0.85}%;--r:${Math.round(rnd(i) * 360)}deg;animation-delay:-${(rnd(i * 5) * 6).toFixed(1)}s" alt="">`);
      }
    } else {
      const z = L.zombieArea[0];
      ['manBlue_stand', 'womanGreen_stand', 'manBrown_stand'].forEach((k, i) => out.push(`<img class="rt walker ped ${z[2] > z[3] ? 'h' : 'v'}" src="${T(k)}" style="left:${z[0] / COLS * 100 + (z[2] > z[3] ? 0 : 1 + i * 2.5)}%;top:${(z[1] + (z[2] > z[3] ? i * 0.4 : 0)) / ROWS * 100}%;width:${1 / COLS * 100 * 0.8}%;animation-delay:-${i * 5}s" alt="">`));
    }
    if (s.today && s.today.rain && !(e.disaster && e.disaster() === 'acid')) out.push(`<div class="rrain" style="${P(...L.rain)}"></div>`);
    const dis = e.disaster ? e.disaster() : null;
    if (s.flags.coldTonight || dis === 'cold') out.push('<div class="rfrost"></div>');
    if (dis === 'cold') out.push(`<div class="rsnow" style="${P(...L.rain)}"></div>`);
    if (dis === 'acid') out.push(`<div class="racid" style="${P(...L.rain)}"></div>`);
    if (dis === 'heat') out.push('<div class="rheat"></div>');
    // 寒冬（第三幕）：一直飘着小雪
    if (surv && D.ACTS && s.sDay >= D.ACTS[2].from && s.sDay < D.ACTS[3].from && dis !== 'cold') out.push(`<div class="rsnow light" style="${P(...L.rain)}"></div>`);
    // 墙上的裂缝：破损越多裂得越多，点一下能去加固
    const struct = e.structTotal();
    for (let i = 0; i < Math.min(6, Math.floor(wear / 7)); i++) {
      const R = L.rooms[Math.floor(rnd(i * 13 + 5) * L.rooms.length)];
      const cx = R[1] + 0.3 + rnd(i * 7 + 2) * Math.max(0.5, R[3] - 1.4), cy = R[2] + 0.2 + (rnd(i * 3 + 9) < 0.5 ? 0 : Math.max(0, R[4] - 1.2));
      out.push(`<span class="rcrack" style="${P(cx, cy, 1.1, 1.1)};--r:${Math.round(rnd(i) * 180)}deg" data-hot="door" ${tip(`墙上的裂缝（破损 ${wear}/${struct}）：加固能修补`)}></span>`);
    }

    // ---------- 人 ----------
    const people = [{ name: s.name, hp: s.hp, hpMax: s.hpMax, who: 'player', skin: 'survivor1', uid: 0 }]
      .concat(s.team.map((m, i) => ({ name: m.name, hp: m.hp, hpMax: m.hpMax, who: 'm', m, skin: ART.skinOf(m, i), uid: m.uid })));
    const pending = s.phase === 'prep' ? Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker && !(s.flags.noFamily && (k === 'mom' || k === 'dad'))) : [];
    pending.forEach(k => people.push({ name: NPCS[k].name, ghost: true, skin: ART.skinOf({ npc: k }), who: 'g' }));
    const talker = ((s.sDay || s.day) + (s.slot || 0) + (s.ap || 0)) % Math.max(1, people.length);
    people.slice(0, L.spots.length).forEach((p, i) => {
      const [x, y] = L.spots[i];
      const rot = Math.round(rnd(i + (s.sDay || s.day) * 3) * 360);
      const hurt = p.hp != null && p.hp < p.hpMax * 0.4;
      const say = p.ghost ? '末日前夜我就过来。' : speech(e, p.who, p.m);
      const dx = (rnd(i * 7) - 0.5) * 3, dy = (rnd(i * 11) - 0.5) * 2;
      out.push(`<div class="rperson ${hurt ? 'hurt' : ''} ${p.ghost ? 'ghost' : ''}" style="${P(x, y, 1, 1)};--dx:${dx.toFixed(2)}cqw;--dy:${dy.toFixed(2)}cqw;animation-duration:${7 + i % 4}s;animation-delay:-${i * 1.3}s" data-say="${esc(say)}" ${p.uid != null ? `data-uid="${p.uid}"` : ''} ${tip(`${p.name}${p.hp != null ? ` · 健康 ${Math.max(0, p.hp)}/${p.hpMax}` : ' · 末日前夜会来'}${p.m && p.m.skill ? ' · ' + SKILLS[p.m.skill] : ''}`)}>
        <img src="${T(p.skin + '_stand')}" style="transform:rotate(${rot}deg)" alt="">
        <span class="rpn">${esc(p.name)}</span>${i === talker && !p.ghost ? `<span class="rbubble">${esc(say)}</span>` : ''}</div>`);
    });
    if (people.length > L.spots.length) out.push(`<span class="rlabel" style="${P(20, 14.5, 3.5, 0.8)}">还有 ${people.length - L.spots.length} 人</span>`);
    if (s.flags.cat) out.push(`<span class="rpet" style="${P(A.lantern[0] + 1, A.lantern[1] + 1.4, 0.8, 0.8)}" ${tip('囤囤：会抓老鼠的橘猫')} data-hot="pet">🐈</span>`);
    if (s.flags.dog) out.push(`<span class="rpet" style="${P(en.c + (en.side === 'v' ? 0.8 : 2.2), en.r + (en.side === 'v' ? 2 : -1.2), 0.9, 0.9)}" ${tip('末末：守在门口的金毛')} data-hot="pet">🐕</span>`);

    // ---------- 据点设施：沿着画面上边排一排招牌 ----------
    const BL = surv && D.BUILDS ? Object.keys(s.builds || {}).filter(k => s.builds[k] && D.BUILDS[k]) : [];
    if (BL.length) out.push(`<div class="rfacs">${BL.map(k => { const F = D.BUILDS[k]; const fd = D.FAC_DUR && D.FAC_DUR[k] && s.fdur ? s.fdur[k] : null; return `<span class="rfac ${fd != null && fd <= 0 ? 'broken' : ''}" data-fac="${k}" ${tip(`${F.name}：${F.desc}`)}>${F.icon}</span>`; }).join('')}</div>`);
    const iso = s.team.filter(m => m.iso);
    if (iso.length) out.push(`<span class="rlabel iso" style="${P(L.storage[0][0], L.storage[0][1], 3.5, 0.8)}" ${tip('隔离室')}>🚪 隔离中：${esc(iso.map(m => m.name).join('、'))}</span>`);
    const light = surv ? (s.dark ? 'dark' : 'lamp') : dusk ? 'dusk' : '';
    const def = e.defense(); const food = e.foodTotal(), water = e.waterTotal(), ppl = 1 + s.team.length + pending.length;
    el.innerHTML = `<div class="rscene house ${light} r-${sh.id}">${out.join('')}<div class="rlight"></div>
      <button class="rzoom" title="放大查看">⤢</button><div class="rtitle">${esc(L.label)}${surv ? ` · 末日第 ${s.sDay} 天` : ` · ${hour}:00`}</div></div>
      <div class="rstatus"><span>${GI.svg('house')}${esc(S.name)}${surv && e.baseLevel ? ` · 🏰${esc(e.baseLevel().name)}` : ''}</span><span>${GI.svg('shield')}防御 ${def}</span><span>${GI.svg('wooden-crate')}${used}/${cap} 格</span><span>${GI.svg('canned-fish')}${food} 份</span><span>${GI.svg('water-bottle')}${water} 份</span><span>够 ${Math.floor(Math.min(food, water) / ppl)} 天</span></div>
      <div class="rfeed"></div>
      <div class="rhint">床、厨房、沙发、书桌、窗户、大门、储物区、设备、人、裂缝和设施招牌都能点 · 素材：Kenney (CC0) / game-icons.net (CC BY 3.0)</div>`;
  }

  window.GameRoom = { render, LAYOUTS, HOT_NAME, speech };
})();
