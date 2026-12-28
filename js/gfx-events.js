/* 剧情事件用哪张配图：事件编号 → 图（图名见 js/gfx-data.js） */
(function () {
  'use strict';
  const M = {}; const put = (pic, ids) => ids.split(' ').forEach(k => { M[k] = pic; });
  put('ev:door', 'hinted_friend uncle_borrow uncle_beg child night_intruder old_neighbor saint_stranger station_arrival aunt_beg boss_beg ex_return');
  put('ev:phone', 'boss_call debt_call headhunter doctor_call ex_call mom_call family_group parents zhang_beg job_nurse job_writer job_coder job_expert');
  put('ev:neighbors', 'aunt_gossip colleague_mock zhou_help rival group_buy filmed owners_group landlord bank_limit kid_drawing elevator water_notice');
  // 不在事件表里的弹窗（下划线开头，choose 的第 5 个参数）
  put('ev:door', '_iso _door'); put('ev:quarrel', '_quarrel _break'); put('night', '_night'); put('scav:_street', '_street'); put('store:_office', '_office'); put('ev:market', '_market');
  put('ev:radio', '_radio'); put('shelter-boat', '_sail'); put('act4', '_last'); put('ev:spy', '_spy'); put('ev:bandits', '_raid');
  put('ev:police', 'police');
  put('ev:metro', 'pickpocket metro'); put('ev:party', 'friend_party'); put('ev:family', 'q_mom job_heir birthday'); put('ev:rain', 'rain nightmare leak blackout past_life');
  put('ev:queue', 'gas_queue car_scratch courier_delay price_hike'); put('ev:deal', 'black_market cheap_gen scalper trader core_trader job_chef job_rider'); put('ev:cat', 'cat'); put('ev:dog', 'dog lost_dog');
  put('ev:bandits', 'robbers robbers_tailed tailed gang_tax gang_remnant starving_mob slaver tiger2 tiger4'); put('ev:warmcamp', 'cannibal_camp'); put('ev:wound', 'bitten doctor_survivor frostbite meet_doctor'); put('ev:quarrel', 'quarrel ration_fight uncle_power uncle_caught thief_hunt uncle_redeem q_coward');
  put('ev:campfire', 'nightwatch workers_come q_dazhuang q_huangmao foreman_wages job_foreman winter_solstice ally_help alliance'); put('ev:wedding', 'wedding'); put('ev:funeral', 'memorial q_xiaomi'); put('ev:class', 'teach_kids school');
  put('ev:radio', 'broadcast radio_census last_broadcast q_leo q_zhang safe1 meet_nightingale safe_zone sz_invite'); put('ev:airdrop', 'airdrop supply_drop2 drone'); put('ev:heli', 'heli evac30 mil_offensive'); put('ev:convoy', 'convoy police_car q_liu mil_remnant q_zhou job_veteran');
  put('ev:rats', 'rats rat_king fridge_rot dysentery'); put('ev:hounds', 'hound_pack zombie_dog'); put('ev:vine', 'mutant_vine brood'); put('ev:mutant', 'mutant spitter bone_spike king_scout evolved ex_colleague_z song');
  put('ev:market', 'market_fair'); put('ev:caravan', 'caravan caravan_pact'); put('ev:fishers', 'fishermen ice_fish thaw_flood'); put('ev:church', 'church');
  put('ev:tiger', 'tiger1 tiger3'); put('ev:iron', 'iron1 iron2 iron3 iron4'); put('ev:cult', 'cult1 cult2 cult3 cult4'); put('ev:safewall', 'stadium_fall');
  put('ev:lab', 'cure_idea q_linxiao q_xiaoya'); put('ev:snowroof', 'roof_snow frozen_pipes snow_traveler cold_neighbor'); put('ev:newyear', 'new_year'); put('ev:sickbed', 'flu high_fever cough heat_plague');
  put('ev:taxi', 'meet_shenye meet_shenye2'); put('ev:stream', 'meet_tangtang meet_tangtang2 streamer fans_find'); put('ev:garage', 'meet_amu q_ajie garage gen_break gen_noise repair_tutorial q_dad job_electrician'); put('ev:vet', 'meet_bailu');
  put('ev:law', 'meet_guyan library'); put('ev:parkour', 'meet_xiaok rooftop'); put('ev:oldradio', 'meet_laozhou'); put('ev:spy', 'spy_clue');
  put('system', 'flash_sale glitch wheel whisper ability_user evolve_call space_exposed');
  put('act2', 'act2'); put('act3', 'act3 cold'); put('act4', 'act4 blood_moon king_voice'); put('raid', 'migration last_eve'); put('dis-acid', 'acid_cry'); put('dis-cold', 'cold_frozen'); put('camp', 'spring_sow farm_family couple');
  put('scav:nest', 'nest_found'); put('scav:estate', 'empty_house mother_daughter'); put('scav:firest', 'q_afeng arson'); put('scav:seedbank', 'q_aqiang'); put('scav:super', 'q_sun'); put('scav:warehouse', 'q_qin q_cousin coal_yard'); put('scav:site', 'q_laoma'); put('scav:restaurant', 'q_suqing meet_zhongshen'); put('scav:_street', 'bolt_salvage');
  put('store:market', 'limit_buy discount job_clerk refund'); put('store:wholesale', 'grain_shop');
  window.GameEventPics = M;
})();
