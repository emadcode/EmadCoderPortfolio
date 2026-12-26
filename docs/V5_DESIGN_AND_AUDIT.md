# EMAD CODER V5 — Design Direction & Live Audit

**Date:** 2026-12-25  
**Branch:** `redesign/v3-visual-overhaul`  
**Audited Live Preview:** `https://emadcode.github.io/EmadCoderPortfolio/preview/` (commit `933e8d1`)  
**Preserved Production:** `https://emadcode.github.io/EmadCoderPortfolio/` (`main`)  
**Creative Reference:** `https://www.amirshetaia.com/` (benchmark only — zero code, branding, or asset cloning)

---

## 1. Live Preview Audit Inventory (Commit `933e8d1`)

Verified via live Chrome QA (`d976afa8-153a-43f1-85c9-af60ed4e552b`) with **0 console JS/WebGL/asset errors**:

| Area | Status @ `933e8d1` | V5 Upgrade Action |
|---|---|---|
| `1440×900` Dark Hero + Spider-Man Bust | PASS — clean framing, head/neck tracking, zero `BOOT 000%` | Route tracking through unified `pointerEngine`; add subtle proximity lean & studio rim light |
| Scene 02 Portrait Scrim Contrast | PASS — crisp `VERIFIED GITHUB AVATAR` & `@emadcode` | Upgrade to layered GLSL `PortraitDepthCanvas` shader with strict facial protection zone |
| `1440×900` Light Mode Scrollbar | PASS — light scrollbar via `color-scheme: light` | Preserve and sync portrait lighting (`uLightMode`) |
| `1440×900` Arabic RTL Hero | PASS (2 minor nits) | Isolate `<bdi dir="ltr">Spiderware (CC-BY-4.0)</bdi>` & use `IBM Plex Sans Arabic` on RTL `.font-mono-tech` |
| `768×1024` Tablet Drawer | PASS — zero duplicated utility icons | Keep clean; add compact Audio Mixer trigger |
| `320×568` & `390×844` Mobile | PASS — zero overflow, centered bust | Ensure E.C.O floating panel & expanded mode fit cleanly inside `320px` |
| Global Pointer Listeners | Fragmented (`CustomCursor`, `AtmosphericCanvas`, `ArachnidMaskScene`, `InteractivePortrait` each ran separate listeners) | Consolidate into singleton `pointerEngine.ts` (one `rAF`, zero React rerenders, pauses on `document.hidden`) |
| Website Audio (`sound.ts`) | Basic single-chord oscillator drone + simple clicks | Replace with 4-channel `audioEngine.ts` (Master / Music / Ambient / UI / Voice), section harmonies, soft convolution reverb, auto-ducking |
| AI Assistant (`AIAssistantWidget`) | Basic chat modal without voice core, tool registry, or hardware consultation | Rebuild as **E.C.O — Emad Cognitive Operator** (real mic `AnalyserNode`, real-time/SSE backend hooks, honest unconfigured state, validated tool registry, verified PC build consultant, Admin tab) |

---

## 2. Reference Interaction Principles (Amir Shetaia & International Benchmarks)

Studied from `amirshetaia.com`, Codrops, Awwwards, GSAP Showcase, and Godly — translated into original Emad Coder interactions:

- **Weighted Pointer Presence** → Unified `pointerEngine.ts` damping normalized coordinates, velocity, direction, and proximity across cursor, atmosphere, 3D lights, Spider-Man head/neck bones, portrait parallax, and gaming cover tilt.
- **Interactive Identity Portrait** → `PortraitDepthCanvas.tsx`: real Emad photo rendered through a custom WebGL shader with smooth background/shoulder depth parallax and an **explicit facial protection mask** so eyes, glasses, nose, and mouth never warp. Toggleable Depth Inspection Mode reveals the depth field cleanly.
- **Editorial Calm & Restraint** → Keep default audio silent, avoid neon clutter/fake telemetry, isolate RTL technical strings cleanly, and let real photography + real GLB models lead.
- **Living Conversational Operator** → `E.C.O`: calm cyan energy core + real audio-reactive ring driven solely by live microphone FFT or active speech cadence, never faking activity when standby/disconnected.

---

## 3. V5 Technical Architecture

### 3.1 Global Pointer Engine (`apps/web/src/lib/pointerEngine.ts`)
- Single passive event registration (`pointermove`, `pointerleave`, `touchmove`, `scroll`, `visibilitychange`).
- Computes damped `sx/sy`, velocity `vx/vy`, `speed`, `angle`, `scrollProgress`, `scrollVelocity`, `activeSection`, `isIdle`, and `cursorLabel` in a single `requestAnimationFrame` loop.
- Zero per-frame React state updates; subscribers read snapshots or subscribe selectively.

### 3.2 Layered WebGL Portrait (`apps/web/src/components/three/PortraitDepthCanvas.tsx`)
- Loads verified photo as `THREE.Texture` (`SRGBColorSpace`).
- Custom GLSL shader builds a smooth subject/background depth field with a radial oval facial lock (`smoothstep` zeroing UV displacement over the face/glasses).
- Supports pointer-responsive lighting, controlled edge halo, touch parallax, and `uInspectDepth` mode.
- Falls back gracefully to CSS perspective tilt when WebGL is disabled, `classicMode` is on, or `reducedMotion` is enabled.

### 3.3 4-Channel Intelligent Audio Mixer (`apps/web/src/lib/audioEngine.ts`)
- Single `AudioContext` created strictly on explicit user gesture (silent by default).
- Channels: `musicGain` (calm felt-piano/pad chords + synthesized room impulse reverb), `ambientGain`, `uiGain` (crisp glass click / mechanical switch resonance on Hardware & Lab routes), and `voiceGain` routed into `masterGain`.
- Section-aware harmonic palettes smoothly crossfade on route changes **without restarting music**.
- Auto-ducking (`setVoiceActive`) smoothly ducks music & ambient to ~20% over 250ms while E.C.O listens/speaks and restores over 600ms afterward.

### 3.4 E.C.O — Emad Cognitive Operator
- **Shared Contract (`packages/shared/src/eco.ts`)**: `EcoToolActionSchema` strict discriminated union allowlist, `EcoVoiceProfileSchema`, `recommendPCBuildForQuery()` deterministic consultant backed by `validatePCCompatibility()`.
- **Backend (`apps/api`)**: non-destructive migration `0003_v5_eco_assistant.sql`, `/assistant/config`, `/assistant/chat`, `/assistant/stream` (SSE), `/assistant/realtime-session` (ephemeral WebRTC token when `OPENAI_API_KEY` is present, honest `503 PROVIDER_NOT_CONFIGURED` otherwise), and CSRF-protected Admin settings/knowledge CRUD.
- **Security Guarantee**: API keys stay strictly server-side; prompt-injection guardrail stays active; tool actions never run arbitrary JS, never access admin routes, and require explicit user confirmation before loading a suggested PC build or submitting forms.
