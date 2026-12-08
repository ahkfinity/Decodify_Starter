# Decodify

A 2D action-puzzle platformer built with **Phaser 3**, **TypeScript**, and **Vite** for the Decode December Hackathon.

Decodify expands a 2-level platformer into a 4-stage adventure featuring custom enemies, interactive puzzle rooms, projectile combat, dynamic hazards, procedural pixel-art graphics, and synthesized Web Audio soundscapes.

---

## Gameplay Overview

Progress through **4 distinct levels** across Meadow World:

| Level | Name | Theme | Highlights |
| :--- | :--- | :--- | :--- |
| **1-1** | First Steps | Meadow | Core platforming, coins, one-way ledges, and patrolling Walkers. |
| **1-2** | The Toolkit | Dusk | Springs, moving platforms, spikes, and NPC guidance. |
| **1-3** | **The Three Sealed Boxes** | Forest → Castle | Traverse a scrolling forest road with spikes, moving & disappearing platforms, and enemies to reach the **Castle Gate (`E`)**. Inside the dark castle, read the **Ancient Map (`M`)** and open the **3 Sealed Boxes** (`Broken → Silent → Light`) across two stone platforms to unlock the temple door. |
| **1-4** | **Frostfall Outpost** | Winter | Collect **20 bullets** in the opening armory, fight regular and armored **Advanced Bots** (`3 HP`), ride floating & 1.5s disappearing ice islands, collect rare **Hearts (`+1 Life`)**, and dodge **Meteor Showers** falling from the night sky. |

---

## Controls

| Key | Action |
| :--- | :--- |
| `←` `→` or `A` `D` | Move left / right (also navigates Level Select) |
| `Space` / `↑` / `W` / `Z` | Jump |
| `↓` / `S` | Drop through one-way platforms |
| `Shift` | Fire bullets (Level 4, costs 1 ammo) |
| `E` | Enter Castle Gate / Open Sealed Boxes (Level 3) |
| `M` | Toggle Parchment Map clues (Level 3) |
| `N` | Mute / Unmute audio (or click `🔊` in HUD) |
| `R` | Restart current level |
| `P` / `Esc` | Pause / Resume (`Q` in Pause menu to quit) |
| `~` | Toggle live physics tuning panel |
| `U` (on Level Select) | Unlock all levels immediately |

---

## Tech Stack

- **Language:** TypeScript (`5.9.x`, strict mode)
- **Game Engine:** Phaser 3 (`3.90.0`, Arcade Physics)
- **Bundler & Dev Server:** Vite (`8.x`)
- **Unit Testing:** Vitest (`5.x`)
- **Graphics & Audio:** 100% procedurally generated at runtime via **HTML5 Canvas 2D API** and **Web Audio API** (zero external asset downloads)

---

## System Design & How the Code Works

The codebase follows a clean, data-driven separation between **level data**, **game entities**, **core systems**, and **Phaser scenes**:

1. **Data-Driven Levels (`src/levels/` & `src/systems/LevelManager.ts`)**
   - Levels are defined as JSON tilemaps (`1-1.json` – `1-4.json`) with an ASCII grid and an `objects` spawn list.
   - `LevelManager` merges contiguous solid/one-way tiles into single Arcade Physics bodies to prevent seam-catching and spawns entities via the central **Entity Registry** (`src/core/Registry.ts` + `src/content/index.ts`).

2. **Decoupled Event Bus & State (`src/core/EventBus.ts` & `src/systems/GameState.ts`)**
   - `GameState` tracks persistent run state (`lives`, `coins`, `score`, `ammo`, and castle checkpoint state) across restarts.
   - `HudScene` runs in parallel above `GameScene` and listens to `EventBus` events (`coins:changed`, `lives:changed`, `ammo:changed`, `toast`) without tightly coupling to gameplay logic.

3. **Modular Entities (`src/entities/`)**
   - **Combat & Hazards:** `Bullet`, `AmmoPickup`, `AdvancedBot` (multi-HP armored enemy with health pips), `BotEnemy` (player-tracking bot), `Meteor`, and `MeteorShower` (telegraphed sky strikes).
   - **Puzzle & World Objects:** `CastleGate`, `StonePlatform`, `SealedBox` (two-state closed/opened chests), `TempleDoor`, `PuzzleController` (enforces `broken → silent → light` sequence & parchment map UI), `DisappearingPlatform` (1.5s visibility cycle while keeping riders safe), `HeartBox`, and `HeartPickup`.

4. **Procedural Art & Sound (`src/core/`)**
   - `textures.ts` and `templeTextures.ts` draw all sprites, tiles, chests, and UI parchment onto offscreen HTML5 canvases at boot.
   - `background.ts` and `castleBackground.ts` render multi-layer parallax worlds (golden-hour forest with castles, dark torch-lit castle interior, and aurora-lit snowfall).
   - `sound.ts` synthesizes retro sound effects and theme-matched background music loops via Web Audio oscillators.

---

## Running Locally & Verification

```bash
npm install        # or npm.cmd install on Windows PowerShell
npm run dev        # start Vite dev server at http://localhost:5173
npm run check      # runs identity check, secret scan, level validation, typecheck, unit tests, and build
```

## Asset Credits

All sprites, tilemaps, parallax backgrounds, UI elements, sound effects, and background music were created procedurally in TypeScript using the HTML5 Canvas 2D API and Web Audio API.
