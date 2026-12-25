---
title: "PulseDrift: A Hands-Free, Bio-Reactive Sky Glider Game Powered by Presage SmartSpectra"
published: false
tags: devchallenge, presagechallenge, javascript, accessibility
---

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)*

## Prize Categories

- **Best Game or Interactive Experience**
- **Best Accessibility or Wellbeing Use**

## What I Built

**PulseDrift** is a hands-free, bio-reactive **Sky Glider** game and everyday calm-breathing companion built on **`@smartspectra/node-sdk` (v3.5.0)**. Instead of using a keyboard, mouse, or controller, you steer a glider across desert dunes and stone arches using real-time human signals from a standard webcam:

1. **Breathing Wave & Rate (`breathing.upperTrace`, `breathing.rate`)** — inhaling lifts the Sky Glider up through ancient stone gates (`+10+`); exhaling glides it smoothly down to collect golden shards (`+5`). Keeping your breath slow and steady (`5–10 br/m`) unlocks a live **2× Calm Zone Bonus**.
2. **Pulse Rate & HRV (`cardio.pulse.rate`, `cardio.hrv`)** — steadier heart rhythm raises your **0–100 Calm Harmony** score, calms sky turbulence, and builds your Calm Streak multiplier (`1.0× → 3.0×`).
3. **Blinking & Facial Expressions (`face.blinking`, `face.expression`)** — blinking raises a 4-second **Shield** that shatters dark monoliths (`+15`), and smiling widens upcoming stone gates, making the entire game playable completely hands-free.

PulseDrift also integrates **Presage SmartSpectra's built-in LLM Insights (`sdk.requestInsight()`)** paired with an optional, on-device **Calm Voice Guide** (`SpeechSynthesis`) and push-to-talk **Ask by Voice** (`SpeechRecognition`) so players can hear soft breath pacing cues and ask questions about their live session hands-free. Clicking **`× End`** or **`End & Wipe`** stops the camera, clears RAM, and shows a **Before → After Calm Harmony** Session Summary.

## Demo Video

> **TODO before publishing:** Paste your 35–45 second live webcam demo video URL (YouTube / Loom / DEV video) showing:
> 1. Checking the Camera Consent modal & clicking **Enable Live Camera**
> 2. Live SmartSpectra breathing rate (`br/m`), pulse (`bpm`), HRV, and Calm Harmony updating as you steer the Sky Glider
> 3. Clicking **`× End`** / **End & Wipe** to show the Session Summary and instant RAM wipe

![PulseDrift Sky Glider](https://raw.githubusercontent.com/Munira001/pulsedrift-smartspectra/main/docs/pulsedrift-hero.png)

## Live App, Code Repository & Setup

- **Live Hosted App (Zero Setup):** [https://pulsedrift-smartspectra.onrender.com](https://pulsedrift-smartspectra.onrender.com) *(also accessible via [https://pulsedrift-smartspectra.vercel.app](https://pulsedrift-smartspectra.vercel.app))*
- **Public GitHub Repository:** [https://github.com/Munira001/pulsedrift-smartspectra](https://github.com/Munira001/pulsedrift-smartspectra)

### Local Setup (Node.js >= 20, Windows / macOS / Linux)
```bash
git clone https://github.com/Munira001/pulsedrift-smartspectra.git
cd pulsedrift-smartspectra
npm install
cp .env.example .env
# Add SMARTSPECTRA_API_KEY=<your key from physiology.presagetech.com>
npm start
# Open http://localhost:3080
```

## How I Used the SmartSpectra SDK

- **Backend (`server.js`):** Instantiates `SmartSpectraSDK` (v3.5.0) with `enableTelemetry` controlled directly by the user's consent checkbox (`false` by default), requesting core breathing, cardio, and face metrics (`breathing.upperTrace`, `breathing.rate`, `cardio.pulse.rate`, `cardio.hrv`, `face.blinking`, `face.expression`). Uses `useCustomInput()` receiving **640×480 RGB frames at ~30fps** via `sdk.sendFrame(rgb, 640, 480, 1920, PixelFormat.kRGB, timestampUs, FrameTransform.kNone)` over WebSocket (with `useCamera(CameraSelection.default)` also supported locally).
- **Signal Decoding (`decodeMetrics`):** Decodes live protobuf packets on every `metrics` event and streams lightweight JSON telemetry back to the 60fps Sky Glider canvas and frosted sparkline cards.
- **On-Demand AI Reflection:** Calls `sdk.requestInsight(prompt)` when the user clicks **Ask Calm Guide** or uses **Ask by Voice**, listening on `sdk.on('insight', ...)` to display and optionally speak the reflection.
- **Validation Guidance:** Forwards `validationStatus` hints (such as face centering or lighting) directly to the UI for clear, non-intrusive feedback.

## Consent and Data Handling

PulseDrift was designed from the ground up with explicit consent, zero retention, and non-medical boundaries:

- **Explicit Camera Consent:** No camera permission is requested and no frame is captured until the user explicitly checks the consent box in the Camera Consent modal and clicks **Enable Live Camera**.
- **Hosted vs. Local Frame Transport:** When using the hosted Render deployment (`pulsedrift-smartspectra.onrender.com` / `pulsedrift-smartspectra.vercel.app`), 640×480 RGB webcam frames stream over encrypted WebSocket (`wss://`) to our Dockerized Render backend running `@smartspectra/node-sdk` strictly in RAM. When run locally via `npm start`, frames never leave `localhost`.
- **Zero Storage & Zero Retention:** Raw camera frames and decoded SmartSpectra signals exist strictly in temporary RAM for the active session. Nothing is written to disk, `localStorage`, or any database, and no data is shared with third parties.
- **Deletion / Kill Switch:** Clicking **`× End`** on the corner video or **`End & Wipe`** at any moment immediately stops the browser camera tracks, calls `sdk.stopAsync()` + `sdk.destroy()` on the backend, and wipes all in-memory telemetry and sparkline history.
- **SDK Telemetry Disclosure:** `SmartSpectraSDK` is initialized with `enableTelemetry: false` by default. Users can optionally opt into Presage SDK diagnostic telemetry via a separate unchecked checkbox in the Consent modal (per Presage's Telemetry & Privacy docs, diagnostic telemetry never includes raw camera frames or measured vitals).
- **AI Service & Voice Disclosure:** Optional on-demand reflections use Presage SmartSpectra's built-in `sdk.requestInsight()` engine only when explicitly triggered by the user. Spoken breathing cues run on-device via browser `SpeechSynthesis`, and optional push-to-talk voice questions use browser `SpeechRecognition` strictly for one utterance per click — never listening in the background and never recording or storing voice audio.
- **Non-Medical Use:** PulseDrift is strictly an interactive game and everyday relaxation/accessibility tool — it makes no medical, diagnostic, or treatment claims.
