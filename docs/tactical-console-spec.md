# Club Champions — Tactical Console

## Contract
100dvw × 100dvh, safe areas, no document scrolling. Fixed 40px header, 66–93px left rail, central workspace and contextual right inspector. Scroll is permitted only inside bounded lists, inspector content and compact panels. Main landscape acceptance sizes: 667×375, 768×354, 867×400, 915×412 and 1280×720. Portrait fallback scrolls inside the workspace; match session pauses in portrait.

## Design tokens
Black/graphite, white, electric violet (#A100FF, #7500C9 on filled controls for contrast); 1px borders, 4px radius, tabular numerals. Optional club accent defaults off; club badges and grass retain their real colors. No CSS or UI from the V197 branch is used by active routes. Existing renderer is reused only as a field renderer.

## Modules
- Entry: career slots, account, club selection, create career, DataPack validation, settings.
- Shell: rail, header, central and inspector layouts.
- Hub: actual next fixture, table, form, finances, morale, injured count, news.
- Tactics: formation, drag/drop and touch swap, bench, filters, pressing and mentality.
- Squad: search, position filter, player inspector.
- Market: current market, player details, fee/wage/months, proposal engine.
- Finance: current balance, budgets, monthly ledger and debt overview.
- Competitions: league table and club calendar from engine.
- Matchday: existing match state, 1/2/4x and pause (opt-in reducer only for new console), field canvas/Pixi and radar, feed, possession/shots/xG, substitutions, tactical instructions, save result via completeRound.
- Packs: existing parser and storage for ZIP/JSON/CSV and packaged logos; review before import.

## Integration boundaries and remaining work
This is the first functional slice, not feature parity with all legacy screens. No database migration. Old mechanics and interface code remain in repository for reference, but old UI not rendered. Full international competitions, youth, professional office, presidency, Bux shop, advanced transfer contracts, detailed finances, staff, training, match sound, heat map and cinematics need dedicated new modules. Account sync and game settings use existing services. Physical device, APK, accessibility/contrast audit and performance measurements still pending. Dynamic accent changes a decorative token, not the entire palette. No claim of 120FPS delivered. Current club selection does not yet include every customization or division filter. Do not merge until regression and browser tests pass.
