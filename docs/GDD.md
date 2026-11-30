# PRISM 14: Neon Oracle — Lean GDD for Implementation (v2.1)

## 1. Concept & 34-Tile Pool (136 Tiles Total)
- **Genre:** 1-Player Mahjong-System Roguelike Puzzle with Cute Protagonists & Anime-Style Cut-ins.
- **Visual Identity:** Neon Obsidian Glass & Astral Geometry (NOT a traditional Mahjong parlor).
- **Tile Indices (`int[34]`, 4 copies each = 136 tiles):**
  - `0..8`: **Ruby (◆ 1~9)** — `#ff3b6b` (Manzu equivalent)
  - `9..17`: **Cobalt (◎ 1~9)** — `#00d2ff` (Pinzu equivalent)
  - `18..26`: **Emerald (❖ 1~9)** — `#10e88a` (Souzu equivalent)
  - `27..30`: **4 Winds (🧭 동/E, 남/S, 서/W, 북/N)** — `#a78bfa`
  - `31..33`: **3 Sacred Relics (◇ 백/광휘, ✦ 발/번영, ❖ 중/적심)** — `#f5c65c`
- **Winning Hand (14 tiles):**
  1. Standard: `4 Sets (Sequence of 3 same suit OR Triplet/Kan of 3-4 identical)` + `1 Pair (2 identical)`
  2. Seven Pairs (`세븐 페어 / 치또이츠`): 7 distinct pairs (Menzen only)
  3. Thirteen Orphans (`아르카나 제로 / 국사무쌍`): All 6 terminals (`0,8,9,17,18,26`) + all 7 honors (`27..33`) + 1 duplicate (Menzen only)

## 2. Core Gameplay: Dual Center Board & Real Mahjong Tension
### 2.1 Dual Center Board
1. **Orbit Stream (`유실 궤도` — 3 slots, 4 with Kohaku/Relic):**
   - Each turn, 3–4 tiles flow through the orbit and disappear next turn if unclaimed.
   - **Calls (`울기`):** Player can claim an orbit tile via **Chi (`🔗링크`)**, **Pon (`⚡트리플`)**, **Ming-Kan (`💥명깡`)**, or **Ron (`🎯인터셉트`)**.
   - **Speed Advantage:** Chi / Pon / Ming-Kan cost **0 Turns (Free Action)**! (After claiming Chi/Pon, player discards 1 tile from hand; after Kan, player draws 1 replacement & reveals +1 Dora).
   - **Menzen Trade-off:** Claiming Chi / Pon / Ming-Kan opens the hand (`isMenzen = false`): disables Riichi, Menzen Tsumo, Pinfu, Iipeikou, Seven Pairs, Thirteen Orphans, and applies **Kuishagari (-1 Han)** on applicable Yaku.
   - **Kakan (`가깡`):** If player has an open Pon and draws the 4th copy, allow upgrading to Kan (`+800 Chips` + `+1 Dora` + draw 1 replacement).
2. **4-Column Visible Rail Draft (`4열 공개 패산`):**
   - 4 columns × 2 rows: **Front Row (4 clickable tiles)** + **Back Row (4 next-turn preview tiles)**.
   - Picking 1 front-row tile costs **1 Turn**, slides back tile forward, refills back from wall, and **preserves Menzen**.

### 2.2 Real Riichi (`⚡ 리치 오버드라이브`) Risk & Reward
- **Condition:** `isMenzen === true`, 13 active tiles (`needCount - 1`), `waitingTiles.length > 0`, `turnsLeft >= riichiWager`.
- **Risk:** Immediately wagers **2 Turns** (1 Turn for Luna / `RL01`), permanently locks hand (drawn non-winning tiles auto-discard), and **locks all Tactical Puzzle Skills**. Wager is lost if round ends without winning.
- **Reward:** `+1 Han` (Riichi) + `+1 Han` (Ippatsu if won within 1 turn) + **2 Ura-Doras revealed on win** (3 for Luna) + enables **Ron (`🎯인터셉트`)** on Orbit Stream tiles.

