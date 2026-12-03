// 人物头像：assets/portraits/ 里画好的人列在 LIST 里（键 = 文件名，值 = 扩展名）。
// 没画的人照旧显示表情符号，所以可以一边画一边加：放进文件夹，再在这里加一行。
(function (root) {
  'use strict';
  const LIST = {
    qinjie: 'svg',
  };
  // 队员的 key 可能带后缀（例如势力垮了来投奔的人：xxx_tiger），去掉后缀再找
  function keyOf(x) {
    if (!x) return null;
    const k = typeof x === 'string' ? x : x.key || x.id || x.npc;
    if (!k) return null;
    if (LIST[k]) return k;
    const base = String(k).split('_')[0];
    return LIST[base] ? base : null;
  }
  function url(x) { const k = keyOf(x); return k ? `assets/portraits/${k}.${LIST[k]}` : null; }
  // 有头像就给 <img>，没有就给原来的表情符号；cls 决定大小（face-s 队伍列表 / face-m 档案 / face-l 对话）
  function html(x, emoji, cls) {
    const u = url(x);
    if (!u) return emoji || '';
    return `<img class="face ${cls || 'face-m'}" src="${u}" alt="" draggable="false">`;
  }
  root.GamePortraits = { keyOf, url, html, has: x => !!keyOf(x) };
})(typeof window !== 'undefined' ? window : globalThis);
