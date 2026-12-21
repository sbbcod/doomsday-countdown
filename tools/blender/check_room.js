// 检查一个据点的斜视角配置（js/iso-<据点>.js）：路网连不连通、每件事的路口在不在、习惯里写的事有没有。
// 用法：node tools/blender/check_room.js villa [--json]
const fs = require('fs'), path = require('path');
const id = process.argv[2], asJson = process.argv.includes('--json');
const window = {}; eval(fs.readFileSync(path.join(__dirname, '..', '..', 'js', `iso-${id}.js`), 'utf8'));
const C = (window.GameIsoRooms || {})[id];
if (!C) { console.error('没有配置：', id); process.exit(1); }
const err = [], L = {};
C.EDGES.split(' ').forEach(e => { const [a, b] = e.split('-'); [a, b].forEach(n => { if (!C.NAV[n]) err.push(`路网里没有路口 ${n}（${e}）`); }); (L[a] = L[a] || []).push(b); (L[b] = L[b] || []).push(a); });
const nodes = Object.keys(C.NAV), seen = new Set([nodes[0]]), q = [nodes[0]];
while (q.length) (L[q.shift()] || []).forEach(m => { if (!seen.has(m)) { seen.add(m); q.push(m); } });
nodes.filter(n => !seen.has(n)).forEach(n => err.push(`路口 ${n} 走不到`));
Object.keys(C.ACTS).forEach(k => { const A = C.ACTS[k]; if (!C.NAV[A[4]]) err.push(`${k} 的路口 ${A[4]} 不存在`); else { const d = Math.hypot(A[0] - C.NAV[A[4]][0], A[1] - C.NAV[A[4]][1]); if (d > 4.5) err.push(`${k} 离路口 ${A[4]} 有 ${d.toFixed(1)} 格，中间多半要穿家具`); } if (!['idle', 'work', 'sit'].includes(A[2]) || !'fFbB'.includes(A[3])) err.push(`${k} 的姿势/朝向不对`); });
['mom', 'dad', 'ajie', 'linxiao', 'player', 'any'].forEach(r => { if (!C.HABIT[r]) err.push(`HABIT 缺 ${r}`); else C.HABIT[r].split(' ').forEach(a => { if (!C.ACTS[a]) err.push(`HABIT.${r} 里的 ${a} 不存在`); }); });
C.REST.split(' ').forEach(a => { if (!C.ACTS[a]) err.push(`REST 里的 ${a} 不存在`); });
if (C.REST.split(' ').length < 6) err.push('REST 至少要 6 处（受伤的人只去这些地方，一处只容一个人）');
['STATIC', 'SPOTS', 'STORE', 'cal', 'nail', 'bag', 'crack', 'blood', 'efence', 'holes', 'trash', 'moreC', 'moreP', 'iso', 'sky', 'out'].forEach(k => { if (C[k] == null) err.push(`缺 ${k}`); });
if (C.out) ['z', 'tipZ', 'tipN', 'peds', 'start', 'zone'].forEach(k => { if (C.out[k] == null) err.push(`out 缺 ${k}`); });
if (asJson) console.log(JSON.stringify({ NAV: C.NAV, EDGES: C.EDGES, ACTS: C.ACTS, STORE: C.STORE, SPOTS: C.SPOTS, STATIC: Object.keys(C.STATIC), outPts: C.out ? Array.from({ length: 30 }, () => C.out.zone('z')).concat(Array.from({ length: 12 }, () => C.out.zone('n'))) : [], outZ: C.out ? C.out.z : 0 }));
else console.log(err.length ? err.join('\n') : `ok：${nodes.length} 个路口，${Object.keys(C.ACTS).length} 件事`);
process.exit(err.length && !asJson ? 1 : 0);
