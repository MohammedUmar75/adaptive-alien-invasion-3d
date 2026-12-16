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
