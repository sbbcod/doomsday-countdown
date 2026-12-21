# 素材来源 / Credits

| 素材 | 作者 | 来源 | 许可 |
| --- | --- | --- | --- |
| `assets/chars/*`、`assets/tiles/*`（俯视角人物、丧尸、地砖、家具、箱子） | Kenney (kenney.nl) — *Topdown Shooter* | https://opengameart.org/content/topdown-shooter | CC0 1.0（公有领域，可商用，无需署名） |
| `js/icons.js` 里的物品与界面图标（205 个，含晶核、雷达、天灾、人物互动等新图标） | Lorc、Delapouite、Skoll 等 — game-icons.net | https://game-icons.net ，经 `@iconify-json/game-icons`（jsDelivr）提取 | CC BY 3.0（需要署名：本文件即署名） |
| 字体 Noto Sans SC、站酷庆科黄油体、Share Tech Mono | Google / 站酷 / Carrois | Google Fonts（在线加载） | SIL Open Font License 1.1 |

部分音效仍用 Web Audio 实时合成（弩弦、挥砍、心跳等），其余见下方音频表。

雷达画面（`js/radar.js`）、房间里的天灾效果都是代码画的，没有用外部图片。人物、事件、档案文字均为原创。

## 音频 / Audio

| 文件 | 作者 | 来源 | 许可 |
| --- | --- | --- | --- |
| `assets/audio/zombie*.m4a`（由 wav 转码） | artisticdude — *Zombies Sound Pack* | https://opengameart.org/content/zombies-sound-pack | CC0 |
| `assets/audio/moans.ogg` | darsycho — *Zombie moans* | https://opengameart.org/content/zombie-moans | CC0 |
| `assets/audio/pistol.m4a`（由 wav 转码） | Kurt — *Gunshots* | https://opengameart.org/content/gunshots | CC0 |
| `assets/audio/shotgun.m4a`（由 wav 转码） | Vincent Sevedge (tabasco) — *Gunshot Sounds* | https://opengameart.org/content/gunshot-sounds | CC BY 3.0（需要署名：本行即署名） |
| `assets/audio/rain.mp3` | ogrebane — *Rain in the Gutter Loop* | https://opengameart.org/content/rain-gutter-loop | CC0 |
| `assets/audio/fire.ogg` | antumdeluge — *Fire Crackling* | https://opengameart.org/content/fire-crackling | CC0 |
| `assets/audio/ui_*.ogg` | Kenney — *Interface Sounds* | https://opengameart.org/content/interface-sounds | CC0 |
| `assets/audio/music_prep.ogg` | yd — *EmptyCity: Background Music* | https://opengameart.org/content/emptycity-background-music | CC0 |
| `assets/audio/music_survival.ogg` | haeldb — *Tragic ambient main menu* | https://opengameart.org/content/tragic-ambient-main-menu | CC0 / OGA-BY |
| `assets/audio/music_end.mp3` | tad — *"The End" Dead Z. Pandemic* | https://opengameart.org/content/the-end-dead-z-pandemic | CC0 |
| `assets/iso/**` | 自制：场景和人物都是 `tools/blender/` 下的脚本在 Blender 里用基本形体建模渲染的，没有用现成模型 | — | 本项目 |

外部音频加载失败时（例如浏览器不支持 ogg），游戏会自动退回到 Web Audio 合成音效。
