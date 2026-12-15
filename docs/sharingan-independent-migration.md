# Sharingan — independent UI migration

Baseline: V238 commit 4c91d30cd700bb988d0705dfb9dbc587763f4ce7. First implementation: launcher only, independent sg-* component tree and stylesheet. Existing HomeScreen session, slots and Bux callbacks are retained. Eight color tokens match Figma file yQwHar6xJaKfjK99akN3f7 (frame 2:2); Figma sample content is illustrative. No database or game-engine changes.

Acceptance: landscape 640×360, 768×354, 867×400, 932×430; fixed shell, independent save scrolling, real continue/create/settings/challenges actions, empty state and keyboard focus. Existing browser suite remains enabled. Further screens require individual migration and validation; do not declare entire UI complete on launcher changes alone.
