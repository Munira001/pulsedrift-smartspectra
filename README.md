<p align="center">
  <h1>PulseDrift</h1>
  <p><strong>Hands-free, bio-reactive Sky Glider game &amp; calm breathing companion powered by the Presage SmartSpectra SDK.</strong><br/>
  Steer a sky-glider bird through ancient stone gates with your live <strong>breathing wave</strong>, unlock a <strong>2× Calm Zone Bonus</strong> with steady <strong>pulse &amp; HRV</strong>, and shatter dark monoliths with a <strong>blink shield</strong> — zero controller required.</p>
</p>

<p align="center">
  <a href="https://pulsedrift-smartspectra.onrender.com"><strong>Live App (Render)</strong></a> ·
  <a href="https://pulsedrift-smartspectra.vercel.app"><strong>Live Frontend (Vercel)</strong></a> ·
  <a href="https://www.loom.com/share/091588d7e0944c19be12c2faa7cf5709"><strong>Live Demo Video (Loom)</strong></a> ·
  <a href="https://pulsedrift-smartspectra.onrender.com/privacy"><strong>Consent &amp; Privacy Policy</strong></a>
</p>

<p align="center">
  <img src="docs/pulsedrift-hero.png" alt="PulseDrift — Hands-free bio-reactive Sky Glider powered by Presage SmartSpectra" width="100%" />
</p>

---

## Live SmartSpectra Signals → Gameplay Mapping

PulseDrift integrates **`@smartspectra/node-sdk` (v3.5.0)** using all three core metric families (`breathingMetrics`, `cardioMetrics`, `faceMetrics`) plus on-demand **`sdk.requestInsight()`**:

| SmartSpectra Signal | Protobuf Field | Real-Time Effect in PulseDrift |
|---|---|---|
| **Chest Breathing Wave & Rate** | `breathing.upperTrace`, `breathing.rate` | **Inhale** lifts the Sky Glider through stone gates (`+10+`); **exhale** glides down for golden shards (`+5`); slow `5–10 br/m` breathing unlocks a **2× Calm Zone Bonus** |
| **Pulse Rate & HRV** | `cardio.pulse.rate`, `cardio.hrv` | Drives the **0–100 Calm Harmony** score, calms sky turbulence, and raises your Calm Streak multiplier (`1.0× → 3.0×`) |
| **Blinking & Expressions** | `face.blinking`, `face.expression` | **Blink** raises a 4-second Shield to shatter dark monoliths (`+15`); **Smile** widens upcoming stone gates for true zero-hands accessibility |
| **SmartSpectra AI Reflection** | `sdk.requestInsight()` + `insight` event | On-demand, non-medical calm reflection spoken aloud by the on-device browser Voice Guide |

---

## Architecture

```text
Browser Webcam (getUserMedia, 320×240 JPEG @ 30fps)
   │  explicit opt-in consent gate + encrypted WebSocket (WSS) binary frame stream
   ▼
Node.js + Express + ws (server.js — Docker on Render or local `npm start`)
   │  @smartspectra/node-sdk (v3.5.0)
   │  • JPEG decoded to RGB in RAM via sharp
   │  • sdk.useCustomInput() + sdk.sendFrame(pixels, 320, 240, 960, PixelFormat.kRGB, tsUs)
   │  • sdk.useCamera(CameraSelection.default) also supported locally
   │  • requestedMetrics: core breathing, pulse, and HRV metrics
   │  • sdk.requestInsight(prompt) → 'insight' event
   ▼
Live Sky Glider Canvas (60fps) + Frosted Sparkline Cards + On-Device Web Speech Voice Guide
```

---

## Accessibility & Wellbeing Design

- **100% Hands-Free Play:** Entire game is playable using only breathing, pulse steadiness, and blinking/smiling — zero keyboard or mouse required *(with an optional **Play Game** keyboard/mouse preview for visitors without a webcam)*.
- **Calm Voice Guide & Push-to-Talk Q&A:** On-device `SpeechSynthesis` speaks soft inhale/exhale pacing cues and reads SmartSpectra reflections aloud; opt-in push-to-talk `SpeechRecognition` lets you ask questions out loud hands-free (only active for one utterance after a click, never in the background).
- **Session Summary & Instant Kill Switch:** Clicking **`× End`** on the corner video or **`End & Wipe`** immediately stops camera capture, tears down the SDK session, wipes RAM, and shows a **Before → After Calm Harmony** summary.
- **Accessible Controls:** Built-in **Light / Dark mode**, **High Contrast**, **Calm Motion (Reduced Motion)**, and optional **Soft Harmonic Chimes**.

---

## Consent & Data Handling

- **Explicit Opt-In Gate:** No camera permission is requested and no frame is captured until you check the consent box in the Camera Consent modal and click **Enable Live Camera**.
- **Hosted vs. Local Frame Transport:** On the hosted deployment ([pulsedrift-smartspectra.onrender.com](https://pulsedrift-smartspectra.onrender.com) / [pulsedrift-smartspectra.vercel.app](https://pulsedrift-smartspectra.vercel.app)), 320×240 JPEG camera frames stream over encrypted WebSocket (`wss://`) to our Render container running `@smartspectra/node-sdk` strictly in RAM. When run locally via `npm start`, frames never leave `localhost`.
- **Zero Storage & Zero Retention:** Raw frames and decoded SmartSpectra signals exist strictly in temporary RAM; nothing is written to disk, `localStorage`, or any database. Clicking **`× End`** or **`End & Wipe`** halts capture, calls `sdk.stopAsync()` + `sdk.destroy()`, and clears all in-memory telemetry immediately.
- **SDK Telemetry Off by Default:** `SmartSpectraSDK` initializes with `enableTelemetry: false`; users can optionally opt into Presage diagnostic telemetry in the consent modal.
- **Non-Medical Disclaimer:** PulseDrift is an interactive game and everyday relaxation/accessibility experience — not a medical device and not intended for diagnosis, treatment, or medical decision-making.

---

## Quick Start (Windows, macOS Apple Silicon, Linux)

### Option 1: Try Live Online (No `npm` Required)
Open **[pulsedrift-smartspectra.onrender.com](https://pulsedrift-smartspectra.onrender.com)** (or **[pulsedrift-smartspectra.vercel.app](https://pulsedrift-smartspectra.vercel.app)**), click **Live Camera**, review & confirm the Camera Consent modal, and click **Enable Live Camera**.

### Option 2: Run 100% Locally
**Prerequisites:** Node.js >= 20 and a free Presage SmartSpectra API key from [physiology.presagetech.com](https://physiology.presagetech.com).

```bash
git clone https://github.com/Munira001/pulsedrift-smartspectra.git
cd pulsedrift-smartspectra
npm install
cp .env.example .env
# Add SMARTSPECTRA_API_KEY=<your key> to .env
npm start
```

Open **`http://localhost:3080`** in Chrome, Safari, or Edge, click **Live Camera**, review & confirm the Camera Consent modal, and breathe slowly to guide the Sky Glider through the stone gates.
