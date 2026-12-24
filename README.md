<p align="center">
  <h1>PulseDrift</h1>
  <p><strong>Hands-free, bio-reactive horizon game &amp; calm breathing companion powered by the Presage SmartSpectra SDK.</strong><br/>
  Steer a luminous orb with your live <strong>breathing wave</strong>, calm the ocean swell with your <strong>pulse &amp; HRV</strong>, and raise a drift-shield with a <strong>blink</strong> — zero controller required.</p>
</p>

<p align="center">
  <img src="docs/pulsedrift-hero.png" alt="PulseDrift — Eternal & Nolla inspired hands-free bio-reactive horizon" width="100%" />
</p>

---

## Live SmartSpectra Signals → Gameplay Mapping

PulseDrift integrates **`@smartspectra/node-sdk` (v3.5.0)** using all three core metric families (`breathingMetrics`, `cardioMetrics`, `faceMetrics`) plus on-demand **`sdk.requestInsight()`**:

| SmartSpectra Signal | Protobuf Field | Real-Time Effect in PulseDrift |
|---|---|---|
| **Chest Breathing Wave & Rate** | `breathing.upperTrace`, `breathing.rate` | Lifts the orb on inhale, glides it down on exhale through luminous horizon rings |
| **Pulse Rate & HRV** | `cardio.pulse.rate`, `cardio.hrv.rmssd` | Calms ocean swell turbulence, expands the diffused aura, and raises Calm Streak (`1.0× → 3.0×`) |
| **Blinking & Expressions** | `face.blinking`, `face.expression` | **Blink** raises a 4s drift-shield; **Smile** widens upcoming rings for true zero-hands accessibility |
| **SmartSpectra AI Reflection** | `sdk.requestInsight()` + `insight` event | On-demand, non-medical calm reflection spoken aloud by the local browser Voice Guide |

---

## Visual Showcase

<table>
  <tr>
    <td width="50%">
      <strong>Live Telemetry Sparklines &amp; Horizon</strong><br/><br/>
      <img src="docs/pulsedrift-sparklines.png" alt="Live Calm Harmony, Breathing Pace, and Pulse sparklines" width="100%" />
    </td>
    <td width="50%">
      <strong>Calm Voice Guide &amp; SmartSpectra AI Reflection</strong><br/><br/>
      <img src="docs/pulsedrift-voice-guide.png" alt="Calm Voice & SmartSpectra Insight card" width="100%" />
    </td>
  </tr>
</table>

---

## Architecture

```text
Browser Webcam (getUserMedia, RGBA 320x240 @ 15fps)
   │  explicit opt-in consent gate + WebSocket binary frame stream
   ▼
Node.js + Express + ws (server.js)
   │  @smartspectra/node-sdk (v3.5.0)
   │  • sdk.useCustomInput() + sdk.sendFrame(rgba, w, h, stride, PixelFormat.kRGBA, tsUs)
   │  • sdk.useCamera(CameraSelection.default) also supported
   │  • requestedMetrics: [...breathingMetrics, ...cardioMetrics, ...faceMetrics]
   │  • sdk.requestInsight(prompt) → 'insight' event
   ▼
Live Horizon Canvas (60fps) + Frosted Sparkline Cards + Local Web Speech Voice Guide
```

---

## Accessibility & Wellbeing Design

- **100% Hands-Free Play:** Entire experience is playable using only breathing, pulse steadiness, and blinking/smiling — zero keyboard or mouse required.
- **Calm Voice Guide & Push-to-Talk Q&A:** Local `SpeechSynthesis` speaks soft inhale/exhale pacing cues and reads SmartSpectra reflections aloud; opt-in push-to-talk `SpeechRecognition` lets you speak questions out loud hands-free (only active on click, never in the background).
- **Live Web Showcase:** [pulsedrift-smartspectra.vercel.app](https://pulsedrift-smartspectra.vercel.app) *(Guided Preview + Voice Q&A; run locally via `npm start` for full `@smartspectra/node-sdk` live camera sensing)*.
- **Accessible Controls:** Built-in **Light / Dark mode**, **High Contrast**, **Reduced Motion**, and optional **Soft Harmonic Chimes**.

---

## Consent & Data Handling

- **Explicit Opt-In Gate:** No camera frame is ever captured until you check the consent box in the Camera Consent modal.
- **Zero Storage & Zero Retention:** Raw frames and decoded SmartSpectra signals exist strictly in temporary RAM; nothing is written to disk or any database. Clicking **Stop & Wipe** halts capture, destroys the SDK session, and clears all memory immediately.
- **SDK Telemetry Off by Default:** `SmartSpectraSDK` initializes with `enableTelemetry: false`; users can optionally opt into Presage diagnostic telemetry in the consent modal.
- **Non-Medical Disclaimer:** PulseDrift is an interactive game and everyday relaxation experience — not a medical device and not intended for diagnosis, treatment, or medical decision-making.

---

## Quick Start (Windows, macOS Apple Silicon, Linux)

### Prerequisites
- **Node.js >= 20** (Node 24 LTS recommended)
- A free **Presage SmartSpectra API key** from [physiology.presagetech.com](https://physiology.presagetech.com)

### Run Locally
```bash
git clone https://github.com/Munira001/pulsedrift-smartspectra.git
cd pulsedrift-smartspectra
npm install
cp .env.example .env
# Paste your SMARTSPECTRA_API_KEY into .env (or enter it in the in-app Consent modal)
npm start
```

Open **`http://localhost:3080`** in Chrome, Safari, or Edge, click **Start Live Camera**, review & confirm the Camera Consent modal, and breathe slowly to guide the orb through the rings.
