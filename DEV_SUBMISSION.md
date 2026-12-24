---
title: "PulseDrift: A Hands-Free, Bio-Reactive Horizon Game Powered by Presage SmartSpectra"
published: false
tags: devchallenge, presagechallenge, javascript, accessibility
---

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)*

## Prize Categories

- **Best Game or Interactive Experience**
- **Best Accessibility or Wellbeing Use**

## What I Built

**PulseDrift** is a hands-free, bio-reactive horizon game and everyday calm-breathing companion built on **`@smartspectra/node-sdk` (v3.5.0)**. Instead of using a keyboard, mouse, or controller, you guide a luminous orb across a serene horizon using three real-time human signals from a standard camera:

1. **Breathing Wave & Rate (`breathing.upperTrace`, `breathing.rate`)** — inhaling gently lifts the orb; exhaling glides it smoothly down through luminous light rings.
2. **Pulse Rate & HRV (`cardio.pulse.rate`, `cardio.hrv.rmssd`)** — as your heart rhythm steadies, ocean wave turbulence calms, the diffused background aura expands, and your Calm Streak multiplier rises (`1.0× → 3.0×`).
3. **Blinking & Facial Expressions (`face.blinking`, `face.expression`)** — blinking raises a 4-second luminous drift-shield, and smiling gently widens upcoming rings, making the entire game playable completely hands-free.

PulseDrift also integrates **Presage SmartSpectra's built-in LLM Insights (`sdk.requestInsight()`)** paired with an optional, 100% on-device **Calm Voice Guide** (`SpeechSynthesis`) that speaks gentle inhale/exhale pacing cues and reads reflections aloud for accessible, eyes-relaxed play.

## Demo Video

> **TODO before publishing:** Record a 30–45 second live webcam demo video on your laptop running `npm start` at `http://localhost:3080` showing:
> 1. Checking the Camera Consent modal & enabling live camera
> 2. Live SmartSpectra breathing rate, pulse BPM, and Calm Harmony sparklines updating as you breathe & blink
> 3. Asking Calm Guide (`sdk.requestInsight()`) and clicking **Stop & Wipe**
>
> Paste your YouTube / Loom / DEV video embed URL here!

![PulseDrift Hero](https://raw.githubusercontent.com/Munira001/pulsedrift-smartspectra/main/docs/pulsedrift-hero.png)
![PulseDrift Live Telemetry Sparklines](https://raw.githubusercontent.com/Munira001/pulsedrift-smartspectra/main/docs/pulsedrift-sparklines.png)
![PulseDrift Calm Voice & SmartSpectra Insight](https://raw.githubusercontent.com/Munira001/pulsedrift-smartspectra/main/docs/pulsedrift-voice-guide.png)

## Code Repository & Setup

- **GitHub Repository:** [https://github.com/Munira001/pulsedrift-smartspectra](https://github.com/Munira001/pulsedrift-smartspectra)

### Local Setup (Node.js >= 20, macOS / Windows / Linux)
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

- **Backend (`server.js`):** Instantiates `SmartSpectraSDK` with `requestedMetrics: [...breathingMetrics, ...cardioMetrics, ...faceMetrics]`, `enableTelemetry` controlled directly by the user's consent checkbox (`false` by default), and `useCustomInput()` receiving 320×240 RGBA frames via `sdk.sendFrame(..., PixelFormat.kRGBA, timestampUs)` over a local WebSocket (with `useCamera(CameraSelection.default)` also supported).
- **Signal Decoding (`decodeMetrics`):** Decodes live protobuf packets on every `metrics` event, extracting `breathing.upperTrace`, `breathing.rate`, `cardio.pulse.rate`, `cardio.hrv`, `face.blinking`, and `face.expression`.
- **On-Demand AI Reflection:** Calls `sdk.requestInsight(prompt)` when the user clicks **Ask Calm Guide**, listening on `sdk.on('insight', ...)` to display and optionally speak the reflection.
- **Validation Guidance:** Forwards `validationStatus` hints (e.g., face centering or lighting) directly to the UI so users get clear feedback without clutter.

## Consent and Data Handling

PulseDrift was designed from the ground up with explicit consent, zero retention, and non-medical boundaries:

- **Camera Consent:** No camera permission is requested and no frame is captured until the user explicitly checks the consent box in the Camera Consent modal and clicks **Enable Live Camera**.
- **Storage, Sharing & Retention:** **Zero storage and zero retention.** Raw camera frames and decoded SmartSpectra signals exist strictly in temporary RAM for the active session. Nothing is written to disk, localStorage, or any external database, and no data is shared with third parties.
- **Deletion / Kill Switch:** Clicking **Stop & Wipe** at any moment immediately stops the browser camera tracks, calls `sdk.stopAsync()` + `sdk.destroy()` on the backend, and wipes all in-memory telemetry and sparkline history.
- **SDK Telemetry Disclosure:** `SmartSpectraSDK` is initialized with `enableTelemetry: false` by default. Users can optionally opt into Presage SDK diagnostic telemetry via a separate unchecked checkbox in the Consent modal (per Presage's Telemetry & Privacy docs, diagnostic telemetry never includes raw camera frames or measured vitals).
- **AI Service & Voice Disclosure:** Optional on-demand reflections use Presage SmartSpectra's built-in `sdk.requestInsight()` engine only when explicitly triggered by the user. Spoken breathing cues run locally via browser `SpeechSynthesis`, and optional push-to-talk voice questions use browser `SpeechRecognition` strictly for one utterance per click — never listening in the background and never recording or storing voice audio.
- **Non-Medical Use:** PulseDrift is strictly an interactive game and everyday relaxation/accessibility tool — it makes no medical, diagnostic, or treatment claims.
