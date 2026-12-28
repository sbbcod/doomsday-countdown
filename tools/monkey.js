// 在真实页面上乱点，抓报错、坏图、怪文字和卡死。用法（浏览器控制台，页面带 ?slot=xxx&instant=1）：
//   eval(await (await fetch('tools/monkey.js')).text()); await monkey(60)   // 跑 60 秒，返回发现的问题
window.monkey = async function (secs, opt) {
  opt = opt || {}; const M = window.__mk = window.__mk || { bugs: {}, clicks: 0, games: 0, days: 0, seen: {} };
  const $ = id => document.getElementById(id); const zz = ms => new Promise(r => setTimeout(r, ms));
  const bug = (k, d) => { const b = M.bugs[k] = M.bugs[k] || { n: 0, ex: String(d || '').slice(0, 220) }; b.n++; };
  const vis = e => e && !e.hidden && e.offsetParent !== null; const pick = L => L[Math.floor(Math.random() * L.length)];
  if (!M.hook) {
    M.hook = 1;
    window.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') bug('坏图 ' + e.target.src.split('/').pop()); else bug('报错 ' + e.message, (e.error && e.error.stack) || e.filename + ':' + e.lineno); }, true);
    window.addEventListener('unhandledrejection', e => bug('Promise 报错 ' + (e.reason && e.reason.message || e.reason), e.reason && e.reason.stack));
    const ce = console.error; console.error = (...a) => { bug('console.error ' + a[0], a.map(x => x && x.stack || x).join(' ')); ce.apply(console, a); };
  }
  const BAD = /undefined|NaN|\[object|Infinity|\$\{|⟦|�/;
  const scan = () => {
    const t = document.body.innerText; const T0 = t.replace(/中文|语言|测试|陈默/g, ""); const m = BAD.exec(t); if (m) bug('怪文字 ' + m[0], t.slice(Math.max(0, m.index - 60), m.index + 60));
    if (/^en/.test(window.GAME_LANG || '')) { const z = /[\u4e00-\u9fff]+/.exec(T0); if (z) bug('英文版里有中文 ' + z[0].slice(0, 12), T0.slice(Math.max(0, T0.indexOf(z[0]) - 50), T0.indexOf(z[0]) + 40)); }
    document.querySelectorAll('.pic, .banner, #scene').forEach(e => { const u = /url\("?([^")]+)/.exec(e.style.backgroundImage || ''); if (u && !M.seen[u[1]]) { M.seen[u[1]] = 1; const im = new Image(); im.onerror = () => bug('坏图 ' + u[1]); im.src = u[1]; } });
    if (document.documentElement.scrollWidth > innerWidth + 2) bug('页面横向溢出', document.documentElement.scrollWidth + ' > ' + innerWidth);
    const box = $('modal-box'); if (box && vis($('modal')) && box.scrollWidth > box.clientWidth + 3) bug('弹窗横向溢出', box.innerText.slice(0, 80) + ' ' + box.scrollWidth + '>' + box.clientWidth);
    const s = window.__engine && __engine.s; if (s) M.days = Math.max(M.days, s.sDay || 0);
  };
  const end = Date.now() + secs * 1000; let last = '', same = 0;
  while (Date.now() < end) {
    let L = [], where = '';
    const m = $('modal'), sy = $('sysbox'), ci = document.querySelector('.overlay-cine'), bt = document.querySelector('.overlay-battle');
    if (sy && !sy.hidden) { L = [$('sys-ok')]; where = 'sys'; }
    else if (ci && !ci.hidden) { L = [...ci.querySelectorAll('button')].filter(vis); if (!L.length) L = [ci]; where = 'cine'; }
    else if (bt && !bt.hidden) { L = [...bt.querySelectorAll('button:not([disabled])')].filter(vis); where = 'battle'; }
    else if (m && !m.hidden) { L = [...m.querySelectorAll('button:not([disabled]), [data-fx], .choice:not([disabled])')].filter(vis).filter(b => !/删除存档|Delete save|导出|导入|Export|Import|English|中文/.test(b.textContent)); if (!L.length) { bug('弹窗里没有能点的按钮', m.innerText.slice(0, 120)); m.hidden = true; } where = 'modal:' + (m.querySelector('.modal-title') || {}).innerText; }
    else if (!$('title-screen').hidden) { L = [$('btn-new')]; where = 'title'; M.games++; }
    else if (!$('gacha-screen').hidden) { L = [...$('gacha-screen').querySelectorAll('button:not([disabled])')].filter(vis); where = 'gacha'; }
    else {
      const r = Math.random();
      const acts = [...document.querySelectorAll('.act:not([disabled])')].filter(vis);
      if (r < 0.72 && acts.length) L = acts; else L = [...document.querySelectorAll('#game-screen button:not([disabled]), .member.click, .inv-cell, [data-tip], .iso-o.hot, [data-job], [data-fk] button')].filter(vis).filter(b => b.id !== 'btn-sound');
      where = 'main';
    }
    const b = pick(L); if (b) { try { b.click(); } catch (e) { bug('点击报错 ' + e.message, e.stack); } M.clicks++; }
    await zz(opt.wait || 45); scan();
    const sig = where + (b && b.textContent || '').slice(0, 20) + (window.__engine && __engine.s ? __engine.s.day + '/' + __engine.s.sDay + '/' + __engine.s.ap + '/' + __engine.s.slot : '');
    same = sig === last ? same + 1 : 0; last = sig; if (same > 60) { bug('可能卡住 ' + where, sig); same = 0; if (m) m.hidden = true; }
    if (window.__engine && __engine.busy && where === 'main') { M.busy = (M.busy || 0) + 1; if (M.busy > 120) { bug('引擎一直忙', sig); M.busy = 0; __engine.busy = false; } } else M.busy = 0;
  }
  return JSON.stringify({ clicks: M.clicks, games: M.games, days: M.days, bugs: M.bugs }, null, 1);
};
