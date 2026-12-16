# Adaptive Alien Invasion 3D

**Defend Earth in 2150 against ALIEN CORE — an evolving, 100% on-device adaptive enemy AI in a 3D WebGL space-defense shooter.**

**[Play Live on GitHub Pages](https://MohammedUmar75.github.io/adaptive-alien-invasion-3d/)**

---

## Screenshots

| Command Deck & Title Scene | Wingmen Squadron & Asteroid Hazards |
| :---: | :---: |
| ![Title Screen](docs/screenshots/title-screen.jpg) | ![Combat & Wingmen](docs/screenshots/combat-wingmen.jpg) |

| First-Person Cockpit HUD & Radar | Act Boss & Hyper-Ion Laser Beam |
| :---: | :---: |
| ![Cockpit HUD](docs/screenshots/cockpit-hud.jpg) | ![Boss Laser Battle](docs/screenshots/boss-laser.jpg) |

| Cockpit Banking & Plasma Fire | Cockpit Boss Laser Engagement |
| :---: | :---: |
| ![Cockpit Combat](docs/screenshots/cockpit-combat.jpg) | ![Cockpit Boss Laser](docs/screenshots/cockpit-boss-laser.jpg) |

| Cockpit Missile Lock & 3D Holo-Radar | 100-Ship Hangar & Livery Studio |
| :---: | :---: |
| ![Cockpit Missile Lock](docs/screenshots/cockpit-missile-lock.jpg) | ![Hangar & Livery Studio](docs/screenshots/hangar-livery.jpg) |

| Global Pilot Leaderboard · Live Firestore Rankings |
| :---: |
| ![Global Pilot Leaderboard](docs/screenshots/global-leaderboard.png) |

---

## How the Classic 2D Game Was Converted into 3D

| Classic 2D Space Invaders | Adaptive Alien Invasion 3D |
| :---: | :---: |
| ![Classic 2D Space Invaders](docs/screenshots/classic-2d-space-invaders.png) | ![3D Space Combat](docs/screenshots/combat-wingmen.jpg) |

1. **2D `(X, Y)` Playfield → 3D `(X, Z)` Orbital Corridor (`src/game/engine.ts`, `src/game/types.ts`)**
   * Horizontal player strafing maps to `X` (`±20.5` world units) and enemy advancement maps to depth `Z` (marching from `-22` toward the defense line at `Z = 14.5`).
   * The `Y` axis adds 3D hover elevation, ship banking/roll, hit recoil, and curved Hunter dive-strafe arcs (`computeDiveStrafePose`), while keeping fair, responsive 2D circle collision (`checkCircleCollision2D`) on the `(X, Z)` tactical plane.
2. **Flat Pixel Sprites → Procedural 3D Models & GLSL Shaders (`src/game/models.ts`, `src/game/shaders.ts`)**
   * Static bitmap sprites are replaced by procedural Three.js starfighters (`ExtrudeGeometry`, multi-tier hulls, dynamic decal/emblem textures) and role-distinct 3D alien classes (**Hunter**, **Dodger**, **Commander**, and **Act Boss Dreadnoughts**).
   * Custom GLSL shaders render the continuous **Hyper-Ion Laser Beam**, Boss magma cores, hexagonal energy barrier domes, and singularity warp-rifts, enhanced with selective HDR **Unreal Bloom**.
3. **Static Black Backdrop → Living 3D Space Environment & Dual Cameras (`src/game/spaceEnvironment.ts`, `src/game/engine.ts`)**
   * Replaced the flat black 2D background with a cosmic nebula skybox, orbiting Earth and exoplanets, rushing star-streaks, and parallax asteroids.
   * Added switchable **3rd-Person Chase** and **1st-Person Cockpit** (`[V]`) cameras with holographic 3D radar and live MFD telemetry.
4. **Fixed 2D March → On-Device Adaptive AI & Wingmen (`src/game/alienCore.ts`, `src/game/wingmen.ts`)**
   * Instead of purely scripted left-right row marching, **ALIEN CORE** tracks player lanes, drift bias, and fire cadence locally in real time to shift formations (`TWIN_PINCER`, `V_WEDGE`, `DIAMOND_PHALANX`), lead shots, and coordinate flanking dives alongside autonomous AI wingmen (`VIPER-2` & `SPECTRE-3`).

---

## Features

### 1. ALIEN CORE — On-Device Adaptive AI & Neural Lab
* **Zero External API Latency**: Runs a local tactical telemetry engine in real time using a 32-sample rolling buffer of your movement, lane preference, directional drift, strafe cadence, fire rate, and shot accuracy.
* **3 Escalating Adaptation Stages**: Progresses live from `STAGE 1 · OBSERVING` to `STAGE 2 · PREDICTING` and `STAGE 3 · NEURAL SYNC` as the alien fleet profiles your habits.
* **4 Neural Strategy Weights**: Continuously adjusts `flankWeight`, `predictionWeight`, `evasionWeight`, and `suppressionWeight` to counter your current playstyle.
* **8 Dynamic Tactical Doctrines**: Switches fleet behavior across `CLASSIC_MARCH`, `DIRECTION_TRAP`, `ANTI_CAMP_PRESSURE`, `EVASIVE_SCATTER`, `PINCER_ENVELOPMENT`, `PREDICTIVE_SYNC`, `MERCY_CALIBRATION`, and `APEX_OVERCLOCK`.
* **3 Distinct Enemy Classes**:
  * **Hunter (`hunter`)**: Tracks your predicted flight corridor and launches flank sweeps.
  * **Dodger (`dodger`)**: Reads incoming fire lines and performs high-speed lateral evasive dashes (scaling up to a 94% evade chance).
  * **Commander (`commander`)**: Anchors heavy formations and empowers nearby units with coordinated volleys.

### 2. 30-Level, 6-Act Story Campaign & Fleet Formations
* **6 Escalating Campaign Acts** (with Act Boss Dreadnought battles on levels 5, 10, 15, 20, 25, and 30):
  1. `ACT I · FIRST CONTACT` *(Levels 1–5 — Low Earth Orbit)*
  2. `ACT II · LUNAR BASTION` *(Levels 6–10 — Sea of Tranquility — Tycho Shipyards)*
  3. `ACT III · MARTIAN FRONTIER` *(Levels 11–15 — Olympus Orbital Ring & Asteroid Belt)*
  4. `ACT IV · JOVIAN STORM` *(Levels 16–20 — Europa Jump Relay)*
  5. `ACT V · SATURN RIFT` *(Levels 21–25 — Titan Citadel)*
  6. `ACT VI · THE SINGULARITY CORE` *(Levels 26–30 — Deep Void — ALIEN CORE Dyson Nexus)*
* **7 Attack Formations**: Waves deploy in `CLASSIC_GRID`, `V_WEDGE`, `TWIN_PINCER`, `DIAMOND_PHALANX`, `ORBITAL_ARC`, `COMMANDER_VANGUARD`, and `COMMANDER_CITADEL` layouts.

### 3. 100-Ship Starfighter Fleet & Live 3D Livery Studio
* **100 Unlockable Ships Across 10 Engineering Tiers**: Progress from `#001 Starhawk Vanguard` (`0 CR`) all the way to `#100 Sovereign Eternity Prime` (`2,800,000 CR`), spanning 10 distinct 3D chassis archetypes.
* **6 Primary Weapon Architectures**: `twin`, `angled_twin`, `heavy_triple`, `quad_rail`, `plasma_fan`, and `hyper_lance`.
* **Live 3D Hangar & Livery Customization**: Inspect fighters in 3D and customize paint presets, squadron emblems, hull decals, plasma glow colors, and wing callsigns.

### 4. Tactical Arsenal, AI Wingmen & Orbital Armory
* **Autonomous AI Wingmen (`VIPER-2` & `SPECTRE-3`)**: Deploy port and starboard wingmen and switch formations mid-combat between **Escort** (`ESCORT`), **Intercept** (`INTERCEPT`), and **Defense** (`DEFENSE`).
* **Secondary Weapons & Overdrive**: Launch homing seeker missiles, channel a continuous GLSL **Hyper-Ion Laser Beam**, and ignite **Overdrive** surge mode.
* **9 Orbital Armory Upgrade Tracks**: Invest earned credits (`CR`) into `fireRate`, `weaponPower`, `laserBeam`, `missilePod`, `wingmen`, `thrusters`, `hull`, `shieldCore`, and `overdriveAmp`.
* **Consumable Field Ordnance & Combat Drops**: Equip and deploy `hull_patch`, `shield_cell`, and `overdrive_core` charges, plus collect mid-wave drops (`rapid_fire`, `triple_spread`, `shield`, `repair`, `overdrive`) while dodging or shattering asteroid hazards.

### 5. Dual 3D Cameras, Custom Shaders & Audio Engine
* **Chase & First-Person Cockpit Cameras**: Toggle seamlessly between tactical third-person chase view and an immersive cockpit canopy equipped with live holographic MFDs and tactical radar.
* **Post-Processing & Custom GLSL Shaders**: Powered by Three.js `EffectComposer`, `UnrealBloomPass`, instanced particle bursts, and custom shaders for the laser beam rig, boss plasma core, hexagonal energy shields, and spatial rifts.
* **Dual-Track Soundtrack & Procedural SFX**: Plays `Perimeter_Breached` on the title screen, switches to `Ostinato_of_Engagement` during active combat, and synthesizes weapon fire, missiles, explosions, and proximity alerts in real time via the Web Audio API.

### 6. Bounties, Dispatch Missions & Global Leaderboard
* **Daily Bounties & Special Dispatch Missions**: Earn bonus credits through rotating objectives and mission contracts.
* **Cloud Leaderboard**: Sign in with Google to sync and compete on the Firebase Cloud Firestore global high-score and survival leaderboard, alongside local Express server support.

### 7. Web & Windows Desktop Editions
* **Play Live in Browser**: Hosted via GitHub Actions on GitHub Pages with responsive desktop keyboard/mouse and touch controls.
* **Native Windows Desktop App**: Packaged with Electron (`electron/main.cjs`) supporting both Windows NSIS installer (`nsis`) and portable directory (`dir`) builds.

---

## Controls

| Action | Default Key / Input |
| :--- | :--- |
| Move Left / Right | `A` / `D` or `←` / `→` (or touch / pointer drag) |
| Fire Primary Weapons / Laser Beam | `Space` / `↑` / Click |
| Homing Missile Lock & Fire | Hold / Tap `E` |
| Activate Overdrive | `Q` |
| Toggle Chase / Cockpit View | `V` |
| Cycle Wingman Formation | `G` |
| Pause / Resume | `P` / `Esc` |
| Mute / Unmute Audio | `M` |

All bindings can be customized in the in-game **Controls** panel.

---

## Tech Stack

* **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
* **3D Rendering**: Three.js (`EffectComposer`, `UnrealBloomPass`, custom GLSL shaders, instanced particles)
* **Audio**: HTML5 Audio background tracks + procedural Web Audio API SFX engine
* **Desktop Packaging**: Electron (`electron/main.cjs` with `nsis` and `dir` Windows targets)
* **Backend / Leaderboard**: Express (local/production server) & Firebase Auth / Cloud Firestore

---

## Run Locally

**Prerequisites:** Node.js (v20+)

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Build for Production

```bash
npm run build
```

---

## License

Licensed under the [MIT License](LICENSE).
