'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const sharp = require('sharp');
sharp.concurrency(1);
sharp.cache(false);
const { WebSocketServer } = require('ws');
const {
  SmartSpectraSDK,
  CameraSelection,
  SmartSpectraLogLevel,
  ProcessingStatus,
  PixelFormat,
  FrameTransform,
  ValidationCode,
  MetricType,
  breathingMetrics,
  cardioMetrics,
  faceMetrics,
  decodeMetrics,
} = require('@smartspectra/node-sdk');

// On Windows, SmartSpectra's native MediaPipe LocalFileContentsCalculator can
// resolve smartspectra_manifest.json's relative resource_root_dir (".") against
// process.cwd(). Align cwd to the native SDK package root so bundled .tflite
// models under graph/models/ always resolve cleanly.
try {
  const nativePkgName = `@smartspectra/node-sdk-${process.platform}-${process.arch}/package.json`;
  const nativePkgDir = path.dirname(require.resolve(nativePkgName));
  const modelsDir = path.join(nativePkgDir, 'graph', 'models');
  const modelFiles = fs.existsSync(modelsDir) ? fs.readdirSync(modelsDir) : [];
  console.log(`[SmartSpectra native] ${nativePkgDir} (${modelFiles.length} models)`);
  if (process.platform === 'win32') {
    process.chdir(nativePkgDir);
    console.log(`[SmartSpectra native] Set Windows cwd -> ${process.cwd()}`);
  }
} catch (err) {
  console.warn('[SmartSpectra native] Could not inspect native model dir:', err.message);
}

const PORT = Number(process.env.PORT || 3080);

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const VALIDATION_LABELS = Object.fromEntries(
  Object.entries(ValidationCode).map(([k, v]) => [v, k])
);
const STATUS_LABELS = Object.fromEntries(
  Object.entries(ProcessingStatus).map(([k, v]) => [v, k])
);

function getConfiguredApiKey(overrideKey) {
  const key = (overrideKey || process.env.SMARTSPECTRA_API_KEY || '').trim();
  return key && key !== 'your_smartspectra_api_key_here' ? key : '';
}

function safeAvailableCameras() {
  try {
    return SmartSpectraSDK.availableCameras();
  } catch {
    return [];
  }
}

function extractSignals(decoded) {
  if (!decoded || typeof decoded !== 'object') return null;

  const last = (arr) => (Array.isArray(arr) && arr.length > 0 ? arr[arr.length - 1] : null);

  const breathing = decoded.breathing || {};
  const bRate = last(breathing.rate);
  const bTrace = last(breathing.upperTrace) || last(breathing.lowerTrace);

  const cardio = decoded.cardio || {};
  const pulseObj = cardio.pulse || decoded.pulse || {};
  const pRate = last(pulseObj.rate);
  const hrvObj = Array.isArray(cardio.hrv) ? last(cardio.hrv) : cardio.hrv;

  const face = decoded.face || {};
  const blink = last(face.blinking);
  const expr = last(face.expression);

  return {
    timestamp: Date.now(),
    breathingRate: bRate && typeof bRate.value === 'number' ? Number(bRate.value.toFixed(1)) : null,
    breathingConfidence: bRate && typeof bRate.confidence === 'number' ? Number(bRate.confidence.toFixed(1)) : null,
    breathingStable: Boolean(bRate && bRate.stable),
    breathingWave: bTrace && typeof bTrace.value === 'number' ? Number(bTrace.value.toFixed(4)) : null,
    pulseBpm: pRate && typeof pRate.value === 'number' ? Number(pRate.value.toFixed(1)) : null,
    pulseConfidence: pRate && typeof pRate.confidence === 'number' ? Number(pRate.confidence.toFixed(1)) : null,
    pulseStable: Boolean(pRate && pRate.stable),
    hrvRmssd: hrvObj && typeof hrvObj.rmssd === 'number' ? Number(hrvObj.rmssd.toFixed(1)) : null,
    blinking: Boolean(blink && blink.detected),
    expression: expr ? (expr.label || expr.name || (typeof expr.value === 'number' ? String(expr.value) : null)) : null,
  };
}

let activeSdk = null;
let activeMode = null;

async function teardownSdk() {
  if (activeSdk) {
    const sdkToClose = activeSdk;
    activeSdk = null;
    activeMode = null;
    try {
      await sdkToClose.stopAsync();
    } catch {}
    try {
      await sdkToClose.destroy();
    } catch {}
  }
}

