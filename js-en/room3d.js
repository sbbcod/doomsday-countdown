/* 据点的 2.5D 斜视角
 * 房间和人都是自己在 Blender 里建模渲染出来的图（tools/blender/，不用现成素材）；白天（末日前）和夜里（末日后）各一套，这里只负责按状态把它们叠起来：
 * 底图 + 一件件能点的家具 + 有了才出现的设备 + 人。数据在 js/iso-data.js。
 * 每个据点一份配置（ROOMS）：家具、路网、能做的事、各人的习惯、东西摆哪。公寓和地下室的写在这里，别的在 js/iso-<据点>.js；右上角的按钮可以随时切回平面图。
 */
(function () {
  'use strict';
  const D = window.GameData, R = window.GameRoom, ISO = window.GameIsoData;
  if (!R || !ISO || typeof document === 'undefined') return;
  const { ITEMS, CAT_ORDER, CAT_NAMES, SHELTERS, NPCS, SKILLS } = D;
  const GI = window.GameIcons, ART = window.GameArt;
  const flat = R.render;
  const BASE = 'assets/iso/';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tip = t => `data-tip="${esc(t)}"`;
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const CAT_HUE = { food: 0, water: 170, med: 300, weapon: 220, tool: 40, build: 20, energy: 60, misc: 120 };
  const KEY = 'doomsday_room_view';
  const pref = () => { try { return localStorage.getItem(KEY) || 'iso'; } catch (e) { return 'iso'; } };

  // 家具 → [互动, 提示]
  const A_STATIC = {
    fridge: ['kitchen', 'Fridge'], counter: ['kitchen', 'Stove and sink'], bathtub: ['bath', 'Bathtub'], toilet: ['bath', 'Toilet'], basin: ['bath', 'Washbasin'],
    bed1: ['bed', 'The big bed in the master bedroom'], bed2: ['bed', 'Single bed'], nightstand: ['cabinet', 'Nightstand'], wardrobe: ['cabinet', 'Wardrobe'],
    coffee: ['table', 'Coffee table'], sofa: ['sofa', 'Sofa'], armchair: ['sofa', 'Armchair'], dining: ['table', 'Dining table'],
    desk: ['desk', 'Desk'], chair: ['desk', 'Swivel chair'], bookshelf: ['cabinet', 'Bookshelf'], shoes: ['cabinet', 'Shoe cabinet'],
    plant1: ['plant', 'Plant'], plant2: ['plant', 'Balcony plant'], plant3: ['plant', 'Plant'], shelf: ['store', 'Shelving'],
    rack: [null, 'Drying rack'],
  };
  // 谁喜欢待在哪（格子坐标）；没写的人按顺序站空位
  // ======================= 屋里人的日常 =======================
  // 朝向：f=正面朝右下 F=正面朝左下 b=背面朝左上 B=背面朝右上
  // 走路用的路网：房间里的过道 + 门洞
  const A_NAV = { K: [7, 3.6], KD: [6.2, 6], H: [6.2, 7.6], HL: [8, 7.6], A1: [9.3, 7.6], A2: [13.6, 7.6], A3: [14.35, 6.3], P: [15.65, 6.3], BRD: [15.65, 5.5], BR: [17.5, 3.6],
    Bw: [9.3, 10.25], Cm: [11.6, 10.25], C2: [13.6, 10.35], E1: [9.3, 12.3], E2: [13.65, 12.3], BD: [13.65, 13.1], B1: [13.65, 13.85], B0: [10.2, 13.85], B2: [16.5, 13.85],
    D2: [17.4, 10.4], SDp: [17.4, 9.65], SD: [18, 9.65], S: [19.6, 9.0] };
  const A_EDGES = 'K-KD KD-H H-HL HL-A1 A1-A2 A2-A3 A3-P P-BRD BRD-BR A1-Bw Bw-Cm Cm-C2 A2-C2 Bw-E1 E1-E2 C2-E2 E2-BD BD-B1 B1-B0 B1-B2 C2-D2 D2-SDp SDp-SD SD-S';
  const links = str => { const L = {}; str.split(' ').forEach(e => { const [x, y] = e.split('-'); (L[x] = L[x] || []).push(y); (L[y] = L[y] || []).push(x); }); return L; };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function route(from, to) {
    const D = { [from]: 0 }, prev = {}, open = [from];
    while (open.length) {
      open.sort((x, y) => D[x] - D[y]); const n = open.shift(); if (n === to) break;
      LINKS[n].forEach(m => { const d = D[n] + dist(NAV[n], NAV[m]); if (D[m] == null || d < D[m]) { D[m] = d; prev[m] = n; if (!open.includes(m)) open.push(m); } });
    }
    const out = []; for (let n = to; n != null; n = prev[n]) out.unshift(n); return out;
  }
  // 能做的事：[列, 行, 姿势, 朝向, 从哪个路口过去, 最短秒, 最长秒, 遮挡微调]
  const A_ACTS = {
    cook: [7.2, 1.6, 'work', 'b', 'K', 10, 22], sink: [6.4, 1.6, 'work', 'b', 'K', 6, 12], fridge: [4.9, 1.6, 'work', 'b', 'K', 4, 8], ktidy: [8.6, 1.6, 'work', 'b', 'K', 5, 10],
    guard: [5.5, 7.6, 'idle', 'F', 'H', 10, 24], storage: [6.05, 9.15, 'work', 'f', 'H', 6, 14], shoes: [7.1, 7.1, 'work', 'b', 'H', 4, 8],
    tv: [11.6, 7.5, 'idle', 'b', 'A1', 8, 18], armchair: [14.42, 9.5, 'sit', 'F', 'C2', 16, 36, 6], sofa: [11.6, 11.0, 'sit', 'b', 'Cm', 16, 36, -4], sofa2: [12.5, 11.0, 'sit', 'b', 'Cm', 16, 36, -4],
    seat1: [15.55, 8.05, 'sit', 'b', 'A2', 14, 30, 6], seat2: [16.55, 8.05, 'sit', 'b', 'A2', 14, 30, 6], seat3: [14.55, 7.1, 'sit', 'B', 'A2', 14, 30, 6],
    look: [14.1, 15.4, 'idle', 'f', 'B1', 8, 18], laundry: [12, 14.1, 'work', 'f', 'B1', 6, 12], plant: [17.0, 13.85, 'work', 'B', 'B2', 5, 10],
    desk: [20.5, 7.35, 'work', 'b', 'S', 10, 24], books: [22.5, 9.6, 'work', 'B', 'S', 6, 12], radio: [22.3, 7.45, 'work', 'b', 'S', 8, 16],
    bedsit: [16.0, 2.75, 'sit', 'f', 'BR', 16, 34, 8], bed2sit: [18.85, 2.75, 'sit', 'f', 'BR', 16, 34, 8], wardrobe: [22.5, 1.45, 'work', 'b', 'BR', 5, 10], bedwin: [23.1, 3.4, 'idle', 'B', 'BR', 8, 16],
    w1: [9.5, 8.4, 'idle', 'f', 'A1', 4, 9], w2: [19.4, 9.6, 'idle', 'F', 'S', 4, 9], w3: [18.6, 4.0, 'idle', 'f', 'BR', 4, 9], w4: [6.8, 8.0, 'idle', 'f', 'H', 4, 9], w5: [13.7, 12.2, 'idle', 'F', 'E2', 4, 9], w6: [7.4, 4.2, 'idle', 'f', 'K', 4, 9],
  };
  // 各人的习惯：写在前面的更常做（重复 = 更爱做）
  const A_HABIT = {
    mom: 'cook cook cook sink sink fridge ktidy laundry plant seat1 seat2 bedsit w6',
    dad: 'armchair armchair armchair sofa tv books seat3 bedwin look w1',
    ajie: 'guard guard guard storage storage shoes look seat1 radio w4',
    linxiao: 'desk desk desk books storage wardrobe seat2 sink w2',
    player: 'guard storage desk look sofa2 seat3 w1 w5 tv radio',
    any: 'seat1 seat2 seat3 sofa sofa2 look laundry storage bedsit bed2sit books w1 w2 w3 w4 w5 w6 tv bedwin',
  };
  const A_REST = 'bedsit bed2sit sofa sofa2 armchair seat1 seat2 seat3';
  const A_SPOTS = [[16.6, 9.4], [16.6, 4.2], [20.6, 4.0], [12.2, 3.2], [9.2, 11.2], [21, 9.4], [6.6, 8.2], [15.4, 13.8], [19.4, 14.9], [6, 4.4], [12.6, 12.2], [22, 3.2], [9, 4.4]];
  const A_STORE = [[5.1, 9.5, 2.6, 3.2], [18.8, 11, 4.2, 1.6], [14.8, 14.3, 2.2, 1.2]];
  // ---------- 人防地下室 ----------
  const TOP = 2.6;                                   // 地面比地下室高这么多
  const LOW = -2.2;                                  // 地下二层比一层低这么多
  const B_STATIC = {
    bunk0: ['bed', 'Bunk beds'], bunk1: ['bed', 'Bunk beds'], bunk2: ['bed', 'Bunk beds'], bunk3: ['bed', 'Bunk beds'], locker: ['cabinet', 'Steel lockers'],
    wtanks: ['bath', 'Water tanks'], medbed: ['bed', 'Infirmary bed'], medcab: ['cabinet', 'Medicine cabinet'], medtable: ['cabinet', 'Instrument table'], genpanel: [null, 'Switchboard'],
    cdesk: ['desk', 'Command desk'], cchair: ['desk', 'Swivel chair'], mapboard: ['desk', 'City map on the wall'], sofa: ['sofa', 'Old sofa'], rtable: ['table', 'Low table: playing cards and enamel mugs'],
    counter: ['kitchen', 'Canteen stove'], ktable: ['table', 'Canteen table'], toilets: ['bath', 'Toilet'], basin: ['bath', 'Washbasin'], bench: [null, 'Workbench'], ammo: ['weapons', 'Ammo crates'], shelf: ['store', 'Shelving'],
  };
  // 路口：[列, 行, 高]，没写高的在一层；ST-SB 是楼梯
  const B_NAV = { DN: [8.0, 5.3], DD: [8.0, 6.0], HA: [8.0, 6.6], KC: [7.2, 7.35], KC2: [5.0, 8.3], HB: [11.5, 6.6], ED: [11.5, 6.0], EN: [11.5, 5.0], S1: [10.5, 7.6], ST: [10.5, 9.15], SB: [10.5, 11.5, LOW],
    HB2: [14.0, 6.6], R1: [14.0, 7.75], HC: [16.4, 6.55], MD: [16.4, 6.0], M: [16.4, 5.0], HD: [18.3, 7.4], CD: [19.0, 7.4], C1: [19.8, 7.4], C2: [20.0, 5.5], C3: [22.6, 5.5],
    L1: [10.5, 12.1, LOW], L0: [6.0, 12.1, LOW], WD: [5.0, 12.2, LOW], WR: [3.0, 12.2, LOW], WS: [3.0, 14.9, LOW], L2: [14.0, 12.1, LOW], L3: [18.2, 12.2, LOW], L3b: [18.2, 13.2, LOW], GD: [19.0, 13.2, LOW], G: [21.0, 13.2, LOW], L1s: [11.2, 14.4, LOW] };
  const B_EDGES = 'DN-DD DD-HA HA-KC KC-KC2 HA-HB HB-ED ED-EN HB-S1 S1-ST ST-SB HB-HB2 HB2-R1 HB2-HC HC-MD MD-M HC-HD HD-CD CD-C1 C1-C2 C2-C3 SB-L1 L1-L0 L0-WD WD-WR WR-WS L1-L2 L2-L3 L3-L3b L3b-GD GD-G L1-L1s';
  const B_ACTS = {
    cook: [4.6, 7.3, 'work', 'b', 'KC', 10, 22], pot: [1.0, 7.3, 'work', 'b', 'KC', 6, 12], stool1: [0.75, 8.3, 'sit', 'B', 'KC', 14, 30, 6], stool2: [3.65, 8.3, 'sit', 'F', 'KC2', 14, 30, 6], stool3: [2.2, 7.5, 'sit', 'f', 'KC', 14, 30],
    bunk0: [1.05, 5.1, 'sit', 'f', 'DN', 16, 34], bunk1: [2.55, 5.1, 'sit', 'f', 'DN', 16, 34], bunk2: [4.05, 5.1, 'sit', 'f', 'DN', 16, 34], bunk3: [5.55, 5.1, 'sit', 'f', 'DN', 16, 34], locker: [7.65, 3.75, 'work', 'b', 'DN', 5, 10],
    guard: [11.5, 4.55, 'idle', 'b', 'EN', 10, 24], guard2: [10.6, 5.2, 'idle', 'B', 'EN', 8, 18],
    med: [17.7, 3.7, 'work', 'b', 'M', 8, 18], nurse: [15.85, 4.0, 'work', 'F', 'M', 8, 16], medkit: [16.5, 3.85, 'work', 'b', 'M', 5, 10],
    sofa: [15.4, 8.25, 'sit', 'b', 'R1', 16, 36, -4], sofa2: [16.6, 8.25, 'sit', 'b', 'R1', 16, 36, -4], cards: [16.0, 6.55, 'work', 'f', 'HC', 8, 16],
    cdesk: [21.0, 4.45, 'sit', 'b', 'C2', 14, 30, -3], radio: [20.05, 4.25, 'work', 'b', 'C2', 8, 16], map: [23.3, 5.6, 'idle', 'B', 'C3', 8, 18], screens: [22.1, 4.3, 'idle', 'b', 'C3', 8, 16],
    water: [2.0, 11.5, 'work', 'b', 'WR', 6, 12], wash: [1.35, 15.25, 'work', 'F', 'WS', 5, 10],
    shelf: [6.9, 10.45, 'work', 'b', 'L0', 6, 12], stock: [7.6, 12.6, 'work', 'f', 'L0', 6, 14], stock2: [14.6, 12.6, 'work', 'f', 'L2', 6, 14],
    rack: [13.5, 10.2, 'work', 'b', 'L2', 6, 12], bench: [17.2, 10.55, 'work', 'b', 'L3', 10, 22], ammo: [17.6, 14.85, 'work', 'B', 'L3b', 5, 10], gen: [20.8, 11.5, 'work', 'b', 'G', 8, 16],
    w1: [9.2, 7.5, 'idle', 'f', 'HA', 4, 9], w2: [12.8, 7.6, 'idle', 'F', 'HB', 4, 9], w3: [12.8, 8.4, 'idle', 'f', 'HB2', 4, 9], w4: [6.6, 5.45, 'idle', 'f', 'DN', 4, 9], w5: [11.2, 15.0, 'idle', 'F', 'L1s', 4, 9], w6: [8.6, 11.5, 'idle', 'f', 'L0', 4, 9],
  };
  const B_HABIT = {
    mom: 'cook cook cook pot pot stool1 stool3 wash water bunk1 stock',
    dad: 'sofa sofa sofa cards map bunk0 stool2 shelf w1',
    ajie: 'guard guard guard guard2 rack rack bench gen stock2 w2',
    linxiao: 'med med med nurse nurse medkit water wash sofa2 stock',
    player: 'cdesk cdesk screens map radio guard2 bench gen stock2 shelf w3',
    any: 'stool1 stool2 stool3 sofa sofa2 bunk0 bunk1 bunk2 bunk3 shelf cards locker stock stock2 bench rack w1 w2 w3 w4 w5 w6',
  };
  const street = () => [0.6 + Math.random() * 22.8, 0.25 + Math.random() * 0.8];
  const ROOMS = {
    apartment: { STATIC: A_STATIC, NAV: A_NAV, LINKS: links(A_EDGES), ACTS: A_ACTS, HABIT: A_HABIT, REST: A_REST, SPOTS: A_SPOTS, STORE: A_STORE,
      cal: [13.0, 0, 2.15], nail: i => [1.2 + (i % 2) * 1.3, 4.6 + Math.floor(i / 2) * 1.3 + (i % 2) * 0.5], bag: i => [15 + i, 4.4], crack: i => [6 + i * 4.6, 0, 1.2 + rnd(i) * 0.8], blood: i => [4.8 + i * 0.9, 7 + rnd(i) * 1.2],
      efence: [1.6, 8.9, 0.5], holes: [3.6, 9.4, 0.5], trash: [13.6, 12.2], moreC: [20.9, 11.8, 2], moreP: [21, 15, 0], iso: i => [6.6 + (i % 2) * 0.8, 10.4 + (i % 3) * 0.8],
      sky: [[4, 13, 3], [24, 13, 3], [24, 16, 3], [24, 16, 0], [4, 16, 0], [4, 13, 0]],
      out: { z: 0, tipZ: 'Zombies outside the door', tipN: 'Neighbour: still has no idea', peds: [['manBrown', 1.4, 3.2], ['womanGreen', 2.4, 9.6]], start: (i, d) => [0.6 + rnd(i + d) * 2.6, 1.2 + rnd(i * 3 + 1) * 9.5],
        zone: k => k === 'z' ? (Math.random() < 0.45 ? [2.6 + Math.random() * 0.9, 6.6 + Math.random() * 1.8] : [0.6 + Math.random() * 2.7, 1.2 + Math.random() * 9.6]) : [1.2 + Math.random() * 1.8, Math.random() < 0.5 ? 1.4 + Math.random() * 2 : 8 + Math.random() * 3] } },
    bunker: { STATIC: B_STATIC, NAV: B_NAV, LINKS: links(B_EDGES), ACTS: B_ACTS, HABIT: B_HABIT, REST: 'bunk0 bunk1 bunk2 bunk3 sofa sofa2 stool1 stool2 stool3', door: 'Civil-defence blast door',
      SPOTS: [[9.2, 7.5], [12.8, 7.6], [12.8, 8.4], [8.8, 8.3], [13.4, 6.7], [6.6, 5.45], [18.3, 6.7], [9.6, 6.7], [12.2, 5.3], [17.9, 8.4], [5.4, 8.2], [20.2, 6.4], [3.0, 5.4]],
      STORE: [[5.5, 13.0, 4.5, 2.5, LOW], [12.4, 13.0, 5.0, 2.5, LOW]],
      cal: [14.3, 2.6, 1.65], nail: i => [2.0 + i * 1.5, 0.75], bag: i => i < 3 ? [21.2 + i * 0.95, 7.7] : [12.5, 7.8], crack: i => [3 + i * 5.6, 2.6, 0.5 + rnd(i) * 0.5], blood: i => [10.3 + i * 0.8, 4.0 + rnd(i) * 0.8],
      efence: [8.3, 2.0, TOP + 0.5], holes: [13.0, 2.6, 1.5], trash: [12.6, 8.3], moreC: [9.5, 15.8, LOW + 1.6], moreP: [20, 8.6, 0], iso: i => [3.2 + (i % 2) * 0.8, 13.3 + (i % 3) * 0.7, LOW],
      sky: [[0, 0, TOP], [0, 2.4, TOP], [24, 2.4, TOP], [24, 2.4, TOP + 3], [24, 0, TOP + 3], [0, 0, TOP + 3]],
      tv: ['Monitor wall: feeds from the entrance and the street', 'Monitor wall: mostly static, a few cameras still alive'],
      out: { z: TOP, tipZ: 'Zombies up on the street', tipN: 'Passer-by: doesn\'t know a thing yet', peds: [['manBrown', 4.2, 0.6], ['womanGreen', 17.5, 0.9], ['manOld', 21, 0.5]], start: (i, d) => [0.8 + rnd(i + d) * 22.4, 0.25 + rnd(i * 3 + 1) * 0.8],
        zone: k => k === 'z' && Math.random() < 0.45 ? [9.8 + Math.random() * 3.4, 0.4 + Math.random() * 0.6] : street() } },
  };
  ROOMS.bunker.pscale = 1;
  // 别的据点各有一份配置文件（js/iso-<据点>.js），写法和上面一样，只是路网写成 EDGES 字符串
  const EXT = window.GameIsoRooms || {};
  Object.keys(EXT).forEach(id => { const c = EXT[id]; if (c && c.NAV && c.ACTS) { c.LINKS = links(c.EDGES); ROOMS[id] = c; } });
  let CF = ROOMS.apartment, STATIC = CF.STATIC, NAV = CF.NAV, LINKS = CF.LINKS, ACTS = CF.ACTS, HABIT = CF.HABIT, REST = CF.REST, SPOTS = CF.SPOTS, STORE = CF.STORE;
  function use(id) { CF = ROOMS[id]; ({ STATIC, NAV, LINKS, ACTS, HABIT, REST, SPOTS, STORE } = CF); }
  const AG = new Map();          // 每个人现在在哪、在干什么（只是画面，不进存档）
  const busy = () => { const b = {}; AG.forEach(a => { if (a.act) b[a.act] = a.key; }); return b; };
  function pick(a) {
    const taken = busy();
    const ok = id => ACTS[id] && (!taken[id] || taken[id] === a.key) && id !== a.act && !(id === 'tv' && a.ctx.surv) && !(id === 'radio' && !a.ctx.radio) && !(id === 'guard' && !a.ctx.surv);
    let list = (a.ctx.hurt ? REST : (HABIT[a.role] || HABIT.any)).split(' ').filter(ok);
    if (!a.ctx.hurt && Math.random() < 0.25) list = HABIT.any.split(' ').filter(ok);       // 偶尔做点别的
    if (!list.length) list = Object.keys(ACTS).filter(ok);
    return list[Math.floor(Math.random() * list.length)];
  }
  function go(a, id, now, teleport) {
    const A = ACTS[id]; if (!A) return;
    const from = a.act && ACTS[a.act] ? ACTS[a.act][4] : A[4];
    a.act = id;
    const az = NAV[A[4]][2] || 0;
    if (teleport) { a.c = A[0]; a.r = A[1]; a.z = az; a.pose = A[2]; a.dir = A[3]; a.path = []; a.until = now + (A[5] + Math.random() * (A[6] - A[5])) * 1000 * Math.random(); return; }
    a.path = route(from, A[4]).map(n => [NAV[n][0], NAV[n][1], NAV[n][2] || 0]).concat([[A[0], A[1], az]]);
    if (a.path.length > 1 && dist([a.c, a.r], a.path[1]) < dist(a.path[0], a.path[1])) a.path.shift();     // 已经在路上了就别折回去
  }
  function step(a, dt, now) {
    if (a.frozen) return;
    if (a.kind === 'z' || a.kind === 'n') {                      // 楼道里的丧尸 / 邻居：来回晃
      if (!a.path.length && now > a.until) {
        a.path = [CF.out.zone(a.kind)];
      }
    } else if (!a.path.length && now > a.until) go(a, pick(a), now);
    if (!a.path.length) return;
    const t = a.path[0], d = dist([a.c, a.r], t), tz = t[2] == null ? (a.z || 0) : t[2], sp = (a.kind === 'z' ? 0.32 : a.ctx && a.ctx.hurt ? 0.8 : 1.5) * dt;
    if (d <= sp) {
      a.c = t[0]; a.r = t[1]; a.z = tz; a.path.shift();
      if (!a.path.length) {
        if (a.kind) { a.pose = 'idle'; a.until = now + (a.kind === 'z' ? 1500 + Math.random() * 5000 : 4000 + Math.random() * 9000); }
        else { const A = ACTS[a.act]; if (!A) { a.act = null; a.pose = 'idle'; a.until = now; return; } a.pose = A[2]; a.dir = A[3]; a.until = now + (A[5] + Math.random() * (A[6] - A[5])) * 1000; }
      }
      return;
    }
    const dc = (t[0] - a.c) / d, dr = (t[1] - a.r) / d;
    a.c += dc * sp; a.r += dr * sp; a.z = (a.z || 0) + (tz - (a.z || 0)) * sp / d;
    if (a.kind === 'z') { a.pose = 'idle'; a.dir = dc + dr > 0 ? 'f' : 'F'; }
    else { a.pose = 'walk'; a.dir = Math.abs(dr) >= Math.abs(dc) ? (dr > 0 ? 'f' : 'b') : (dc > 0 ? 'B' : 'F'); }
  }
  let VIEW = null, last = 0, looping = false;
  const zi = (c, r) => Math.round((r - c + 26) * 10) + 10;
  function paint(el, a) {
    const V = VIEW; if (!V) return;
    const px = (V.B.o[0] + a.c * V.B.c[0] + a.r * V.B.r[0]) * 100, py = (V.B.o[1] + a.c * V.B.c[1] + a.r * V.B.r[1] + (a.z || 0) * V.B.z[1]) * 100;
    el.style.left = (px - V.foot[0] * V.fw) + '%'; el.style.top = (py - V.foot[1] * V.fh) + '%';
    const A = a.act && !a.path.length ? ACTS[a.act] : null;
    el.style.zIndex = el.classList.contains('talk') ? 560 : zi(a.c, a.r) + 1 + (A && A[7] ? A[7] : 0);
    const back = a.dir === 'b' || a.dir === 'B', k = `${a.skin}_${a.pose}_${back ? 'b' : 'f'}`;
    const f = el.querySelector('.iso-f'), img = f.firstChild;
    if (img.dataset.k !== k) { img.dataset.k = k; img.src = `${BASE}chars/${k}.png`; }
    f.classList.toggle('flip', a.dir === 'F' || a.dir === 'B');
    el.classList.toggle('walking', a.pose === 'walk'); el.classList.toggle('sitting', a.pose === 'sit');
  }
  function tick(t) {
    const els = document.querySelectorAll('.riso .iso-p[data-ag]');
    if (!els.length) { looping = false; return; }
    const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    const seen = new Set();
    els.forEach(el => { const a = AG.get(el.dataset.ag); if (!a) return; if (!seen.has(a)) { seen.add(a); try { step(a, dt, t); } catch (err) { a.path = []; a.act = null; a.until = t + 500; } } paint(el, a); });   // 一个人出错不能让所有人都停下
    requestAnimationFrame(tick);
  }
  const SKIN = { survivor1: 'survivor1', manBlue: 'manBlue', manBrown: 'manBrown', womanGreen: 'womanGreen', manOld: 'manOld', soldier1: 'soldier1', hitman1: 'hitman1', robot1: 'robot1' };

  function render(el, e) {
    const s = e.s; if (!s) return;
    const M = ROOMS[s.shelter.id] && ISO.rooms[s.shelter.id];
    if (!M || pref() === 'flat') {
      flat(el, e);
      if (M) { const sc = el.querySelector('.rscene'); if (sc) sc.insertAdjacentHTML('beforeend', '<button class="rview" title=" Switch to 3D view ">🧊 3D</button>'); }
      return;
    }
    use(s.shelter.id);
    const sh = s.shelter, S = SHELTERS[sh.id], L = R.LAYOUTS[sh.id];
    const surv = s.phase === 'survival' || s.phase === 'ending';
    const mats = sh.mats || {}, up = sh.upgrades;
    const hour = 8 + (s.slot || 0), dusk = !surv && hour >= 17;
    const set = surv ? 'night' : 'day';
    const B = M.basis, SP = M.sprites[set], dir = BASE + sh.id + '/' + set + '/';
    const pr = (c, r, z) => [(B.o[0] + c * B.c[0] + r * B.r[0]) * 100, (B.o[1] + c * B.c[1] + r * B.r[1] + (z || 0) * B.z[1]) * 100];
    const out = [`<img class="iso-bg" src="${dir}bg.jpg" alt="" draggable="false">`];

    // 一件固定位置的东西
    const obj = (id, hot, t, cls, zAdd) => {
      const m = SP[id]; if (!m || !m.rect) return;
      const [x, y, w, h] = m.rect;
      out.push(`<div class="iso-o ${hot ? 'hot' : ''} ${cls || ''}" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;z-index:${Math.max(11, zi(m.at[0], m.at[1]) + (zAdd || 0))};clip-path:polygon(${m.hull.map(p => p[0] + '% ' + p[1] + '%').join(',')})" ${t ? tip(t) : ''} ${hot ? `data-hot="${hot}"` : ''}><img src="${dir}${id}.png" alt="" draggable="false"></div>`);
    };
    // 一件可以摆在任意格子上的东西（箱子、睡袋、钉板）
    const put = (id, c, r, z, hot, t, style, cls, zo) => {
      const m = SP[id]; if (!m || !m.rect) return;
      const [px, py] = pr(c, r, z);
      out.push(`<div class="iso-o ${hot ? 'hot' : ''} ${cls || ''}" style="left:${px - (m.anchor[0] - m.rect[0]) * 100}%;top:${py - (m.anchor[1] - m.rect[1]) * 100}%;width:${m.rect[2] * 100}%;height:${m.rect[3] * 100}%;z-index:${zi(c, r) + Math.round((zo == null ? z || 0 : zo) * 4)};${style || ''}" ${t ? tip(t) : ''} ${hot ? `data-hot="${hot}"` : ''}><img src="${dir}${id}.png" alt="" draggable="false"></div>`);
    };
    // 没建模的小东西：一个图标牌子立在那个位置
    const chip = (c, r, ic, t, n, cls, hot, z) => {
      const [px, py] = pr(c, r, z == null ? 0.5 : z);
      out.push(`<div class="iso-chip ${cls || ''}" style="left:${px}%;top:${py}%;z-index:${zi(c, r) + 2}" ${tip(t)} ${hot ? `data-hot="${hot}"` : ''}>${GI.svg(ic)}${n > 1 ? `<b>${n}</b>` : ''}</div>`);
    };
    
    const c = k => e.count(k);

    // ---------- 家具 ----------
    Object.keys(STATIC).forEach(id => obj(id, STATIC[id][0], STATIC[id][1]));
    const tvT = CF.tv || ['TV: denying rumors every day', 'TV: no signal anymore'];
    obj('tv', 'tv', tvT[surv ? 1 : 0]);
    if (!surv || (CF.tv && !s.dark)) obj('tvon', 'tv', tvT[surv ? 1 : 0], 'flick', 1);

    // ---------- 窗、门 ----------
    const winTip = mats.steel ? 'Window: sealed with steel plates' : mats.board ? 'Window: boarded up' : up.bars ? 'Window: iron bars welded on' : 'Window: plain glass';
    for (let i = 0; SP['win' + i]; i++) {
      obj('win' + i, 'window', winTip, dusk ? 'dusk' : '');
      if (surv && !mats.steel && !mats.board) obj(`win${i}_tape`, 'window', winTip, '', 1);
      if (up.bars) obj(`win${i}_bars`, 'window', winTip, '', 1);
      if (mats.steel) obj(`win${i}_steel`, 'window', winTip, '', 2); else if (mats.board) obj(`win${i}_planks`, 'window', winTip, '', 2);
    }
    const blast = up.blastdoor;
    const dk = blast ? 'door_blast' : up.door ? 'door_steel' : 'door_wood';
    obj([dk, (blast || up.door) && 'door_steel', 'door_wood', 'door', 'door_blast'].find(k => k && SP[k]), 'door', CF.door ? CF.door + (blast ? ' (extra blast plating added)' : '') : blast ? 'Blast door' : up.door ? 'Grade-A security door' : 'Plain wooden door');
    if (surv) {
      obj('barricade', 'door', 'Crates and planks blocking the door', '', 1);
      obj('mattress', 'bed', 'Extra bedding on the living-room floor'); obj('buckets', 'kitchen', 'Water buckets: all you have since the taps ran dry');
      if (s.sDay >= 3) obj('trashbags', null, CF.tipTrash || 'Piled-up rubbish: nobody dares take it downstairs');
      if (s.dark) obj('candles', null, 'Candles: the only light since the power went out');
      obj('tally', 'calendar', 'Tally marks scratched on the wall: counting the days');
    }

    // 这个据点独有的东西：[组名, 互动, 提示, 什么时候出现（不写=一直在，'surv'，'prep'，或者 (s, c, up) => 真假）, 遮挡微调]
    (CF.extra || []).forEach(([id, hot, t, when, zAdd]) => { if (!when || (when === 'surv' ? surv : when === 'prep' ? !surv : when(s, c, up))) obj(id, hot, t, '', zAdd); });

    // ---------- 储物：一格一个箱子，往上摞 ----------
    const cap = e.cap(), used = e.used();
    const crates = [];
    Object.keys(s.inv).sort((a, b) => CAT_ORDER.indexOf(ITEMS[a].cat) - CAT_ORDER.indexOf(ITEMS[b].cat)).forEach(k => { const n = s.inv[k] * ITEMS[k].space; for (let i = 0; i < n; i++) crates.push(k); });
    const slots = [];
    STORE.forEach(([c0, r0, w, h, z0]) => { for (let x = Math.floor(w / 0.5) - 1; x >= 0; x--) for (let y = 0; y < Math.floor(h / 0.5); y++) slots.push([c0 + 0.25 + x * 0.5, r0 + 0.25 + y * 0.5, z0 || 0]); });
    const LAYERS = 3, shown = Math.min(crates.length, slots.length * LAYERS);
    for (let i = 0; i < shown; i++) {
      const k = crates[i], I = ITEMS[k], sl = slots[i % slots.length], layer = Math.floor(i / slots.length);
      put('crate', sl[0], sl[1], sl[2] + layer * 0.4, 'store', `${I.name} (${CAT_NAMES[I.cat]}) ×${s.inv[k]} · storage ${used}/${cap} ${(cap) == 1 ? 'slot' : 'slots'}`, `--h:${CAT_HUE[I.cat]}deg`, 'crate', layer * 0.4);
    }
    if (crates.length > shown) { const [px, py] = pr(...CF.moreC); out.push(`<span class="iso-more" style="left:${px}%;top:${py}%">+ ${crates.length - shown} more crates</span>`); }
    if (!crates.length) STORE.slice(0, 1).forEach(([c0, r0, w, h, z0]) => { const [px, py] = pr(c0 + w / 2, r0 + h / 2, z0 || 0); out.push(`<span class="iso-zone" style="left:${px}%;top:${py}%" ${tip(`Storage area: total ${used} / ${cap} ${(cap) == 1 ? 'slot' : 'slots'}`)} data-hot="store">Storage</span>`); });

    // ---------- 设备 ----------
    if (c('generator')) obj('generator', 'gen', `Diesel generator · diesel ${c('diesel')} ${(c('diesel')) == 1 ? 'barrel' : 'barrels'}`);
    if (c('diesel')) obj('diesel', null, `Diesel ×${c('diesel')}`);
    if (c('battery')) obj('battery', null, `Car battery ×${c('battery')}`);
    if (c('purifier')) obj('purifier', null, 'Outdoor water purifier: +2 water per day');
    if (s.opened.water > 0 || up.tank) obj('tank', null, `Water stored: ${s.opened.water} ${(s.opened.water) == 1 ? 'portion' : 'portions'}`);
    if (c('raincollector')) obj('raincollector', null, `Rain barrel ×${c('raincollector')}`);
    if (c('solar')) obj('solar', null, 'Solar panel: steady power every day');
    if (c('radio')) obj('radio', 'radio', `Shortwave radio ${s.radio ? ` · contact progress ${s.radio}` : ''}`);
    if (c('drone')) obj('drone', null, 'Camera drone');
    if (c('walkie')) obj('walkie', null, 'Walkie-talkie', '', 3);
    if (c('stove')) obj('stove', 'kitchen', `Camping stove ×${c('stove')}`, '', 3);
    if (c('lantern')) obj('lantern', null, `Camping lantern ×${c('lantern')}`, surv && !s.dark ? '' : '', 3);
    if (c('armor')) obj('armor', null, `Stab vest ×${c('armor')}`);
    const wl = ['crossbow', 'axe', 'spear', 'bat', 'shotgun', 'pistol', 'machete'].filter(k => c(k)).map(k => `${ITEMS[k].name} ×${c(k)}`);
    const am = [['bolts', 'unit'], ['ammo', 'rounds']].filter(([k]) => e.ammoPool(k) > 0).map(([k, u]) => `${ITEMS[k].name} ${e.ammoPool(k)} ${u}`);
    if (wl.length || am.length) obj('weapons', 'weapons', `Weapon rack: ${wl.concat(am).join(', ')}`);
    for (let i = 0; i < Math.min(4, c('sleepbag')); i++) put('sleepbag', CF.bag(i)[0], CF.bag(i)[1], 0, 'bed', `Sleeping bag ×${c('sleepbag')}`);
    for (let i = 0; i < Math.min(5, c('nailtrap')); i++) put('nailtrap', CF.nail(i)[0], CF.nail(i)[1], 0, null, `Spike board ×${c('nailtrap')}`);
    if (c('wire')) obj('wire', null, `Barbed wire ×${c('wire')}`);
    if (up.sandbag) obj('sandbag', null, 'Sandbag wall');
    if (s.flags.cat) obj('cat', 'pet', 'Tuntun: an orange cat that catches rats');
    if (s.flags.dog) obj('dog', 'pet', 'Momo: the golden retriever guarding the door');
    // 还没建模的：图标牌子
    if (c('gasmask')) obj('gasmask', null, `Gas mask ×${c('gasmask')}`);
    if (c('fireext')) obj('fireext', null, `Fire extinguisher ×${c('fireext')}`);
    if (up.camera) obj('camera', null, 'Cameras + alarm', '', 5);
    if (surv) obj('grime', null, '', '', -9999);
    if (up.efence) chip(CF.efence[0], CF.efence[1], 'lightning-arc', surv && s.dark ? 'Electric fence: power\'s out, it\'s dead' : 'Electric fence: zombies at the wall get shocked', 0, surv && s.dark ? 'off' : 'elec', null, CF.efence[2]);
    if (c('barricade')) obj('spikes', null, `Barricade ×${c('barricade')}`);
    if (c('firetrap')) obj('firetrap', null, `Fire trap ×${c('firetrap')}`);
    if (up.searchlight) obj('searchlight', null, 'Searchlight (needs power)', surv && !s.dark ? '' : 'unlit');
    if (up.turret) obj('turret', null, `Homemade repeating crossbow · bolts ${e.ammoPool('bolts')} `);
    if (up.holes) chip(CF.holes[0], CF.holes[1], 'crosshair', 'Firing slits: ranged damage +25%', 0, '', null, CF.holes[2]);
    if (c('chicken')) obj('coop', 'hens', `Laying hen ×${c('chicken')}${S.yard ? '' : ' (no yard, no eggs)'}`);
    if (!surv && s.ds.spent > 0) obj('bags', null, 'Stuff you just bought today');
    if (surv && s.morale < 40) chip(CF.trash[0], CF.trash[1], 'trash-can', 'No one has the heart to tidy up anymore');
    const wear = Math.min(sh.wear || 0, e.structTotal());
    for (let i = 0; i < Math.min(4, Math.floor(wear / 7)); i++) {
      const [px, py] = pr(...CF.crack(i));
      out.push(`<span class="iso-crack" style="left:${px}%;top:${py}%;--r:${Math.round(rnd(i) * 60 - 30)}deg" data-hot="door" ${tip(`Crack in the wall (damage ${wear}/${e.structTotal()}): fortify to patch it`)}></span>`);
    }
    for (let i = 0; i < Math.min(4, s.stats.nightsLost || 0); i++) { const [px, py] = pr(CF.blood(i)[0], CF.blood(i)[1], 0); out.push(`<span class="iso-blood" style="left:${px}%;top:${py}%"></span>`); }

    // ---------- 墙上的日历和钟（贴在北墙上，所以斜着） ----------
    const [kx, ky] = pr(...CF.cal);
    out.push(`<div class="iso-wall" style="left:${kx}%;top:${ky}%"><div class="rcal ${surv ? '' : 'red'}" ${tip('Calendar')} data-hot="calendar"><b>${surv ? s.sDay : Math.max(0, 6 - s.day)}</b><small>${surv ? 'DOOMSDAY' : 'COUNTDOWN'}</small></div><div class="rclock" ${tip(surv ? 'The clock stopped' : `${hour}:00`)} data-hot="clock"><i style="transform:rotate(${(hour % 12) * 30}deg)"></i><i class="m"></i></div></div>`);

    // ---------- 人：每人一个「小人」，位置和动作由上面的日常逻辑实时更新 ----------
    const CH = ISO.chars;
    const psc = CF.pscale || M.ppu / CH.ppu;              // 人跟着场景的比例缩放
    const fw = CH.fw / M.res[0] * 100 * psc, fh = CH.fh / M.res[1] * 100 * psc;
    VIEW = { B, fw, fh, foot: CH.foot };
    const now = performance.now(), slotKey = (s.name || '') + '|' + sh.id + '|';
    const live = new Set();
    const agent = (key, skin, init) => {
      let a = AG.get(key);
      if (!a) { a = Object.assign({ key, c: 0, r: 0, pose: 'idle', dir: 'f', path: [], until: 0, ctx: {} }, init); AG.set(key, a); a.fresh = true; }
      a.skin = skin; live.add(key); return a;
    };
    const dom = (a, cls, attr, inner) => `<div class="iso-p ${cls || ''}" data-ag="${esc(a.key)}" style="width:${fw}%;height:${fh}%;--d:${(a.key.length % 7) * -0.2}s" ${attr || ''}>
        <i class="iso-sh"></i><i class="iso-hit"></i><div class="iso-f"><img alt="" draggable="false"></div>${inner || ''}</div>`;
    const people = [{ name: s.name, hp: s.hp, hpMax: s.hpMax, who: 'player', skin: 'player', uid: 0, role: 'player' }]
      .concat(s.team.map((m, i) => ({ name: m.name, hp: m.hp, hpMax: m.hpMax, who: 'm', m, skin: HABIT[m.npc] ? m.npc : (SKIN[ART.skinOf(m, i)] || 'manBlue'), uid: m.uid, role: HABIT[m.npc] ? m.npc : 'any' })));
    const pending = s.phase === 'prep' ? Object.keys(s.npcs).filter(k => s.npcs[k].believed && NPCS[k].member && !NPCS[k].mocker && !(s.flags.noFamily && (k === 'mom' || k === 'dad'))) : [];
    pending.forEach(k => people.push({ name: NPCS[k].name, ghost: true, skin: HABIT[k] ? k : (SKIN[ART.skinOf({ npc: k })] || 'manBlue'), who: 'g', gk: k }));
    const talker = ((s.sDay || s.day) + (s.slot || 0) + (s.ap || 0)) % Math.max(1, people.length);
    const shownP = people.slice(0, 17);
    shownP.forEach((p, i) => {
      const a = agent(slotKey + (p.ghost ? 'g' + p.gk : 'u' + p.uid), p.skin, { role: p.role });
      const hurt = p.hp != null && p.hp < p.hpMax * 0.4, iso = !!(p.m && p.m.iso);
      a.role = p.role; a.ctx = { hurt, surv, radio: c('radio') > 0 };
      a.frozen = !!p.ghost || iso;
      if (a.frozen) { const sp = iso ? CF.iso(i) : SPOTS[i % SPOTS.length]; a.c = sp[0]; a.r = sp[1]; a.z = sp[2] || 0; a.pose = 'idle'; a.dir = i % 2 ? 'F' : 'f'; a.path = []; a.act = null; }
      else if (a.fresh || !a.act) go(a, pick(a), now, true);
      else if (hurt && !a.path.length && !REST.includes(a.act)) a.until = 0;            // 伤着了：放下手里的事去歇着
      a.fresh = false;
      const say = p.ghost ? 'I\'ll come over the night before the end.' : R.speech(e, p.who, p.m);
      const t = `${p.name}${p.hp != null ? ` · Health ${Math.max(0, p.hp)}/${p.hpMax}` : ' · coming the night before the end'}${p.m && p.m.skill ? ` · ${SKILLS[p.m.skill].name}` : ''}${iso ? ' · in isolation' : ''}`;
      const talk = i === talker && !p.ghost;
      out.push(dom(a, `rperson ${hurt ? 'hurt' : ''} ${p.ghost ? 'ghost' : ''} ${talk ? 'talk' : ''}`, `data-say="${esc(say)}" ${p.uid != null ? `data-uid="${p.uid}"` : ''} ${tip(t)}`,
        `<span class="rpn">${esc(p.name)}</span>${talk ? `<span class="rbubble">${esc(say)}</span>` : ''}`));
    });
    if (people.length > shownP.length) { const [px, py] = pr(...CF.moreP); out.push(`<span class="iso-more" style="left:${px}%;top:${py}%">+ ${people.length - shownP.length} more</span>`); }

    // ---------- 门外（楼道 / 地面）：白天路人 / 夜里丧尸 ----------
    const O = CF.out;
    if (surv) {
      const zs = Math.min(8, Math.ceil((s.tonight || 20) / 22));
      for (let i = 0; i < zs; i++) {
        const st = O.start(i, s.sDay), a = agent(slotKey + 'z' + i, 'zombie', { kind: 'z', c: st[0], r: st[1], z: O.z });
        out.push(dom(a, 'zomb', tip(O.tipZ)));
      }
    } else {
      O.peds.forEach(([k, cc, rr], i) => { const a = agent(slotKey + 'n' + i, k, { kind: 'n', c: cc, r: rr, z: O.z }); out.push(dom(a, 'ped', tip(O.tipN))); });
    }
    AG.forEach((a, k) => { if (k.indexOf(slotKey) === 0 && !live.has(k)) AG.delete(k); });

    // ---------- 天气、光线 ----------
    const poly = pts => `clip-path:polygon(${pts.map(([cc, rr, z]) => { const p = pr(cc, rr, z); return p[0] + '% ' + p[1] + '%'; }).join(',')})`;
    const sky = poly(CF.sky);
    const dis = e.disaster ? e.disaster() : null;
    if (s.today && s.today.rain && dis !== 'acid') out.push(`<div class="rrain iso-sky" style="${sky}"></div>`);
    if (s.flags.coldTonight || dis === 'cold') out.push('<div class="rfrost"></div>');
    if (dis === 'cold') out.push(`<div class="rsnow iso-sky" style="${sky}"></div>`);
    if (dis === 'acid') out.push(`<div class="racid iso-sky" style="${sky}"></div>`);
    if (dis === 'heat') out.push('<div class="rheat"></div>');
    if (surv && D.ACTS && s.sDay >= D.ACTS[2].from && s.sDay < D.ACTS[3].from && dis !== 'cold') out.push(`<div class="rsnow light iso-sky" style="${sky}"></div>`);

    const BL = surv && D.BUILDS ? Object.keys(s.builds || {}).filter(k => s.builds[k] && D.BUILDS[k]) : [];
    if (BL.length) out.push(`<div class="rfacs">${BL.map(k => { const F = D.BUILDS[k]; const fd = D.FAC_DUR && D.FAC_DUR[k] && s.fdur ? s.fdur[k] : null; return `<span class="rfac ${fd != null && fd <= 0 ? 'broken' : ''}" data-fac="${k}" ${tip(`${F.name}: ${F.desc}`)}>${F.icon}</span>`; }).join('')}</div>`);
    const light = surv ? (s.dark ? 'dark' : 'lamp') : dusk ? 'dusk' : '';
    const def = e.defense(), food = e.foodTotal(), water = e.waterTotal(), ppl = 1 + s.team.length + pending.length;
    el.innerHTML = `<div class="rscene house riso ${light} r-${sh.id}">${out.join('')}<div class="rlight"></div>\n <button class="rzoom" title=" Zoom in ">⤢</button><button class="rview" title=" Back to floor plan ">🗺 Flat</button><div class="rtitle">${esc(L.label)}${surv ? ` · Day ${s.sDay} ` : ` · ${hour}:00`}</div></div>\n <div class="rstatus"><span>${GI.svg('house')}${esc(S.name)}${surv && e.baseLevel ? ` · 🏰${esc(e.baseLevel().name)}` : ''}</span><span>${GI.svg('shield')} Defense ${def}</span><span>${GI.svg('wooden-crate')}${used}/${cap} ${(cap) == 1 ? 'slot' : 'slots'}</span><span>${GI.svg('canned-fish')}${food} ${(food) == 1 ? 'portion' : 'portions'}</span><span>${GI.svg('water-bottle')}${water} ${(water) == 1 ? 'portion' : 'portions'}</span><span>Lasts ${Math.floor(Math.min(food, water) / ppl)} ${(Math.floor(Math.min(food, water) / ppl)) == 1 ? 'day' : 'days'}</span></div>\n <div class="rfeed"></div>\n <div class="rhint">Furniture, doors, windows, crates, gear and people are all clickable · Scene and characters: original, modelled and rendered in Blender · Icons: game-icons.net (CC BY 3.0)</div>`;
    el.querySelectorAll('.iso-p[data-ag]').forEach(x => { const a = AG.get(x.dataset.ag); if (a) paint(x, a); });
    if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(tick); }
  }

  // 切换 立体 / 平面
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('.rview'); if (!b) return;
    ev.stopPropagation();
    try { localStorage.setItem(KEY, pref() === 'flat' ? 'iso' : 'flat'); } catch (e) { /* 存不了就算了 */ }
    const box = b.closest('#room-full-box') || document.getElementById('room');
    if (box && window.__engine) { R.render(box, window.__engine); if (box.id === 'room-full-box') { const z = box.querySelector('.rzoom'); if (z) z.remove(); } }
    document.querySelectorAll('.rfeed').forEach((f, i, all) => { if (!f.innerHTML && all[0] !== f) f.innerHTML = all[0].innerHTML; });
  }, true);

  R.render = render;
})();
