<div align="center">

<img src="jansetu-app-icon.png" alt="JANSETU" width="120" />

# JANSETU

**जनसेतु — your voice, turned into civic action.**

A voice-first civic complaint app for India. You speak — Hindi, English, Hinglish,
Bengali or Tamil — and it works out who can fix the problem, tells you, and helps
you reach them.

![Platform](https://img.shields.io/badge/platform-iOS%20%C2%B7%20Android%20%C2%B7%20web-2f6feb)
![Stack](https://img.shields.io/badge/React%2019-TypeScript-2f6feb)
![Capacitor](https://img.shields.io/badge/Capacitor-8-2f6feb)
![Status](https://img.shields.io/badge/status-actively%20built-1f883d)

<img src="docs/screenshots/home.png" alt="JANSETU home screen" width="300" />

</div>

---

## Why it exists

Most civic apps make you fill in a form, in English, on a desktop, during office
hours. JANSETU starts from the thing everyone can do: **speak your own language**.

It is not a chatbot. It is an agent with a narrow, honest job:

> **speak → understand → research → consent → act → replay**

Nothing is filed, sent or submitted without the citizen saying yes.

---

## The voice pipeline

Every stage is a direct call from the device — there is no backend to run.

```mermaid
flowchart LR
    A[You speak] -->|Whisper large-v3| B[Transcript]
    B -->|Perplexity decider| C{Conversation<br/>or action?}
    C -->|Conversation| D[Mistral replies<br/>in your language]
    C -->|Action| E[Mistral extracts<br/>category · place · duration]
    E -->|Tavily| F[Who can fix this?]
    F --> G[Reads it back<br/>mail · portal · both]
    G -->|Your choice| H[Draft + next step]
    D -->|Sarvam bulbul| I[Spoken reply]
    H -->|Sarvam bulbul| I
```

| Stage | Model | Why |
| --- | --- | --- |
| **Hear** | OpenAI Whisper large-v3 | 99+ languages, handles Hindi–English mixing |
| **Decide** | Perplexity `pplx-decider` | Returns a *probability* per question, so a near-tie stays a conversation instead of inventing a task |
| **Understand / answer** | Mistral Nemo | Extraction and replies, in the language you used |
| **Speak** | Sarvam `bulbul:v4-flash` | Indian-language voices |

---

## Research before drafting

The part that makes it useful rather than a form with a microphone.

1. You describe the problem.
2. It says *"Let me check what I can do about your complaint."*
3. It searches the web for who actually handles it.
4. It reads it back: *"I found that the Municipal Corporation of Delhi handles this.
   Should I send them an email, raise it on their portal, or both?"*
5. Only then does it record anything.

Only official `.nic.in` / `.gov.in` pages are ever offered as a portal — a PDF and a
blog both slipped through once, and the regression loop now guards it.

<img src="docs/screenshots/research.png" alt="Research and channel choice" width="300" />

---

## Screens

| | |
| --- | --- |
| <img src="docs/screenshots/home.png" width="260" /> | <img src="docs/screenshots/complaints.png" width="260" /> |
| **Home** — one button, one language | **My complaints** — every stage, with provenance |
| <img src="docs/screenshots/replay.png" width="260" /> | <img src="docs/screenshots/actions.png" width="260" /> |
| **Voice replay** — what it heard, what it did | **Action centre** — plans, steps, approvals |
| <img src="docs/screenshots/places.png" width="260" /> | <img src="docs/screenshots/profile.png" width="260" /> |
| **Places** — saved addresses and wards | **Profile** — account, language, preferences |

---

## What's real, and what isn't

Stated plainly, because a civic app that blurs this is dangerous.

| Real | Not yet |
| --- | --- |
| Speech-to-text, intent, replies, spoken output | Automated form-filling on government portals |
| Finding the authority and its official page | Actually sending email (opens your mail composer) |
| Drafts stored on-device, with full provenance | Server-side submission and acknowledgement |
| Google sign-in (native sheet) | A deployed backend |

Every record carries where it came from. Nothing is ever presented as an official
system response unless it genuinely was one.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

That is the whole setup for the web build.

### iPhone / Android

```bash
npm run build:ios    # tsc + vite build + cap sync ios
```

Then open `ios/App/App.xcodeproj` in Xcode and run it on a device. The personal
team and bundle id (`com.jansetu.app`) are already configured.

### Checks

```bash
npm run typecheck    # strict tsc
npm run build        # production bundle
node scripts/diag-probe.mjs   # regression loop (needs the dev server)
```

---

## Architecture

```
src/
  lib/
    ai/          decide.ts (routing) · remote.ts (extraction) · chat.ts (replies)
    voice/       recorder-asr · native-asr · tts · levels
    action/      research.ts · intent · planner · executor · registry
    firebase/    client · useAuth · sync
  services/      sarvam · openrouter · tavily · elevenlabs (legacy)
  screens/       home · complaints · replay · actions · profile · onboarding
  state/         conversation · complaints · settings · places
plugins/         vendored native plugins (speech-recognition, google-sign-in)
server/          optional Hono API (not used by the mobile build)
```

**Vendored plugins.** Capacitor 8's iOS project is SwiftPM-based, and the published
speech and Google plugins ship only CocoaPods podspecs — they link silently to
nothing. Both are vendored with a `Package.swift` and registered the Capacitor 8 way.

---

## Known limitations

- **Mail and portal are handed to you**, not automated — real sending and
  form-filling need the server deployed.
- **The Firebase session is in-memory on iOS**, because the lazy persistence probe
  hangs on the `capacitor://localhost` origin. A cold launch signs you out.
- **Keys are embedded in the bundle.** Fine for a personal sideload; not for
  distribution. Move behind a proxy before sharing.
- A free Apple ID profile expires after 7 days, so the iOS build needs reinstalling weekly.

---

<div align="center">

**Built for the citizen who has never filed a complaint online.**

<img src="docs/screenshots/portal.png" alt="Assisted portal filing" width="260" />

</div>