app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    sdkVersion: SmartSpectraSDK.version || '3.5.0',
    apiKeyConfigured: Boolean(getConfiguredApiKey()),
    cameras: safeAvailableCameras(),
    activeMode,
    privacy: {
      rawVideoStored: false,
      cloudBiometricsStored: false,
      retention: 'Zero — live signals exist in RAM only and clear immediately on stop or wipe.',
    },
  });
});

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.post('/api/wipe', async (_req, res) => {
  await teardownSdk();
  res.json({ ok: true, wiped: true, message: 'Camera stopped and in-memory session state cleared.' });
});

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, sdkVersion: SmartSpectraSDK.version || '3.5.0' });
});

app.get('/privacy', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'privacy.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/telemetry' });

wss.on('connection', (ws) => {
  let frameCount = 0;
  let lastTimestampUs = 0;
  let decodingFrame = false;
  let pendingFrame = null;
  let sdkErrored = false;
  let statsWindowStart = Date.now();
  let statsWindowFrames = 0;

  async function processBinaryFrame(data) {
    if (!activeSdk || activeMode !== 'browser-camera' || sdkErrored) return;
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    if (buf.length < 18) return;
    const width = buf.readUInt32LE(0);
    const height = buf.readUInt32LE(4);
    const tsMs = buf.readDoubleLE(8);
    const payload = buf.subarray(16);
    if (width === 0 || height === 0) return;

    let tsUs = Math.round(tsMs * 1000);
    if (tsUs <= lastTimestampUs) tsUs = lastTimestampUs + 33333;
    lastTimestampUs = tsUs;

    const isJpeg = payload[0] === 0xff && payload[1] === 0xd8;
    try {
      let pixels = payload;
      let fw = width;
      let fh = height;
      let stride = width * 3;
      let fmt = PixelFormat.kRGB;

      if (isJpeg) {
        const decoded = await sharp(payload).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        if (!activeSdk || activeMode !== 'browser-camera' || sdkErrored) return;
        pixels = decoded.data;
        fw = decoded.info.width;
        fh = decoded.info.height;
        stride = fw * 3;
        fmt = PixelFormat.kRGB;
      } else {
        const isRgba = payload.length >= width * height * 4;
        const isRgb = !isRgba && payload.length >= width * height * 3;
        if (!isRgba && !isRgb) return;
        stride = isRgba ? width * 4 : width * 3;
        fmt = isRgba ? PixelFormat.kRGBA : PixelFormat.kRGB;
      }

      activeSdk.sendFrame(pixels, fw, fh, stride, fmt, tsUs);
      frameCount += 1;
      statsWindowFrames += 1;
      const now = Date.now();
      if (now - statsWindowStart >= 2000) {
        const fps = Math.round((statsWindowFrames * 1000) / Math.max(1, now - statsWindowStart));
        sendJson({ type: 'frameStats', fps, framesProcessed: frameCount });
        statsWindowStart = now;
        statsWindowFrames = 0;
      }
    } catch (err) {
      console.error('[SmartSpectra sendFrame error]', err.message);
      sendJson({ type: 'error', message: err.message || 'Frame submission failed' });
    }
  }

  const sendJson = (payload) => {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  };

  sendJson({
    type: 'hello',
    sdkVersion: SmartSpectraSDK.version || '3.5.0',
    apiKeyConfigured: Boolean(getConfiguredApiKey()),
    cameras: safeAvailableCameras(),
  });

  ws.on('message', async (data, isBinary) => {
    if (isBinary) {
      if (!activeSdk || activeMode !== 'browser-camera' || sdkErrored) return;
      if (decodingFrame) {
        pendingFrame = data;
        return;
      }
      decodingFrame = true;
      try {
        await processBinaryFrame(data);
        while (pendingFrame && activeSdk && !sdkErrored) {
          const next = pendingFrame;
          pendingFrame = null;
          await processBinaryFrame(next);
        }
      } finally {
        decodingFrame = false;
      }
      return;
    }

    let msg;
    try {
      msg = JSON.parse(data.toString('utf8'));
    } catch {
      return;
    }

    if (msg.type === 'start') {
      const apiKey = getConfiguredApiKey(msg.apiKey);
      if (!apiKey) {
        sendJson({
          type: 'error',
          code: 'NO_API_KEY',
          message: 'No SmartSpectra API key configured. Add SMARTSPECTRA_API_KEY to .env or paste it in Settings, or use Guided Preview.',
        });
        return;
      }

      await teardownSdk();
      frameCount = 0;
      lastTimestampUs = 0;
      sdkErrored = false;

      const requestedMetrics = [
        MetricType.CHEST_BREATHING,
        MetricType.ABDOMEN_BREATHING,
        MetricType.BREATHING_RATE,
        MetricType.PULSE_RATE,
        MetricType.HRV,
      ];
      const enableTelemetry = Boolean(msg.enableTelemetry);

      try {
        const sdk = new SmartSpectraSDK({
          apiKey,
          requestedMetrics,
          enableAccumulatedOutput: false,
          logLevel: SmartSpectraLogLevel.kInfo,
          enableTelemetry,
        });

        sdk.on('processingStatus', (status) => {
          console.log('[SmartSpectra status]', STATUS_LABELS[status] || status);
          sendJson({
            type: 'processingStatus',
            status,
            label: STATUS_LABELS[status] || String(status),
          });
        });

        sdk.on('validationStatus', (code, _ts, hint) => {
          sendJson({
            type: 'validationStatus',
            code,
            label: VALIDATION_LABELS[code] || String(code),
            hint: hint || '',
          });
        });

        sdk.on('metrics', (buf) => {
          try {
            const decoded = decodeMetrics(buf);
            const signals = extractSignals(decoded);
            if (signals) {
              sendJson({ type: 'metrics', source: 'smartspectra-live', signals });
            }
          } catch (err) {
            sendJson({ type: 'error', message: `Metrics decode error: ${err.message}` });
          }
        });

        sdk.on('insight', (buf, requestId) => {
          try {
            const raw = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || []);
            // Extract readable UTF-8 text from protobuf or plain payload
            let text = raw.toString('utf8').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]+/g, ' ').trim();
            if (!text) text = 'Your breathing and pulse rhythm are being tracked steadily.';
            sendJson({ type: 'insight', source: 'smartspectra-live', requestId, text });
          } catch (err) {
            sendJson({ type: 'error', message: `Insight decode error: ${err.message}` });
          }
        });

        sdk.on('error', (code, message, retryable) => {
          sdkErrored = true;
          console.error('[SmartSpectra error]', code, message, 'retryable=', retryable);
          sendJson({ type: 'error', code, message, retryable: Boolean(retryable) });
        });

        const mode = msg.mode === 'native-camera' ? 'native-camera' : 'browser-camera';
        if (mode === 'native-camera') {
          sdk.useCamera(CameraSelection.default, { width: 640, height: 480, fps: 30 });
        } else {
          sdk.useCustomInput(FrameTransform.kNone);
        }

        sdk.start();
        activeSdk = sdk;
        activeMode = mode;

        sendJson({
          type: 'started',
          mode,
          enableTelemetry,
          requestedMetricsCount: requestedMetrics.length,
        });
      } catch (err) {
        await teardownSdk();
        sendJson({
          type: 'error',
          message: err.message || 'Failed to start SmartSpectra SDK session',
        });
      }
    } else if (msg.type === 'requestInsight') {
      const prompt = String(msg.prompt || 'Give one short, calm, non-medical relaxation tip based on my current breathing and pulse pace.').slice(0, 280);
      if (!activeSdk) {
        sendJson({
          type: 'error',
          message: 'Start a live SmartSpectra camera session first to call sdk.requestInsight().',
        });
        return;
      }
      try {
        const requestId = activeSdk.requestInsight(prompt);
        sendJson({ type: 'insightPending', requestId, prompt });
      } catch (err) {
        sendJson({ type: 'error', message: `SmartSpectra Insight unavailable: ${err.message}` });
      }
    } else if (msg.type === 'stop' || msg.type === 'wipe') {
      await teardownSdk();
      frameCount = 0;
      sendJson({ type: 'stopped', wiped: msg.type === 'wipe', framesProcessed: frameCount });
    }
  });

  ws.on('close', async () => {
    await teardownSdk();
  });
});

process.on('SIGINT', async () => {
  await teardownSdk();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await teardownSdk();
  process.exit(0);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PulseDrift running at http://localhost:${PORT} (SmartSpectra SDK v${SmartSpectraSDK.version || '3.5.0'})`);
});
