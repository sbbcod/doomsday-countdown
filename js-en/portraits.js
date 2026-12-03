// 人物头像：assets/portraits/ 里画好的人列在 LIST 里（键 = 文件名，值 = 扩展名）。
// LIST 由 tools/portraits/gen.js 自动更新；没画的人照旧显示表情符号。
(function (root) {
  'use strict';
  const LIST = { abao: 'svg', abiao: 'svg', afeng: 'svg', ajie: 'svg', alan: 'svg', alin: 'svg', aming: 'svg', amu: 'svg', aqiang: 'svg', azhe: 'svg', baijinghang: 'svg', bailu: 'svg', baiyi: 'svg', chenge: 'svg', cousin: 'svg', dad: 'svg', dazhuang: 'svg', duoduo: 'svg', exlover_f: 'svg', exlover_m: 'svg', exnew: 'svg', fan: 'svg', fangjie: 'svg', guyan: 'svg', heguodong: 'svg', huangmao: 'svg', huotie: 'svg', huye: 'svg', laogao: 'svg', laoli: 'svg', laoma: 'svg', laoqian: 'svg', laoxu: 'svg', laozhao: 'svg', laozhao_farm: 'svg', laozhou: 'svg', leo: 'svg', lili: 'svg', lindoctor: 'svg', linjie: 'svg', linxiao: 'svg', liu: 'svg', mima: 'svg', mom: 'svg', nightingale: 'svg', niuniu: 'svg', qinjie: 'svg', qinlie: 'svg', qinxiunv: 'svg', scar: 'svg', shenwanjun: 'svg', shenye: 'svg', sun: 'svg', suqing: 'svg', tangtang: 'svg', uncle: 'svg', wanglaoshi: 'svg', wenlan: 'svg', xiaodou: 'svg', xiaok: 'svg', xiaokai: 'svg', xiaolin: 'svg', xiaoliu: 'svg', xiaoliu_guard: 'svg', xiaomi: 'svg', xiaoshitou: 'svg', xiaoya: 'svg', xiaozhou: 'svg', yulaoda: 'svg', zhangwei: 'svg', zhaojie: 'svg', zhongshen: 'svg', zhou: 'svg', zombieking: 'svg' };
  // 事件里加入的人没有英文键，用名字对上
  const ALIAS = { // i18n-ok
    'Sister Zhao': 'zhaojie', 'Duoduo': 'duoduo', 'Xiao Zhou': 'xiaozhou', 'Xiao Lin': 'xiaolin', 'Little Stone': 'xiaoshitou', 'Old Xu': 'laoxu', 'A-Lin': 'alin', 'Old Gao': 'laogao',
    'Teacher Wang': 'wanglaoshi', 'Xiao Dou': 'xiaodou', 'Doudou': 'xiaodou', 'Niuniu': 'niuniu', 'A-Bao': 'abao', 'Young fan': 'fan', 'BMW Guy': 'exnew', 'Mi\'s mom': 'mima',
    'Sister Zhao': 'zhaojie', 'Duoduo': 'duoduo', 'Xiao Zhou': 'xiaozhou', 'Xiao Lin': 'xiaolin', 'Little Stone': 'xiaoshitou', 'Old Xu': 'laoxu', 'A-Lin': 'alin', 'Old Gao': 'laogao',
    'Teacher Wang': 'wanglaoshi', 'Xiao Dou': 'xiaodou', 'Doudou': 'xiaodou', 'Niuniu': 'niuniu', 'A-Bao': 'abao', 'Young fan': 'fan', 'BMW Guy': 'exnew', "Mi's mom": 'mima',
  }; // i18n-ok：中英文名字都列上（英文版的人名会被翻译，键名不会）
  // 势力头领
  const FACTION = { raiders: 'scar', tiger: 'huye', iron: 'huotie', cult: 'baiyi', ark: 'fangjie', haven: 'qinxiunv', farm: 'laozhao_farm', dock: 'yulaoda', safe: 'lindoctor', estate: 'heguodong' };
  function keyOf(x) {
    if (!x) return null;
    const k = typeof x === 'string' ? x : x.key || x.id || x.npc;
    const name = typeof x === 'object' ? x.name : null;
    if (k === 'exlover') { const g = root.__engine && root.__engine.s && root.__engine.s.gender; return g === 'f' ? 'exlover_m' : 'exlover_f'; }
    if (k && LIST[k]) return k;
    if (k && ALIAS[k] && LIST[ALIAS[k]]) return ALIAS[k];
    if (name && ALIAS[name] && LIST[ALIAS[name]]) return ALIAS[name];
    if (!k) return null;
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
  root.GamePortraits = { keyOf, url, html, has: x => !!keyOf(x), faction: id => FACTION[id] || null };
})(typeof window !== 'undefined' ? window : globalThis);
