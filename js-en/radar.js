/* 末日雷达：圆形扫描屏（Canvas）
 * 数据来自 engine.radarData()：地点、尸群、生命信号、空投、黑虎帮、天灾前锋……
 * 点一个光点可以看详情、直接出发。
 */
(function () {
  'use strict';
  const GI = window.GameIcons;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const KIND = {
    home:    { color: '#ffffff', name: 'Your base' },
    site:    { color: '#f0e4cf', name: 'Scavenge site' },
    store:   { color: '#f0e4cf', name: 'Store' },
    poi:     { color: '#ffffff', name: 'Location' },
    npc:     { color: '#ffe27a', name: 'Family & friends' },
    shelter: { color: '#8fd3ff', name: 'Base you can move to' },
    infect:  { color: '#ff5050', name: 'Infected' },
    horde:   { color: '#ff4040', name: 'Horde' },
    noise:   { color: '#9cc9c6', name: 'Static' },
    life:    { color: '#ffe066', name: 'Life signal' },
    drop:    { color: '#62f2ff', name: 'Airdrop' },
    cache:   { color: '#62f2ff', name: 'Hidden supplies' },
    gang:    { color: '#ff9a3c', name: 'Black Tiger Gang' },
    rescue:  { color: '#6fc0ff', name: 'Rescue point' },
    spy:     { color: '#ff5ad1', name: 'Suspicious signal' },
    front:   { color: '#ffb547', name: 'Disaster front' },
    threat:  { color: '#ff6a3d', name: 'Threat (can be cleared)' },
    faction: { color: '#c9a6ff', name: 'Faction' },
  };

  const st = { root: null, engine: null, onAct: null, cv: null, ctx: null, raf: 0, data: null, sel: null, hover: null, theta: 0, last: 0, size: 0, drift: {}, pts: [] };

  function build(el) {
    el.innerHTML = `<div class="radar-wrap">
      <div class="radar-left"><div class="radar-bezel"><canvas class="radar-cv"></canvas><div class="radar-glass"></div></div></div>
      <div class="radar-side"><div class="radar-head"></div><div class="radar-card"></div><div class="radar-legend"></div><div class="radar-feed"></div></div>
    </div>`;
    st.root = el;
    st.cv = el.querySelector('.radar-cv');
    st.ctx = st.cv.getContext('2d');
    st.cv.addEventListener('click', onClick);
    st.cv.addEventListener('mousemove', onMove);
    st.cv.addEventListener('mouseleave', () => { st.hover = null; st.cv.style.cursor = ''; });
    el.querySelector('.radar-card').addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
      if (st.onAct) st.onAct(b.dataset.act);
    });
  }

  function render(el, engine, onAct) {
    if (!engine || !engine.s) return;
    if (st.root !== el || !el.querySelector('.radar-cv')) build(el);
    st.engine = engine; st.onAct = onAct;
    st.data = engine.radarData();
    if (st.sel && !st.data.blips.some(b => b.id === st.sel)) st.sel = null;
    side();
    start();
  }

  function side() {
    const d = st.data; const root = st.root; if (!d || !root) return;
    const lvName = ['', 'Basic', 'Horde detection', 'Omniscient'][d.lv];
    root.querySelector('.radar-head').innerHTML = `<div class="rh-title">${GI.svg('radar-sweep')} Doomsday Radar <b>Lv${d.lv}</b> <small>${lvName}</small></div><div class="rh-note">${esc(d.note || '')}</div>`;
    const b = d.blips.find(x => x.id === st.sel);
    let card;
    if (!b) {
      card = `<div class="rc-empty">Tap a blip on the radar for details.<br>${d.phase === 'prep' ? 'Prep phase: stores, family homes and bases you can move to are all here. Tap one to go.' : 'Survival phase: scavenge sites, hordes, life signals, airdrops... tap one to go.'}</div>`;
      if (d.lv < 2 && d.phase !== 'prep') card += '<div class="rc-up">Radar level too low: distant hordes are just static.<br>Upgrade it in System Shop → "Intel" → "Doomsday Radar".</div>';
      else if (d.lv < 3 && d.phase !== 'prep') card += '<div class="rc-up">At level 3 (Omniscient) it also picks up hidden caches, disaster fronts and suspicious signals inside your base.</div>';
    } else {
      const K = KIND[b.kind] || KIND.site;
      const pid = window.GameGfx && window.GameGfx.picFor({ title: b.label });
      card = `${pid ? window.GameGfx.banner(pid, 'rc-pic') : ''}<div class="rc-name" style="--kc:${K.color}">${b.icon ? `<span class="rc-ic">${window.GameGfx ? window.GameGfx.emo(b.icon) : b.icon}</span>` : ''}${esc(b.label)}<small>${esc(K.name)}</small></div>
        ${b.stock != null ? `<div class="rc-stock"><i style="width:${Math.round(b.stock * 100)}%"></i></div>` : ''}
        ${(b.sub || []).map(t => `<div class="rc-sub">${esc(t)}</div>`).join('')}
        <div class="rc-acts">${(b.acts || []).map(a => `<button class="btn btn-sm ${a.disabled ? '' : 'btn-sys'}" data-act="${esc(a.id)}" ${a.disabled ? 'disabled' : ''}>${esc(a.label)}${a.desc ? `<small>${esc(a.desc)}</small>` : ''}${a.disabled && a.reason ? `<small class="why">${esc(a.reason)}</small>` : ''}</button>`).join('')}</div>`;
    }
    root.querySelector('.radar-card').innerHTML = card;
    const kinds = [...new Set(d.blips.map(x => x.kind))].filter(k => k !== 'noise');
    root.querySelector('.radar-legend').innerHTML = kinds.map(k => `<span><i style="background:${KIND[k].color}"></i>${KIND[k].name}</span>`).join('');
  }

  function feed(lines) {
    if (!st.root) return; const f = st.root.querySelector('.radar-feed'); if (!f) return;
    f.innerHTML = lines.map(([t, c]) => `<p class="l-${c || ''}">${esc(t)}</p>`).join('');
  }

  // ---------------- 动画 ----------------
  function start() { if (!st.raf) { st.last = performance.now(); st.raf = requestAnimationFrame(loop); } }
  function stop() { if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; }
  function visible() { return st.root && st.root.isConnected && st.root.offsetParent !== null && !document.hidden; }
  function loop(now) {
    st.raf = 0;
    if (!visible()) return;
    const dt = Math.min(0.1, (now - st.last) / 1000); st.last = now;
    st.theta = (st.theta + dt * 80) % 360;
    draw(dt);
    st.raf = requestAnimationFrame(loop);
  }

  function resize() {
    const cv = st.cv; const w = cv.clientWidth; if (!w) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); }
    st.size = w; st.dpr = dpr;
    return true;
  }

  function draw(dt) {
    if (!resize()) return;
    const c = st.ctx; const S = st.size; const R = S / 2; const cx = R, cy = R;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    c.clearRect(0, 0, S, S);
    c.save();
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
    // 底色
    const dis = st.data && st.data.dis;
    const bg = c.createRadialGradient(cx * 1.1, cy * 0.95, R * 0.05, cx, cy, R);
    if (dis === 'acid') { bg.addColorStop(0, '#7d9440'); bg.addColorStop(1, '#252c1c'); }
    else if (dis === 'cold') { bg.addColorStop(0, '#6fa3b8'); bg.addColorStop(1, '#1b2a40'); }
    else if (dis === 'heat') { bg.addColorStop(0, '#b5803f'); bg.addColorStop(1, '#3a2018'); }
    else { bg.addColorStop(0, '#2f8f8c'); bg.addColorStop(0.65, '#1d5560'); bg.addColorStop(1, '#15202f'); }
    c.fillStyle = bg; c.fillRect(0, 0, S, S);
    // 网格
    const step = S / 24;
    c.lineWidth = 1;
    for (let i = 0; i <= 24; i++) {
      c.strokeStyle = i % 4 === 0 ? 'rgba(190,240,235,.16)' : 'rgba(190,240,235,.08)';
      c.beginPath(); c.moveTo(i * step + 0.5, 0); c.lineTo(i * step + 0.5, S); c.stroke();
      c.beginPath(); c.moveTo(0, i * step + 0.5); c.lineTo(S, i * step + 0.5); c.stroke();
    }
    // 同心圆 & 十字 & 斜线
    c.strokeStyle = 'rgba(205,240,235,.45)'; c.lineWidth = 1.4;
    [0.16, 0.42, 0.68, 0.94].forEach(f => { c.beginPath(); c.arc(cx, cy, R * f, 0, Math.PI * 2); c.stroke(); });
    c.strokeStyle = 'rgba(205,240,235,.35)';
    c.beginPath(); c.moveTo(0, cy); c.lineTo(S, cy); c.moveTo(cx, 0); c.lineTo(cx, S); c.stroke();
    c.strokeStyle = 'rgba(205,240,235,.22)';
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.16, cy + Math.sin(a) * R * 0.16); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); }
    // 方位字
    c.fillStyle = 'rgba(220,250,245,.55)'; c.font = `${Math.max(9, S / 48)}px "Share Tech Mono", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
    [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, a]) => { const r = (a - 90) * Math.PI / 180; c.fillText(t, cx + Math.cos(r) * R * 0.975, cy + Math.sin(r) * R * 0.975); });
    // 扫描扇面（拖尾）
    const th = (st.theta - 90) * Math.PI / 180;
    const trail = 70; const slices = 36;
    for (let i = 0; i < slices; i++) {
      const a1 = th - (trail * Math.PI / 180) * (i / slices), a0 = th - (trail * Math.PI / 180) * ((i + 1) / slices);
      c.fillStyle = `rgba(130,235,225,${0.42 * Math.pow(1 - i / slices, 1.6)})`;
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a1); c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(235,250,245,.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(th) * R, cy + Math.sin(th) * R); c.stroke();
    // 光点
    st.pts = []; st.labs = [];
    const d = st.data;
    if (d) d.blips.forEach(b => drawBlip(c, b, cx, cy, R, dt));
    // 中心：据点
    c.fillStyle = '#ffffff'; c.shadowColor = '#c6f2ea'; c.shadowBlur = 10;
    c.fillRect(cx - 4, cy - 4, 8, 8); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.strokeRect(cx - 7.5, cy - 7.5, 15, 15);
    c.restore();
    // 内阴影
    const ish = c.createRadialGradient(cx, cy, R * 0.82, cx, cy, R);
    ish.addColorStop(0, 'rgba(0,0,0,0)'); ish.addColorStop(1, 'rgba(12,8,20,.6)');
    c.fillStyle = ish; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  }

  function age(b) { let a = st.theta - b.a; a = ((a % 360) + 360) % 360; return a; }

  function drawBlip(c, b, cx, cy, R, dt) {
    const K = KIND[b.kind] || KIND.site;
    if (b.drift) { st.drift[b.id] = Math.min(0.08, (st.drift[b.id] || 0) + b.drift * dt); }
    const shrink = 1 - (st.drift[b.id] || 0);
    const px = cx + b.x * R * 0.94 * shrink, py = cy + b.y * R * 0.94 * shrink;
    const ag = age(b);
    const glow = Math.max(0.3, 1 - ag / 320);
    const sel = st.sel === b.id, hov = st.hover === b.id;
    c.save();
    if (b.kind === 'front') {
      const r = (b.a - 90) * Math.PI / 180;
      c.strokeStyle = `rgba(255,181,71,${0.35 + 0.35 * glow})`; c.lineWidth = R * 0.05; c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy, R * 0.93, r - 0.35, r + 0.35); c.stroke();
      st.pts.push({ id: b.id, x: cx + Math.cos(r) * R * 0.9, y: cy + Math.sin(r) * R * 0.9, r: 18 });
      label(c, b.label, cx + Math.cos(r) * R * 0.8, cy + Math.sin(r) * R * 0.8, K.color, 1);
      c.restore(); return;
    }
    const size = b.kind === 'horde' ? 2.6 : b.kind === 'noise' || b.kind === 'infect' ? 2 : 3.6;
    c.globalAlpha = b.kind === 'noise' ? 0.25 + 0.3 * glow : 0.45 + 0.55 * glow;
    c.shadowColor = K.color; c.shadowBlur = 8 * glow + (sel ? 8 : 0);
    c.fillStyle = K.color;
    if (b.kind === 'drop' || b.kind === 'cache') { c.save(); c.translate(px, py); c.rotate(b.kind === 'cache' ? Math.PI / 4 : 0); c.fillRect(-4, -4, 8, 8); c.restore(); }
    else if (b.kind === 'gang') { c.beginPath(); c.moveTo(px, py - 6); c.lineTo(px + 6, py + 5); c.lineTo(px - 6, py + 5); c.closePath(); c.fill(); }
    else if (b.kind === 'rescue') { c.fillRect(px - 6, py - 1.8, 12, 3.6); c.fillRect(px - 1.8, py - 6, 3.6, 12); }
    else if (b.kind === 'shelter') { c.fillRect(px - 4, py - 4, 8, 8); }
    else if (b.kind === 'threat') { const p = 1 + Math.sin(performance.now() / 260) * 0.25; c.beginPath(); c.moveTo(px, py - 8 * p); c.lineTo(px + 7 * p, py); c.lineTo(px, py + 8 * p); c.lineTo(px - 7 * p, py); c.closePath(); c.fill(); c.globalAlpha = 1; c.fillStyle = '#1a0800'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', px, py + 0.5); }
    else if (b.kind === 'faction') { c.beginPath(); for (let i = 0; i < 6; i++) { const r = Math.PI / 3 * i; c[i ? 'lineTo' : 'moveTo'](px + Math.cos(r) * 6, py + Math.sin(r) * 6); } c.closePath(); c.fill(); }
    else { c.beginPath(); c.arc(px, py, size + (b.kind === 'life' || b.kind === 'spy' ? Math.sin(performance.now() / 200) * 1.2 + 1 : 0), 0, Math.PI * 2); c.fill(); }
    c.shadowBlur = 0;
    // 扫过时的波纹
    if (ag < 40 && b.kind !== 'noise' && b.kind !== 'infect') { c.globalAlpha = (1 - ag / 40) * 0.7; c.strokeStyle = K.color; c.lineWidth = 1; c.beginPath(); c.arc(px, py, 4 + ag / 3, 0, Math.PI * 2); c.stroke(); }
    // 库存环
    if (b.stock != null) { c.globalAlpha = 0.75; c.strokeStyle = b.stock > 0.45 ? '#c6f2ea' : b.stock > 0.2 ? '#ffe27a' : '#ff8a6a'; c.lineWidth = 1.6; c.beginPath(); c.arc(px, py, 6.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.05, b.stock)); c.stroke(); }
    c.globalAlpha = 1;
    // 选中框 [ ]
    if (sel || hov || b.kind === 'life' || b.kind === 'drop' || b.kind === 'cache' || b.kind === 'spy' || b.kind === 'threat') bracket(c, px, py, sel ? 13 : 11, sel ? 'rgba(255,255,255,.95)' : 'rgba(235,250,245,.6)');
    // 标签
    // 标签：选中/悬停一直显示；重要目标常亮；其他的在扫描线扫过时闪一下再淡出
    const important = ['gang', 'rescue', 'life', 'drop', 'cache', 'spy', 'threat', 'faction'].indexOf(b.kind) >= 0;
    const named = important || ['site', 'store', 'npc', 'shelter', 'poi'].indexOf(b.kind) >= 0;
    const la = sel || hov ? 1 : important ? 0.85 : named ? Math.max(0, 1 - ag / 110) : 0;
    if (la > 0.02) label(c, b.label, px, py + 12, K.color, la, important || sel || hov, py);
    c.restore();
    if (b.kind !== 'noise') st.pts.push({ id: b.id, x: px, y: py, r: b.kind === 'horde' || b.kind === 'infect' ? 9 : 13 });
  }
  function bracket(c, x, y, h, col) {
    const k = h * 0.45; c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { c.moveTo(x + sx * h, y + sy * h - sy * k); c.lineTo(x + sx * h, y + sy * h); c.lineTo(x + sx * h - sx * k, y + sy * h); });
    c.stroke();
  }
  // py：光点的位置。常亮的标签互相避让：下面有别的标签就放到上面，再不行就继续往下挪
  function label(c, t, x, y, col, a, keep, py) {
    c.globalAlpha = a; c.font = `${Math.max(10, st.size / 46)}px "Noto Sans SC", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillStyle = 'rgba(18,12,26,.8)'; const w = c.measureText(t).width + 6, h = Math.max(12, st.size / 40);
    if (py != null && st.labs) {
      const free = yy => !st.labs.some(l => Math.abs(l[0] - x) < (l[2] + w) / 2 && Math.abs(l[1] - yy) < h);
      const at = [y, py - 13 - h, y + h + 1, py - 14 - 2 * h].find(free); if (at != null) y = at; else if (!keep) return;
      if (keep) st.labs.push([x, y, w]);
    }
    c.fillRect(x - w / 2, y - 1, w, h);
    c.fillStyle = col; c.fillText(t, x, y);
    c.globalAlpha = 1;
  }

  function hit(e) {
    const r = st.cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 1e9;
    st.pts.forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (d < p.r && d < bd) { bd = d; best = p; } });
    return best;
  }
  function onClick(e) {
    const p = hit(e); st.sel = p ? p.id : null;
    if (window.GameAudio) window.GameAudio.play('click');
    side();
  }
  function onMove(e) { const p = hit(e); st.hover = p ? p.id : null; st.cv.style.cursor = p ? 'pointer' : ''; }

  window.GameRadar = { render, stop, feed, select: id => { st.sel = id; side(); } };
})();
