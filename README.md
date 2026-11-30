# 末世倒计时：系统觉醒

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
| `js/lang.js` | Language switch (🌐 button on the title screen and in the menu), English page text, converting a save's names / weather / tasks when the language changes |
| `js/ui.js` | Rendering, typewriter text, popups, shop / profile / stock / calendar dialogs, room menus, save/load |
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

Current results (100 days): the planner bot (plays like a careful human: uses room actions, talks to teammates, gives teammates jobs and rotates them) reaches day 100 in about 88% of runs, mostly with S/A grades; with `NOWORK=1` (no teammate jobs) it is about 70%. Random play rarely gets past day 25; lazy play dies in the first week.

Extra switches: `NOWORK=1` turns off teammate jobs in the bots; `NOJOB=forage,trip` stops the planner using particular jobs (to see what each one is worth); `JSDIR=js-en` runs the English build; `SAVEAT=40 SAVEOUT=save.json` writes a mid-game save and stops; `LOADFROM=save.json` continues from a save (converting it to the current language first); `DUMPSTR=1` lists save fields that still hold Chinese text (`DUMPSTR=en` for English).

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