### 2.3 Tactical Puzzle Skills (Refill every round; locked during Riichi)
- Default Mana: `3/3` per round (`5/5` for Miro or with `RL05`).
- `🔄 패산 새로고침` (`Cost 1`): Replace all 4 front-row rail tiles from wall.
- `✨ 숫자 ±1 변형` (`Cost 1`): Modify 1 numbered tile (`0..26`) in hand by `+1` or `-1` (within `1..9`).
- `🌟 도라 추가 소환` (`Cost 1`): Reveal +1 extra Dora for current round.
- `⭐ 캐릭터 전용 스킬`: Active skill unique to chosen protagonist.

## 3. Playable Protagonists & Unlock System (`characters.json`)
| ID | Name & Theme | Unlock Condition | Passive | Active Skill | Starting Relic |
|---|---|---|---|---|---|
| `luna` | **🌠 루나 (Luna)**<br>Cobalt × Gold | **Default Unlocked** | Riichi wager `2→1 Turn`; Ura-Dora `2→3` tiles | **성좌 투시 (`Cost 1`):** Peek hidden 3rd row of rails & pull 1 tile to front | *별빛 나침반* (Menzen Tsumo `+300 Chips`) |
| `kohaku` | **🦊 코하쿠 (Kohaku)**<br>Ruby × Pink | Cumulative Chi/Pon/Kan `>= 10` OR clear 1 round while Open | Each call grants `+350 Chips` for current hand & negates `-1 Han` Kuishagari | **여우불 가로채기 (`Cost 1`):** Steal ANY 1 Orbit tile regardless of meld condition (`0 Turn`) | *붉은 방울* (Orbit Stream `3→4` slots) |
| `miro` | **⚙️ 미로 (Miro)**<br>Emerald × Violet | Single win `>= Mangan (4+ Han)` OR clear Act 1 Boss | Max Mana `+2 (5/5)`; each held Dora type multiplies final score `×1.15` | **운명 치환 (`Cost 2`):** Transform ANY 1 tile in hand into an exact copy of active Dora | *태엽 프리즘* (`숫자 ±1` has 50% chance to refund 1 Mana) |

- **Character Select UI:** Show locked characters as silhouettes with live progress bar (e.g. `울기 7/10`) + 4th `???` hidden teaser slot.
- **4-Asset Cut-in Pipeline per Character (`public/assets/characters/<id>/`):**
  1. `sd.png` — HUD idle portrait (reacts to idle / thinking / tenpai).
  2. `eye.png` — Diagonal eye close-up strip (`0.4s` on Riichi / Chi / Pon / Kan).
  3. `awaken.png` — Awakening full cut-in (`0.9s~1.5s` parallax zoom on Mangan~Yakuman).
  4. `victory.png` — Cute V-pose finish after Overkill/Clear.

## 4. Scoring Formula & 20 Rebalanced Yaku (`yaku.json`)
### 4.1 Formula (Replaces traditional Fu calculation)
`FinalScore = (1000 + ΣMeldChips + ΣDoraChips + RelicChips) × HanMultiplier × ΠRelicAndCharMults`
- **Chips:** Sequence `+100` | Triplet/Pon `+300` | Kan `+800` (+1 Dora) | Dora tile `+200`
- **Han Multiplier:** `1→×1`, `2→×2`, `3→×4`, `4~5 (만관)→×8`, `6~7 (하네만)→×12`, `8~10 (배만)→×16`, `11~12 (삼배만)→×24`, `13+ (역만)→×32 + 4*(Han-13)`

### 4.2 20 Core Yaku Table (`Menzen / Open` Han)
- **Menzen Only:**
  1. `완전 공명 (멘젠쯔모)`: `1 / ✕` (Self-draw while closed — prevents beginner No-Yaku lockouts)
  2. `리치`: `1 / ✕`
  3. `일발`: `1 / ✕` (Win within 1 turn after Riichi)
  4. `연속 스트림 (핑후)`: `1 / ✕` (4 sequences + pair is not `31..33`)
  5. `쌍둥이 스트림 (이페코)`: `1 / ✕` (2 identical sequences)
  6. `세븐 페어 (치또이츠)`: `2 / ✕` (7 distinct pairs)
