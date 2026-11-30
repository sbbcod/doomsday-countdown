// 语言：英文版的网页文字、语言切换、存档跨语言转换。
// 页面用哪种语言由 index.html 里的小脚本决定（window.GAME_LANG），这里只管其余的事。
// 注意：这个文件会被 tools/i18n.js 原样复制到 js-en/，所以字符串里不要直接写中文，用 \u 转义。
(function (root) {
  'use strict';
  const L = root.GAME_LANG === 'en' ? 'en' : 'zh';
  const KEY = 'doomsday_lang';
  const ZH = '\u4e2d\u6587';                     // 中文
  const SEP_ZH = '\u3001';                        // 、
  const unent = t => String(t).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

  // ---------- 网页里写死的文字（只有英文版需要） ----------
  function applyHTML() {
    const raw = root.I18N_HTML; if (!raw || typeof document === 'undefined') return;
    const M = {}; Object.keys(raw).forEach(k => { M[unent(k)] = unent(raw[k]); });
    if (M[document.title]) document.title = M[document.title];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => {
      const p = n.parentNode; if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return;
      const t = n.nodeValue.trim(); if (t && M[t] != null) n.nodeValue = n.nodeValue.replace(t, M[t]);
    });
    ['title', 'placeholder', 'aria-label', 'value'].forEach(a => document.querySelectorAll(`[${a}]`).forEach(el => {
      const v = el.getAttribute(a); if (v && M[v] != null) { el.setAttribute(a, M[v]); if (a === 'value') el.value = M[v]; }
    }));
    const nm = document.getElementById('player-name'); if (nm) nm.maxLength = 14;
  }

  // ---------- 存档跨语言：名字、天气、车名这些存在存档里的文字跟着换 ----------
  let REV = null;
  function mapFor(from) {
    const D = root.I18N_DICT; if (!D) return null;
    if (from === 'zh') return D;                  // 中 → 英
    if (!REV) { REV = {}; Object.keys(D).forEach(k => { if (REV[D[k]] == null) REV[D[k]] = k; }); }
    return REV;                                   // 英 → 中
  }
  // 存档的语言和当前语言不一样时转换；返回 true 表示改过（调用方应该写回）
  function fixSave(s) {
    if (!s || typeof s !== 'object') return false;
    const from = s.lang === 'en' ? 'en' : 'zh';
    if (from === L) return false;
    const map = mapFor(from);
    if (map) {
      const sepF = from === 'zh' ? SEP_ZH : ', ', sepT = L === 'zh' ? SEP_ZH : ', ';
      const skip = v => from === 'en' && /^[a-z0-9_]*$/.test(v);   // 英文存档里的小写字符串多半是内部 id，别动
      const tr = v => {
        if (skip(v)) return v;
        if (map[v] != null) return map[v];
        if (v.indexOf(sepF) > 0) { const ps = v.split(sepF); if (ps.every(p => map[p] != null)) return ps.map(p => map[p]).join(sepT); }
        return v;
      };
      const walk = o => {
        if (!o || typeof o !== 'object') return;
        Object.keys(o).forEach(k => { const x = o[k]; if (typeof x === 'string') o[k] = tr(x); else if (x && typeof x === 'object') walk(x); });
      };
      const log = s.log; delete s.log;
      walk(s);
      s.log = log;
    }
    // 任务文字按任务定义重新生成
    const G = root.GameData;
    if (G) {
      const TK = {}; (G.TASKS || []).forEach(t => { TK[t.id] = t; });
      (s.tasks || []).forEach(t => { const T = TK[t.id]; if (T && typeof T.text === 'function') try { t.text = T.text(t.target); } catch (e) { /* 留着原文 */ } });
      if (s.sTask) { const T = (G.STASKS || []).find(x => x.id === s.sTask.id); if (T) try { s.sTask.text = T.textf ? T.textf(s.sTask.base) : T.text; } catch (e) { /* 留着原文 */ } }
    }
    // 旧的剧情记录不翻译，清掉，留一句说明
    s.log = [[L === 'en' ? '(Language switched: the earlier story log was in the other language and has been cleared.)'
      : '\uff08\u5207\u6362\u4e86\u8bed\u8a00\uff1a\u4e4b\u524d\u7684\u5267\u60c5\u8bb0\u5f55\u662f\u53e6\u4e00\u79cd\u8bed\u8a00\uff0c\u5df2\u6e05\u7a7a\u3002\uff09', 'dim']];
    s.lang = L;
    return true;
  }

  function setLang(l) {
    try { root.localStorage.setItem(KEY, l); } catch (e) { /* 存不了就只换这一次 */ }
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); location.href = u.toString(); return; }
    } catch (e) { /* 老浏览器 */ }
    location.reload();
  }
  const other = L === 'en' ? 'zh' : 'en';

  root.GameLang = {
    lang: L,
    fixSave,
    setLang,
    toggle() { setLang(other); },
    otherLabel: other === 'en' ? 'English' : ZH,
    menuDesc: 'Language \u00b7 \u8bed\u8a00',     // Language · 语言
  };

  if (typeof document !== 'undefined') {
    applyHTML();
    const b = document.getElementById('btn-lang');
    if (b) { b.textContent = '\ud83c\udf10 ' + root.GameLang.otherLabel; b.onclick = () => root.GameLang.toggle(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
