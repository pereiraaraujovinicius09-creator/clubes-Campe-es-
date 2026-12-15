# Sharingan independent rebuild

Branch redesign/sharingan: do not build or publish an APK until the user requests it. Baseline V239 source. Stable release branch remains unchanged.

## Migration ledger
- Launcher: independent layout (prior commit; verify separately).
- Career library: new master/detail selection, search, rename/remove/open callbacks unchanged.
- Settings: new two-category workspace, persistence and feedback callbacks preserved.
- Career creator: new profile editor, country/division/club directory and contract workspace; retained callbacks and validation.
- Career central: new match ticket, priority feed, indicators, searchable department directory; real callbacks and role constraints preserved.
- Roster: independent player list and profile layout, filters and tabs retained.
- Market, academy, board and season overviews: isolated layout and action controls; detailed views still require migration.
- Training, tactics and staff: independent coaching workstations; retained training focus, automatic plan, tactical coordinates, individual instructions, set pieces, staff effects and navigation. Embedded existing controls still require visual QA.
- Authentication, recovery and loading: original access layout, real progress and Supabase callback logic retained.
- Career shell, common department rail and shared work panels: independent layout with compatibility hooks. Newsroom rebuilt with category filters and article reader. Detailed business forms retain original controls; do not count those as individually rebuilt.
- Competition directory and overview: season summary and scrollable tournament tickets, new detail composition; existing table, bracket and draw logic retained. Pregame and live broadcast: independent match ticket, enlarged pitch and consolidated stats/event desk; renderer and playback unchanged. Detailed sheets and results still require visual QA.
- Home shell, secondary career list, wallet and daily challenges rebuilt; existing account and reward callbacks preserved. Professional and operations desks, vice-president advice use new navigation and panel layouts; individual institutional controls retained.
- Detailed market, academy and administration headers, negotiation, scout dossier, academy profile, finance flow and ticket controls updated; calendar selected-date contrast improved. Academy now distinguishes actual GER and potential. These are targeted detail improvements, not a complete replacement of every nested view.
- Heritage and strategy desks, institutional panels and interval briefing restructured; original data, actions and match progression retained.
- Remaining: browser validation and per-screen visual review, nested business forms, bracket/draw, result sheets and secondary embedded controls. Do not count shared styling as full replacement.

No completion claim until browser geometry, interaction and regression tests pass. No database or match-engine modifications in visual migration.

## Verification
Branch build checks now run the existing real Chromium interaction suite and retain screenshots, using only the web bundle. No Gradle, Android packaging or release steps are included. Compilation and unit-test success do not imply visual approval. Inspect screenshot artifacts before declaring a visual migration complete.

- Knockout and draw: added phase/status readouts and consistent tournament presentation, without changing draw persistence or fixture logic. Final match report now separates score and statistical comparison. Match controls updated. Browser audit 620 reached news; repaired obsolete selector, keeping its real interaction assertion.

## Screenshot audit 621
50 screenshots inspected manually at 867×400. Found horizontal compression in market, academy and board overviews, stretched season crests, purple controls and blue cinematic chrome. Corrected overview direction and crest sizing; added explicit geometry regression checks. Requires a fresh browser run. Not a completed Product Design audit.

## Subsequent closure batches
- Legacy department grid isolated; run 49565773943 exercised both 867×400 and 768×354 career navigation, then failed on populated national selection at 640×360. National workspace constrained and eligible players paginated, pending verification.
- Operations: split scouting, travel, press/TV and federation views into independent panes. Professional reputation and history rebuilt; institutional ledgers get independent scrollports. Preserved titles used by regression assertions.
- Portal dialogs/alerts/sheets: Sharingan-scoped styling, close labels and focus handling; shared controls preserved.
- Career moments: independent press stage and response desk, award sequence and winner metrics; existing cinematic data and callbacks preserved. Ceremony unit tests included in CI and press geometry added to browser smoke.
- These changes are implementation progress, not visual acceptance. Remaining: verify latest CI, review screenshots of all nested club/competition/match views, run Product Design audit and actual device performance checks. No APK.

## Visual QA 2026-12-15
- Downloaded fresh 136-image Chromium artifact from successful run 49566746424; reviewed all 62 captures at 867×400 (including home, library, market, academy, planning, national, live match and ceremonies). The review revealed persistent purple selected controls in embedded offices, despite ruby shell. Confirmed screenshot pixel RGB 238/137/255; old global --primary and --ccx-ice match that value. Applied scoped token and selected-control overrides and added computed-background assertions for football, academy and transfer actions. This is a targeted screenshot review, not a completed Product Design audit; no physical-device performance measured.

## Final closure status
- Run 49567371016 passed 315/315 regressions, both web builds and browser interaction checks in four landscape resolutions. Fresh artifact 16895315361 contains 136 screenshots. A subsequent accent test on 49568066585 correctly failed at the football selected button (RGB 238,137,255). Root conflict located in fc-inspired.css: global default button and tab rules explicitly used the retired purple palette. Replaced those legacy palette values in the relevant styles and added scoped default button rules. No tests bypassed.
- Extended browser journey to professional, institutional and strategy screens, preserving all existing navigation and callbacks. Acceptance is pending a clean run of these new checks. Physical Android performance and Product Design browser audit remain unverified; do not claim 100% or publish an APK based on unit tests alone.
