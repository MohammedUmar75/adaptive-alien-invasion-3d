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

* **ALIEN CORE On-Device Adaptive AI**: Tracks your lane preference, directional drift, strafe cadence, fire rate, and accuracy in real time (with zero external AI API calls) to switch dynamically across 3 adaptation stages and 8 tactical doctrines (`CLASSIC_MARCH`, `DIRECTION_TRAP`, `ANTI_CAMP_PRESSURE`, `EVASIVE_SCATTER`, `PINCER_ENVELOPMENT`, `PREDICTIVE_SYNC`, `MERCY_CALIBRATION`, `APEX_OVERCLOCK`).
* **30-Level, 6-Act Story Campaign**: Progress from Low Earth Orbit through 6 escalating campaign acts, culminating in Act Boss Dreadnought encounters on levels 5, 10, 15, 20, 25, and 30.
* **100 Unlockable Starfighters & Livery Studio**: Unlock and pilot 100 ships across 10 engineering tiers, then customize paint presets, squadron emblems, hull decals, plasma glow colors, and wing callsigns.
* **Autonomous AI Wingmen (`VIPER-2` & `SPECTRE-3`)**: Cycle live between **Escort**, **Intercept**, and **Defense** formations to flank bosses, intercept incoming asteroids, or screen your corridor.
* **Advanced Arsenal & Dual Camera Modes**: Swap between **Chase** and **First-Person Cockpit** views (with live holographic MFDs and tactical radar), fire homing seeker missiles, trigger **Overdrive**, and upgrade to a continuous GLSL **Hyper-Ion Laser Beam**.
* **Custom Soundtrack & Synthesized Combat SFX**: Dedicated main-menu and gameplay soundtracks layered with real-time Web Audio weapon, explosion, missile, and proximity-alarm sound effects.
* **Daily Bounties & Global Leaderboard**: Complete daily contracts and special-dispatch missions locally, or sign in with Google to publish high scores and survival times to Firebase Firestore.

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
