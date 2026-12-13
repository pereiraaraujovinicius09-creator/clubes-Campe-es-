# Matchday 26 — redesign experimental
Rebuilt career hub markup and visual composition, with real fixture, three upcoming fixtures, nearby league rows, energy/morale, recent form, tasks and news. Retains existing callbacks and all existing departments. Adjusted persistent shell and navigation style. No game rules, saves, auth or player development changes. This is the first UI slice, not a claim of 100% screen replacement. Responsive rules for landscape/portrait; visual device validation and further department redesign remain outstanding. Branch only.

## Second slice
New launcher layout and styling for career library, creator, roster, market, academy, board, season, loading, department navigation and match broadcast. Existing detailed screens retain their existing markup and functionality; shared shell treatments do not imply complete individual redesign. No gameplay changes. Visual and runtime verification still required.

## Third slice
Dedicated national-team office with live existing call-up, formations, fixtures, group tables and historical tournament controls; direct entry through competitions directory. Existing incomplete qualification systems remain labeled. Added scrolling and presentation for professional and operations offices, authentication and pre-match. No new competition or gameplay logic. Visual device checks and individual deep subpage reconstruction remain open.

Regression follow-up: retained the three established department headings after exact-text tests failed; added a national office empty-state test and a shortcut from professional office. No tests removed.