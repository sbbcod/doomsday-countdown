// 中英双语：从源码里抽出中文片段 → 翻译表（i18n/en/*.tsv）→ 生成英文版 js-en/
// 用法：
//   node doomsday/tools/i18n.js extract [文件名]   列出还没翻译的片段（写到 i18n/todo-<文件>.tsv）
//   node doomsday/tools/i18n.js build              生成 js-en/、i18n-html.js（网页文字）、i18n-dict.js（存档字典）
//   node doomsday/tools/i18n.js stats              每个文件还差多少
// 规则：
//   · 只动字符串和模板字符串里的中文，注释和代码不动
//   · 一段「中文片段」= 从第一个中文字/全角标点到最后一个，中间可以夹数字、空格、emoji（不跨换行和 HTML 标签）
//   · 片段按原文去重：同一句话处处是同一个英文，所以代码里拿字符串做比较也不会乱
//   · 很短的片段（≤2 个汉字，比如「天」「份」）按上下文区分
//   · 翻译表一行一条：id<TAB>英文（\n 表示换行，空译文表示删掉这段）
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'js');
const OUT = path.join(ROOT, 'js-en');
const TR = path.join(ROOT, 'i18n', 'en');
const FILES = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort();

const HAN = /[\u4e00-\u9fff]/;
const PUNCT = '\u3000-\u303f\uff01-\uff5e\u2018\u2019\u201c\u201d\u2026\u2014\u00b7';
const RUN = new RegExp(`[\\u4e00-\\u9fff${PUNCT}](?:[^\\n<>\\u0000]*[\\u4e00-\\u9fff${PUNCT}])?`, 'g');
const hanCount = t => (t.match(/[\u4e00-\u9fff]/g) || []).length;

// ---------------- 词法：找出所有字符串 / 模板片段 ----------------
const KW = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await']);
function scan(src) {
  const segs = []; const n = src.length; let i = 0; let prev = '';
  const regexOK = () => {
    if (!prev) return true;
    if (/^[A-Za-z_$]/.test(prev)) return KW.has(prev);
    if (/^[0-9]/.test(prev)) return false;
    return !(prev === ')' || prev === ']' || prev === '}' || prev === 'str' || prev === 'regex');
  };
  function str(q) {
    const s0 = ++i;
    while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === q || c === '\n') break; i++; }
    segs.push({ start: s0, end: i, kind: 'str', quote: q }); i++; prev = 'str';
  }
  function tpl() {
    i++; let qs = i; const parts = [];
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { parts.push({ start: qs, end: i }); i++; break; }
      if (c === '$' && src[i + 1] === '{') { parts.push({ start: qs, end: i }); i += 2; code(true); qs = i; continue; }
      i++;
    }
    segs.push({ kind: 'tpl', parts }); prev = 'str';
  }
  function regex() {
    i++; let cls = false;
    while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (cls) { if (c === ']') cls = false; } else if (c === '[') cls = true; else if (c === '/' || c === '\n') break; i++; }
    i++; while (i < n && /[a-z]/i.test(src[i])) i++; prev = 'regex';
  }
  function code(untilBrace) {
    let depth = 0;
    while (i < n) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      if (c === '"' || c === "'") { str(c); continue; }
      if (c === '`') { tpl(); continue; }
      if (c === '/') { if (regexOK()) { regex(); continue; } i++; prev = '/'; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (/[A-Za-z_$0-9]/.test(c)) { let j = i; while (j < n && /[A-Za-z_$0-9]/.test(src[j])) j++; prev = src.slice(i, j); i = j; continue; }
      if (c === '{') { depth++; i++; prev = c; continue; }
      if (c === '}') { if (untilBrace && depth === 0) { i++; prev = '}'; return; } depth--; i++; prev = '}'; continue; }
      i++; prev = c;
    }
  }
  code(false);
  return segs;
}

