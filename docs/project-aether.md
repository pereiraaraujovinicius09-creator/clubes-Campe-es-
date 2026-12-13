# Project Aether / visual reconstruction

Phase 1 replaces the launcher dashboard, cold boot and shared loading component, career shell and central dashboard markup. It introduces an original geometric mark, ice-blue/navy palette, shared focus/motion rules and bounded independent scroll areas. Career library and settings receive initial Aether styling; their detailed layout remains to be rebuilt.

Compatibility selectors retained on shell elements are required by existing department CSS and browser regression checks. No saved career, football simulation, audio pack, transfer rules or account data are migrated in this phase.

Next phases: detailed career creation and authentication, roster/lineup/tactics, live/halftime/results, transfer market, competitions, finances/board, academy, news and memories. Remove legacy CSS only after its dependent components have migrated. Do not present phase 1 as a complete redesign or promise device frame rates without measurement. Keep reduced-motion and low-quality settings respected. Validate all current Playwright interaction and viewport checks before publishing.

## Phase 2 / Aether Matchday
Rebuild live match presentation with portrait-first fixed viewport, bounded event feed, bottom sheets, existing Pixi/Canvas field and real stats. New pure live-session service adapts the existing fixed-step simulation and preserves the v3 save key; speed is presentation scheduling only. Important event history is retained from new matches, and legacy matches can recover only the retained events. Existing halftime advice remains, with the match palette. The user requested emerald for match controls; the rest of Aether remains ice blue. Injury auto-pause is limited to managed-team injuries and halftime is mandatory. No claim of measured phone FPS before device testing. Other department redesigns remain pending.

Phase 2 adds bundled-app browser checks at 360×640, 390×844, 430×932 and 867×400 against a persisted real match. The checks exercise actual tactics, substitution, stats and 4x playback, not mock screenshots. The old in-pitch play/tactics buttons are disabled in the new Matchday UI to avoid duplicated controls.
