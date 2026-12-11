# Club Champions — Presentation runtime
Current stack: React 19 / TypeScript / Vite / Capacitor Android 7.4.3, landscape, existing 2D simulation and Godot replay. Motion is already installed. No simulation writes from presentation and no generative AI runtime.

## Architecture
CareerV2 / MatchWorld -> read-only view models -> React DOM (sole input/focus owner) -> Motion/CSS visual layer. Semantic successful actions -> FeedbackGate -> opt-in Web Audio or initialized FMOD host + native GameFeedback plugin. Godot replay remains separate. Optional decorative Rive canvas uses pointer-events:none. No second full UI renderer or input system.

## Tokens and motion
See game-presentation.css. Surface #111c2a, raised #1a2c3e, base #080c14, accent #83d5ff, urgent #ff9292, warning #e7bd77. Names 13–15 CSS px, action 30–36 minimum where landscape requires, target 44 where feasible. 4/8/12 spacing. Tap 110ms, navigation 160–220ms, drawer 220ms, meters 250ms; reduced motion supported. Only transform and opacity animate; no animated blur or full-screen filters. Preserve fixed viewport and nested scrollports.

## Optional Rive
Install an official React/Web runtime matching the exported asset; commit package lock and local WASM. Author CC_HUD.riv, artboard HUD, state machine HUDState, ViewModel CC_HUD with number properties energy/morale/fatigue/momentum (0–100), booleans calm/match/pressure/deadline/victory, triggers tap/confirmed/goal. Bind one visual state at a time: deadline > pressure > match > victory > calm. Inputs are read-only presentation; React owns clicks. syncRive and triggerRive accept ViewModel instance handles. Mount only after local asset validated, stop offscreen, clean up on unmount. New runtime uses data binding rather than deprecated state machine inputs. Rive runtime and .riv are NOT included in this commit.

## Optional FMOD
Acquire matching licensed HTML5 or Android Studio SDK, create Master + Master.strings + UI banks with paths defined in feedback.ts, use platform-appropriate initialization and update loop, register host only after initialization and banks loaded, dispose on shutdown. One audio backend only; no duplicate stadium loop. createFmodBackend is an integration port, not a compiled FMOD runtime. Default procedural audio remains fully offline; independent sound/haptic toggles initially off. No SDK binary or bank included. Existing stadium audio remains separately controlled.
Use NoesisGUI native C++ only if intentionally replacing DOM with native renderer; DOTween requires Unity. Neither is needed for this app.

## Validation
Run existing APK workflow with presentation unit tests and two viewport browser checks. Physical device: test 867x400 and smaller viewport, verify touch, preference persistence, pause/resume, no duplicate goals on restore. Profile Chrome WebView via chrome://inspect (debug build with WebView debugging enabled), Android Studio profiler and Perfetto; target p95 frame <=16.7 ms at 60Hz, long tasks <50ms, no monotonic memory growth across 30 transitions. These are acceptance targets, not measured results. Disable effects in reduced motion; fallback remains functional without vendor assets.