// ---------------- 转义 ----------------
function decode(raw) {
  return raw.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r?\n|[\s\S])/g, (m, e) => {
    if (e[0] === 'u') return String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    if (e === '\n' || e === '\r\n') return '';
    return { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }[e] != null ? { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }[e] : e;
  });
}
const encStr = (t, q) => t.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q).replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
const encTpl = t => t.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\n/g, '\\n');

// ---------------- 片段 & key ----------------
// unit：一个字符串，或一个模板（各段之间用 \u0000 连起来，表示 ${...}）
function runsOf(unit) {
  const out = []; let m; RUN.lastIndex = 0;
  while ((m = RUN.exec(unit))) {
    if (!HAN.test(m[0]) && !/[「」（）【】《》“”]/.test(m[0]) && m[0].length < 2 && !/[，。！？：；、…—]/.test(m[0])) continue;
    // 「TA」（中文里的 TA）挨着中文的话，算进片段里一起翻译
    let a = m.index, b = m.index + m[0].length;
    if (/(^|[^A-Za-z])TA ?$/.test(unit.slice(Math.max(0, a - 4), a))) a = unit.lastIndexOf('TA', a);
    const tail = /^ ?TA(?![A-Za-z])/.exec(unit.slice(b, b + 4)); if (tail) { b += tail[0].length; RUN.lastIndex = b; }
    out.push({ a, b, text: unit.slice(a, b) });
  }
  return out;
}
function keyOf(unit, r) {
  if (hanCount(r.text) >= 3) return r.text;
  const L = unit.slice(Math.max(0, r.a - 4), r.a).replace(/\u0000/g, '§'), R = unit.slice(r.b, r.b + 4).replace(/\u0000/g, '§');
  return `${r.text}⟨${r.a === 0 ? '^' : ''}${L}|${R}${r.b === unit.length ? '$' : ''}⟩`;
}
const idOf = k => crypto.createHash('sha1').update(k).digest('hex').slice(0, 10);

function unitsOfFile(f) {
  const src = fs.readFileSync(path.join(SRC, f), 'utf8');
  const segs = scan(src);
  const units = [];
  segs.forEach(s => {
    if (s.kind === 'str') { const raw = src.slice(s.start, s.end); if (!/[\u4e00-\u9fff\u3000-\u303f\uff01-\uff5e]/.test(raw)) return; units.push({ kind: 'str', quote: s.quote, ranges: [[s.start, s.end]], texts: [decode(raw)] }); }
    else { const raws = s.parts.map(p => src.slice(p.start, p.end)); if (!raws.some(r => /[\u4e00-\u9fff\u3000-\u303f\uff01-\uff5e]/.test(r))) return; units.push({ kind: 'tpl', ranges: s.parts.map(p => [p.start, p.end]), texts: raws.map(decode) }); }
  });
  return { src, units };
}
function htmlUnits() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const set = new Set();
  html.replace(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g, (m, t) => { set.add(t.trim()); return m; });
  html.replace(/(?:title|value|placeholder|aria-label)="([^"]*[\u4e00-\u9fff][^"]*)"/g, (m, t) => { set.add(t); return m; });
  return [...set];
}
function loadTr() {
  const T = {};
  if (!fs.existsSync(TR)) return T;
  fs.readdirSync(TR).filter(f => f.endsWith('.tsv')).sort().forEach(f => {
    fs.readFileSync(path.join(TR, f), 'utf8').split('\n').forEach(line => {
      if (!line.trim() || line.startsWith('#')) return;
      const i = line.indexOf('\t'); if (i < 0) return;
      const v = line.slice(i + 1).replace(/\r$/, '');
      T[line.slice(0, i).trim()] = v === '∅' ? '' : v.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    });
  });
  return T;
}
function lineOf(src, pos) { let n = 1; for (let i = 0; i < pos; i++) if (src.charCodeAt(i) === 10) n++; return n; }