- **Menzen & Open (`Menzen / Open`):**
  7. `중앙 돌파 (탕야오)`: `1 / 1` (Only numbers `2..8`)
  8. `성물 공명 (백·발·중)`: `1 / 1` per triplet/kan of `31..33`
  9. `라운드 바람`: `1 / 1` (Triplet/kan of round's designated wind `27..30`)
  10. `트리플 폭주 (또이또이)`: `3 / 3` (4 triplets/kans — buffed for open meta!)
  11. `삼색 동조 (삼색동순)`: `2 / 1` (Same sequence across suits `0,1,2`)
  12. `삼색 동각`: `3 / 3` (Same triplet across suits `0,1,2`)
  13. `1~9 스트레이트 (일기통관)`: `2 / 1` (`1-2-3`, `4-5-6`, `7-8-9` in 1 suit)
  14. `단색 공명 (혼일색)`: `3 / 2` (1 number suit + honors)
  15. `순수 단색 (청일색)`: `6 / 5` (1 number suit only, no honors)
  16. `극단의 정점 (혼노두)`: `4 / 4` (Only `1`, `9`, and honors)
- **1-Player Puzzle & Bonus:**
  17. `초속 공명`: `3 / 3` (Win within first 3 turns of round)
  18. `라스트 스파크`: `2 / 2` (Win on the final 1 turn remaining)
  19. `도라 / 뒷도라`: `+1 Han` & `+200 Chips` per matching tile (not standalone Yaku)
- **Yakuman (`+13 Han`):**
  20. `삼원 각성 (대삼원)`: `13 / 13` (3 dragon sets) | `사방 강림 (사희화)`: `13 / 13` (4 wind sets or 3 sets + wind pair) | `아르카나 제로 (국사무쌍)`: `13 / ✕`

## 5. Mandatory Beginner UX Systems
1. **10-Second Interactive Tutorial:** Step 1 starts with 13 completed tiles + 1 glowing winning tile (1-click win & full VFX); Step 2 teaches discarding 1 orphan + declaring Riichi. Include `[Skip Tutorial]` button.
2. **Auto-Grouped Hand Tray (`handGrouper.ts`):** Visually group active tiles into `[✅ 완성 묶음]` (green), `[💥 깡]` (gold), `[👤 짝]` (yellow dashed), `[🔗 1장 남음]` (cyan dashed), and `[🌫️ 외톨이]` (dimmed right side).
3. **Hover Discard Coach (`discardCoach.ts`):** In 14-tile discard phase, hovering any hand tile shows live status: Tenpai & waiting tiles list (green), breaks completed set (red warning), or orphan recommendation (blue).
4. **Pre-Call No-Yaku Warning:** Every Chi/Pon button on the Orbit Stream calculates and displays `✅ 역 확보 (예: 탕야오)` OR `🚨 경고: 울면 역 없음!` before clicking.
5. **2-Step Phase Highlight:** Dim center board during 14-tile discard phase; highlight synergy badges (`★완성!`, `⚡텐파이`, `+묶음`, `+짝`) on front-row rail tiles during draw phase.

## 6. Roguelike Progression, Relics & Bosses
### 6.1 Act 1~3 Quotas & Economy (`game_config.json`)
- **Act 1:** Normal `4,000~6,000` (18t, 45G) | Elite `10,000` (18t, 80G) | Boss `16,000` (20t, 120G)
- **Act 2:** Normal `12k~18k` (18t, 60G) | Elite `26,000` (18t, 100G) | Boss `42,000` (20t, 150G)
- **Act 3:** Normal `32k~45k` (18t, 75G) | Elite `65,000` (20t, 120G) | Final Boss `120,000` (22t)
- **Overkill Bonus:** Exceeding Quota by `>= 150%` grants `+25G` + coin fountain VFX.
- **Shop Prices:** Relics (Common 65G / Rare 110G / Legendary 180G), Grimoire (`+1 Han` permanent to 1 Yaku: 75G), Deck Trim (remove 4 tiles: 50G), Reroll (25G, +10G/use).
- **7-Floor Branching Map per Act:** Floor 1 Normal → Floors 2~5 branching (Normal/Elite/Shop/Sanctuary/Event) → Floor 6 Rest/Shop → Floor 7 Act Boss (previewed from Floor 1).

### 6.2 Core Relics (`relics_events.json` — 8 MVP Relics)
- `RL01` **붉은 리치봉** (Common): Riichi wager `-1 Turn` (min 0) & Riichi win `×1.5`.
- `RL02` **황금 도라 증폭기** (Common): Dora/Ura-Dora gives `+2 Han` per tile instead of `+1`.
- `RL03` **포식자의 갈고리** (Common): Each Orbit call adds `+400 Chips` permanently for current round.
- `RL04` **단색의 프리즘** (Rare): Honitsu / Chinitsu wins multiply final score `×1.8`.
- `RL05` **천재의 마력석** (Rare): Max Mana `+2` & `숫자 ±1` range becomes `±2`.
- `RL06` **세븐 페어의 반지** (Rare): Seven Pairs & Tanyao gain `+2 Han`.
- `RL07` **과부하 깡 코어** (Legendary): Each Kan multiplies final score `×1.5` & reveals 2 Doras.
- `RL08` **아르카나 크라운** (Legendary): All wins `×1.4` & `+3 Turns` per round.

### 6.3 6 Bosses (`bosses.json` — 2 per Act)
- `B1A` **글라시우스 (Act 1):** Freezes 1 rail column every 3 turns (click to thaw = 1t, or reroll/call); 1-Han wins `-30%`.
- `B1B` **미라주 (Act 1):** Hides back-row preview tiles (`?`); Menzen non-Riichi 1~2 Han wins `-40%`.
- `B2A` **템페스트 (Act 2):** Forces 2 Honor tiles (`27..33`) into Orbit every turn; Tanyao disabled.
- `B2B` **크로노스 (Act 2):** Every 3 turns increments rail tile numbers `+1` (wrapping `9→1`); Orbit calls cost 1 turn.
- `B3A` **아우레우스 (Act 3):** 2 Doras active; halves previous highest non-Yakuman Yaku on next win.
- `B3B` **아카식 (Act 3):** Builds a 6-turn Boss Tenpai gauge (triggers `-3 Turns` to player); winning via Riichi/Ron when gauge `>= 4` triggers Counter `×1.5` & resets boss gauge.

## 7. VFX / SFX 0.1s Master Timeline (1x / 2x Toggle + Click Skip)
- **Phase A (`0.00~0.38s`):** 14th tile slam (`EaseOutBack`) + `0.08s` hitstop + `Shockwave` + Character `eye.png` diagonal cut-in + Tsumo/Ron SFX.
- **Phase B (`0.38~1.45s`):** Sequential Yaku & Relic badge pop (`PunchScale`) + pitch-rising crystal bell (`freq × 1.059463` per step).
- **Phase B+ (`1.45~1.95s`, Riichi only):** Spotlight Ura-Dora flip; hits trigger red sparks & `+2 semitone` jackpot chime.
- **Phase C (`1.95~3.10s`):** BGM duck `-12dB` → `0.12s` silence → Character `awaken.png` parallax zoom + negative B&W impact frame (`0.04~0.09s`, Mangan+) + heavy shake (`6/14/22/30px`) + Canvas shader (`Bloom` / `Slash` / `Screen Shatter` on Yakuman).
- **Phase D+ (`3.10~4.20s`):** Score bar fill; if Overkill (`>=150%`), `0.4s` slow-mo + coin fountain + Character `victory.png` V-pose!