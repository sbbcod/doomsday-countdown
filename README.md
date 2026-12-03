# 末世倒计时：系统觉醒

**在线试玩 / Play online：** https://doomsday-countdown-aad.pages.dev

## 游戏简介

你是一个普通的打工人。某天，脑海里突然响起一个「系统」的声音：**五天后，丧尸病毒将全面爆发。**

只有你知道真相。你要利用这五天的信息差，想尽办法搞钱：辞职、借贷、卖房、抵押……然后疯狂囤货，改造安全屋，并说服家人和朋友相信你。末日降临后，你要带着队伍熬过 **100 天**：每天分配行动，外出搜刮，盖据点设施，给队员派活，管理粮食、饮水、电力和士气，夜里守住一波又一波尸潮。

- 🎴 **命运抽签**：职业、家境、天赋三张卡，决定你开局的钱和路线
- 🏠 **准备期 5 天**：搞钱、囤货、改造房子、拉拢亲友
- 🧟 **生存期 100 天，分四幕**：断电停水、黑市与帮派、寒冬、丧尸进化与尸王
- 🏗️ **据点经营**：40 多种设施，队员分工，盖房、种地、远征、放哨；有些设施要懂行的人才盖得了
- 🛡️ **塔防夜战**：丧尸从街上涌来，你可以精准射击、扔燃烧瓶、紧急加固
- 👥 **人心**：队员有各自的性格、忠诚和心愿，其中可能有小偷，也可能有内鬼
- 🎭 **18 种结局**：撤离、建立基地、出海、研发疫苗、成为暴君……评级从 S 到 D

一局大约一到两个小时。游戏会自动存档，支持手机，中英文可以随时切换。

## About the game

You're an ordinary office worker. One day a voice in your head, "the System", tells you something no one else knows: **in five days, a zombie outbreak will end the world.**

Use those five days to raise money any way you can (quit your job, take out loans, sell or mortgage your home), hoard supplies, fortify your shelter, and convince your family and friends to believe you. Then survive **100 days** of the apocalypse: plan each day's actions, scavenge the ruined city, build up your base, give your teammates jobs, manage food, water, power and morale, and hold the line against the hordes every night.

- 🎴 **Draw your fate**: a job, a family background and a talent card set your starting money and options
- 🏠 **5-day prep phase**: make money, hoard, upgrade your home, win people over
- 🧟 **100 survival days in four acts**: the blackout, the black market and gangs, the deep winter, evolving zombies and the Zombie King
- 🏗️ **Base building**: 40+ facilities and teammate jobs (construction, farming, expeditions, lookout); some facilities need a skilled specialist
- 🛡️ **Tower-defense night battles**: zombies pour in from the street; snipe them, throw Molotovs, reinforce the walls
- 👥 **People**: every teammate has a personality, loyalty and a wish, and some might be thieves or spies
- 🎭 **18 endings**: evacuate, found a settlement, sail away, cure the virus, become a tyrant… graded S to D

A run takes about one to two hours. The game autosaves, works on phones, and can switch between Chinese and English at any time.

## For developers

A Chinese "末世囤货流" survival web game, playable in Chinese and English. Pure HTML + CSS + vanilla JS; the only build step is generating the English scripts (see **English version** below).

## How to play

Serve the repo root and visit `/doomsday/` (opening `index.html` directly also works; fonts load from Google Fonts when online):

```bash
python3 -m http.server 8123
```

The game saves to `localStorage` after every action (title screen shows 继续游戏 / 新游戏). A run is a 5-day prep phase plus 100 survival days in four acts; the ending gallery (结局图鉴) is kept in `localStorage` across runs.

## Files

