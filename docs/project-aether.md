# Project Aether / visual reconstruction

Phase 1 replaces the launcher dashboard, cold boot and shared loading component, career shell and central dashboard markup. It introduces an original geometric mark, ice-blue/navy palette, shared focus/motion rules and bounded independent scroll areas. Career library and settings receive initial Aether styling; their detailed layout remains to be rebuilt.

Compatibility selectors retained on shell elements are required by existing department CSS and browser regression checks. No saved career, football simulation, audio pack, transfer rules or account data are migrated in this phase.

Next phases: detailed career creation and authentication, roster/lineup/tactics, live/halftime/results, transfer market, competitions, finances/board, academy, news and memories. Remove legacy CSS only after its dependent components have migrated. Do not present phase 1 as a complete redesign or promise device frame rates without measurement. Keep reduced-motion and low-quality settings respected. Validate all current Playwright interaction and viewport checks before publishing.

## Phase 2 / Aether Matchday
Rebuild live match presentation with portrait-first fixed viewport, bounded event feed, bottom sheets, existing Pixi/Canvas field and real stats. New pure live-session service adapts the existing fixed-step simulation and preserves the v3 save key; speed is presentation scheduling only. Important event history is retained from new matches, and legacy matches can recover only the retained events. Existing halftime advice remains, with the match palette. The user requested emerald for match controls; the rest of Aether remains ice blue. Injury auto-pause is limited to managed-team injuries and halftime is mandatory. No claim of measured phone FPS before device testing. Other department redesigns remain pending.

Phase 2 adds bundled-app browser checks at 360×640, 390×844, 430×932 and 867×400 against a persisted real match. The checks exercise actual tactics, substitution, stats and 4x playback, not mock screenshots. The old in-pitch play/tactics buttons are disabled in the new Matchday UI to avoid duplicated controls.

## Phase 2.1 / Landscape correction
The native manifest generator already locks MainActivity to sensorLandscape. Live Matchday is landscape-first with a larger original Pixi/Canvas stadium, preserved stands, supporter sound and the existing separate instant simulation option. Portrait browsers display a rotate notice and pause the session. The normal match reducer enforces one tick per original 85 ms interval; even restored 2x/4x saves return to normal without resetting football state. Only start/pause/resume is exposed. Browser checks now target 640×360, 768×354, 867×400 and 932×430. The generic engine retains internal batched simulation for non-watched matches.

## Phase 3 / Departments
Shared Aether department navigation, panel chrome, inputs, data rows and active states; settings status dashboard; updated career library and creation wizard presentation; updated market, academy, treasury, squad and tactics presentation; Aether styling across competitions/bracket, calendar, news, manager, training, performance, staff, planning, memories, Bux, authentication and quick result. Existing nested workflows and business logic retained. Old CSS selectors retained for geometry and behavioral compatibility; not every subview is a ground-up markup rewrite. Browser navigation and control regression checks remain mandatory; physical Android validation still required.

## Studio reset / first structural replacements
New independent Aether Studio launcher and career dashboard components, with original photographic hero, alternate grid composition, persistent top navigation and functional game callbacks. New shell replaces previous nested chrome while keeping compatibility hooks required by unmigrated department subviews. No claims of complete rewrite: advanced sections still need independent replacements. Existing local data, stadium simulation and match controls unchanged.

Replaced four more department landing screens with independent StudioMarket, StudioAcademy, StudioBoard and StudioSeason components. They receive real calculated data and action callbacks; advanced searches, contract editors, tables and youth subviews remain existing workflows. Layout regression hooks remain until full migration.

Additional structural replacements: roster list and athlete sheet, settings, career library, shared loader. Added Studio tests for real navigation and settings callbacks. Career creation wizard details, lineup board, tactics and deeper financial/competition/market workflows still need independent markup. No full-completion claim.

Replaced career creation with StudioCreator, a three-step horizontal layout with separate identity/appearance, country search, club selection, and contract controls. Changed lineup markup to a custom SVG tactical grid and compact player markers; simulation stadium is untouched. Competition directory and selected-tournament header use new structure. Remaining legacy workflow bodies and visual regression tests are explicitly tracked.

## Competition Centre / dedicated pages
Reference: official Football Manager Console competition manual (overview, stages, fixtures and rules). Aether keeps its own artwork and layout. Replaces the side-by-side office with a searchable club competition directory, a full-viewport competition overview, and separate full-screen table, fixtures/results, knockout tree, draw, stats and rules screens. Back navigation retains competition selection and the underlying schedule. Existing competition calculations, qualifying marks, DataPack membership and saved draws are unchanged. Full-screen tree shows confirmed ties only, with phase selection and scrolling; no invented future opponents. Added browser and component regression checks.
