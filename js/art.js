/* 美术资源：预加载 Kenney 俯视角素材（CC0），并生成染色版本 */
(function () {
  'use strict';
  const BASE = 'assets/';
  const imgs = {};
  const tinted = {};
  let ready = null;

  const CHARS = ['survivor1', 'manBlue', 'manBrown', 'manOld', 'womanGreen', 'soldier1', 'hitman1', 'zombie', 'robot1'];
  const POSES = ['stand', 'hold', 'gun', 'machine'];

  function load(key, src) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => { imgs[key] = im; res(); };
      im.onerror = () => res();
      im.src = src;
    });
  }

  function preload() {
    if (ready) return ready;
    const jobs = [];
    CHARS.forEach(c => POSES.forEach(p => jobs.push(load(`${c}_${p}`, `${BASE}chars/${c}_${p}.png`))));
    [1, 2, 3, 5, 6, 7, 8, 9, 10, 13, 14, 15, 97, 98, 99, 100, 42, 43, 44, 45, 46, 47, 69, 70, 71, 86, 93, 129, 130, 156, 157, 172, 181, 183, 265, 289, 290, 291, 292, 293, 319, 320].forEach(n => jobs.push(load('t' + n, `${BASE}tiles/t${n}.png`)));
    ready = Promise.all(jobs);
    return ready;
  }

  // 给精灵染色：画出原图，再用 source-atop 叠一层颜色
  function tint(key, color, alpha) {
    const id = `${key}|${color}|${alpha}`;
    if (tinted[id]) return tinted[id];
    const im = imgs[key]; if (!im) return null;
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = alpha; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    tinted[id] = c;
    return c;
  }

  // 队员 → 角色外观
  const NPC_SKIN = { mom: 'womanGreen', dad: 'manOld', ajie: 'manBrown', linxiao: 'womanGreen', zhou: 'soldier1', uncle: 'manBlue', zhangwei: 'hitman1' };
  const POOL = ['manBlue', 'manBrown', 'hitman1', 'womanGreen', 'manOld', 'soldier1'];
  function skinOf(m, i) {
    if (!m) return 'survivor1';
    if (m.npc && NPC_SKIN[m.npc]) return NPC_SKIN[m.npc];
    return POOL[((m.uid || i || 0) * 7) % POOL.length];
  }
  function poseOf(key) { return key === 'shotgun' || key === 'crossbow' ? 'machine' : key === 'pistol' ? 'gun' : key ? 'hold' : 'stand'; }

  window.GameArt = { preload, img: k => imgs[k], tint, skinOf, poseOf, url: (k) => k.charAt(0) === 't' ? `${BASE}tiles/${k}.png` : `${BASE}chars/${k}.png` };
})();