| File | What's in it |
| --- | --- |
| `js/data.js` | Config & content: 56 items (incl. ammo, guns, traps, raincoats, charcoal, gold), 10 stores, 7 shelters, upgrades, NPCs, 30-item system shop, daily tasks, 29 scavenge sites, 17 endings, all actions |
| `js/origins.js` | Draw-card start: 13 jobs, 8 family backgrounds, 11 talents. Each job has its own savings, credit limit, bank loan (or none), vehicle and way of earning money (employees have a boss; contractor, rider, novelist, heir don't); each background decides housing (rent / mortgage / owned / ancestral) |
| `js/events.js` | ~100 random / story events (prep day, prep night, survival) |
| `js/people.js` | Personalities (reliable / saint / selfish / thief / coward / spy), 40+ character bios, 15 survivors, personal-quest and betrayal events, genre events (moral blackmail by neighbours, the cannibal camp, crystal-core trader, disasters…) |
| `js/engine.js` | Rules and state only — no DOM. Talks to the page through an `io` object |
| `js/social.js` | Engine extensions: loyalty & hidden natures, disasters (acid rain / extreme cold / heatwave), crystal cores & abilities, daily sign-in & deals, radar data, interactive room objects |
| `js/longgame.js` | The 100-day, four-act structure (崩塌 / 秩序 / 寒冬 / 进化): base buildings, workshop crafting, the barter market, vaccine research, allies, karma, the boat, extra disasters, the Zombie King's final night, 17 endings with a cross-run ending gallery, and ~45 events for days 26–100 |
| `js/base.js` | The shelter and supply layer: 40+ facilities (categories, base levels 藏身处→城寨, shelter-specific builds), beds, isolation room, secret stash, prison, noise / smell / hygiene, fresh food with spoilage plus smoking / pickling / ice cellar, equipment and weapon durability with spare parts and repairs, a supply ledger, reserve / lock rules, eating rules, and the one-tap daily routine |
| `js/work.js` | Teammate jobs (分工): each teammate takes a daily job (construction, farming, foraging nearby, two-day expeditions, fortifying, repairs, cleaning, lookout, rest) settled before nightfall; fatigue and rotation; build projects that workers finish over several days; skill-locked facilities (medic, mechanic, technician…; the player's own job card counts); the 督工 (supervise) action |
| `js/threat.js` | Threats and materials: four core tiers, the night rhythm (quiet nights / stragglers / raids / horde tides), map threats you can attack with a squad (wandering hordes, zombie dens, mutant lairs, the Zombie King's outpost), scrap and salvaging ruins, processing scrap into materials, recycling, dismantling facilities and home upgrades, the materials yard, and "where to find it" hints |
| `js/shelter.js` | Shelter levels 1–6 (facility slots, defense cap, storage, beds and materials yard per level; a route per shelter type with a choice at Level 3 and 5; System-run construction with upkeep), the 8 System spaces, and the sawmill / furnace / cement kiln |
| `js/faction.js` | Nine factions side by side: reputation, strength, rivals, quests, trading, gifts, tribute, raids; factions fight each other and can be wiped out; allied factions bring their matching old allies |
| `js/bond.js` | Bonds (Rank 1–10 with a scene and dialogue choices per rank, an ability every two ranks, romance at Rank 8 and love-triangle drama), five social stats that gate some ranks, quiet-night invitation notes, per-teammate stress and breakdowns, and the two new teammates Shen Ye and Tang Tang |
| `js/story.js` | Storylines for the Black Tiger Gang, the Iron Guard, the New Era Cult and the safe zone; human raids (stances: hold, ambush, negotiate, hand over) with kidnappings and rescues; six new recruits plus A-Biao, Lily and Nightingale through the story; 20 collectible documents; playing both sides; a 10-person team cap |
| `js/bond2.js` | Three more bonds: Bai Lu (vet, romance), Wen Lan (Iron Guard medic, romance, may defect at Rank 8) and A-Mu (deaf mechanic) |
| `js/final.js` | Four difficulty levels, zombie evolution per act (climbers, spitters, screamers), illness and injuries, teammate fights, per-act chapter goals, the ending epilogue, and the new ending "The Rest of Our Lives" |
| `js/bond3.js` | Six more bonds: Gu Yan (lawyer, romance), Kid K (parkour kid), Auntie Zhong (market stallholder), Old Zhou (physics teacher, Knowledge mentor), Lily (escaped awakened girl) and A-Biao (ex-gang, redemption) |
| `js/lang.js` | Language switch (🌐 button on the title screen and in the menu), English page text, converting a save's names / weather / tasks when the language changes |
| `js/ui.js` | Rendering, typewriter text, popups, shop / profile / stock / calendar dialogs, room menus, save/load |
| `js/portraits.js` | Character portraits (currently off: everyone shows their emoji). People listed in `LIST` with a picture in `assets/portraits/` get a portrait instead |
| `tools/portraits/` | Portrait generator: `node tools/portraits/gen.js` draws every character in `specs.js` from shared parts (`parts.js`) into `assets/portraits/` and writes `design/portraits-sheet.html` to preview them; add `--use` to switch them on in the game |
| `js/radar.js` | The green sweeping radar (canvas): sites, hordes, life signals, airdrops, gang base, disaster fronts — click a blip to go there |
| `js/audio.js` | Music, sound files (`assets/audio/`) with Web Audio synth as fallback |
| `js/battle.js` | Night-attack rules (no DOM) — shared by the tower-defense screen, auto-resolve and the bots |
| `js/td.js` | Tower-defense battle screen (canvas, top-down sprites; a different battlefield per shelter) |
| `js/room.js` | "我的房间" — whole-house top-down floor plan; furniture, devices and people are clickable |
| `js/art.js`, `js/icons.js` | Sprite loader/tinting, and the game-icons SVG set |
| `assets/` | Kenney sprites & tiles, CC0 / CC BY audio and music — see `assets/CREDITS.md` |
| `tools/sim.js` | Runs hundreds of automated games with the same engine to check balance |
| `tools/i18n.js` | English version: extracts Chinese text from `js/`, applies `i18n/en/*.tsv`, writes `js-en/` |
| `i18n/en/*.tsv` | English translations, one line per text fragment: `id<TAB>English` (`∅` = empty, `\n` = newline) |
| `js-en/` | Generated English scripts — don't edit by hand |

To add content, append to the arrays/objects in `data.js` or `events.js` — the engine picks them up automatically.

## Balance check

```bash
node doomsday/tools/sim.js 150 plan     # careful planner bot
node doomsday/tools/sim.js 150 random   # random actions in prep
node doomsday/tools/sim.js 150 lazy     # only works and buys some food
```

Current results (100 days): the planner bot (plays like a careful human: uses room actions, talks to teammates, gives teammates jobs, clears map threats it can safely beat, upgrades the shelter, opens System spaces and works with factions) reaches day 100 in about half of runs on Normal (Beginner, formerly Story, about 98%, Hard about 38%, Nightmare about 19%; run with `DIFF=story|hard|nightmare`); with `NOSHELTER=1` (no shelter levels, spaces or factions) noticeably less. Random play rarely gets past day 25; lazy play dies in the first week.

Extra switches: `NOWORK=1` turns off teammate jobs in the bots; `NOCLEAR=1` stops the bots clearing map threats; `NOSHELTER=1` stops the planner using shelter levels, spaces and factions; `TRACEB=all` prints every night battle; `NOJOB=forage,trip` stops the planner using particular jobs (to see what each one is worth); `JSDIR=js-en` runs the English build; `SAVEAT=40 SAVEOUT=save.json` writes a mid-game save and stops; `LOADFROM=save.json` continues from a save (converting it to the current language first); `DUMPSTR=1` lists save fields that still hold Chinese text (`DUMPSTR=en` for English).

## English version

`js/` is the Chinese source of truth. `js-en/` is generated from it:

```bash
node doomsday/tools/i18n.js extract   # list untranslated fragments → i18n/todo-<file>.tsv
node doomsday/tools/i18n.js build     # write js-en/ (+ i18n-html.js for index.html, i18n-dict.js for save conversion)
node doomsday/tools/i18n.js stats     # progress per file
```

After changing any text in `js/`, run `extract`, add the new lines to a file in `i18n/en/`, then `build`. The build warns about Chinese left in strings, and about Chinese in regexes / object keys (which never get translated; mark a line `// i18n-ok` once you've made it work in both languages). It also fixes English grammar that the fragment-by-fragment translation can't: `1 slot` / `2 slots`, list separators, spacing around quotes. Test the English build with `JSDIR=js-en node doomsday/tools/sim.js 20 random`.

Which language loads: `?lang=en|zh` in the URL, else the last choice from the 🌐 button, else the language of an existing save, else the browser language. Switching keeps the save: names, weather, tasks etc. are converted, and the story log is cleared.

## Debug URL flags

- `?slot=test` — use a separate save slot
- `?instant=1` — skip all typewriter / cinematic delays (also auto-resolves night battles)
- `?lang=en` / `?lang=zh` — force a language for this visit only
