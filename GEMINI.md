# PRISM 14 — Antigravity Workspace Rules

You are the lead developer building **PRISM 14: Neon Oracle**, a 1-player Mahjong-inspired roguelike puzzle game.
Always consult the master specification before designing or modifying features: @docs/GDD.md

## 1. Tech Stack
- **Framework:** Vite + TypeScript (`strict: true`, NO `any`) + React 18+
- **Styling:** Tailwind CSS (or clean CSS Modules) — Neon Obsidian Glass theme
- **VFX & Audio:** HTML5 Canvas 2D (particles, shockwave, slash, shatter) + Web Audio API synth (with external asset overrides)
- **Testing:** Vitest for core game engine logic
- **Persistence:** `localStorage` for character unlock progress, meta shards, and settings

## 2. Strict Architecture & Anti-Spaghetti Rules
- **Engine Isolation:** `src/engine/` MUST be 100% pure TypeScript with ZERO React, DOM, or Canvas imports.
- **File Size Limit:** Keep every file modular and under ~300 lines. Never dump the game into a single monolithic file.
- **Data-Driven Design:** Store all Yaku, Characters, Relics, Bosses, Events, and Stage Quotas in `src/data/*.json`. Do not hardcode balance values inside UI components.
- **Folder Structure:**
  - `src/data/` — `game_config.json`, `characters.json`, `yaku.json`, `relics_events.json`, `bosses.json`
  - `src/engine/` — `tileUtils.ts`, `handEvaluator.ts` (`int[34]`), `yakuScorer.ts`, `handGrouper.ts`, `discardCoach.ts`, `gameReducer.ts`
  - `src/engine/__tests__/` — Vitest unit tests
  - `src/vfx/` — Canvas particle/shader VFX engine & 0.1s timeline controller
  - `src/audio/` — Web Audio procedural synth + optional external SFX/BGM loader
  - `src/components/` — Modular React UI (`TopHud`, `OrbitStream`, `RailDraft`, `HandTray`, `YakuRadar`, `CutsceneOverlay`, `CharacterSelect`, `ShopModal`)
  - `public/assets/characters/<id>/` — `sd.png`, `eye.png`, `awaken.png`, `victory.png`

## 3. Visual & Asset Graceful Fallback Rules
- **NO Traditional Mahjong Parlor Look:** Never use green felt backgrounds or ivory Chinese-character bone tiles. Use dark obsidian glass (`#070912`), neon borders (Ruby `#ff3b6b`, Cobalt `#00d2ff`, Emerald `#10e88a`, Violet `#a78bfa`, Gold `#f5c65c`), bold Arabic numerals (`1-9`), and crisp Korean/icon labels.
- **Image/Audio Fallbacks:** Always attempt to load PNGs from `public/assets/characters/<id>/`. If an image file does not exist yet, gracefully render a sleek stylized SVG/CSS character frame & animated glow banner so the game works 100% out of the box before art assets are added.

## 4. Verification & Phased Execution Discipline
- **Work Strictly by Phase:** Implement only the phase requested by the user. Do not jump ahead and rewrite unrelated modules.
- **Test First on Engine Changes:** Whenever editing `src/engine/`, write/update Vitest unit tests covering standard hands, Seven Pairs, Thirteen Orphans, Menzen vs. Open Kuishagari, Riichi, Kan, and Tenpai waits, and run `npm test` until 100% green.
- **Browser Check:** After UI/VFX phases, run the dev server and verify in the browser that there are zero console errors and zero layout overflow at `1280x720` and `1920x1080`.