/* 夜袭塔防画面：画出丧尸、守卫、工事，玩家可以点丧尸精准射击、扔燃烧瓶、紧急加固、强光致盲 */
(function () {
  'use strict';
  const B = window.GameBattle;
  const A = window.GameAudio;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PREF = 'doomsday_autobattle';
  const getAuto = () => { try { return localStorage.getItem(PREF) === '1'; } catch (e) { return false; } };
  const setAuto = v => { try { localStorage.setItem(PREF, v ? '1' : '0'); } catch (e) { /* 忽略 */ } };

  let root = null;
  function ensureDom() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'battle'; root.className = 'overlay overlay-battle'; root.hidden = true;
    root.innerHTML = `\n <div class="bt-wrap">\n <div class="bt-head">\n <div class="bt-title" id="bt-title">Night 1</div>\n <div class="bt-wall"><span>🧱 Walls</span><div class="bt-bar"><div id="bt-wallfill"></div></div><b id="bt-walltxt"></b></div>\n <div class="bt-left" id="bt-left"></div>\n <div class="bt-speed"><button class="btn btn-sm" data-sp="1">×1</button><button class="btn btn-sm" data-sp="2">×2</button><button class="btn btn-sm" data-sp="4">×4</button><button class="btn btn-sm" id="bt-skip">⏩ Skip</button></div>\n </div>\n <canvas id="bt-canvas"></canvas>\n <div class="bt-skills" id="bt-skills"></div>\n <div class="bt-tip" id="bt-tip">Tap a zombie for a precise shot</div>\n <div class="bt-panel" id="bt-panel" hidden></div>\n </div>`;
    document.body.appendChild(root);
    return root;
  }

  function toastTD(t) { const tip = document.getElementById('bt-tip'); if (tip) { tip.textContent = t; setTimeout(() => { tip.textContent = 'Tap a zombie for a precise shot'; }, 1500); } }
  function open(p) {
    ensureDom();
    if (window.__INSTANT) return Promise.resolve(B.auto(p));
    return new Promise(resolve => {
      root.hidden = false;
      const $ = id => root.querySelector('#' + id);
      const canvas = $('bt-canvas'); const ctx = canvas.getContext('2d');
      const b = new B(p);
      let speed = 2, mode = 'snipe', ended = false, raf = 0, last = 0, acc = 0;
      $('bt-title').textContent = `${p.king ? '👑 Final Night · ' : p.tide ? '🌊 Horde · ' : ''} Day ${p.night} · Night`;

      // ---------- 开战前 ----------
      const panel = $('bt-panel');
      const forecast = p.radar ? `📡 Radar: zombie strength about ${p.str}` : 'Zombie strength: unknown (the Doomsday Radar can detect it)';
      panel.hidden = false;
      panel.innerHTML = `<div class="bt-ptitle">${p.king ? '👑 THE ZOMBIE KING IS COMING 👑' : p.tide ? '⚠ HORDE INCOMING ⚠' : '🧟 Night Attack'}</div>${p.king ? '<div class="bt-ptext bad">The Zombie King (420 HP) shows up mid-horde. Focus fire!</div>' : ''}${p.allyHelp ? `<div class="bt-ptext">🤝 Allies sent help (defense +${p.allyHelp})</div>` : ''}\n <div class="bt-ptext">${esc(forecast)}<br>Our defense ${p.def} (walls ${Math.round(p.wall)} · ${p.defenders.length} on watch · barbed wire ${p.wire}) ${p.logs ? ' · 🪵Log traps ×' + p.logs : ''}${p.flamer ? ' · 🔥Flame vent' : ''}${p.dark ? '<br><span class="bad">⚠ No power: pitch dark, accuracy drops</span>' : ''}</div>\n <div class="bt-defs">${p.defenders.map(d => `<span class="chip">${d.icon}${esc(d.name)}${d.weapon || ''} ${Math.round(d.power)}</span>`).join('')}</div>\n <div class="bt-pbtns"><button class="btn btn-danger" id="bt-go">⚔️ Command it myself</button><button class="btn" id="bt-auto">⏩ Auto-resolve</button></div>\n <label class="bt-check"><input type="checkbox" id="bt-always" ${getAuto() ? 'checked' : ''}> Always auto-resolve from now on (you can change this in the menu)</label>`;
      $('bt-always').onchange = e => setAuto(e.target.checked);
      $('bt-go').onclick = () => { setAuto(false); panel.hidden = true; A.play('night'); A.ambient('battle'); start(); };
      $('bt-auto').onclick = () => { panel.hidden = true; finishNow(); };
      // 「以后都自动结算」：等下面的画布变量都声明完再结算（以前在这里直接结算会报错，把夜晚卡死）
      if (getAuto()) { panel.hidden = true; Promise.resolve().then(finishNow); }

      // ---------- 画布 ----------
      let W = 1000, houseX = 0; const H = 520;
      function resize() {
        const r = canvas.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
        W = r.width < 640 ? 620 : 1000; houseX = X(B.K.wallX);
        canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.width * H / W * dpr);
        canvas.style.height = (r.width * H / W) + 'px';
      }
      const X = x => 40 + x / 100 * (W - 60);
      resize(); window.addEventListener('resize', resize);
      const LY = l => 175 + l * 115;
      const G = window.GameArt;
      const TS = 58;            // 地砖尺寸
      const decals = [];        // 血迹、尸体（整场战斗保留）
      let bg = null, bgW = 0;
      const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
      const tile = (c, k, x, y, w, h) => { const im = G.img(k); if (im) c.drawImage(im, x, y, w || TS, h || TS); };

      // 静态背景画一次：三种据点三种战场
      function buildBg() {
        bg = document.createElement('canvas'); bg.width = W; bg.height = H; bgW = W;
        const c = bg.getContext('2d');
        const kind = p.shelter || 'apartment';
        const fillTiles = (keys, x0, y0, x1, y1, seed) => { for (let y = y0; y < y1; y += TS) for (let x = x0; x < x1; x += TS) tile(c, keys[Math.floor(rnd(x * 7 + y * 3 + (seed || 0)) * keys.length)], x, y, TS, Math.min(TS, y1 - y)); };
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (kind === 'farmhouse') {
          // 山村：田埂、麦田、石墙
          fillTiles(['t1', 't2', 't3'], 0, 0, W, H, 4);
          for (let l = 0; l < 3; l++) fillTiles(l === 1 ? ['t5', 't6'] : ['t6', 't5', 't1'], houseX, LY(l) - 50, W, LY(l) + 50, 11 + l);
          c.fillStyle = '#d8b44a55'; for (let i = 0; i < 260; i++) c.fillRect(houseX + rnd(i) * (W - houseX), 118 + rnd(i + 7) * 340, 2, 7);
          for (let i = 0; i < 6; i++) tile(c, 't181', houseX + 80 + i * (W - houseX - 100) / 6, i % 2 ? 22 : 470, 60, 60);
          fillTiles(['t13', 't14', 't15'], -10, 100, houseX - 8, H, 6);
        } else if (kind === 'factory') {
          // 厂区：水泥地、集装箱
          fillTiles(['t86', 't93', 't86'], 0, 0, W, H, 8);
          fillTiles(['t7', 't8', 't9', 't10'], houseX, 118, W, 462, 8);
          [['#7a3a2a', 0.35, 30], ['#2a5d8f', 0.7, 24], ['#3a6a3a', 0.55, 470], ['#8a6a2a', 0.88, 468]].forEach(([col, fx, y]) => {
            const x = houseX + fx * (W - houseX); c.fillStyle = '#0007'; c.fillRect(x - 56, y - 16, 120, 44); c.fillStyle = col; c.fillRect(x - 60, y - 20, 120, 42);
            c.strokeStyle = '#0005'; for (let k = 0; k < 10; k++) { c.beginPath(); c.moveTo(x - 60 + k * 12, y - 20); c.lineTo(x - 60 + k * 12, y + 22); c.stroke(); }
          });
          fillTiles(['t7', 't8', 't9', 't10'], -10, 100, houseX - 8, H, 12);
        } else if (kind === 'boat') {
          // 江面：丧尸从岸边涉水过来
          const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#2a5a7a'); g.addColorStop(1, '#173b57');
          c.fillStyle = g; c.fillRect(0, 0, W, H);
          c.strokeStyle = '#ffffff22'; c.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = rnd(i) * W, y = rnd(i + 3) * H; c.beginPath(); c.arc(x, y, 14, 0.2, 2.6); c.stroke(); }
          c.lineWidth = 1;
          fillTiles(['t5', 't6'], W - 70, 0, W, H, 2);
          c.fillStyle = '#ffffffaa'; c.font = 'bold 13px sans-serif'; c.fillText('Riverbank', W - 36, 30);
          fillTiles(['t42', 't43', 't44', 't45'], -10, 100, houseX - 8, H, 14);
        } else if (kind === 'tower') {
          // 楼梯间：一层层台阶往下
          c.fillStyle = '#26272b'; c.fillRect(0, 0, W, H);
          fillTiles(['t7', 't8', 't9', 't10'], houseX, 118, W, 462, 3);
          for (let x = houseX + 40; x < W; x += 26) { c.fillStyle = (Math.floor(x / 26) % 2) ? '#00000022' : '#ffffff0d'; c.fillRect(x, 118, 13, 344); }
          c.fillStyle = '#3d4046'; c.fillRect(0, 100, W, 18); c.fillRect(0, 462, W, 58);
          c.fillStyle = '#ffffff88'; c.font = 'bold 13px sans-serif'; c.fillText('↓ 31 F', W - 60, 112);
          fillTiles(['t97', 't98', 't99'], -10, 100, houseX - 8, H, 5);
        } else if (kind === 'villa') {
          // 院子草坪 + 中间土路 + 两边树
          fillTiles(['t1', 't2', 't1', 't3'], 0, 0, W, H);
          fillTiles(['t5', 't6'], houseX, LY(1) - 40, W, LY(1) + 40, 3);
          for (let i = 0; i < 7; i++) tile(c, i % 2 ? 't183' : 't181', houseX + 60 + i * (W - houseX - 80) / 7 + rnd(i) * 30, i % 2 ? 18 : 462, 64, 64);
          c.strokeStyle = '#8a5a2e'; c.lineWidth = 6; c.beginPath(); c.moveTo(W - 30, 0); c.lineTo(W - 30, H); c.stroke();
          c.fillStyle = '#ffffffaa'; c.font = 'bold 13px sans-serif'; c.fillText('Fields outside the yard', W - 90, 40);
          fillTiles(['t97', 't98', 't99', 't100'], -10, 100, houseX - 8, H);
        } else if (kind === 'bunker') {
          // 混凝土坡道隧道
          c.fillStyle = '#1b1c1f'; c.fillRect(0, 0, W, H);
          fillTiles(['t7', 't8', 't9', 't10'], houseX, 112, W, 466, 5);
          c.fillStyle = '#2c2e32'; c.fillRect(0, 0, W, 112); c.fillRect(0, 466, W, H - 466);
          c.fillStyle = '#0f1012'; c.fillRect(0, 104, W, 8); c.fillRect(0, 466, W, 8);
          for (let x = 0; x < W; x += 36) { c.fillStyle = (x / 36) % 2 ? '#e0b43a' : '#17130a'; c.fillRect(x, 100, 18, 4); c.fillRect(x + 18, 474, 18, 4); }
          for (let x = houseX + 80; x < W; x += 160) { c.fillStyle = '#3d4046'; c.fillRect(x - 14, 40, 28, 40); c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(x, 92, 7, 0, 7); c.fill(); }
          c.fillStyle = '#ffffff88'; c.font = 'bold 14px sans-serif'; c.fillText('↑ Surface exit', W - 80, 30);
          fillTiles(['t7', 't8', 't9', 't10'], -10, 100, houseX - 8, H, 9);
          for (let i = 0; i < 5; i++) { c.fillStyle = '#7a6a4a'; c.beginPath(); c.ellipse(houseX - 46, 130 + i * 70, 20, 12, 0, 0, 7); c.fill(); c.strokeStyle = '#4a3a2a'; c.stroke(); }
        } else {
          // 老小区楼下：上面一排居民楼，马路停着车，下面是绿化带
          c.fillStyle = '#2b2b2e'; c.fillRect(0, 0, W, H);
          for (let x = houseX + 10; x < W; x += 150) {
            c.fillStyle = '#4a4440'; c.fillRect(x, 4, 130, 92); c.fillStyle = '#5c5550'; c.fillRect(x + 6, 10, 118, 80);
            for (let i = 0; i < 8; i++) { c.fillStyle = rnd(x + i) > 0.7 ? '#ffd36a55' : '#151517'; c.fillRect(x + 14 + (i % 4) * 27, 18 + Math.floor(i / 4) * 36, 18, 22); }
          }
          c.fillStyle = '#6d6d70'; c.fillRect(0, 100, W, 18); c.fillRect(0, 458, W, 10);
          fillTiles(['t86', 't86', 't93'], 0, 118, W, 458, 1);
          for (let x = 0; x < W; x += TS) tile(c, rnd(x + 3) > 0.5 ? 't2' : 't1', x, H - TS + 6);
          c.strokeStyle = '#e8c84a88'; c.lineWidth = 3; c.setLineDash([26, 26]);
          [LY(0) + 57, LY(1) + 57].forEach(y => { c.beginPath(); c.moveTo(houseX + 20, y); c.lineTo(W, y); c.stroke(); });
          c.setLineDash([]); c.lineWidth = 1;
          // 路边的废弃汽车
          [[0.62, LY(0) - 36, '#7a3a2a'], [0.86, LY(2) + 22, '#2a5d8f'], [0.4, LY(2) + 26, '#555']].forEach(([fx, y, col]) => {
            const x = houseX + fx * (W - houseX);
            c.fillStyle = '#0006'; c.fillRect(x - 38, y - 14, 84, 36); c.fillStyle = col; c.fillRect(x - 42, y - 18, 84, 34); c.fillStyle = '#9cc6ef88'; c.fillRect(x + 8, y - 14, 18, 26); c.fillRect(x - 30, y - 14, 12, 26);
          });
          for (let i = 0; i < 4; i++) tile(c, 't181', houseX + 120 + i * 210, 470, 56, 56);
          fillTiles(['t7', 't8', 't9', 't10'], -10, 100, houseX - 8, H, 2);
          for (let i = 0; i < 6; i++) { c.fillStyle = '#4a5a6a'; c.fillRect(10 + (i % 3) * 30, 140 + Math.floor(i / 3) * 24, 24, 18); }
        }
        c.fillStyle = '#1b1b1e'; c.fillRect(0, 92, houseX, 12);
        c.fillStyle = '#ffffffcc'; c.font = 'bold 15px sans-serif';
        c.fillText({ bunker: 'Civil-defense bunker', villa: 'Suburban yard', farmhouse: 'Old village house', factory: 'Factory floor', boat: 'Boat deck', tower: 'Penthouse hallway' }[kind] || 'Stairwell', houseX / 2 - 4, 76);
      }

      function drawWall() {
        const wf = b.wall / b.wallMax;
        const kind = p.shelter || 'apartment';
        if (b.breached) {
          for (let y = 106; y < H; y += 40) tile(ctx, 't' + (289 + Math.floor(rnd(y) * 5)), houseX - 22, y, 40, 40);
          return;
        }
        if (kind === 'farmhouse') {
          for (let y = 104; y < H; y += 26) { ctx.fillStyle = `hsl(30,6%,${34 + wf * 18 + (y % 52 ? 4 : 0)}%)`; ctx.fillRect(houseX - 20, y, 26, 24); ctx.strokeStyle = '#0006'; ctx.strokeRect(houseX - 20, y, 26, 24); }
        } else if (kind === 'factory') {
          for (let y = 104; y < H; y += 10) { ctx.fillStyle = (y / 10) % 2 ? `hsl(210,6%,${36 + wf * 16}%)` : `hsl(210,6%,${28 + wf * 16}%)`; ctx.fillRect(houseX - 20, y, 28, 10); }
        } else if (kind === 'boat') {
          ctx.fillStyle = `hsl(28,45%,${18 + wf * 14}%)`; ctx.fillRect(houseX - 24, 100, 30, H - 100);
          for (let y = 100; y < H; y += 18) { ctx.fillStyle = '#0004'; ctx.fillRect(houseX - 24, y, 30, 2); }
        } else if (kind === 'tower') {
          ctx.fillStyle = `hsl(0,30%,${22 + wf * 14}%)`; ctx.fillRect(houseX - 18, 104, 22, H - 104);
          [[LY(0), '#6a4322'], [LY(1), '#7a4f2a'], [LY(2), '#6a4322']].forEach(([y, col]) => { ctx.fillStyle = col; ctx.fillRect(houseX - 30, y - 22, 26, 44); });
        } else if (kind === 'villa') {
          // 木栅栏
          for (let y = 104; y < H; y += 22) { ctx.fillStyle = wf > 0.5 ? '#9a6a38' : '#6a4422'; ctx.fillRect(houseX - 14, y, 12, 18); ctx.fillStyle = '#5a3a1e'; ctx.fillRect(houseX - 14, y, 12, 3); }
          ctx.fillStyle = '#7a4e26'; ctx.fillRect(houseX - 20, 104, 24, 6); ctx.fillRect(houseX - 20, H - 10, 24, 6);
        } else if (kind === 'bunker') {
          // 防爆门
          ctx.fillStyle = `hsl(210,8%,${28 + wf * 20}%)`; ctx.fillRect(houseX - 22, 104, 30, H - 104);
          for (let y = 110; y < H; y += 60) { ctx.fillStyle = '#e0b43a'; ctx.fillRect(houseX - 22, y, 30, 5); }
          ctx.strokeStyle = '#0008'; ctx.lineWidth = 2; ctx.strokeRect(houseX - 22, 104, 30, H - 104); ctx.lineWidth = 1;
        } else {
          for (let y = 104; y < H; y += 32) tile(ctx, wf > 0.66 ? 't69' : wf > 0.33 ? 't70' : 't71', houseX - 18, y, 26, 32);
          ctx.fillStyle = '#6d757e'; ctx.fillRect(houseX - 20, LY(1) - 40, 14, 80);
          tile(ctx, 't129', houseX - 34, LY(1) - 30, 34, 34);
        }
        if (wf < 0.66) { ctx.strokeStyle = '#000c'; ctx.lineWidth = 2; for (let i = 0; i < (1 - wf) * 10; i++) { const y = 120 + rnd(i + 9) * 330; ctx.beginPath(); ctx.moveTo(houseX - 16, y); ctx.lineTo(houseX - 4, y + 14); ctx.lineTo(houseX + 6, y + 6); ctx.stroke(); } ctx.lineWidth = 1; }
      }

      function sprite(im, x, y, rot, scale) {
        if (!im) return;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
        ctx.drawImage(im, -im.width / 2, -im.height / 2); ctx.restore();
      }
      function shadow(x, y, r) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, r, r * 0.8, 0, 0, 7); ctx.fill(); }

      const ZT = { walker: null, runner: ['#7dff5a', 0.28], brute: ['#4a0c0c', 0.4], mutant: ['#b01cff', 0.42], king: ['#ffc21a', 0.5] };
      function zImg(z) {
        if (z.hitT > 0) return G.tint('zombie_hold', '#ffffff', 0.75);
        const t = ZT[z.type]; return t ? G.tint('zombie_hold', t[0], t[1]) : G.img('zombie_hold');
      }

      function draw() {
        const sc = canvas.width / W; ctx.setTransform(sc, 0, 0, sc, 0, 0);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (!bg || bgW !== W) buildBg();
        ctx.drawImage(bg, 0, 0);
        // 地上的血迹和尸体
        decals.forEach(d => {
          ctx.globalAlpha = 0.85; sprite(G.tint('t320', '#5a0000', 0.85), d.x, d.y, d.r, d.s);
          ctx.globalAlpha = 0.55; sprite(G.tint('zombie_stand', '#000', 0.35), d.x, d.y, d.r + 1.4, d.zs); ctx.globalAlpha = 1;
        });
        // 铁丝网
        b.traps.forEach(t => {
          const x = X(t.x), y = LY(t.lane);
          if (t.kind === 'spike') { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 14, y - 30, 28, 60); ctx.fillStyle = '#c9cdd2'; for (let i = 0; i < 12; i++) { ctx.beginPath(); const px = x - 10 + (i % 3) * 10, py = y - 26 + Math.floor(i / 3) * 15; ctx.moveTo(px, py); ctx.lineTo(px + 3, py + 7); ctx.lineTo(px - 3, py + 7); ctx.fill(); } return; }
          ctx.strokeStyle = '#9aa0a6'; ctx.lineWidth = 2; ctx.beginPath();
          for (let i = 0; i <= 10; i++) { const yy = y - 50 + i * 10; ctx.lineTo(x + (i % 2 ? 10 : -10), yy); } ctx.stroke();
          ctx.strokeStyle = '#5c6166'; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const yy = y - 50 + i * 10; ctx.lineTo(x + (i % 2 ? -8 : 8), yy); } ctx.stroke(); ctx.lineWidth = 1;
        });
        // 拒马
        b.barriers.forEach(br => {
          if (br.hp <= 0) return;
          const x = X(br.x), y = LY(br.lane);
          ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 6;
          for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x - 14, y - 40 + k * 30); ctx.lineTo(x + 14, y - 14 + k * 30); ctx.moveTo(x + 14, y - 40 + k * 30); ctx.lineTo(x - 14, y - 14 + k * 30); ctx.stroke(); }
          ctx.lineWidth = 1; ctx.fillStyle = '#000a'; ctx.fillRect(x - 18, y - 56, 36, 5); ctx.fillStyle = '#c99062'; ctx.fillRect(x - 18, y - 56, 36 * br.hp / br.maxHp, 5);
        });
        // 燃烧陷阱
        b.firetraps.forEach(ft => { if (!ft.armed) return; const x = X(ft.x), y = LY(ft.lane); ctx.fillStyle = '#5a1a0a'; ctx.beginPath(); ctx.arc(x, y + 20, 12, 0, 7); ctx.fill(); ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#ffb347'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('Oil', x, y + 21); });
        drawWall();
        // 火焰
        b.fires.forEach(f => {
          const fx = X(f.x), fy = LY(f.lane);
          for (let i = 0; i < 3; i++) {
            const rg = ctx.createRadialGradient(fx, fy, 4, fx, fy, 70 + i * 25 + Math.sin(b.t * 18 + i) * 8);
            rg.addColorStop(0, 'rgba(255,230,120,.8)'); rg.addColorStop(0.4, 'rgba(255,120,20,.45)'); rg.addColorStop(1, 'rgba(255,40,0,0)');
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(fx, fy, 120, 0, 7); ctx.fill();
          }
        });
        // 守卫
        b.defenders.forEach(d => {
          if (d.turret) {
            const tx = houseX - 34, ty = LY(1) + 44; d._x = tx; d._y = ty;
            ctx.fillStyle = '#3a3d42'; ctx.fillRect(tx - 16, ty - 16, 32, 32); ctx.strokeStyle = '#111'; ctx.strokeRect(tx - 16, ty - 16, 32, 32);
            ctx.save(); ctx.translate(tx, ty); ctx.rotate(d.aim || 0); ctx.fillStyle = d.dry ? '#666' : '#c9a36a'; ctx.fillRect(0, -3, 26, 6); ctx.fillRect(14, -12, 4, 24); ctx.restore();
            return;
          }
          const dx = Math.max(22, houseX - 52 - d.slot * 32 - (d.lane % 2) * 8), dy = LY(d.lane) - 18 + d.slot * 16;
          d._x = dx; d._y = dy;
          const im = G.img(`${G.skinOf(d.npc ? d : (d.isPlayer ? null : d), d.uid)}_${G.poseOf(d.wkey)}`) || G.img('survivor1_stand');
          shadow(dx, dy, 15);
          sprite(im, dx, dy, d.aim || 0, 1.25);
          if (d.isPlayer) { ctx.fillStyle = '#ffd36a'; ctx.beginPath(); ctx.moveTo(dx, dy - 30); ctx.lineTo(dx - 6, dy - 40); ctx.lineTo(dx + 6, dy - 40); ctx.fill(); }
        });
        // 丧尸
        b.zombies.slice().sort((a, c) => a.lane - c.lane).forEach(z => {
          const T = B.TYPES[z.type]; const zx = X(z.x), zy = LY(z.lane) + z.jitter * 50;
          const s = 1.25 * T.size;
          const wob = Math.sin(b.t * (z.type === 'runner' ? 14 : 7) + z.id) * 0.18 + (z.atWall ? Math.sin(b.t * 30) * 0.12 : 0);
          shadow(zx, zy, 14 * T.size);
          if (b.stun > 0) ctx.globalAlpha = 0.6;
          sprite(zImg(z), zx, zy, Math.PI + wob, s);
          ctx.globalAlpha = 1;
          if (z.slowed) { ctx.strokeStyle = '#3fb6ffaa'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(zx, zy, 24 * T.size, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
          if (z.hp < z.maxHp) {
            const bw = 30 * T.size; ctx.fillStyle = '#000a'; ctx.fillRect(zx - bw / 2, zy - 30 * T.size, bw, 5);
            ctx.fillStyle = z.type === 'mutant' || z.type === 'king' ? '#ff3b3b' : '#e0c040'; ctx.fillRect(zx - bw / 2, zy - 30 * T.size, bw * Math.max(0, z.hp / z.maxHp), 5);
          }
        });
        // 特效
        b.fx.forEach(f => {
          if (f.k === 'shot' && f.from._x) {
            const tx = X(f.x), ty = LY(f.lane);
            f.from.aim = Math.atan2(ty - f.from._y, tx - f.from._x);
            ctx.strokeStyle = f.ammo === 'bolts' ? `rgba(200,160,100,${Math.min(1, f.t * 8)})` : f.ok ? `rgba(255,235,140,${Math.min(1, f.t * 8)})` : `rgba(180,180,180,${f.t * 5})`; ctx.lineWidth = f.ammo === 'ammo' ? 3 : 2;
            ctx.beginPath(); ctx.moveTo(f.from._x + Math.cos(f.from.aim) * 24, f.from._y + Math.sin(f.from.aim) * 24); ctx.lineTo(tx, ty); ctx.stroke(); ctx.lineWidth = 1;
            if (f.t > 0.08) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(f.from._x + Math.cos(f.from.aim) * 26, f.from._y + Math.sin(f.from.aim) * 26, 5, 0, 7); ctx.fill(); }
          } else if (f.k === 'swing' && f.from._x) {
            const tx = X(f.x), ty = LY(f.lane); f.from.aim = Math.atan2(ty - f.from._y, tx - f.from._x);
            ctx.strokeStyle = `rgba(255,255,255,${f.t * 4})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(tx + 14, ty, 26, Math.PI * 0.6 + (0.2 - f.t) * 8, Math.PI * 1.4 + (0.2 - f.t) * 8); ctx.stroke(); ctx.lineWidth = 1;
          } else if (f.k === 'dry' && f.from._x) {
            ctx.fillStyle = `rgba(255,120,120,${Math.min(1, f.t)})`; ctx.font = 'bold 14px sans-serif'; ctx.fillText(f.ammo === 'bolts' ? 'Out of bolts!' : 'Out of ammo!', f.from._x, f.from._y - 34 - (1.6 - f.t) * 10);
          } else if (f.k === 'spark') {
            ctx.strokeStyle = `rgba(255,230,80,${f.t * 4})`; ctx.lineWidth = 2; ctx.beginPath(); const sx = houseX + 4, sy = LY(f.lane) + (Math.random() - 0.5) * 60; ctx.moveTo(sx, sy - 14); ctx.lineTo(sx + 8, sy - 4); ctx.lineTo(sx - 4, sy + 2); ctx.lineTo(sx + 6, sy + 14); ctx.stroke(); ctx.lineWidth = 1;
          } else if (f.k === 'break') {
            ctx.fillStyle = `rgba(201,144,98,${f.t})`; for (let k = 0; k < 6; k++) ctx.fillRect(X(f.x) + (k - 3) * 8, LY(f.lane) - 20 + (0.8 - f.t) * 40 * (k % 2 ? 1 : -1), 6, 3);
          } else if (f.k === 'charge') { ctx.fillStyle = `rgba(255,60,60,${f.t * 0.5})`; ctx.fillRect(houseX - 20, 100, 140, H - 100);
          } else if (f.k === 'dmg' && (f.kind === 'snipe' || f.kind === 'shot' || f.kind === 'melee')) {
            ctx.fillStyle = f.kind === 'snipe' ? '#ff5050' : '#ffe9a0'; ctx.font = `bold ${f.kind === 'snipe' ? 26 : 15}px sans-serif`;
            ctx.fillText('-' + f.n, X(f.x) + 10, LY(f.lane) - 36 - (0.7 - f.t) * 50);
          } else if (f.k === 'die') {
            if (!f._done) { f._done = true; decals.push({ x: X(f.x) + (Math.random() - 0.5) * 20, y: LY(f.lane) + (Math.random() - 0.5) * 50, r: Math.random() * 6, s: 0.8 + Math.random() * 0.5, zs: 1.2 }); if (decals.length > 60) decals.shift(); }
          } else if (f.k === 'boom') {
            ctx.fillStyle = `rgba(255,200,80,${f.t})`; ctx.beginPath(); ctx.arc(X(f.x), LY(f.lane), 110 * (1 - f.t), 0, 7); ctx.fill();
          } else if (f.k === 'flash') { ctx.fillStyle = `rgba(255,255,255,${f.t})`; ctx.fillRect(0, 0, W, H); }
          else if (f.k === 'repair') { ctx.fillStyle = `rgba(95,211,138,${f.t * 0.6})`; ctx.fillRect(houseX - 24, 100, 36, H - 100); }
          else if (f.k === 'breach') { ctx.fillStyle = `rgba(255,0,0,${f.t * 0.25})`; ctx.fillRect(0, 0, W, H); }
        });
        // 夜色：在暗层上挖出光照
        drawNight();
        if (b.breached) { ctx.fillStyle = '#ff3b3b'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('⚠ THE LINE IS BROKEN!', W / 2, 150); }
      }

      let night = null;
      function drawNight() {
        if (!night || night.width !== W) { night = document.createElement('canvas'); night.width = W; night.height = H; }
        const n = night.getContext('2d');
        n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, W, H);
        n.fillStyle = p.dark ? 'rgba(2,3,12,.86)' : 'rgba(4,6,20,.6)'; n.fillRect(0, 0, W, H);
        n.globalCompositeOperation = 'destination-out';
        const hole = (x, y, r, a) => { const g = n.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.beginPath(); n.arc(x, y, r, 0, 7); n.fill(); };
        if (!p.dark) {
          hole(houseX / 2, 300, 260, 0.9);
          b.defenders.forEach(d => { if (!d._x) return; const a = d.aim || 0; for (let i = 1; i <= 4; i++) hole(d._x + Math.cos(a) * i * 70, d._y + Math.sin(a) * i * 70, 40 + i * 18, 0.55); });
        } else hole(houseX / 2, 300, 120, 0.5);
        if (!p.dark && p.shelter === 'bunker') for (let x = houseX + 80; x < W; x += 160) hole(x, 120, 120, 0.7);
        if (p.shelter !== 'bunker' && p.shelter !== 'villa') for (let x = houseX + 140; x < W; x += 300) hole(x, 112, 110, 0.45);
        if (p.shelter === 'villa') hole(W - 100, 50, 260, 0.35);
        if (p.searchlight) for (let i = 1; i <= 6; i++) hole(houseX + i * 110, LY(1), 70 + i * 10, 0.75);
        b.fires.forEach(f => hole(X(f.x), LY(f.lane), 170, 1));
        b.fx.forEach(f => { if (f.k === 'shot' && f.from._x && f.t > 0.06) hole(f.from._x + 26, f.from._y, 50, 0.7); });
        ctx.drawImage(night, 0, 0);
      }

      function hud() {
        const wf = b.wall / b.wallMax;
        $('bt-wallfill').style.width = (wf * 100) + '%';
        $('bt-wallfill').className = wf < 0.3 ? 'low' : wf < 0.6 ? 'mid' : '';
        $('bt-walltxt').textContent = `${Math.ceil(b.wall)}/${b.wallMax}`;
        $('bt-left').textContent = `🧟 ${b.zombies.length + b.queue.length} / ${b.total} · Kills ${b.kills}${p.ammo && (p.ammo.bolts || p.ammo.ammo) ? ` · 🏹${b.ammo.bolts} 🔫${b.ammo.ammo}` : ''}`;
        $('bt-skills').innerHTML = [
          ['snipe', '🎯', 'Precise shot', b.charges],
          ['charge', '🪓', 'Charge out', b.charges2],
          ['molotov', '🔥', b.fireballs > 0 ? 'Fireball/Molotov' : 'Molotov', b.molotovs],
          ['repair', '🪵', 'Emergency repair', b.boards],
          ['flash', '🔦', 'Flashbang', b.flashes],
        ].map(([k, ic, nm, n]) => `<button class="bt-skill ${mode === k ? 'on' : ''}" data-k="${k}" ${n <= 0 || ended ? 'disabled' : ''}><span>${ic}</span>${nm}<b>${n}</b></button>`).join('');
        root.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('btn-sys', +x.dataset.sp === speed));
      }

      function loop(ts) {
        if (ended) return;
        const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
        acc += dt * speed;
        while (acc >= 0.05) { b.step(0.05); acc -= 0.05; }
        if (Math.random() < 0.012 * speed) A.play('groan');
        for (const f of b.fx) {
          if (f._snd) continue; f._snd = true;
          if (f.k === 'shot') A.play(f.ammo === 'ammo' ? (f.from.spread ? 'shotgun' : 'gun') : f.ammo === 'bolts' ? 'bow' : 'shot');
          else if (f.k === 'boom') A.play('fire');
          else if (f.k === 'swing') A.play('swing');
          else if (f.k === 'break') A.play('hit');
        }
        draw(); hud();
        if (b.done) return end();
        raf = requestAnimationFrame(loop);
      }
      window.__td = { b, draw: () => draw(), step: n => { for (let i = 0; i < n; i++) b.step(0.05); draw(); hud(); } }; // 调试用
      function start() { hud(); window.GameArt.preload().then(() => { raf = requestAnimationFrame(loop); }); }

      function end() {
        ended = true; cancelAnimationFrame(raf); draw(); hud();
        const r = b.result();
        A.ambient(null);
        A.play(r.win ? 'win' : 'hit');
        panel.hidden = false;
        panel.innerHTML = `<div class="bt-ptitle ${r.win ? 'good' : 'bad'}">${r.win ? '🛡️ THE LINE HELD!' : '💥 THE LINE IS BROKEN!'}</div>\n <div class="bt-ptext">Kills: ${r.kills} · walls left ${Math.round(r.wallFrac * 100)}%${r.win ? '' : `<br>Zombies got into the house...`}${r.used.cigarette ? `<br>Molotovs used (liquor & cigarettes)×${r.used.cigarette}` : ''}${r.used.board ? `<br>Boards used ×${r.used.board}` : ''}${r.killsBy && (r.killsBy.brute || r.killsBy.mutant) ? `<br>💎 Fallen brutes: ${r.killsBy.brute || 0}, mutants: ${r.killsBy.mutant || 0} — dig for cores at dawn` : ''}</div>\n <div class="bt-pbtns"><button class="btn btn-primary" id="bt-done">Dawn breaks</button></div>`;
        $('bt-done').onclick = () => { cleanup(); resolve(r); };
      }
      function finishNow() { b.finish(); ended = false; end(); }
      function cleanup() { window.removeEventListener('resize', resize); root.hidden = true; panel.hidden = true; A.ambient('survival'); }

      // ---------- 操作 ----------
      root.querySelectorAll('[data-sp]').forEach(x => { x.onclick = () => { speed = +x.dataset.sp; hud(); }; });
      $('bt-skip').onclick = () => { if (!ended) { cancelAnimationFrame(raf); finishNow(); } };
      $('bt-skills').onclick = e => {
        const k = e.target.closest('.bt-skill'); if (!k || k.disabled) return;
        const key = k.dataset.k;
        if (key === 'repair') { if (b.repair()) A.play('coin'); }
        else if (key === 'charge') { if (b.charge()) A.play('hit'); else toastTD('No zombies at the wall yet'); }
        else if (key === 'flash') { if (b.flash()) A.play('ding'); }
        else { mode = key; $('bt-tip').textContent = key === 'molotov' ? 'Tap the road to throw a Molotov (area damage)' : 'Tap a zombie for a precise shot'; }
        hud();
      };
      canvas.onclick = e => {
        if (ended || !panel.hidden) return;
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
        if (mode === 'molotov') {
          const lane = Math.max(0, Math.min(2, Math.round((y - 175) / 115)));
          const gx = Math.max(B.K.wallX + 4, (x - 40) / (W - 60) * 100);
          if (b.molotov(gx, lane)) { A.play('hit'); if (b.molotovs <= 0) mode = 'snipe'; }
          hud(); return;
        }
        let best = null, bd = 60;
        b.zombies.forEach(z => { const d = Math.hypot(X(z.x) - x, LY(z.lane) + z.jitter * 50 - y); if (d < bd) { bd = d; best = z; } });
        if (best && b.snipe(best.id)) A.play('shot');
        hud();
      };
    });
  }

  window.GameTD = { open, getAuto, setAuto };
})();
