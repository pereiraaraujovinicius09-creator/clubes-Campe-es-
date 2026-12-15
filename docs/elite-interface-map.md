# Elite interface map and validation
Scope: Android football manager, landscape-first. Identity: light blue, navy-black and white. Existing routes, data and simulations retained.

| Area | Existing interface | Phase status |
|---|---|---|
| Startup and loading | ProgressLoading | rebuilt phase 1; measured progress preserved |
| Home and career slots | HomeScreen / StudioLauncher | rebuilt phase 1 |
| Career library | StudioLibrary | rebuilt phase 2 |
| New career | StudioCreator | role guidance and division filter phase 2; original create flow retained |
| Preferences | GameSettingsPanel | updated visual presentation phase 2 |
| Career central | StudioHub / CareerDashboardDepartments | rebuilt phase 1 |
| Squad, tactics, training, staff | football-office, training-tactics-office | palette and selection/focus states; full screen-specific layout redesign pending |
| Transfer market | market-office | palette and selection/focus states; structural redesign pending |
| Youth | academy-office | palette and selection/focus states; structural redesign pending |
| Administration, debt, stadium | club-mobile | palette and selection/focus states; structural redesign pending |
| Calendar and competitions | season-compact, league-office | palette and selection/focus states; structural redesign pending |
| Bux | bux-office | palette and selection/focus states; economy unchanged |
| Match renderer, cinematics, awards | Existing V221 components | preserved, no structural change in these phases |

Audit framework: task discoverability, hierarchy, clarity, empty states, focus, contrast, touch targets, motion and responsive reflow. No browser capture capability for Product Design in the current conversation; this map is a code-based inventory, not a completed screenshot audit. Existing automated browser geometry and regression checks remain enabled; hardware QA is separate.
