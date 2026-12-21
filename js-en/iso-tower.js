/* tower（高层顶楼）的斜视角配置：家具、路网、能做的事、各人的习惯（格式见 js/room3d.js 里的 ROOMS） */
(function () {
  const ROOMS = window.GameIsoRooms = window.GameIsoRooms || {};
  const rnd = i => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
  const TOP = 2.6;                                   // 天台比屋里高这么多
  const lobby = () => [0.7 + Math.random() * 2.6, 6.6 + Math.random() * 8.6];
  ROOMS.tower = {
    STATIC: {
      fridge: ['kitchen', 'Double-door fridge'], counter: ['kitchen', 'Stove and sink'], island: ['table', 'Kitchen island and bar stools'], shoes: ['cabinet', 'Entryway cabinet'], tvstand: ['cabinet', 'TV console'],
      coffee: ['table', 'Coffee table'], sofa: ['sofa', 'Corner sofa'], armchair: ['sofa', 'Armchair'], lamp1: [null, 'Floor lamp'], plant1: ['plant', 'Fiddle-leaf fig'],
      bed2: ['bed', 'Small bed in the second bedroom'], shelf: ['store', 'Shelving'], basin: ['bath', 'Washbasin'], toilet: ['bath', 'Toilet'], bathtub: ['bath', 'Bathtub'],
      desk: ['desk', 'Desk'], chair: ['desk', 'Swivel chair'], bookshelf: ['cabinet', 'Bookshelf'], medcab: ['cabinet', 'Medicine cabinet'], bed1: ['bed', 'The big bed in the master bedroom'], wardrobe: ['cabinet', 'Wardrobe'], nightstand: ['cabinet', 'Nightstand'],
      wtank: ['bath', 'Rooftop water tank'], acunit: [null, 'AC units'], antenna: [null, 'Antenna and satellite dish'], planters: ['plant', 'Rooftop planters'], lounger: ['sofa', 'Loungers and parasol'],
    },
    // 路口：[列, 行, 高]，没写高的在屋里；SB-ST 是上天台的楼梯
    NAV: { F: [6, 9.8], Fb: [6, 7.3], K: [10.7, 7.25], KE1: [12.7, 7.25], KE2: [12.7, 10.1], KS: [10.7, 10.1], SB: [14, 8.9], ST: [14, 5.3, TOP],
      L1: [16.3, 9.15], LS: [19, 9.15], LT: [17.2, 7.15], LW: [22.8, 7.15], HA: [6.8, 11.5], HB: [11.1, 11.5], HC: [15.4, 11.5], HD: [20.6, 11.5],
      B2: [6.8, 13.3], BA: [11.1, 13.6], S: [15.4, 13.7], M: [20.6, 13.2],
      T1: [14, 3.6, TOP], TW: [8.6, 3.2, TOP], TG: [5.6, 3.0, TOP], TE: [19.85, 2.2, TOP], TE2: [22.6, 2.4, TOP] },
    EDGES: 'F-Fb F-HA F-KS K-KE1 KE1-KE2 KE2-KS KE2-SB SB-ST SB-L1 L1-LS L1-LT LT-LW L1-HC KS-HB HA-HB HB-HC HC-HD HA-B2 HB-BA HC-S HD-M ST-T1 T1-TW TW-TG T1-TE TE-TE2',
    ACTS: {
      cook: [11.6, 6.95, 'work', 'b', 'K', 10, 22], sink: [10.0, 6.95, 'work', 'b', 'K', 6, 12], fridge: [8.8, 7.0, 'work', 'b', 'K', 4, 8], island: [10.9, 7.55, 'work', 'f', 'K', 8, 16],
      stool1: [9.9, 9.35, 'sit', 'b', 'KS', 14, 30, 4], stool2: [11.5, 9.35, 'sit', 'b', 'KS', 14, 30, 4],
      guard: [5.1, 9.8, 'idle', 'F', 'F', 10, 24], guard2: [5.6, 8.4, 'idle', 'F', 'F', 8, 18], rack: [5.8, 6.75, 'work', 'b', 'Fb', 6, 12], shoes: [7.0, 7.6, 'work', 'B', 'Fb', 4, 8],
      tv: [18.5, 7.1, 'idle', 'b', 'LT', 8, 18], sofa: [18.1, 9.95, 'sit', 'b', 'LS', 16, 36, -4], sofa2: [20.0, 9.95, 'sit', 'b', 'LS', 16, 36, -4], chaise: [21.45, 9.3, 'sit', 'F', 'LS', 16, 36, 4],
      armchair: [15.85, 7.1, 'sit', 'f', 'LT', 16, 36, 6], window: [23.0, 7.5, 'idle', 'B', 'LW', 10, 22], city: [23.0, 10.3, 'idle', 'B', 'LW', 8, 18],
      bed2sit: [5.4, 13.3, 'sit', 'f', 'B2', 16, 34, 6], stock: [7.2, 13.65, 'work', 'f', 'B2', 6, 14], shelf: [8.5, 13.0, 'work', 'b', 'B2', 6, 12],
      wash: [10.6, 14.2, 'work', 'F', 'BA', 5, 10],
      desk: [16.3, 14.35, 'sit', 'B', 'S', 12, 28, 3], radio: [16.5, 13.4, 'work', 'B', 'S', 8, 16], books: [13.9, 12.95, 'work', 'b', 'S', 6, 12], med: [16.4, 12.95, 'work', 'b', 'S', 6, 14],
      bedsit: [21.25, 14.0, 'sit', 'F', 'M', 16, 34, 6], bedsit2: [21.25, 15.0, 'sit', 'F', 'M', 16, 34, 6], wardrobe: [21.9, 13.1, 'work', 'b', 'M', 5, 10],
      clean: [9.4, 2.5, 'work', 'b', 'TW', 8, 16], lookn: [12.0, 0.7, 'idle', 'b', 'T1', 10, 22], looke: [23.4, 2.6, 'idle', 'B', 'TE2', 10, 22], garden: [19.6, 1.55, 'work', 'b', 'TE', 8, 16], garden2: [21.8, 1.55, 'work', 'b', 'TE2', 8, 16],
      lounge: [19.0, 3.9, 'sit', 'f', 'TE', 16, 34, 4], gen: [2.5, 3.0, 'work', 'f', 'TG', 8, 16], rainwater: [10.4, 1.3, 'work', 'B', 'TW', 5, 10],
      w1: [7.0, 10.6, 'idle', 'f', 'F', 4, 9], w2: [13.4, 10.9, 'idle', 'F', 'KE2', 4, 9], w3: [17.0, 11.3, 'idle', 'f', 'HC', 4, 9], w4: [9.2, 11.3, 'idle', 'f', 'HB', 4, 9], w5: [16.2, 4.2, 'idle', 'F', 'T1', 4, 9], w6: [19.6, 12.9, 'idle', 'f', 'M', 4, 9],
    },
    HABIT: {
      mom: 'cook cook cook sink island island fridge garden garden garden2 stool1 wash bedsit w4',
      dad: 'sofa sofa sofa window window city tv armchair lounge lookn w3',
      ajie: 'guard guard guard guard2 rack rack looke looke lookn gen clean w1',
      linxiao: 'desk desk desk books med med med radio wash stock sofa2 w2',
      player: 'guard2 rack desk radio stock clean lookn looke gen window stool2 w5 w3',
      any: 'stool1 stool2 sofa sofa2 chaise armchair bed2sit bedsit bedsit2 lounge stock shelf books city window lookn garden2 rainwater w1 w2 w3 w4 w5 w6 tv',
    },
    REST: 'sofa sofa2 chaise armchair bedsit bedsit2 bed2sit stool1 stool2 lounge',
    SPOTS: [[7, 10.6], [13.4, 10.9], [17, 11.3], [9.2, 11.3], [12.7, 9.0], [16.3, 8.6], [6.2, 8.4], [19.6, 12.9], [15.2, 13.2], [22.6, 7.2], [11.3, 13.4], [6.9, 12.9], [18.8, 11.2]],
    STORE: [[4.5, 13.9, 4.6, 1.9, 0]],
    door: 'Front door', tipTrash: 'Piled-up trash: thirty-two floors up, nobody dares take it down',
    cal: [15.75, 5.7, 1.95], nail: i => [1.2 + (i % 2) * 1.4, 7.6 + Math.floor(i / 2) * 1.5 + (i % 2) * 0.5], bag: i => [14.2 + (i % 2) * 1.0, 13.4 + Math.floor(i / 2) * 1.7],
    crack: i => [5 + i * 5.2, 5.7, 1.0 + rnd(i) * 0.9], blood: i => [4.7 + i * 0.8, 9.2 + rnd(i) * 1.2],
    efence: [3.6, 7.6, 0.5], holes: [4, 11.4, 0.6], trash: [12.6, 11.2], moreC: [6.8, 15.9, 1.4], moreP: [14, 15.4, 0], iso: i => [10.2 + (i % 2) * 0.8, 12.8 + (i % 3) * 0.8],
    sky: [[0, 0, TOP + 3], [24, 0, TOP + 3], [24, 5.6, TOP + 3], [24, 5.6, TOP], [0, 5.6, TOP], [0, 0, TOP]],
    extra: [['flowers', 'plant', 'Roses and hydrangeas in the planters', 'prep'], ['veg', 'plant', 'Planters replanted with vegetables: cabbage and cherry tomatoes', 'surv']],
    out: { z: 0, tipZ: 'Zombies in the elevator lobby: they climbed the fire stairs floor by floor', tipN: 'Neighbor on this floor: has no idea yet', peds: [['manBrown', 1.6, 8.2], ['womanGreen', 2.4, 13.2]], start: (i, d) => [0.7 + rnd(i + d) * 2.6, 6.6 + rnd(i * 3 + 1) * 8.6],
      zone: k => k === 'z' && Math.random() < 0.45 ? [2.6 + Math.random() * 0.8, 8.8 + Math.random() * 2.0] : lobby() },
  };
})();
