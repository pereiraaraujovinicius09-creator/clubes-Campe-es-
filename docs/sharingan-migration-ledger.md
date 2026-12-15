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
- Remaining: home secondary tabs, market detail, academy detail, club detail, season detail, leagues, matches, institutional and auxiliary screens.

No completion claim until browser geometry, interaction and regression tests pass. No database or match-engine modifications in visual migration.
