# Sharingan independent rebuild

Branch redesign/sharingan: do not build or publish an APK until the user requests it. Baseline V239 source. Stable release branch remains unchanged.

## Migration ledger
- Launcher: independent layout (prior commit; verify separately).
- Career library: new master/detail selection, search, rename/remove/open callbacks unchanged.
- Settings: new two-category workspace, persistence and feedback callbacks preserved.
- Career creator: new profile editor, country/division/club directory and contract workspace; retained callbacks and validation.
- Career central: new match ticket, priority feed, indicators, searchable department directory; real callbacks and role constraints preserved.
- Remaining: authentication, loading, home secondary tabs, career shell, roster, tactics/training, market, academy, club, season, leagues, matches, institutional and auxiliary screens.

No completion claim until browser geometry, interaction and regression tests pass. No database or match-engine modifications in visual migration.