// ---------------- extract ----------------
function extract(only) {
  const T = loadTr(); const seen = new Set(Object.keys(T));
  const files = only ? FILES.filter(f => f === only || f === only + '.js') : FILES;
  let total = 0;
  if (!only || only === 'html') {
    const rows = [];
    htmlUnits().forEach(t => runsOf(t).forEach(r => { const id = idOf(keyOf(t, r)); if (seen.has(id)) return; seen.add(id); rows.push(`${id}\t${r.text}\t${t}\tindex.html`); }));
    if (rows.length) fs.writeFileSync(path.join(ROOT, 'i18n', 'todo-html.tsv'), rows.join('\n') + '\n');
    console.log(`index.html: ${rows.length} 条待翻译`); total += rows.length;
    if (only === 'html') return;
  }
  files.forEach(f => {
    const { src, units } = unitsOfFile(f); const rows = [];
    units.forEach(u => {
      const unit = u.texts.join('\u0000');
      runsOf(unit).forEach(r => {
        const k = keyOf(unit, r); const id = idOf(k);
        if (seen.has(id)) return; seen.add(id);
        const w = hanCount(r.text) >= 6 ? 0 : 24;
        const ctx = w ? (unit.slice(Math.max(0, r.a - w), r.a) + '⟦' + r.text + '⟧' + unit.slice(r.b, r.b + w)).replace(/\u0000/g, '§').replace(/\n/g, '\\n') : '';
        rows.push(`${id}\t${r.text.replace(/\n/g, '\\n')}\t${ctx}\t${f}:${lineOf(src, u.ranges[0][0])}`);
      });
    });
    total += rows.length;
    if (rows.length) fs.writeFileSync(path.join(ROOT, 'i18n', `todo-${f.replace('.js', '')}.tsv`), rows.join('\n') + '\n');
    console.log(`${f}: ${rows.length} 条待翻译`);
  });
  console.log('合计', total);
}

// ---------------- build ----------------
const ASCII_L = /[A-Za-z0-9)%\]§'"]$/, ASCII_R = /^[A-Za-z0-9(§¥+\-'"]/;
function applyRuns(unit, T, miss, f) {
  const runs = runsOf(unit); if (!runs.length) return unit;
  let out = ''; let last = 0;
  runs.forEach(r => {
    const k = keyOf(unit, r); const id = idOf(k);
    let e = T[id];
    if (e == null) { miss.push(`${f}\t${id}\t${r.text}`); e = process.env.FAKE ? 'Tx' + id.slice(0, 3) : r.text; }
    let left = r.a === 0 ? '' : unit[r.a - 1] === '\u0000' ? '§' : unit[r.a - 1];
    let right = r.b >= unit.length ? '' : unit[r.b] === '\u0000' ? '§' : unit[r.b];
    // 中文原文以「开头引号」结尾 / 以「结尾引号」开头时，英文引号要贴着中间插进来的名字，不加空格
    const openEnd = /[「『“《（(]$/.test(r.text), closeStart = /^[」』”》）)]/.test(r.text);
    if (e && !closeStart && !/^'s\b/.test(e) && /^[A-Za-z0-9"'(]/.test(e) && ASCII_L.test(left)) e = ' ' + e;
    if (e && !openEnd && /[A-Za-z0-9.,!?:;)"']$/.test(e) && ASCII_R.test(right)) e = e + ' ';
    let gap = unit.slice(last, r.a);
    if (/^[:;,.!?)]/.test(e) && / $/.test(gap)) gap = gap.replace(/ +$/, '');   // 「3 天：」→「3:」，不要「3 :」
    out += gap + e; last = r.b;
  });
  return out + unit.slice(last);
}
// 残留的全角标点换成英文标点
const FULL = { '，': ', ', '。': '. ', '！': '! ', '？': '? ', '：': ': ', '；': '; ', '、': ', ', '（': ' (', '）': ') ', '「': '"', '」': '"', '『': '"', '』': '"', '【': '[', '】': ']', '《': '"', '》': '"', '～': '~', '　': ' ' };
const fixPunct = t => t.replace(/[，。！？：；、（）「」『』【】《》～　]/g, c => FULL[c]).replace(/ {2,}/g, ' ');
// 英文语法小修：数量后面的单复数（1 slot / 2 slots）、「一盒方便面」这种量词
const PLURAL = { portions: 'portion', days: 'day', slots: 'slot', people: 'person', cores: 'core', points: 'point', times: 'time', facilities: 'facility',
  companions: 'companion', boxes: 'box', things: 'thing', rounds: 'round', barrels: 'barrel', weapons: 'weapon', strings: 'string', strangers: 'stranger',
  jars: 'jar', hours: 'hour', friends: 'friend', bolts: 'bolt', barricades: 'barricade', apps: 'app', nights: 'night', members: 'member', survivors: 'survivor',
  zombies: 'zombie', kills: 'kill', bottles: 'bottle', bags: 'bag', sheets: 'sheet', packs: 'pack', sets: 'set', teammates: 'teammate', prisoners: 'prisoner' };
