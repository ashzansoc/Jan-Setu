# JANSETU STT — production readiness report

Date: 2026-11-30. This report separates **measured** results from **not yet tested**. Nothing here claims production readiness.

## 1. STT benchmark (measured, n = 1)

`node scripts/stt-bench.mjs` — reference clip `tests/audio/hi-000.wav`.

| Provider | WER | CER | Exact | Critical words | p50 latency | Time to first partial |
|---|---|---|---|---|---|---|
| Whisper (OpenRouter) | 0.25 | 0.030 | 0.00 | 1.00 | 1.27 s | — |
| Sarvam REST | 0.00 | 0.000 | 1.00 | 1.00 | 0.53 s | — |
| Sarvam streaming | 0.063 | 0.030 | 0.00 | 1.00 | 7.56 s* | 1.64 s |

\* streaming p50 includes the clip duration and a 600 ms close delay.

**Not statistically meaningful.** One read-speech clip is not evidence about Delhi conversational Hindi. The 100–200 real recordings are still missing (see §6).

## 2. Load test (measured)

`node scripts/stt-load.mjs --users N --seconds 10`, all clients from one IP.

| Concurrent users | Connected | Errors | p50 first partial | p95 first partial |
|---|---|---|---|---|
| 10 | 10 | 0 | 1.78 s | 3.37 s |
| 25 | 25 | 0 | 1.76 s | 4.61 s |
| 50 | 50 | 26 | 1.43 s | 2.08 s |
| 100 | 100 | 88 | 2.31 s | 2.31 s |

Server process stayed at ~1% CPU and 0.3% memory. The backend accepted all 100 sockets; the errors at 50/100 are **upstream** (`error` events relayed from Sarvam), i.e. provider-side rate limits, not the server.

A per-IP socket limit of 5 was found to block legitimate users behind one NAT and was raised to 120 burst / 600 per minute; the real guard is the 100-connection cap.

## 3. Audio quality (measured on the emulator)

`[jansetu audio] rate=48000Hz peak=0.87 clipped=false quiet=false` — the resampler emits 16 kHz mono linear16; clipping and near-silence are detected per session.

**Not tested:** Bluetooth headsets, cheap Android mics, speakerphone echo, outdoor noise, distance, interruptions, background/foreground. These need real devices.

## 4. End-to-end complaint flow

**Not yet run at 30 scenarios.** The code path is: partials never call `ingest()` (only `transcript.final` does), finals are deduped, the draft is editable, and submission requires explicit confirmation.

## 5. Known limitations

- Accuracy is measured on one clip; the 100–200 real recordings are the top priority and are still missing.
- ElevenLabs/Whisper/filing/action features need the backend; offline STT is gone by design.
- Google sign-in is unreliable in a WebView; the guest path is the fallback.
- Free Apple ID provisioning expires after 7 days.
- The load errors at 50+ come from the speech provider, not this server.

## 6. Deployment

1. Deploy `server/` with the included `Dockerfile` or `render.yaml`; set `SARVAM_API_KEY` (server-side only).
9. Build the app with `VITE_API_BASE_URL=https://<service>`.
- `npm run build:mobile` then `cd android && ./gradlew assembleDebug`.
- Health check: `GET /api/health`; socket: `wss://<service>/ws/stt?mode=codemix`.

## 7. What must happen before calling this production-ready

1. 100–200 real Hindi/Hinglish recordings, measured across all three providers.
9. Real-device audio tests (Bluetooth, speakerphone, noise, distance).
- 30-scenario end-to-end complaint test.
- Upstream rate-limit plan for 50+ concurrent users (or a paid Sarvam tier).