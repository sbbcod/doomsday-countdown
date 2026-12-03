// 生成人物头像：node tools/portraits/gen.js [键名...]
// 不带参数就生成 specs.js 里的全部；输出到 assets/portraits/<键名>.svg，并写一张总览图 design/portraits-sheet.html
'use strict';
const fs = require('fs');
const path = require('path');
const { render } = require('./parts');
const specs = require('./specs');
const out = path.join(__dirname, '..', '..', 'assets', 'portraits');
fs.mkdirSync(out, { recursive: true });
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const keys = Object.keys(specs).filter(k => !only.length || only.includes(k));
for (const k of keys) fs.writeFileSync(path.join(out, k + '.svg'), render(specs[k]));
const all = fs.readdirSync(out).filter(f => f.endsWith('.svg')).map(f => f.replace(/\.svg$/, '')).sort();
fs.writeFileSync(path.join(__dirname, '..', '..', 'design', 'portraits-sheet.html'), `<!doctype html><meta charset="utf-8"><title>Portraits</title><style>body{background:#0b0d10;color:#ccc;font:13px sans-serif;margin:16px}div{display:inline-block;margin:6px;text-align:center}img{width:180px;height:180px;border-radius:8px;display:block}</style>${all.map(k => `<div><img src="../assets/portraits/${k}.svg"><span>${k}</span></div>`).join('')}`);
// 把头像清单写进 js/portraits.js，游戏才知道谁有图
const pj = path.join(__dirname, '..', '..', 'js', 'portraits.js');
const ext = k => (fs.existsSync(path.join(out, k + '.svg')) ? 'svg' : 'png');
// 默认不启用：游戏里用表情符号。想启用就运行 node tools/portraits/gen.js --use
if (process.argv.includes('--use')) fs.writeFileSync(pj, fs.readFileSync(pj, 'utf8').replace(/const LIST = \{[^}]*\};/, `const LIST = {${all.map(k => ` ${k}: '${ext(k)}'`).join(',')} };`));
console.log(`生成 ${keys.length} 张；文件夹里一共 ${all.length} 张`);