const PL_RE = new RegExp(`\\$\\{((?:[^{}\`]|\\{[^{}\`]*\\})*)\\} (${Object.keys(PLURAL).join('|')})\\b`, 'g');
function englishGrammar(out) {
  out = out.replace(PL_RE, (m, ex, w) => (/rand|random|pick|\+\+|--|\?|=>/.test(ex) ? m : `\${${ex}} \${(${ex}) == 1 ? '${PLURAL[w]}' : '${w}'}`));
  // 「3 箱方便面」→ 3× Instant noodles；「一盒巧克力」→ a box of Chocolate
  out = out.replace(/\$\{([^{}`]*)\} \$\{([\w.$\[\]]+)\.unit\} \$\{\2\.name\}/g, (m, n, X) => (/^\d|[a-z]/i.test(n) ? `\${${n}}× \${${X}.name}` : m));
  out = out.replace(/\ba \$\{([\w.$\[\]]+)\.unit\} \$\{\1\.name\}/g, (m, X) => `\${${X}.unit === 'unit' ? (/^[AEIOU]/.test(${X}.name) ? 'an' : 'a') : 'a ' + ${X}.unit + ' of'} \${${X}.name}`);
  return out;
}
const JOIN_SEP = { '、': ', ', '，': ', ', '；': '; ', '和': ' and ', '与': ' and ', '或': ' or ' };
function build() {
  const T = loadTr(); const miss = [];
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
  FILES.forEach(f => {
    const { src, units } = unitsOfFile(f);
    const reps = [];
    units.forEach(u => {
      // 单独一个字的分隔符字符串（多半用在 join 里）：英文要带空格
      if (u.kind === 'str' && JOIN_SEP[u.texts[0]] != null) { reps.push({ a: u.ranges[0][0], b: u.ranges[0][1], text: encStr(JOIN_SEP[u.texts[0]], u.quote), same: false }); return; }
      const sep = '\u0000';
      const unit = u.texts.join(sep);
      const done = applyRuns(unit, T, miss, f);
      const parts = done.split(sep).map(fixPunct);
      // 「（整天）」这种接在名字后面的括号：英文前面要空一格
      if (/^（/.test(u.texts[0]) && /^\(/.test(parts[0])) parts[0] = ' ' + parts[0];
      parts.forEach((t, i) => reps.push({ a: u.ranges[i][0], b: u.ranges[i][1], text: u.kind === 'str' ? encStr(t, u.quote) : encTpl(t), same: t === u.texts[i] }));
    });
    let out = src;
    reps.filter(r => !r.same).sort((x, y) => y.a - x.a).forEach(r => { out = out.slice(0, r.a) + r.text + out.slice(r.b); });
    out = out.replace(/\.unit\}\$\{/g, '.unit} ${');   // 英文里量词和名字之间要空格
    out = englishGrammar(out);
    fs.writeFileSync(path.join(OUT, f), out);
  });
  // 存档字典：只收整条就是一句中文的字符串（人名、天气、车名、物品名……），切换语言时用来翻存档里的旧文字
  const dict = {};
  FILES.forEach(f => { const { units } = unitsOfFile(f); units.forEach(u => {
    if (u.kind !== 'str') return; const t = u.texts[0]; const rs = runsOf(t);
    if (rs.length !== 1 || rs[0].a !== 0 || rs[0].b !== t.length || !HAN.test(t)) return;
    const e = T[idOf(keyOf(t, rs[0]))]; if (e && dict[t] == null) dict[t] = fixPunct(e);
  }); });
  // 网页里写死的文字
  const htmlMap = {};
  htmlUnits().forEach(t => { htmlMap[t] = fixPunct(applyRuns(t, T, miss, 'index.html')).trim(); if (hanCount(t) <= 6 && dict[t] == null) dict[t] = htmlMap[t]; });
  const head = '/* 自动生成：node tools/i18n.js build */\n';
  fs.writeFileSync(path.join(OUT, 'i18n-html.js'), `${head}window.I18N_HTML = ${JSON.stringify(htmlMap)};\n`);
  fs.writeFileSync(path.join(OUT, 'i18n-dict.js'), `${head}window.I18N_DICT = ${JSON.stringify(dict)};\n`);
  fs.writeFileSync(path.join(ROOT, 'i18n', 'missing.tsv'), miss.join('\n') + '\n');
  const left = FILES.map(f => { const t = fs.readFileSync(path.join(OUT, f), 'utf8'); const { units } = (() => { const segs = scan(t); return { units: segs }; })(); let c = 0; units.forEach(s => { const rs = s.kind === 'str' ? [[s.start, s.end]] : s.parts.map(p => [p.start, p.end]); rs.forEach(([a, b]) => { c += hanCount(t.slice(a, b)); }); }); return [f, c]; }).filter(x => x[1]);
  // 代码里（正则、对象键名）的中文不会被翻译，英文版里多半是 bug（确认没问题的行加注释 i18n-ok）
  const inCode = [];
  FILES.forEach(f => {
    const t = fs.readFileSync(path.join(OUT, f), 'utf8'); const a = t.split(''); const orig = t.split('\n');
    scan(t).forEach(sg => { (sg.kind === 'str' ? [[sg.start, sg.end]] : sg.parts.map(p => [p.start, p.end])).forEach(([x, y]) => { for (let i = x; i < y; i++) if (a[i] !== '\n') a[i] = ' '; }); });
    a.join('').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/\/\/.*$/gm, '').split('\n').forEach((l, i) => { if (HAN.test(l) && !/i18n-ok/.test(orig[i] || '')) inCode.push(`${f}:${i + 1}`); });
  });
  if (inCode.length) console.log('⚠️ 代码里有中文（正则 / 键名），英文版不会翻译：' + inCode.join(' '));
  console.log(`生成 js-en/：${FILES.length} 个文件；缺翻译 ${miss.length} 处${left.length ? '；字符串里还剩中文：' + left.map(x => x.join(' ')).join('，') : ''}`);
}
function stats() {
  const T = loadTr(); let all = 0, done = 0;
  FILES.forEach(f => {
    const { units } = unitsOfFile(f); const ids = new Set();
    units.forEach(u => { const unit = u.texts.join('\u0000'); runsOf(unit).forEach(r => ids.add(idOf(keyOf(unit, r)))); });
    const d = [...ids].filter(id => T[id] != null).length; all += ids.size; done += d;
    console.log(`${f.padEnd(14)} ${d}/${ids.size}`);
  });
  console.log(`合计 ${done}/${all}`);
}

if (require.main === module) {
  const cmd = process.argv[2];
  if (!fs.existsSync(path.join(ROOT, 'i18n'))) fs.mkdirSync(path.join(ROOT, 'i18n'));
  if (!fs.existsSync(TR)) fs.mkdirSync(TR, { recursive: true });
  if (cmd === 'extract') extract(process.argv[3]);
  else if (cmd === 'build') build();
  else stats();
}
module.exports = { scan, runsOf, keyOf, idOf, decode };
