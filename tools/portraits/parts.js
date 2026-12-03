// 画像部件：用同一套脸、眼睛、发型、衣服拼出每个人的半身像（512×512 SVG）。
// 画风：半写实扁平插画，暗底，左边冷蓝光、右边暗红轮廓光。改画风就改这里，所有人一起变。
'use strict';

const CX = 257;

// ---------- 颜色工具 ----------
const hex = c => c.replace('#', '');
const toRgb = c => { const h = hex(c); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = toRgb(a), B = toRgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const dark = (c, t) => mix(c, '#000000', t);
const light = (c, t) => mix(c, '#ffffff', t);
const COOL = '#7fa8c8', WARM = '#8a2f24';

const SKIN = {
  pale: '#e3c2ad', light: '#d8b096', medium: '#c79f86', tan: '#b4876a', brown: '#9a6d52', dark: '#7b5440',
  sickly: '#b8b3a6', grey: '#8d958f',
};
const HAIR = {
  black: '#121316', darkbrown: '#2a1d16', brown: '#4a3222', chestnut: '#6b4027', blonde: '#b08a4e', dyed: '#c7a46a',
  grey: '#8c8c88', white: '#d9d8d2', salt: '#5d5d5b', red: '#6e2a22', silver: '#c8ccd2', milktea: '#a77d5c', bleached: '#cdb27a',
};

let UID = 0;
const uid = p => `${p}${++UID}`;

// ---------- 背景 ----------
function background(o) {
  const g = uid('bg');
  const tint = o.bgTint || '#1c2530';
  return {
    defs: `<radialGradient id="${g}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${tint}"/><stop offset="0.6" stop-color="${dark(tint, 0.45)}"/><stop offset="1" stop-color="#06080b"/></radialGradient>`,
    svg: `<rect width="512" height="512" fill="url(#${g})"/>
  <ellipse cx="90" cy="170" rx="150" ry="210" fill="#3d6f93" opacity="${o.coolGlow == null ? 0.16 : o.coolGlow}" filter="url(#soft)"/>
  <ellipse cx="450" cy="300" rx="120" ry="200" fill="${o.warmGlowColor || '#a8392c'}" opacity="${o.warmGlow == null ? 0.14 : o.warmGlow}" filter="url(#soft)"/>${o.bgExtra || ''}`,
  };
}

// ---------- 身体和衣服 ----------
// sh：肩宽系数（1 = 成年人；孩子 0.72）
function torsoPath(sh, top) {
  const L = CX - 201 * sh, R = CX + 201 * sh, y = top || 372;
  return `M${L} 512 C${L + 4} ${y + 58} ${CX - 161 * sh} ${y + 20} ${CX - 89 * sh} ${y} L${CX - 43} ${y - 16} L${CX + 43} ${y - 16} L${CX + 89 * sh} ${y} C${CX + 161 * sh} ${y + 20} ${R - 4} ${y + 58} ${R} 512 Z`;
}
function body(o) {
  const sh = o.shoulders || 1; const c = o.cloth || '#1c2128'; const y = o.child ? 378 : o.fem ? 358 : 372;
  const g = uid('cl');
  const defs = `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(c, COOL, 0.35)}"/><stop offset="0.3" stop-color="${c}"/><stop offset="0.8" stop-color="${dark(c, 0.2)}"/><stop offset="1" stop-color="${mix(dark(c, 0.2), WARM, 0.45)}"/></linearGradient>`;
  let svg = `<path d="${torsoPath(sh, y)}" fill="url(#${g})"/>`;
  const L = CX - 201 * sh, R = CX + 201 * sh;
  svg += `<path d="M${L + 2} 500 C${L + 8} ${y + 58} ${CX - 161 * sh} ${y + 22} ${CX - 89 * sh} ${y + 2}" fill="none" stroke="#6fa3c8" stroke-width="3" opacity="0.7" stroke-linecap="round"/>`;
  svg += `<path d="M${R - 2} 500 C${R - 8} ${y + 58} ${CX + 161 * sh} ${y + 22} ${CX + 89 * sh} ${y + 2}" fill="none" stroke="#c9503f" stroke-width="3" opacity="0.65" stroke-linecap="round"/>`;
  return { defs, svg, y };
}
// 领口、外套等叠在身体上的细节
function outfit(o, y) {
  const t = o.outfit || 'tshirt'; const c = o.cloth || '#1c2128'; const c2 = o.cloth2 || '#c9d1d8'; const sh = o.shoulders || 1;
  const lapel = (col, inner) => `<path d="M${CX - 89 * sh} ${y} L${CX - 43} ${y - 16} L${CX - 7} ${y + 48} L${CX - 31} 512 L${CX - 107 * sh} 512 Z" fill="${col}"/><path d="M${CX + 89 * sh} ${y} L${CX + 43} ${y - 16} L${CX + 7} ${y + 48} L${CX + 31} 512 L${CX + 107 * sh} 512 Z" fill="${dark(col, 0.15)}"/>${inner || ''}`;
  const vneck = (col) => `<path d="M${CX - 43} ${y - 16} L${CX} ${y + 34} L${CX + 43} ${y - 16} L${CX + 35} ${y - 22} L${CX} ${y + 10} L${CX - 35} ${y - 22} Z" fill="${col}"/>`;
  const shirtCollar = (col, tie) => `<path d="M${CX - 43} ${y - 16} L${CX} ${y + 32} L${CX + 43} ${y - 16} L${CX + 35} ${y - 22} L${CX} ${y} L${CX - 35} ${y - 22} Z" fill="${col}"/><path d="M${CX - 43} ${y - 16} L${CX} ${y + 32} L${CX - 17} ${y - 16} Z" fill="${dark(col, 0.25)}"/>` + (tie ? `<path d="M${CX - 8} ${y + 8} L${CX + 8} ${y + 8} L${CX + 13} ${y + 58} L${CX} ${y + 74} L${CX - 13} ${y + 58} Z" fill="${tie}"/><path d="M${CX - 7} ${y} L${CX + 7} ${y} L${CX + 9} ${y + 12} L${CX - 9} ${y + 12} Z" fill="${dark(tie, 0.2)}"/>` : '');
  switch (t) {
    case 'tshirt': return `<path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 8} ${CX + 30} ${y + 8} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.35)}" stroke-width="6"/>`;
    case 'tank': return `<path d="M${CX - 89 * sh} ${y} C${CX - 70} ${y + 20} ${CX - 60} ${y + 40} ${CX - 52} ${y + 60} L${CX - 140 * sh} 512 L${CX - 201 * sh} 512 C${CX - 197 * sh} ${y + 58} ${CX - 161 * sh} ${y + 20} ${CX - 89 * sh} ${y} Z" fill="${o.skinColor}" opacity="0.92"/><path d="M${CX + 89 * sh} ${y} C${CX + 70} ${y + 20} ${CX + 60} ${y + 40} ${CX + 52} ${y + 60} L${CX + 140 * sh} 512 L${CX + 201 * sh} 512 C${CX + 197 * sh} ${y + 58} ${CX + 161 * sh} ${y + 20} ${CX + 89 * sh} ${y} Z" fill="${dark(o.skinColor, 0.35)}" opacity="0.92"/><path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 20} ${CX + 30} ${y + 20} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.35)}" stroke-width="5"/>`;
    case 'shirt': return shirtCollar(c2, o.tie);
    case 'suit': return shirtCollar(c2, o.tie) + lapel(dark(c, 0.15));
    case 'jacket': return vneck(c2) + lapel(dark(c, 0.1)) + `<path d="M${CX} ${y + 34} L${CX} 512" stroke="${light(c, 0.15)}" stroke-width="2"/>`;
    case 'coat': return `<path d="M${CX - 52} ${y - 26} L${CX - 89 * sh} ${y - 4} L${CX - 60} ${y + 60} Z" fill="${dark(c, 0.1)}"/><path d="M${CX + 52} ${y - 26} L${CX + 89 * sh} ${y - 4} L${CX + 60} ${y + 60} Z" fill="${dark(c, 0.3)}"/>` + vneck(c2) + lapel(dark(c, 0.12));
    case 'turtleneck': return `<path d="M${CX - 46} ${y - 40} L${CX + 46} ${y - 40} L${CX + 50} ${y - 6} C${CX + 20} ${y + 6} ${CX - 20} ${y + 6} ${CX - 50} ${y - 6} Z" fill="${c2}"/><path d="M${CX - 46} ${y - 30} L${CX + 46} ${y - 30} M${CX - 48} ${y - 20} L${CX + 48} ${y - 20}" stroke="${dark(c2, 0.25)}" stroke-width="2"/>` + (o.over ? lapel(dark(c, 0.1)) : '');
    case 'hoodie': return `<path d="M${CX - 92 * sh} ${y + 4} C${CX - 80} ${y - 40} ${CX + 80} ${y - 40} ${CX + 92 * sh} ${y + 4} C${CX + 60} ${y - 6} ${CX - 60} ${y - 6} ${CX - 92 * sh} ${y + 4} Z" fill="${dark(c, 0.25)}"/><path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 10} ${CX + 30} ${y + 10} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.4)}" stroke-width="5"/><path d="M${CX - 16} ${y + 4} L${CX - 20} ${y + 64} M${CX + 16} ${y + 4} L${CX + 20} ${y + 64}" stroke="${light(c, 0.5)}" stroke-width="3" stroke-linecap="round"/>`;
    case 'labcoat': return shirtCollar(o.cloth3 || '#8fb3d1', o.tie) + lapel('#dfe4e8') + `<path d="M${CX - 107 * sh} 512 L${CX - 89 * sh} ${y}" stroke="#aeb8c2" stroke-width="2"/>`;
    case 'scrubs': return vneck(dark(c, 0.3)) + `<path d="M${CX - 43} ${y - 16} L${CX} ${y + 34} L${CX + 43} ${y - 16}" fill="none" stroke="${light(c, 0.25)}" stroke-width="3"/>`;
    case 'uniform': return shirtCollar('#c9d1d8', o.tie || '#0d0f12') + lapel(dark(c, 0.2)) + `<path d="M${CX - 145 * sh} ${y + 20} L${CX - 75 * sh} ${y} L${CX - 67 * sh} ${y + 18} L${CX - 135 * sh} ${y + 40} Z" fill="${dark(c, 0.1)}" stroke="${light(c, 0.25)}" stroke-width="1.5"/><path d="M${CX + 145 * sh} ${y + 20} L${CX + 75 * sh} ${y} L${CX + 67 * sh} ${y + 18} L${CX + 135 * sh} ${y + 40} Z" fill="${dark(c, 0.25)}" stroke="${mix(c, WARM, 0.4)}" stroke-width="1.5"/>`;
    case 'military': return `<path d="M${CX - 46} ${y - 22} L${CX} ${y + 20} L${CX + 46} ${y - 22} L${CX + 52} ${y - 4} L${CX} ${y + 40} L${CX - 52} ${y - 4} Z" fill="${dark(c, 0.2)}"/>` + [0, 1, 2].map(i => `<circle cx="${CX}" cy="${y + 56 + i * 34}" r="4" fill="${light(c, 0.35)}"/>`).join('') + `<path d="M${CX - 145 * sh} ${y + 20} L${CX - 75 * sh} ${y} L${CX - 67 * sh} ${y + 18} L${CX - 135 * sh} ${y + 40} Z" fill="${dark(c, 0.1)}"/><path d="M${CX + 145 * sh} ${y + 20} L${CX + 75 * sh} ${y} L${CX + 67 * sh} ${y + 18} L${CX + 135 * sh} ${y + 40} Z" fill="${dark(c, 0.3)}"/><path d="M${CX - 110} ${y + 70} h40 v26 h-40 z M${CX + 70} ${y + 70} h40 v26 h-40 z" fill="none" stroke="${dark(c, 0.35)}" stroke-width="2"/>`;
    case 'mandarin': return `<path d="M${CX - 46} ${y - 28} L${CX + 46} ${y - 28} L${CX + 46} ${y - 8} C${CX + 20} ${y} ${CX - 20} ${y} ${CX - 46} ${y - 8} Z" fill="${dark(c, 0.2)}"/><path d="M${CX} ${y} L${CX} 512" stroke="${dark(c, 0.35)}" stroke-width="2"/>` + [0, 1, 2, 3].map(i => `<path d="M${CX - 10} ${y + 20 + i * 30} h20" stroke="${light(c, 0.3)}" stroke-width="3" stroke-linecap="round"/>`).join('');
    case 'robe': return `<path d="M${CX - 50} ${y - 24} L${CX} ${y + 70} L${CX + 50} ${y - 24}" fill="none" stroke="${dark(c, 0.15)}" stroke-width="10"/><path d="M${CX} ${y + 70} L${CX} 512" stroke="${dark(c, 0.15)}" stroke-width="3"/>`;
    case 'nun': return `<path d="M${CX - 60} ${y - 10} C${CX - 40} ${y + 30} ${CX + 40} ${y + 30} ${CX + 60} ${y - 10} L${CX + 40} ${y - 24} C${CX + 20} ${y - 6} ${CX - 20} ${y - 6} ${CX - 40} ${y - 24} Z" fill="#e8e6e0"/>`;
    case 'apron': return `<path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 8} ${CX + 30} ${y + 8} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.35)}" stroke-width="6"/><path d="M${CX - 70} ${y + 30} L${CX + 70} ${y + 30} L${CX + 90} 512 L${CX - 90} 512 Z" fill="${c2}"/><path d="M${CX - 70} ${y + 30} L${CX - 55} ${y - 14} M${CX + 70} ${y + 30} L${CX + 55} ${y - 14}" stroke="${c2}" stroke-width="7"/>` + (o.apronPattern ? [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${CX - 50 + (i % 3) * 50}" cy="${y + 70 + Math.floor(i / 3) * 50}" r="7" fill="${o.apronPattern}" opacity="0.6"/>`).join('') : '');
    case 'chef': return `<path d="M${CX - 46} ${y - 24} L${CX + 46} ${y - 24} L${CX + 46} ${y - 6} C${CX + 20} ${y + 2} ${CX - 20} ${y + 2} ${CX - 46} ${y - 6} Z" fill="${dark(c, 0.1)}"/><path d="M${CX - 30} ${y + 10} L${CX + 40} ${y + 10} L${CX + 40} 512 L${CX - 30} 512 Z" fill="${dark(c, 0.06)}"/>` + [0, 1, 2].map(i => `<circle cx="${CX + 24}" cy="${y + 40 + i * 36}" r="5" fill="${dark(c, 0.3)}"/><circle cx="${CX - 14}" cy="${y + 40 + i * 36}" r="5" fill="${dark(c, 0.3)}"/>`).join('');
    case 'sweater': return `<path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 10} ${CX + 30} ${y + 10} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.3)}" stroke-width="9"/>` + [0, 1, 2, 3].map(i => `<path d="M${CX - 150} ${y + 50 + i * 30} q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="${dark(c, 0.18)}" stroke-width="2" opacity="0.6"/>`).join('');
    case 'cardigan': return vneck(c2) + lapel(c) + [0, 1, 2].map(i => `<circle cx="${CX - 18}" cy="${y + 50 + i * 34}" r="4" fill="${light(c, 0.3)}"/>`).join('');
    case 'fire': return vneck(dark(c, 0.3)) + lapel(dark(c, 0.1)) + `<rect x="${CX - 190 * sh}" y="${y + 70}" width="${380 * sh}" height="14" fill="#d8d23a" opacity="0.85"/><rect x="${CX - 190 * sh}" y="${y + 84}" width="${380 * sh}" height="6" fill="#c9cdd2" opacity="0.8"/>`;
    case 'hivis': return `<path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 8} ${CX + 30} ${y + 8} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.35)}" stroke-width="6"/><path d="M${CX - 120} ${y + 6} L${CX - 40} ${y - 10} L${CX - 20} 512 L${CX - 150} 512 Z M${CX + 120} ${y + 6} L${CX + 40} ${y - 10} L${CX + 20} 512 L${CX + 150} 512 Z" fill="#e07a20"/><path d="M${CX - 140} ${y + 80} L${CX - 26} ${y + 80} M${CX + 140} ${y + 80} L${CX + 26} ${y + 80}" stroke="#d8dde2" stroke-width="10"/>`;
    case 'vest': return shirtCollar(c2) + `<path d="M${CX - 89 * sh} ${y} L${CX - 43} ${y - 16} L${CX - 10} ${y + 60} L${CX - 20} 512 L${CX - 120 * sh} 512 Z" fill="${o.vest || dark(c, 0.2)}"/><path d="M${CX + 89 * sh} ${y} L${CX + 43} ${y - 16} L${CX + 10} ${y + 60} L${CX + 20} 512 L${CX + 120 * sh} 512 Z" fill="${dark(o.vest || dark(c, 0.2), 0.2)}"/>`;
    case 'gown': return `<path d="M${CX - 43} ${y - 16} C${CX - 30} ${y + 16} ${CX + 30} ${y + 16} ${CX + 43} ${y - 16}" fill="none" stroke="${dark(c, 0.3)}" stroke-width="4"/><path d="M${CX - 120} ${y + 40} l30 60 M${CX + 100} ${y + 30} l-20 80 M${CX - 30} ${y + 90} l10 70" stroke="${dark(c, 0.45)}" stroke-width="3"/>`;
    case 'qipao': return `<path d="M${CX - 46} ${y - 30} L${CX + 46} ${y - 30} L${CX + 46} ${y - 10} C${CX + 20} ${y} ${CX - 20} ${y} ${CX - 46} ${y - 10} Z" fill="${dark(c, 0.15)}"/><path d="M${CX - 20} ${y} C${CX + 10} ${y + 20} ${CX + 40} ${y + 30} ${CX + 60} ${y + 70}" fill="none" stroke="${light(c, 0.35)}" stroke-width="2.5"/><path d="M${CX - 201 * sh} 512 C${CX - 190 * sh} ${y + 30} ${CX - 120 * sh} ${y + 6} ${CX - 60} ${y + 20} C${CX - 90} ${y + 70} ${CX - 120} ${y + 100} ${CX - 130} 512 Z" fill="${o.fur || '#a89a88'}" opacity="0.95"/><path d="M${CX + 201 * sh} 512 C${CX + 190 * sh} ${y + 30} ${CX + 120 * sh} ${y + 6} ${CX + 60} ${y + 20} C${CX + 90} ${y + 70} ${CX + 120} ${y + 100} ${CX + 130} 512 Z" fill="${dark(o.fur || '#a89a88', 0.3)}" opacity="0.95"/>`;
    case 'cloak': return `<path d="M${CX - 201 * sh} 512 C${CX - 200 * sh} ${y - 20} ${CX - 120} ${y - 60} ${CX - 60} ${y - 50} L${CX} ${y + 30} L${CX + 60} ${y - 50} C${CX + 120} ${y - 60} ${CX + 200 * sh} ${y - 20} ${CX + 201 * sh} 512 Z" fill="${dark(c, 0.1)}"/>`;
    default: return '';
  }
}
function neck(o) {
  const g = uid('nk'); const s = o.skinColor;
  const w = o.child ? 26 : o.neckW || 35;
  return {
    defs: `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(s, COOL, 0.35)}"/><stop offset="0.35" stop-color="${dark(s, 0.12)}"/><stop offset="1" stop-color="${mix(dark(s, 0.45), WARM, 0.3)}"/></linearGradient>`,
    svg: `<path d="M${CX - w} ${o.child ? 286 : 290} L${CX - w} ${o.child ? 370 : o.fem ? 352 : 366} C${CX - 20} ${o.child ? 386 : o.fem ? 368 : 384} ${CX + 20} ${o.child ? 386 : o.fem ? 368 : 384} ${CX + w} ${o.child ? 370 : o.fem ? 352 : 366} L${CX + w} ${o.child ? 286 : 290} Z" fill="url(#${g})"/><path d="M${CX - w} 318 C${CX - 14} 336 ${CX + 14} 336 ${CX + w} 318 L${CX + w} 300 L${CX - w} 300 Z" fill="${dark(s, 0.55)}" opacity="0.35" filter="url(#soft2)"/>`,
  };
}

// ---------- 头和脸 ----------
// face: { w 半宽, jaw: square|round|pointed|long|child, chinY }
function facePath(o) {
  const w = o.faceW || 74; const top = o.child ? 128 : 112; const chin = o.chinY || (o.child ? 300 : 318);
  const jaw = o.jaw || 'round';
  const jw = Math.round(w * ({ square: 0.8, round: 0.72, pointed: 0.6, long: 0.7, child: 0.74, heavy: 0.86, fem: 0.66, femround: 0.72 }[jaw] || 0.72));
  const jy = { square: 282, round: 276, pointed: 270, long: 290, child: 262, heavy: 284, fem: 266, femround: 268 }[jaw] || 276;
  const cw = { square: 24, round: 16, pointed: 9, long: 15, child: 20, heavy: 30, fem: 13, femround: 17 }[jaw] || 16;
  return `M${CX - w} 198 C${CX - w - 2} 152 ${CX - w * 0.62} ${top} ${CX} ${top} C${CX + w * 0.62} ${top} ${CX + w + 2} 152 ${CX + w} 198 C${CX + w} 232 ${CX + jw + 8} ${jy - 26} ${CX + jw} ${jy} C${CX + jw - 8} ${jy + 22} ${CX + cw + 14} ${chin - 2} ${CX} ${chin} C${CX - cw - 14} ${chin - 2} ${CX - jw + 8} ${jy + 22} ${CX - jw} ${jy} C${CX - jw - 8} ${jy - 26} ${CX - w} 232 ${CX - w} 198 Z`;
}
function head(o) {
  const s = o.skinColor; const g = uid('sk'); const cp = uid('fc');
  const w = o.faceW || 74; const fp = facePath(o);
  const defs = `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(s, COOL, 0.42)}"/><stop offset="0.22" stop-color="${s}"/><stop offset="0.62" stop-color="${dark(s, 0.08)}"/><stop offset="1" stop-color="${mix(dark(s, 0.4), WARM, 0.35)}"/></linearGradient><clipPath id="${cp}"><path d="${fp}"/></clipPath>`;
  let svg = '';
  // 耳朵
  if (!o.noEars) svg += `<path d="M${CX - w + 2} 206 C${CX - w - 10} 202 ${CX - w - 12} 224 ${CX - w - 6} 238 C${CX - w - 2} 248 ${CX - w + 6} 252 ${CX - w + 10} 248 Z" fill="${mix(s, COOL, 0.3)}"/><path d="M${CX + w - 2} 206 C${CX + w + 10} 202 ${CX + w + 12} 224 ${CX + w + 6} 238 C${CX + w + 2} 248 ${CX + w - 6} 252 ${CX + w - 10} 248 Z" fill="${mix(dark(s, 0.35), WARM, 0.3)}"/>`;
  svg += `<path d="${fp}" fill="url(#${g})"/>`;
  // 光影
  const ch = o.child ? 300 : 318;
  svg += `<g clip-path="url(#${cp})">
    <path d="M${CX + 19} 108 C${CX + 63} 120 ${CX + 83} 170 ${CX + 77} 220 C${CX + 73} 262 ${CX + 55} 300 ${CX + 27} ${ch} C${CX + 43} 280 ${CX + 47} 240 ${CX + 43} 200 C${CX + 40} 164 ${CX + 33} 132 ${CX + 19} 108 Z" fill="${mix(dark(s, 0.55), WARM, 0.2)}" opacity="0.42" filter="url(#soft2)"/>
    <ellipse cx="${CX - 33}" cy="226" rx="20" ry="9" fill="${light(s, 0.35)}" opacity="${o.cheekbones ? 0.5 : 0.25}" filter="url(#soft2)"/>
    <ellipse cx="${CX - 33}" cy="198" rx="24" ry="12" fill="${dark(s, 0.45)}" opacity="${o.deepEyes ? 0.55 : 0.35}" filter="url(#soft2)"/>
    <ellipse cx="${CX + 33}" cy="198" rx="24" ry="12" fill="${dark(s, 0.6)}" opacity="${o.deepEyes ? 0.6 : 0.42}" filter="url(#soft2)"/>
    <path d="M${CX + 5} ${o.fem ? 222 : 190} C${CX + 11} 214 ${CX + 15} 234 ${CX + 13} 250 C${CX + 9} 254 ${CX + 5} 254 ${CX + 3} 252 Z" fill="${dark(s, 0.5)}" opacity="${o.fem ? 0.2 : 0.45}" filter="url(#soft2)"/>
    <path d="M${CX - w} 150 C${CX - w - 4} 200 ${CX - w + 6} 250 ${CX - w + 30} 290" fill="none" stroke="#9fd0f0" stroke-width="7" opacity="0.5" filter="url(#soft2)"/>
    <path d="M${CX + w - 2} 160 C${CX + w + 2} 204 ${CX + w - 8} 252 ${CX + w - 32} 290" fill="none" stroke="#e0503c" stroke-width="5" opacity="0.45" filter="url(#soft2)"/>
    ${o.cheekbones ? `<path d="M${CX - 57} 244 C${CX - 49} 262 ${CX - 37} 278 ${CX - 25} 290 C${CX - 33} 270 ${CX - 41} 254 ${CX - 47} 242 Z" fill="${dark(s, 0.5)}" opacity="0.45" filter="url(#soft2)"/><path d="M${CX + 57} 244 C${CX + 49} 262 ${CX + 37} 278 ${CX + 25} 290 C${CX + 33} 270 ${CX + 41} 254 ${CX + 47} 242 Z" fill="${dark(s, 0.65)}" opacity="0.5" filter="url(#soft2)"/>` : ''}
    ${o.blush ? `<ellipse cx="${CX - 40}" cy="240" rx="16" ry="8" fill="#e0707a" opacity="${o.blush}" filter="url(#soft2)"/><ellipse cx="${CX + 40}" cy="240" rx="16" ry="8" fill="#d0606a" opacity="${o.blush * 0.8}" filter="url(#soft2)"/>` : ''}
    ${o.dirt ? `<ellipse cx="${CX - 40}" cy="262" rx="18" ry="10" fill="#2a2420" opacity="${o.dirt}" filter="url(#soft2)"/><ellipse cx="${CX + 30}" cy="160" rx="22" ry="8" fill="#2a2420" opacity="${o.dirt * 0.8}" filter="url(#soft2)"/>` : ''}
    ${o.beard ? beard(o) : ''}
    ${o.cracks ? cracks() : ''}
  </g>`;
  return { defs, svg };
}
function beard(o) {
  const c = o.beardColor || o.hairColor || '#1a1a1a'; const ch = o.chinY || 318;
  if (o.beard === 'stubble') return `<path d="M${CX - 56} 262 C${CX - 46} 300 ${CX - 20} ${ch + 2} ${CX} ${ch + 2} C${CX + 20} ${ch + 2} ${CX + 46} 300 ${CX + 56} 262 C${CX + 40} 286 ${CX + 20} 298 ${CX} 296 C${CX - 20} 298 ${CX - 40} 286 ${CX - 56} 262 Z" fill="${c}" opacity="0.28" filter="url(#soft2)"/>`;
  if (o.beard === 'full') return `<path d="M${CX - 70} 236 C${CX - 66} 300 ${CX - 30} ${ch + 14} ${CX} ${ch + 14} C${CX + 30} ${ch + 14} ${CX + 66} 300 ${CX + 70} 236 C${CX + 56} 270 ${CX + 36} 272 ${CX + 22} 268 C${CX + 10} 272 ${CX - 10} 272 ${CX - 22} 268 C${CX - 36} 272 ${CX - 56} 270 ${CX - 70} 236 Z" fill="${c}" opacity="0.92"/><path d="M${CX - 24} 270 C${CX - 12} 266 ${CX + 12} 266 ${CX + 24} 270 L${CX + 20} 276 C${CX + 8} 274 ${CX - 8} 274 ${CX - 20} 276 Z" fill="${dark(c, 0.3)}"/>`;
  if (o.beard === 'goatee') return `<path d="M${CX - 18} 290 C${CX - 16} 312 ${CX - 6} ${ch + 4} ${CX} ${ch + 4} C${CX + 6} ${ch + 4} ${CX + 16} 312 ${CX + 18} 290 Z" fill="${c}" opacity="0.85"/><path d="M${CX - 26} 268 C${CX - 12} 264 ${CX + 12} 264 ${CX + 26} 268 L${CX + 22} 274 C${CX + 10} 270 ${CX - 10} 270 ${CX - 22} 274 Z" fill="${c}" opacity="0.8"/>`;
  return '';
}
function cracks() {
  return `<g fill="none" stroke="#4fb8ff" stroke-width="2.4" opacity="0.85"><path d="M${CX - 50} 160 l14 18 l-6 16 l16 14"/><path d="M${CX + 40} 230 l-12 16 l8 14 l-14 18"/><path d="M${CX - 20} 120 l6 20 l-8 12"/></g><g fill="none" stroke="#1a2a36" stroke-width="5" opacity="0.6"><path d="M${CX - 50} 160 l14 18 l-6 16 l16 14"/><path d="M${CX + 40} 230 l-12 16 l8 14 l-14 18"/></g>`;
}

// ---------- 五官 ----------
// expr: calm stern smile grin worried tired scared smug cold sad kind fierce blank
function femBrows(o) {
  const e = o.expr || 'calm'; const c = o.browColor || o.hairColor || '#17181b';
  const sad = e === 'worried' || e === 'sad' || e === 'scared' ? 5 : 0, mad = e === 'stern' || e === 'cold' || e === 'fierce' ? 3 : 0;
  const one = (sx, k) => { const xo = CX + sx * 60, xi = CX + sx * 13; const yo = 178, yi = 180 - sad + mad; return `<path d="M${xo} ${yo + 3} C${CX + sx * 46} ${yo - 9} ${CX + sx * 24} ${yi - 7} ${xi} ${yi} C${CX + sx * 24} ${yi - 3} ${CX + sx * 46} ${yo - 5} ${xo} ${yo + 3} Z" fill="${k}"/>`; };
  return one(-1, c) + one(1, dark(c, 0.2));
}
function brows(o) {
  if (o.fem) return femBrows(o);
  const e = o.expr || 'calm'; const c = o.browColor || o.hairColor || '#17181b'; const th = o.browThick || 1;
  const d = { calm: [0, 0], stern: [6, 3], fierce: [9, 4], smile: [-2, -2], grin: [-3, -3], worried: [-7, -2], scared: [-9, -5], sad: [-7, -1], tired: [-3, 1], smug: [2, -3], cold: [3, 1], kind: [-3, -2], blank: [0, 0] }[e] || [0, 0];
  const inner = d[0], lift = d[1];
  const one = (sx, k) => { const x1 = CX + sx * 57, x2 = CX + sx * 11; const y1 = 184 + lift, y2 = 182 + lift + inner; return `<path d="M${x1} ${y1 + 2} C${(x1 + x2) / 2} ${y1 - 8 - (e === 'smug' && sx > 0 ? 5 : 0)} ${x2} ${y2 - 4} ${x2} ${y2} L${x2} ${y2 + 4 * th} C${(x1 + x2) / 2} ${y1 - 3 + 2 * th} ${x1} ${y1 + 4} ${x1 + sx * 2} ${y1 + 2 + 3 * th} Z" fill="${k}"/>`; };
  return one(-1, c) + one(1, dark(c, 0.2));
}
function femEyes(o) {
  const e = o.expr || 'calm'; const iris = o.eyeColor || '#4a3428'; const big = o.child ? 1.18 : (o.bigEyes ? 1.12 : 1.05);
  const ew = 21 * big, eh = 10.5 * big * (e === 'tired' ? 0.72 : e === 'scared' ? 1.2 : e === 'cold' ? 0.78 : e === 'smile' || e === 'grin' || e === 'kind' ? 0.92 : 1);
  const lid = e === 'tired' ? 0.3 : e === 'cold' || e === 'smug' ? 0.18 : 0;
  let svg = '';
  [-1, 1].forEach(sx => {
    const cx = CX + sx * 32 + (sx < 0 ? 2 : 0), cy = 203; const r = 10 * big;
    const yl = cy + (sx < 0 ? -3 : 3), yr = cy + (sx < 0 ? 3 : -3);   // 眼尾比眼头高一点
    const shape = `M${cx - ew} ${yl} C${cx - ew * 0.55} ${cy - eh - 3} ${cx + ew * 0.5} ${cy - eh - 3} ${cx + ew} ${yr} C${cx + ew * 0.55} ${cy + eh * 0.85} ${cx - ew * 0.5} ${cy + eh * 0.85} ${cx - ew} ${yl} Z`;
    const clip = uid('ey'); const ig = uid('ir');
    svg += `<radialGradient id="${ig}" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="${light(iris, 0.35)}"/><stop offset="0.6" stop-color="${iris}"/><stop offset="1" stop-color="${dark(iris, 0.55)}"/></radialGradient>`;
    svg += `<clipPath id="${clip}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${sx < 0 ? '#efebe6' : '#dcd6d0'}"/>`;
    svg += `<g clip-path="url(#${clip})"><circle cx="${cx}" cy="${cy - 1}" r="${r}" fill="url(#${ig})"/><circle cx="${cx}" cy="${cy - 1}" r="${r}" fill="none" stroke="${dark(iris, 0.6)}" stroke-width="1.4"/><circle cx="${cx}" cy="${cy - 1}" r="${r * 0.42}" fill="#0a0806"/><circle cx="${cx - 3.5}" cy="${cy - 4.5}" r="${2.8 * big}" fill="#fff"/><circle cx="${cx + 3.6}" cy="${cy + 3}" r="${1.3 * big}" fill="#fff" opacity="0.75"/>${lid ? `<path d="M${cx - ew - 2} ${cy - eh - 4} L${cx + ew + 2} ${cy - eh - 4} L${cx + ew + 2} ${cy - eh + eh * 2 * lid} L${cx - ew - 2} ${cy - eh + eh * 2 * lid} Z" fill="${dark(o.skinColor, 0.12)}"/>` : ''}<path d="M${cx - ew} ${cy - 3} C${cx - ew * 0.5} ${cy - eh - 6} ${cx + ew * 0.5} ${cy - eh - 6} ${cx + ew} ${cy - 3}" fill="none" stroke="#000" stroke-width="3" opacity="0.1"/></g>`;
    // 上眼线 + 眼尾上挑 + 睫毛
    const tip = sx > 0 ? cx + ew + 7 : cx - ew - 7;
    svg += `<path d="M${cx - ew - 1} ${yl} C${cx - ew * 0.55} ${cy - eh - 4} ${cx + ew * 0.5} ${cy - eh - 4} ${cx + ew + 1} ${yr}" fill="none" stroke="#120e0d" stroke-width="3.6" stroke-linecap="round"/>`;
    svg += `<path d="M${sx > 0 ? cx + ew - 2 : cx - ew + 2} ${cy - 3} Q${sx > 0 ? cx + ew + 4 : cx - ew - 4} ${cy - 6} ${tip} ${cy - 11}" fill="none" stroke="#120e0d" stroke-width="2.6" stroke-linecap="round"/>`;
    svg += `<path d="M${cx + sx * ew * 0.78} ${cy - eh * 0.62 - 2} l${sx * 5} -4 M${cx + sx * ew * 0.92} ${cy - eh * 0.3 - 2} l${sx * 6} -2" stroke="#120e0d" stroke-width="1.8" stroke-linecap="round"/>`;
    // 双眼皮 + 下眼睑
    svg += `<path d="M${cx - ew + 4} ${cy - eh - 4} C${cx - ew * 0.3} ${cy - eh - 11} ${cx + ew * 0.4} ${cy - eh - 11} ${cx + ew + 1} ${cy - 6}" fill="none" stroke="${dark(o.skinColor, 0.3)}" stroke-width="1.1" opacity="0.35"/>`;
    svg += `<path d="M${cx - ew + 6} ${cy + eh * 0.85} C${cx - 4} ${cy + eh + 2} ${cx + 6} ${cy + eh + 1} ${cx + ew - 4} ${cy + eh * 0.55}" fill="none" stroke="${dark(o.skinColor, 0.35)}" stroke-width="1.1" opacity="${o.bags || e === 'tired' ? 0.9 : 0.55}"/>`;
  });
  return svg;
}
function eyes(o) {
  if (o.fem) return femEyes(o);
  const e = o.expr || 'calm'; const iris = o.eyeColor || '#33261f'; const big = o.child ? 1.2 : o.bigEyes ? 1.12 : 1;
  const ew = (o.narrowEyes ? 19 : 21) * big, eh = (o.narrowEyes ? 5.5 : 7.5) * big * (e === 'tired' ? 0.75 : e === 'scared' ? 1.25 : e === 'cold' ? 0.8 : e === 'grin' || e === 'smile' ? 0.85 : 1);
  const lid = e === 'tired' || e === 'cold' || e === 'smug' ? 0.45 : e === 'stern' || e === 'fierce' ? 0.3 : 0;
  const glow = o.eyeGlow;
  const one = (sx, white) => {
    const cx = CX + sx * 33 + (sx < 0 ? 2 : 0), cy = 201;
    const r = 6.6 * big * (o.narrowEyes ? 0.85 : 1);
    const eye = `<path d="M${cx - ew} ${cy + 1} C${cx - ew / 2} ${cy - eh - 2} ${cx + ew / 2} ${cy - eh - 2} ${cx + ew} ${cy + 1} C${cx + ew / 2} ${cy + eh * 0.8} ${cx - ew / 2} ${cy + eh * 0.8} ${cx - ew} ${cy + 1} Z" fill="${white}"/>`;
    const pupil = glow ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${glow}"/><circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="${glow}" opacity="0.35" filter="url(#soft2)"/>` : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${iris}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="#0a0806"/><circle cx="${cx - 2.4}" cy="${cy - 2.2}" r="${1.5 * big}" fill="#fff" opacity="0.9"/>`;
    const clip = uid('ey');
    const lidPath = lid ? `<path d="M${cx - ew - 1} ${cy + 1} C${cx - ew / 2} ${cy - eh - 2} ${cx + ew / 2} ${cy - eh - 2} ${cx + ew + 1} ${cy + 1} L${cx + ew + 1} ${cy - eh + eh * 2 * lid - 2} L${cx - ew - 1} ${cy - eh + eh * 2 * lid - 2} Z" fill="${dark(o.skinColor, 0.15)}"/>` : '';
    return `<clipPath id="${clip}"><path d="M${cx - ew} ${cy + 1} C${cx - ew / 2} ${cy - eh - 2} ${cx + ew / 2} ${cy - eh - 2} ${cx + ew} ${cy + 1} C${cx + ew / 2} ${cy + eh * 0.8} ${cx - ew / 2} ${cy + eh * 0.8} ${cx - ew} ${cy + 1} Z"/></clipPath>${eye}<g clip-path="url(#${clip})">${pupil}${lidPath}</g><path d="M${cx - ew - 2} ${cy + 1} C${cx - ew / 2} ${cy - eh - 4} ${cx + ew / 2} ${cy - eh - 4} ${cx + ew + 2} ${cy + 1}" fill="none" stroke="#141110" stroke-width="${o.lashes ? 3.2 : 2.6}" stroke-linecap="round"/>${o.lashes ? `<path d="M${cx + sx * ew} ${cy} l${sx * 5} -4" stroke="#141110" stroke-width="2.2" stroke-linecap="round"/>` : ''}<path d="M${cx - ew + 4} ${cy + eh * 0.75} C${cx - 4} ${cy + eh + 2} ${cx + 4} ${cy + eh + 2} ${cx + ew - 4} ${cy + eh * 0.75}" fill="none" stroke="${dark(o.skinColor, 0.5)}" stroke-width="1" opacity="${e === 'tired' || o.bags ? 0.9 : 0.5}"/>`;
  };
  let svg = one(-1, o.eyeWhite || '#e9e6e0') + one(1, dark(o.eyeWhite || '#e9e6e0', 0.12));
  if (o.age >= 2 || e === 'smile' || e === 'grin' || e === 'kind') svg += `<path d="M${CX - 66} 206 l-6 3 M${CX - 65} 210 l-5 4" stroke="${dark(o.skinColor, 0.45)}" stroke-width="1" opacity="0.6" stroke-linecap="round"/><path d="M${CX + 66} 206 l6 3 M${CX + 65} 210 l5 4" stroke="${dark(o.skinColor, 0.6)}" stroke-width="1" opacity="0.6" stroke-linecap="round"/>`;
  return svg;
}
function nose(o) {
  const s = o.skinColor; const w = o.noseW || 1;
  if (o.fem) return `<path d="M${CX - 4} 252 C${CX - 1} 256 ${CX + 5} 256 ${CX + 9} 251" fill="none" stroke="${dark(s, 0.4)}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="${CX + 8}" cy="246" rx="3.5" ry="6" fill="${dark(s, 0.35)}" opacity="0.35" filter="url(#soft2)"/><path d="M${CX - 3} 230 C${CX - 4} 238 ${CX - 5} 244 ${CX - 3} 248" fill="none" stroke="${light(s, 0.55)}" stroke-width="2.2" opacity="0.5" stroke-linecap="round"/><circle cx="${CX + 1}" cy="248" r="2.2" fill="${light(s, 0.6)}" opacity="0.7"/>`;
  return `<path d="M${CX - 7 * w} 246 C${CX - 11 * w} 252 ${CX - 10 * w} 258 ${CX - 3} 259 C${CX + 1} 262 ${CX + 5} 259 ${CX + 9 * w} 258 C${CX + 14 * w} 256 ${CX + 14 * w} 250 ${CX + 10 * w} 246" fill="none" stroke="${dark(s, 0.5)}" stroke-width="2" stroke-linecap="round"/><path d="M${CX - 5} 222 C${CX - 7} 234 ${CX - 9} 242 ${CX - 7} 246" fill="none" stroke="${light(s, 0.4)}" stroke-width="2.4" opacity="0.5" stroke-linecap="round"/>`;
}
function femMouth(o) {
  const e = o.expr || 'calm'; const lip = o.lipstick || '#c25e66'; const y = (o.child ? 276 : 280) - 2; const w = 17;
  const L = CX - w + 1, R = CX + w + 1; const up = e === 'smile' || e === 'kind' || e === 'grin' ? 4 : e === 'sad' || e === 'worried' || e === 'scared' ? -2 : e === 'smug' ? 2 : 0;
  const upper = `M${L} ${y - up * 0.4} C${CX - 10} ${y - 6} ${CX - 4} ${y - 7} ${CX + 1} ${y - 4} C${CX + 6} ${y - 7} ${CX + 12} ${y - 6} ${R} ${y - up * 0.4} C${CX + 8} ${y + 1} ${CX - 6} ${y + 1} ${L} ${y - up * 0.4} Z`;
  const lower = `M${L + 2} ${y - up * 0.4 + 1} C${CX - 6} ${y + 2} ${CX + 8} ${y + 2} ${R - 2} ${y - up * 0.4 + 1} C${CX + 10} ${y + 10} ${CX - 8} ${y + 10} ${L + 2} ${y - up * 0.4 + 1} Z`;
  let s = `<path d="${upper}" fill="${dark(lip, 0.12)}"/><path d="${lower}" fill="${lip}"/>`;
  if (e === 'grin') s += `<path d="M${L + 4} ${y} C${CX - 4} ${y + 6} ${CX + 6} ${y + 6} ${R - 4} ${y}" fill="#f4efe8" stroke="none"/>`;
  if (e === 'scared') s += `<ellipse cx="${CX + 1}" cy="${y + 2}" rx="7" ry="4" fill="#3a1a1a"/>`;
  s += `<path d="M${L} ${y - up * 0.4} C${CX - 6} ${y + 2 + up * 0.3} ${CX + 8} ${y + 2 + up * 0.3} ${R} ${y - up * 0.4}" fill="none" stroke="${dark(lip, 0.55)}" stroke-width="1.4" stroke-linecap="round"/>`;
  s += `<ellipse cx="${CX + 3}" cy="${y + 5}" rx="5" ry="1.8" fill="#fff" opacity="0.45"/>`;
  return s;
}
function mouth(o) {
  if (o.fem) return femMouth(o);
  const e = o.expr || 'calm'; const lip = o.lip || mix(dark(o.skinColor, 0.35), '#a0443a', 0.4); const ln = dark(o.skinColor, 0.7);
  const y = o.child ? 276 : 280; const w = o.mouthW || 22;
  const L = CX - w + 1, R = CX + w + 1;
  switch (e) {
    case 'smile': case 'kind': return `<path d="M${L} ${y - 2} C${CX - 6} ${y + 8} ${CX + 8} ${y + 8} ${R} ${y - 2}" fill="none" stroke="${ln}" stroke-width="2.2" stroke-linecap="round"/><path d="M${L + 6} ${y + 5} C${CX - 4} ${y + 11} ${CX + 6} ${y + 11} ${R - 6} ${y + 5}" fill="none" stroke="${lip}" stroke-width="2.5" opacity="0.7"/>`;
    case 'grin': return `<path d="M${L - 2} ${y - 4} C${CX - 6} ${y + 14} ${CX + 8} ${y + 14} ${R + 2} ${y - 4} C${CX + 8} ${y + 2} ${CX - 6} ${y + 2} ${L - 2} ${y - 4} Z" fill="#f0ece4"/><path d="M${L - 2} ${y - 4} C${CX - 6} ${y + 14} ${CX + 8} ${y + 14} ${R + 2} ${y - 4}" fill="none" stroke="${ln}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'smug': return `<path d="M${L} ${y + 1} C${CX - 4} ${y + 4} ${CX + 10} ${y + 2} ${R + 2} ${y - 5}" fill="none" stroke="${ln}" stroke-width="2.2" stroke-linecap="round"/>`;
    case 'worried': case 'sad': return `<path d="M${L + 2} ${y + 4} C${CX - 6} ${y - 2} ${CX + 8} ${y - 2} ${R - 2} ${y + 4}" fill="none" stroke="${ln}" stroke-width="2.2" stroke-linecap="round"/>`;
    case 'scared': return `<ellipse cx="${CX + 1}" cy="${y + 2}" rx="${w * 0.5}" ry="6" fill="#3a1a16"/><path d="M${CX - w * 0.5} ${y + 2} C${CX - 6} ${y - 6} ${CX + 8} ${y - 6} ${CX + w * 0.5 + 2} ${y + 2}" fill="none" stroke="${ln}" stroke-width="2"/>`;
    case 'fierce': return `<path d="M${L} ${y} L${R} ${y}" stroke="${ln}" stroke-width="2.6" stroke-linecap="round"/><path d="M${L + 4} ${y + 5} C${CX - 4} ${y + 9} ${CX + 6} ${y + 9} ${R - 4} ${y + 5}" fill="none" stroke="${lip}" stroke-width="2.5" opacity="0.6"/>`;
    default: return `<path d="M${L} ${y} C${L + 10} ${y - 4} ${CX - 4} ${y - 2} ${CX + 1} ${y - 1} C${CX + 6} ${y - 2} ${R - 10} ${y - 4} ${R} ${y} C${R - 10} ${y + 3} ${CX + 6} ${y + 4} ${CX + 1} ${y + 4} C${CX - 4} ${y + 4} ${L + 10} ${y + 3} ${L} ${y} Z" fill="${lip}"/><path d="M${L} ${y} C${CX - 10} ${y + 2} ${CX + 12} ${y + 2} ${R} ${y}" fill="none" stroke="${ln}" stroke-width="1.8" stroke-linecap="round"/><path d="M${L + 8} ${y + 5} C${CX - 4} ${y + 11} ${CX + 6} ${y + 11} ${R - 8} ${y + 5} C${CX + 6} ${y + 8} ${CX - 4} ${y + 8} ${L + 8} ${y + 5} Z" fill="${light(lip, 0.2)}" opacity="0.7"/>`;
  }
}
function lipstick(o) { return o.lipstick ? { lip: o.lipstick } : {}; }
function wrinkles(o) {
  const a = o.age || 0; if (a < 1) return ''; const c = dark(o.skinColor, 0.55); const op = 0.2 + a * 0.12;
  let s = `<path d="M${CX - 25} 256 C${CX - 29} 266 ${CX - 29} 274 ${CX - 25} 280" fill="none" stroke="${c}" stroke-width="1.2" opacity="${op}"/><path d="M${CX + 27} 256 C${CX + 31} 266 ${CX + 31} 274 ${CX + 27} 280" fill="none" stroke="${c}" stroke-width="1.2" opacity="${op}"/>`;
  if (a >= 2) s += `<path d="M${CX - 30} 150 C${CX - 10} 146 ${CX + 10} 146 ${CX + 30} 150 M${CX - 26} 160 C${CX - 8} 157 ${CX + 8} 157 ${CX + 26} 160" fill="none" stroke="${c}" stroke-width="1.1" opacity="${op}"/>`;
  if (a >= 3) s += `<path d="M${CX - 52} 222 C${CX - 46} 232 ${CX - 40} 236 ${CX - 32} 238 M${CX + 52} 222 C${CX + 46} 232 ${CX + 40} 236 ${CX + 32} 238 M${CX - 14} 296 C${CX - 4} 300 ${CX + 6} 300 ${CX + 16} 296" fill="none" stroke="${c}" stroke-width="1.1" opacity="${op}"/>`;
  return s;
}
function scar(o) {
  if (!o.scar) return '';
  const S = { brow: `M${CX - 50} 168 L${CX - 38} 194`, cheek: `M${CX + 30} 214 L${CX + 50} 252`, long: `M${CX - 46} 176 C${CX - 40} 220 ${CX - 30} 250 ${CX - 12} 284`, lip: `M${CX + 8} 270 L${CX + 14} 290` };
  return `<path d="${S[o.scar]}" stroke="${dark(o.skinColor, 0.45)}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="${S[o.scar]}" stroke="${light(o.skinColor, 0.3)}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.7" transform="translate(1.5 -1)"/>`;
}
function freckles(o) {
  if (!o.freckles) return ''; const c = dark(o.skinColor, 0.35); let s = '';
  [[-42, 232], [-34, 238], [-26, 233], [-46, 242], [30, 234], [38, 240], [24, 238], [44, 232]].forEach(([x, y]) => { s += `<circle cx="${CX + x}" cy="${y}" r="1.6" fill="${c}" opacity="0.6"/>`; });
  return s;
}
function glasses(o) {
  if (!o.glasses) return ''; const c = o.glassesColor || '#1a1c20'; const t = o.glasses;
  const lens = (cx) => t === 'round' ? `<circle cx="${cx}" cy="201" r="20" fill="#9fc6e6" fill-opacity="0.08" stroke="${c}" stroke-width="${t === 'thick' ? 4 : 2.4}"/>` : `<rect x="${cx - 24}" y="186" width="48" height="${t === 'half' ? 26 : 30}" rx="${t === 'thin' ? 6 : 4}" fill="#9fc6e6" fill-opacity="0.08" stroke="${c}" stroke-width="${t === 'thick' ? 5 : t === 'thin' ? 1.8 : 2.6}"/>`;
  return lens(CX - 33) + lens(CX + 33) + `<path d="M${CX - 9} 198 C${CX - 3} 194 ${CX + 3} 194 ${CX + 9} 198" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M${CX - 57} 196 L${CX - 74} 192 M${CX + 57} 196 L${CX + 74} 192" stroke="${c}" stroke-width="2.4"/><path d="M${CX - 44} 190 l10 -2" stroke="#fff" stroke-width="1.6" opacity="0.4"/>`;
}

// ---------- 头发 ----------
function hairDefs(o) { const g = uid('hr'); const c = o.hairColor || HAIR.black; return { id: g, defs: `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(c, '#4a6a88', 0.35)}"/><stop offset="0.45" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, 0.45)}"/></linearGradient>` }; }
const W = o => o.faceW || 74;
function hairBack(o, fill) {
  const w = W(o); const st = o.hair || 'short';
  if (st === 'long') return `<path d="M${CX - w - 10} 200 C${CX - w - 26} 120 ${CX - 50} 84 ${CX} 84 C${CX + 50} 84 ${CX + w + 26} 120 ${CX + w + 10} 200 C${CX + w + 22} 280 ${CX + w + 30} 360 ${CX + w + 44} 440 L${CX - w - 44} 440 C${CX - w - 30} 360 ${CX - w - 22} 280 ${CX - w - 10} 200 Z" fill="${fill}"/>`;
  if (st === 'bob' || st === 'perm') return `<path d="M${CX - w - 12} 210 C${CX - w - 24} 130 ${CX - 50} 86 ${CX} 86 C${CX + 50} 86 ${CX + w + 24} 130 ${CX + w + 12} 210 C${CX + w + 14} 250 ${CX + w + 10} 290 ${CX + w + 4} 310 L${CX - w - 4} 310 C${CX - w - 10} 290 ${CX - w - 14} 250 ${CX - w - 12} 210 Z" fill="${fill}"/>`;
  if (st === 'ponytail' || st === 'lowtail') return `<path d="M${CX - w - 6} 214 C${CX - w - 16} 140 ${CX - 50} 90 ${CX} 90 C${CX + 50} 90 ${CX + w + 16} 140 ${CX + w + 6} 214 L${CX - w - 6} 214 Z" fill="${fill}"/><path d="M${CX + w - 10} 170 C${CX + w + 40} 190 ${CX + w + 50} 260 ${CX + w + 30} 340 C${CX + w + 20} 300 ${CX + w + 14} 250 ${CX + w - 6} 220 Z" fill="${dark(o.hairColor || '#111', 0.2)}"/>`;
  if (st === 'twintails') return `<path d="M${CX - w - 6} 214 C${CX - w - 16} 140 ${CX - 50} 90 ${CX} 90 C${CX + 50} 90 ${CX + w + 16} 140 ${CX + w + 6} 214 Z" fill="${fill}"/><path d="M${CX - w - 2} 176 C${CX - w - 34} 196 ${CX - w - 34} 290 ${CX - w - 18} 380 C${CX - w - 6} 384 ${CX - w + 4} 376 ${CX - w + 6} 366 C${CX - w - 6} 300 ${CX - w - 2} 240 ${CX - w + 12} 200 Z" fill="${fill}"/><path d="M${CX + w + 2} 176 C${CX + w + 34} 196 ${CX + w + 34} 290 ${CX + w + 18} 380 C${CX + w + 6} 384 ${CX + w - 4} 376 ${CX + w - 6} 366 C${CX + w + 6} 300 ${CX + w + 2} 240 ${CX + w - 12} 200 Z" fill="${dark(o.hairColor || '#111', 0.25)}"/><circle cx="${CX - w - 8}" cy="184" r="7" fill="#d8506a"/><circle cx="${CX + w + 8}" cy="184" r="7" fill="#b8405a"/>`;
  if (st === 'braid') return `<path d="M${CX - w - 6} 214 C${CX - w - 16} 140 ${CX - 50} 90 ${CX} 90 C${CX + 50} 90 ${CX + w + 16} 140 ${CX + w + 6} 214 Z" fill="${fill}"/>` + [0, 1, 2, 3, 4].map(i => `<ellipse cx="${CX - w + 4 - i * 2}" cy="${250 + i * 34}" rx="15" ry="19" fill="${i % 2 ? dark(o.hairColor || '#111', 0.2) : fill}"/>`).join('');
  if (st === 'bald' || st === 'buzz' || st === 'none') return '';
  return `<path d="M${CX - w - 4} 214 C${CX - w - 14} 150 ${CX - 50} 92 ${CX} 92 C${CX + 50} 92 ${CX + w + 14} 150 ${CX + w + 4} 216 C${CX + w + 2} 240 ${CX + w - 4} 262 ${CX + w - 12} 276 L${CX - w + 12} 276 C${CX - w + 4} 260 ${CX - w - 2} 238 ${CX - w - 4} 214 Z" fill="${dark(o.hairColor || '#111', 0.4)}"/>`;
}
function femHair(o, fill) {
  const w = W(o); const c = o.hairColor || HAIR.black;
  const crown = `<path d="M${CX - w - 8} 214 C${CX - w - 16} 140 ${CX - 54} 92 ${CX + 2} 92 C${CX + 58} 92 ${CX + w + 16} 140 ${CX + w + 8} 214 C${CX + w + 2} 186 ${CX + w - 4} 170 ${CX + w - 10} 160 L${CX - w + 10} 160 C${CX - w + 4} 170 ${CX - w - 2} 186 ${CX - w - 8} 214 Z" fill="${fill}"/>`;
  const bangs = o.bangs === false ? `<path d="M${CX - w + 4} 172 C${CX - 40} 140 ${CX + 10} 128 ${CX + w - 4} 170 C${CX + w - 10} 132 ${CX + 30} 112 ${CX} 112 C${CX - 40} 112 ${CX - w + 2} 136 ${CX - w + 4} 172 Z" fill="${fill}"/>`
    : `<path d="M${CX - w - 2} 196 C${CX - w - 4} 140 ${CX - 40} 106 ${CX + 2} 106 C${CX + 44} 106 ${CX + w + 4} 140 ${CX + w + 2} 196 C${CX + w - 4} 184 ${CX + w - 8} 172 ${CX + w - 12} 166 L${CX + 46} 166 L${CX + 36} 152 L${CX + 22} 168 L${CX + 12} 150 L${CX - 2} 166 L${CX - 14} 148 L${CX - 26} 164 L${CX - 40} 150 L${CX - 50} 166 C${CX - w + 8} 170 ${CX - w + 2} 184 ${CX - w - 2} 196 Z" fill="${fill}"/>`;
  const locks = `<path d="M${CX - w - 8} 168 C${CX - w - 6} 220 ${CX - w + 2} 272 ${CX - w + 18} 316 C${CX - w + 22} 300 ${CX - w + 12} 250 ${CX - w + 8} 196 Z" fill="${fill}"/><path d="M${CX + w + 8} 168 C${CX + w + 6} 220 ${CX + w - 2} 272 ${CX + w - 18} 316 C${CX + w - 22} 300 ${CX + w - 12} 250 ${CX + w - 8} 196 Z" fill="${dark(c, 0.2)}"/>`;
  const shine = `<path d="M${CX - w + 6} 150 C${CX - w + 20} 120 ${CX - 30} 106 ${CX + 4} 104" fill="none" stroke="${light(c, 0.55)}" stroke-width="5" opacity="0.4" stroke-linecap="round" filter="url(#soft2)"/><path d="M${CX - 30} 126 C${CX - 10} 118 ${CX + 14} 118 ${CX + 34} 126" fill="none" stroke="${light(c, 0.7)}" stroke-width="3" opacity="0.35" stroke-linecap="round"/><path d="M${CX + w - 4} 150 C${CX + w - 10} 132 ${CX + w - 22} 118 ${CX + w - 36} 110" fill="none" stroke="#d2553f" stroke-width="3" opacity="0.4" stroke-linecap="round" filter="url(#soft2)"/>`;
  const strands = [0, 1, 2, 3, 4].map(i => { const x = CX - 44 + i * 22; return `<path d="M${x} 112 C${x + 4} 130 ${x + 2} 150 ${x - 2} 168" fill="none" stroke="${dark(c, 0.35)}" stroke-width="1.4" opacity="0.5"/>`; }).join('');
  return crown + (o.hair === 'bun' ? '' : locks) + bangs + strands + shine;
}
function hairFront(o, fill) {
  const w = W(o); const st = o.hair || 'short'; const c = o.hairColor || HAIR.black; const hl = '#7fb0d6', hr = '#d2553f';
  if (o.fem && ['long', 'twintails', 'bob', 'ponytail', 'lowtail', 'braid', 'bun'].includes(st)) return femHair(o, fill);
  const shine = `<path d="M${CX - w + 16} 150 C${CX - w + 28} 122 ${CX - 25} 104 ${CX + 1} 100" fill="none" stroke="${hl}" stroke-width="4" opacity="0.5" stroke-linecap="round" filter="url(#soft2)"/><path d="M${CX + w - 4} 150 C${CX + w - 10} 132 ${CX + w - 22} 118 ${CX + w - 36} 110" fill="none" stroke="${hr}" stroke-width="3" opacity="0.45" stroke-linecap="round" filter="url(#soft2)"/>`;
  const strands = (n, col) => { let s = ''; for (let i = 0; i < n; i++) { const x = CX - w + 34 + i * ((2 * w - 60) / Math.max(1, n - 1)); const y0 = 98 + Math.abs(i - (n - 1) / 2) * 5; s += `<path d="M${x - 10} ${y0} C${x - 2} ${y0 + 8} ${x + 4} ${y0 + 18} ${x + 6} ${y0 + 30}" fill="none" stroke="${col}" stroke-width="1.4" opacity="0.55" stroke-linecap="round"/>`; } return s; };
  switch (st) {
    case 'bald': return `<path d="M${CX - w + 6} 160 C${CX - w + 2} 112 ${CX - 40} 104 ${CX} 104 C${CX + 40} 104 ${CX + w - 2} 112 ${CX + w - 6} 160" fill="none" stroke="${light(o.skinColor, 0.4)}" stroke-width="6" opacity="0.35" filter="url(#soft2)"/>`;
    case 'buzz': return `<path d="M${CX - w - 2} 196 C${CX - w - 8} 130 ${CX - 50} 98 ${CX} 98 C${CX + 50} 98 ${CX + w + 8} 130 ${CX + w + 2} 196 C${CX + w - 6} 160 ${CX + w - 16} 140 ${CX + w - 24} 134 C${CX + 20} 122 ${CX - 20} 122 ${CX - w + 24} 134 C${CX - w + 16} 140 ${CX - w + 6} 160 ${CX - w - 2} 196 Z" fill="${fill}" opacity="0.85"/>` + shine;
    case 'crew': return `<path d="M${CX - w - 4} 190 C${CX - w - 10} 124 ${CX - 50} 92 ${CX} 92 C${CX + 50} 92 ${CX + w + 10} 124 ${CX + w + 4} 190 C${CX + w - 4} 156 ${CX + w - 14} 140 ${CX + w - 26} 132 C${CX + 20} 126 ${CX - 20} 128 ${CX - w + 26} 136 C${CX - w + 14} 146 ${CX - w + 4} 162 ${CX - w - 4} 190 Z" fill="${fill}"/>` + shine + strands(6, dark(c, 0.3));
    case 'slick': return `<path d="M${CX - w - 4} 196 C${CX - w - 12} 120 ${CX - 50} 80 ${CX + 4} 80 C${CX + 56} 80 ${CX + w + 12} 120 ${CX + w + 4} 196 C${CX + w - 4} 160 ${CX + w - 10} 140 ${CX + w - 22} 128 C${CX + 20} 116 ${CX - 20} 116 ${CX - w + 22} 126 C${CX - w + 10} 140 ${CX - w + 2} 162 ${CX - w - 4} 196 Z" fill="${fill}"/>` + `<g fill="none" stroke="${light(c, 0.25)}" stroke-width="1.6" opacity="0.6"><path d="M${CX - 40} 120 C${CX - 30} 96 ${CX} 88 ${CX + 30} 92"/><path d="M${CX - 20} 118 C${CX - 10} 98 ${CX + 14} 92 ${CX + 44} 100"/><path d="M${CX} 118 C${CX + 10} 102 ${CX + 30} 98 ${CX + 56} 110"/></g>` + shine;
    case 'messy': return `<path d="M${CX - w - 6} 200 C${CX - w - 14} 130 ${CX - 50} 86 ${CX} 86 C${CX + 50} 86 ${CX + w + 14} 130 ${CX + w + 6} 200 L${CX + w - 4} 170 L${CX + w - 14} 150 L${CX + 30} 148 L${CX + 40} 160 L${CX + 6} 140 L${CX + 10} 156 L${CX - 24} 140 L${CX - 20} 158 L${CX - 50} 146 L${CX - w + 10} 160 L${CX - w + 2} 176 Z" fill="${fill}"/>` + shine;
    case 'side': case 'short': return `<path d="M${CX - w - 6} 196 C${CX - w - 14} 136 ${CX - 54} 88 ${CX + 5} 88 C${CX + 63} 88 ${CX + w + 17} 132 ${CX + w + 9} 198 C${CX + w + 5} 176 ${CX + w - 5} 156 ${CX + w - 21} 144 C${CX + 33} 130 ${CX + 5} 132 ${CX - 17} 126 C${CX - 31} 138 ${CX - 49} 150 ${CX - 59} 168 C${CX - 67} 180 ${CX - 73} 190 ${CX - w - 6} 196 Z" fill="${fill}"/><path d="M${CX - 17} 126 C${CX + 5} 132 ${CX + 33} 130 ${CX + 53} 144 C${CX + 69} 156 ${CX + 79} 176 ${CX + w + 9} 198 C${CX + w + 11} 180 ${CX + w + 9} 162 ${CX + w + 3} 148 C${CX + 65} 122 ${CX + 39} 110 ${CX + 11} 112 C${CX + 1} 116 ${CX - 9} 120 ${CX - 17} 126 Z" fill="${dark(c, 0.3)}"/>` + shine + strands(5, light(c, 0.15));
    case 'long': case 'bob': return `<path d="M${CX - w - 10} 220 C${CX - w - 18} 130 ${CX - 54} 84 ${CX + 4} 84 C${CX + 60} 84 ${CX + w + 18} 130 ${CX + w + 10} 220 C${CX + w + 2} 180 ${CX + w - 6} 160 ${CX + w - 16} 146 C${CX + 40} 136 ${CX + 14} 128 ${CX - 6} 120 C${CX - 26} 136 ${CX - 50} 146 ${CX - w + 10} 160 C${CX - w + 0} 176 ${CX - w - 6} 196 ${CX - w - 10} 220 Z" fill="${fill}"/>` + (o.bangs ? `<path d="M${CX - w + 4} 172 C${CX - 40} 150 ${CX - 10} 154 ${CX + 6} 168 C${CX + 20} 152 ${CX + 50} 150 ${CX + w - 4} 172 C${CX + w - 6} 140 ${CX + 40} 116 ${CX} 116 C${CX - 40} 116 ${CX - w + 6} 140 ${CX - w + 4} 172 Z" fill="${fill}"/>` : '') + shine + strands(6, light(c, 0.12));
    case 'perm': { let s = `<path d="M${CX - w - 12} 214 C${CX - w - 20} 140 ${CX - 50} 92 ${CX} 92 C${CX + 50} 92 ${CX + w + 20} 140 ${CX + w + 12} 214 C${CX + w} 176 ${CX + 40} 140 ${CX} 140 C${CX - 40} 140 ${CX - w} 176 ${CX - w - 12} 214 Z" fill="${fill}"/>`; for (let i = 0; i < 14; i++) { const a = Math.PI * (0.05 + i / 14 * 0.9); s += `<circle cx="${CX - Math.cos(a) * (w + 6)}" cy="${200 - Math.sin(a) * 100}" r="15" fill="${i % 2 ? fill : dark(c, 0.15)}"/>`; } return s + shine; }
    case 'curly': { let s = ''; for (let i = 0; i < 12; i++) { const a = Math.PI * (0.06 + i / 12 * 0.88); s += `<circle cx="${CX - Math.cos(a) * (w - 4)}" cy="${190 - Math.sin(a) * 90}" r="20" fill="${i % 2 ? fill : dark(c, 0.15)}"/>`; } return s + shine; }
    case 'ponytail': case 'twintails': case 'braid': case 'lowtail': return `<path d="M${CX - w - 6} 200 C${CX - w - 14} 130 ${CX - 50} 88 ${CX + 2} 88 C${CX + 54} 88 ${CX + w + 14} 130 ${CX + w + 6} 200 C${CX + w - 2} 168 ${CX + w - 12} 150 ${CX + w - 24} 140 C${CX + 20} 130 ${CX - 4} 128 ${CX - 14} 122 C${CX - 26} 134 ${CX - 46} 144 ${CX - w + 16} 160 C${CX - w + 6} 172 ${CX - w} 186 ${CX - w - 6} 200 Z" fill="${fill}"/>` + (o.bangs ? `<path d="M${CX - w + 4} 176 C${CX - 40} 152 ${CX - 10} 156 ${CX + 6} 170 C${CX + 20} 154 ${CX + 50} 152 ${CX + w - 4} 176 C${CX + w - 6} 140 ${CX + 40} 114 ${CX} 114 C${CX - 40} 114 ${CX - w + 6} 140 ${CX - w + 4} 176 Z" fill="${fill}"/>` : '') + shine + strands(5, light(c, 0.12));
    case 'bun': return `<ellipse cx="${CX + 6}" cy="78" rx="34" ry="26" fill="${fill}"/><path d="M${CX - w - 4} 200 C${CX - w - 12} 130 ${CX - 50} 90 ${CX + 2} 90 C${CX + 54} 90 ${CX + w + 12} 130 ${CX + w + 4} 200 C${CX + w - 4} 168 ${CX + w - 14} 148 ${CX + w - 26} 138 C${CX + 20} 126 ${CX - 20} 126 ${CX - w + 26} 138 C${CX - w + 14} 148 ${CX - w + 4} 168 ${CX - w - 4} 200 Z" fill="${fill}"/>` + shine;
    case 'kid': return `<path d="M${CX - w - 6} 214 C${CX - w - 14} 140 ${CX - 50} 104 ${CX} 104 C${CX + 50} 104 ${CX + w + 14} 140 ${CX + w + 6} 214 C${CX + w - 2} 190 ${CX + w - 6} 178 ${CX + w - 12} 170 L${CX + 40} 166 L${CX + 30} 176 L${CX + 14} 162 L${CX} 174 L${CX - 14} 160 L${CX - 30} 174 L${CX - 44} 162 L${CX - w + 12} 172 C${CX - w + 6} 180 ${CX - w + 2} 192 ${CX - w - 6} 214 Z" fill="${fill}"/>` + shine;
    case 'none': return '';
    default: return '';
  }
}
// ---------- 头上戴的 ----------
function headwear(o) {
  const w = W(o); const t = o.hat; if (!t) return '';
  const c = o.hatColor || '#2a3038';
  switch (t) {
    case 'cap': return `<path d="M${CX - w - 6} 160 C${CX - w - 6} 100 ${CX - 40} 82 ${CX} 82 C${CX + 40} 82 ${CX + w + 6} 100 ${CX + w + 6} 160 Z" fill="${c}"/><path d="M${CX - w - 14} 158 C${CX - 40} 146 ${CX + 40} 146 ${CX + w + 30} 166 C${CX + 40} 178 ${CX - 40} 176 ${CX - w - 14} 168 Z" fill="${dark(c, 0.3)}"/><path d="M${CX} 84 L${CX} 150" stroke="${dark(c, 0.3)}" stroke-width="2"/>`;
    case 'hardhat': return `<path d="M${CX - w - 10} 162 C${CX - w - 8} 92 ${CX - 40} 74 ${CX} 74 C${CX + 40} 74 ${CX + w + 8} 92 ${CX + w + 10} 162 Z" fill="${c}"/><path d="M${CX - w - 22} 160 L${CX + w + 22} 160 L${CX + w + 16} 172 L${CX - w - 16} 172 Z" fill="${dark(c, 0.2)}"/><path d="M${CX - 6} 76 L${CX - 6} 160 M${CX + 6} 76 L${CX + 6} 160" stroke="${light(c, 0.2)}" stroke-width="3"/>`;
    case 'helmet': return `<path d="M${CX - w - 12} 168 C${CX - w - 10} 88 ${CX - 40} 70 ${CX} 70 C${CX + 40} 70 ${CX + w + 10} 88 ${CX + w + 12} 168 Z" fill="${c}"/><path d="M${CX - w - 30} 168 C${CX - 40} 160 ${CX + 40} 160 ${CX + w + 30} 168 L${CX + w + 40} 182 L${CX - w - 40} 182 Z" fill="${dark(c, 0.25)}"/><path d="M${CX - 14} 96 h28 v24 h-28 z" fill="#d8b23a"/>`;
    case 'straw': return `<ellipse cx="${CX}" cy="150" rx="${w + 58}" ry="22" fill="${c}"/><path d="M${CX - w + 4} 150 C${CX - w + 6} 96 ${CX - 30} 82 ${CX} 82 C${CX + 30} 82 ${CX + w - 6} 96 ${CX + w - 4} 150 Z" fill="${light(c, 0.08)}"/><path d="M${CX - w + 4} 138 L${CX + w - 4} 138" stroke="${dark(c, 0.4)}" stroke-width="7"/>`;
    case 'beanie': return `<path d="M${CX - w - 8} 172 C${CX - w - 8} 96 ${CX - 40} 74 ${CX} 74 C${CX + 40} 74 ${CX + w + 8} 96 ${CX + w + 8} 172 Z" fill="${c}"/><rect x="${CX - w - 10}" y="150" width="${2 * w + 20}" height="26" rx="6" fill="${dark(c, 0.2)}"/>`;
    case 'bandana': return `<path d="M${CX - w - 6} 168 C${CX - w - 8} 104 ${CX - 40} 86 ${CX} 86 C${CX + 40} 86 ${CX + w + 8} 104 ${CX + w + 6} 168 C${CX + 40} 150 ${CX - 40} 150 ${CX - w - 6} 168 Z" fill="${c}"/><path d="M${CX + w} 150 l26 20 l-12 6 Z" fill="${dark(c, 0.2)}"/>`;
    case 'chefhat': return `<path d="M${CX - w + 4} 160 L${CX - w + 4} 110 C${CX - w - 20} 90 ${CX - 40} 40 ${CX} 50 C${CX + 40} 40 ${CX + w + 20} 90 ${CX + w - 4} 110 L${CX + w - 4} 160 Z" fill="#e8e6e0"/><path d="M${CX - w + 4} 140 L${CX + w - 4} 140" stroke="#b8b6b0" stroke-width="3"/>`;
    case 'hood': return `<path d="M${CX - w - 34} 300 C${CX - w - 44} 140 ${CX - 60} 64 ${CX} 64 C${CX + 60} 64 ${CX + w + 44} 140 ${CX + w + 34} 300 C${CX + w + 10} 220 ${CX + w + 6} 150 ${CX + w - 10} 130 C${CX + 40} 100 ${CX - 40} 100 ${CX - w + 10} 130 C${CX - w - 6} 150 ${CX - w - 10} 220 ${CX - w - 34} 300 Z" fill="${c}"/>`;
    case 'veil': return `<path d="M${CX - w - 30} 340 C${CX - w - 40} 140 ${CX - 60} 70 ${CX} 70 C${CX + 60} 70 ${CX + w + 40} 140 ${CX + w + 30} 340 C${CX + w + 6} 240 ${CX + w + 4} 160 ${CX + w - 6} 140 C${CX + 40} 120 ${CX - 40} 120 ${CX - w + 6} 140 C${CX - w - 4} 160 ${CX - w - 6} 240 ${CX - w - 30} 340 Z" fill="#121316"/><path d="M${CX - w + 4} 142 C${CX - 40} 124 ${CX + 40} 124 ${CX + w - 4} 142 L${CX + w - 2} 154 C${CX + 40} 138 ${CX - 40} 138 ${CX - w + 2} 154 Z" fill="#e8e6e0"/>`;
    case 'goggles': return `<path d="M${CX - w - 6} 150 C${CX - 30} 140 ${CX + 30} 140 ${CX + w + 6} 150" stroke="#2a2f36" stroke-width="9" fill="none"/><ellipse cx="${CX - 26}" cy="140" rx="20" ry="14" fill="#3b6f86" stroke="#1a1d22" stroke-width="4"/><ellipse cx="${CX + 26}" cy="140" rx="20" ry="14" fill="#2d5568" stroke="#1a1d22" stroke-width="4"/>`;
    default: return '';
  }
}
// ---------- 配饰（画在最上层） ----------
function accessories(o, y) {
  const L = o.acc || []; let s = '';
  const sh = o.shoulders || 1;
  for (const a of L) {
    if (a === 'walkie') s += `<g transform="rotate(-9 176 420)"><rect x="160" y="398" width="34" height="58" rx="5" fill="#0b0d10" stroke="#49586b" stroke-width="1.6"/><rect x="166" y="406" width="22" height="14" rx="2" fill="#1b232d"/><rect x="168" y="409" width="18" height="2" fill="#3f8f6a"/><rect x="164" y="368" width="5" height="32" rx="2" fill="#0b0d10"/><circle cx="189" cy="402" r="1.8" fill="#d2452f"/></g>`;
    if (a === 'stethoscope') s += `<path d="M${CX - 60} ${y} C${CX - 64} ${y + 60} ${CX - 30} ${y + 100} ${CX} ${y + 100} C${CX + 30} ${y + 100} ${CX + 64} ${y + 60} ${CX + 60} ${y}" fill="none" stroke="#20262e" stroke-width="5"/><circle cx="${CX + 30}" cy="${y + 120}" r="12" fill="#aeb6c0" stroke="#20262e" stroke-width="3"/><path d="M${CX + 10} ${y + 100} L${CX + 26} ${y + 110}" stroke="#20262e" stroke-width="4"/>`;
    if (a === 'headphones') s += `<path d="M${CX - 70} ${y + 4} C${CX - 70} ${y + 40} ${CX + 70} ${y + 40} ${CX + 70} ${y + 4}" fill="none" stroke="#14171b" stroke-width="9"/><ellipse cx="${CX - 72}" cy="${y + 10}" rx="18" ry="24" fill="#1d2228" stroke="#3a4450" stroke-width="2"/><ellipse cx="${CX + 72}" cy="${y + 10}" rx="18" ry="24" fill="#15181c" stroke="#3a4450" stroke-width="2"/>`;
    if (a === 'badge') s += `<rect x="${CX + 50}" y="${y + 64}" width="62" height="20" rx="2" fill="#aab3bd" opacity="0.9"/><rect x="${CX + 55}" y="${y + 69}" width="30" height="3.5" fill="#2a3038"/><rect x="${CX + 55}" y="${y + 76}" width="46" height="3" fill="#59626d"/>`;
    if (a === 'lanyard') s += `<path d="M${CX - 30} ${y - 6} L${CX - 6} ${y + 80} M${CX + 30} ${y - 6} L${CX + 6} ${y + 80}" stroke="#2f6fb2" stroke-width="4"/><rect x="${CX - 18}" y="${y + 78}" width="36" height="48" rx="3" fill="#dfe4e8" stroke="#8a96a2"/><rect x="${CX - 12}" y="${y + 86}" width="16" height="18" fill="#7a8a9a"/>`;
    if (a === 'redcross') s += `<rect x="${CX - 186 * sh}" y="${y + 50}" width="46" height="46" rx="4" fill="#e8e6e0" transform="rotate(-12 ${CX - 163 * sh} ${y + 73})"/><path d="M${CX - 170 * sh} ${y + 62} h14 v10 h10 v14 h-10 v10 h-14 v-10 h-10 v-14 h10 z" fill="#c23a2e" transform="rotate(-12 ${CX - 163 * sh} ${y + 73})"/>`;
    if (a === 'cross') s += `<path d="M${CX} ${y + 30} L${CX} ${y + 90} M${CX - 16} ${y + 48} L${CX + 16} ${y + 48}" stroke="#8a6a3a" stroke-width="7" stroke-linecap="round"/><path d="M${CX - 34} ${y - 10} C${CX - 20} ${y + 20} ${CX + 20} ${y + 20} ${CX + 34} ${y - 10}" fill="none" stroke="#4a3a2a" stroke-width="2"/>`;
    if (a === 'towel') s += `<path d="M${CX + 60} ${y - 6} C${CX + 100} ${y - 10} ${CX + 140} ${y + 10} ${CX + 150} ${y + 40} L${CX + 120} ${y + 140} L${CX + 96} ${y + 130} L${CX + 110} ${y + 50} C${CX + 96} ${y + 30} ${CX + 74} ${y + 22} ${CX + 54} ${y + 20} Z" fill="#c9c2b4" opacity="0.9"/><path d="M${CX + 100} ${y + 60} l14 4 M${CX + 104} ${y + 80} l14 4" stroke="#8a8270" stroke-width="2"/>`;
    if (a === 'tattoo') s += `<path d="M${CX + 30} ${y - 40} C${CX + 44} ${y - 54} ${CX + 54} ${y - 34} ${CX + 42} ${y - 22} C${CX + 52} ${y - 18} ${CX + 48} ${y - 6} ${CX + 36} ${y - 8}" fill="none" stroke="#1d2a3a" stroke-width="3" opacity="0.75"/><path d="M${CX + 36} ${y - 34} l6 4 M${CX + 40} ${y - 24} l6 2" stroke="#1d2a3a" stroke-width="2" opacity="0.75"/>`;
    if (a === 'chain') s += `<path d="M${CX - 40} ${y - 12} C${CX - 30} ${y + 34} ${CX + 30} ${y + 34} ${CX + 40} ${y - 12}" fill="none" stroke="#d8b23a" stroke-width="4" stroke-dasharray="6 3"/>`;
    if (a === 'pearls') s += [...Array(11)].map((_, i) => { const t = i / 10; const x = CX - 40 + 80 * t; const yy = y - 10 + Math.sin(Math.PI * t) * 30; return `<circle cx="${x}" cy="${yy}" r="4" fill="#ece8de"/>`; }).join('');
    if (a === 'scarf') s += `<path d="M${CX - 60} ${y - 26} C${CX - 30} ${y - 6} ${CX + 30} ${y - 6} ${CX + 60} ${y - 26} L${CX + 66} ${y + 8} C${CX + 30} ${y + 26} ${CX - 30} ${y + 26} ${CX - 66} ${y + 8} Z" fill="${o.scarfColor || '#7a2a2a'}"/><path d="M${CX + 20} ${y + 14} L${CX + 34} ${y + 110} L${CX + 10} ${y + 112} L${CX + 4} ${y + 18} Z" fill="${dark(o.scarfColor || '#7a2a2a', 0.2)}"/>`;
    if (a === 'bandage') s += `<path d="M${CX - 22} 228 L${CX + 22} 222 L${CX + 24} 232 L${CX - 20} 238 Z" fill="#e8e2d6" opacity="0.95"/>`;
    if (a === 'earring') s += `<circle cx="${CX - W(o) - 4}" cy="252" r="3.2" fill="#d8c27a"/><circle cx="${CX + W(o) + 4}" cy="252" r="3" fill="#b8a25a"/>`;
    if (a === 'piercings') s += `<circle cx="${CX - W(o) - 6}" cy="238" r="2.6" fill="#cfd3da"/><circle cx="${CX - W(o) - 5}" cy="246" r="2.6" fill="#cfd3da"/><circle cx="${CX - W(o) - 3}" cy="254" r="2.6" fill="#cfd3da"/>`;
    if (a === 'hearingaid') s += `<path d="M${CX - W(o) - 10} 214 C${CX - W(o) - 20} 220 ${CX - W(o) - 20} 238 ${CX - W(o) - 8} 242" fill="none" stroke="#c9ad8a" stroke-width="6" stroke-linecap="round"/>`;
    if (a === 'flower') s += `<g transform="translate(${CX + W(o) - 10} 140)"><circle r="7" cx="-8" fill="#c98aa0"/><circle r="7" cx="8" fill="#c98aa0"/><circle r="7" cy="-8" fill="#c98aa0"/><circle r="7" cy="8" fill="#c98aa0"/><circle r="5" fill="#e8d27a"/></g>`;
    if (a === 'mic') s += `<path d="M${CX + 90} 512 L${CX + 76} 380" stroke="#2a2f36" stroke-width="7"/><ellipse cx="${CX + 74}" cy="366" rx="16" ry="22" fill="#3a4250" stroke="#1a1d22" stroke-width="3"/>`;
    if (a === 'phone') s += `<rect x="${CX + 110}" y="${y + 50}" width="40" height="72" rx="7" fill="#f0b8c8" stroke="#1a1d22" stroke-width="3" transform="rotate(10 ${CX + 130} ${y + 86})"/><circle cx="${CX + 124}" cy="${y + 70}" r="5" fill="#fff" opacity="0.8"/>`;
    if (a === 'dogtag') s += `<path d="M${CX - 30} ${y - 10} L${CX} ${y + 40} L${CX + 30} ${y - 10}" fill="none" stroke="#9aa2aa" stroke-width="2"/><rect x="${CX - 10}" y="${y + 38}" width="20" height="28" rx="5" fill="#aab3bd"/>`;
    if (a === 'monocle') s += '';
    if (a === 'crystal') s += `<path d="M${CX} ${y + 40} L${CX + 22} ${y + 74} L${CX} ${y + 116} L${CX - 22} ${y + 74} Z" fill="#3fa6ff"/><ellipse cx="${CX}" cy="${y + 78}" rx="70" ry="70" fill="#3fa6ff" opacity="0.25" filter="url(#soft)"/>`;
    if (a === 'helix') s += `<g transform="translate(${CX + 60} ${y + 70})" fill="none" stroke="#9fb9cf" stroke-width="2.4"><path d="M0 0 C16 10 16 20 0 30 C-16 40 -16 50 0 60"/><path d="M0 0 C-16 10 -16 20 0 30 C16 40 16 50 0 60"/><path d="M-10 15 h20 M-10 45 h20"/></g>`;
    if (a === 'cigarette') s += `<path d="M${CX + 16} 284 L${CX + 52} 292" stroke="#e8e2d6" stroke-width="5" stroke-linecap="round"/><circle cx="${CX + 54}" cy="292" r="3" fill="#e0603c"/><path d="M${CX + 58} 288 C${CX + 70} 270 ${CX + 60} 252 ${CX + 74} 236" fill="none" stroke="#9aa2aa" stroke-width="2" opacity="0.5"/>`;
    if (a === 'keys') s += `<g transform="translate(${CX - 150} ${y + 96})"><circle r="12" fill="none" stroke="#b8a25a" stroke-width="4"/><path d="M6 8 l10 30 M-2 10 l-4 32 M10 0 l26 14" stroke="#c9b26a" stroke-width="5" stroke-linecap="round"/></g>`;
    if (a === 'bunny') s += `<g transform="translate(${CX + 70} ${y + 40})"><ellipse rx="34" ry="30" fill="#e8dcd0"/><ellipse cx="-14" cy="-50" rx="9" ry="28" fill="#e8dcd0"/><circle cx="-10" cy="-4" r="4" fill="#222"/><circle cx="10" cy="-4" r="4" fill="#222"/></g>`;
    if (a === 'firehat') s += '';
    if (a === 'dog') s += `<g transform="translate(${CX + 120} ${y + 70})"><ellipse rx="56" ry="46" fill="#b88a4a"/><path d="M-40 -30 l-14 -36 l26 20 Z M30 -30 l14 -36 l-26 20 Z" fill="#9a6e34"/><circle cx="-16" cy="-6" r="5" fill="#1a1410"/><circle cx="16" cy="-6" r="5" fill="#1a1410"/><ellipse cy="14" rx="12" ry="8" fill="#2a1e14"/></g>`;
    if (a === 'radio') s += `<g transform="translate(${CX - 170} ${y + 60})"><rect width="90" height="56" rx="6" fill="#3a3028" stroke="#1a1612" stroke-width="3"/><circle cx="24" cy="28" r="16" fill="#1a1612"/><rect x="48" y="14" width="32" height="8" fill="#d8b23a" opacity="0.7"/><path d="M80 0 L96 -50" stroke="#6a6a6a" stroke-width="3"/></g>`;
    if (a === 'cane') s += `<path d="M${CX - 150} 512 L${CX - 130} ${y + 50}" stroke="#2a1a10" stroke-width="8"/><circle cx="${CX - 129}" cy="${y + 46}" r="8" fill="#c9a24a"/>`;
    if (a === 'gloves') s += '';
    if (a === 'patch') s += `<path d="M${CX - 186 * sh} ${y + 70} L${CX - 150 * sh} ${y + 56} L${CX - 140 * sh} ${y + 96} L${CX - 176 * sh} ${y + 110} Z" fill="#232b35" stroke="#566679" stroke-width="1.5"/>`;
  }
  return s;
}

function render(o) {
  UID = 0;
  o = Object.assign({}, o);
  o.skinColor = SKIN[o.skin] || o.skin || SKIN.medium;
  o.hairColor = HAIR[o.hairColor] || o.hairColor || HAIR.black;
  if (o.child) { o.shoulders = o.shoulders || 0.72; o.faceW = o.faceW || 70; o.jaw = o.jaw || 'child'; }
  // 女性角色：更柔和的脸型、细一点的脖子和肩膀、自然的腮红
  if (o.fem) { o.chinY = o.chinY || (o.child ? 296 : 306); o.faceW = o.faceW || 66; o.jaw = o.jaw && !['pointed', 'round', 'long', 'square'].includes(o.jaw) ? o.jaw : (o.jaw === 'pointed' ? 'fem' : 'femround'); o.neckW = o.neckW || 27; o.shoulders = o.shoulders || (o.child ? 0.72 : 0.9); if (o.blush == null) o.blush = 0.18; }
  const bg = background(o); const bd = body(o); const nk = neck(o); const hd = head(o); const hr = hairDefs(o);
  const fill = `url(#${hr.id})`;
  const parts = [
    bg.svg,
    o.hat === 'hood' || o.hat === 'veil' ? headwear(o) : '',
    hairBack(o, fill),
    bd.svg, outfit(o, bd.y), nk.svg,
    // 衣服盖住脖子底部
    o.outfit === 'turtleneck' || o.outfit === 'mandarin' || o.outfit === 'qipao' || o.outfit === 'chef' || o.outfit === 'nun' ? outfit(o, bd.y) : '',
    hd.svg,
    brows(o), eyes(o), freckles(o), nose(o), mouth(Object.assign({}, o, lipstick(o))), wrinkles(o), scar(o),
    hairFront(o, fill),
    o.hat && o.hat !== 'hood' && o.hat !== 'veil' ? headwear(o) : '',
    glasses(o),
    accessories(o, bd.y),
    `<rect width="512" height="512" fill="url(#fade)"/><rect width="512" height="512" fill="none" stroke="#000" stroke-width="60" opacity="0.25" filter="url(#soft)"/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>${bg.defs}${bd.defs}${nk.defs}${hd.defs}${hr.defs}
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.72" stop-color="#06080b" stop-opacity="0"/><stop offset="1" stop-color="#06080b" stop-opacity="0.9"/></linearGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
  </defs>
  ${parts.join('\n  ')}
</svg>`;
}

module.exports = { render, SKIN, HAIR, mix, dark, light };
