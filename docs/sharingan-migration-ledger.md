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


## Auditoria manual — 15/12/2026
Escopo: commit 9753dc2c567180d6a22aebaa90be15220578734e; execução [49568815316](https://github.com/pereiraaraujovinicius09-creator/clubes-Campe-es-/actions/runs/49568815316). Resultado: 315/315 testes de regressão, compilação e bundle web aprovados; teste real de navegação 867×400 e 768×354; seleções e partida em 640×360, 768×354, 867×400 e 932×430. Artefato 16893627370: 164 PNGs. Revisão manual comparativa: 136 capturas da execução anterior 49567371016 e 82 da execução atual (867 e 640). Não equivale à auditoria interativa do Product Design.

| Área | Estado | Evidência / melhoria |
|---|---|---|
| Início, biblioteca, central | Aprovado com ressalva | launcher-867, library-867, dashboard-640x360: navegação e ações principais claras; textos auxiliares e ícones compactos exigem teste de toque real. |
| Elenco, treino, tática, saúde | Aprovado funcionalmente | actual-867x400-lineup, training, tactics, fitness: abas e ações principais agora rubi; cores roxas residuais nos indicadores e opções táticas. |
| Mercado e base | Aprovado funcionalmente | actual-867x400-market-wizard, market-search, academy-training, academy-roster: conflito de cor corrigido nas principais seleções e botões; formulários detalhados ainda exigem inspeção em estados preenchidos. |
| Finanças, planejamento, calendário | Aprovado com ressalva | actual-867x400-debt, finance, planning-finance90, calendar: ação principal visível; badges roxos residuais e densidade dos textos secundários. |
| Administração e estratégia | Aprovado funcionalmente | actual-867x400-professional-*, strategy-*: novas rotas exercitadas; alguns estados vazios têm pouco contexto e listas longas exigem confirmação de rolagem e legibilidade. |
| Competições | Aprovado funcionalmente | competitions-full-867, bracket-full-867: tabela ocupa a tela; chaveamento com uma única fase deixa espaço horizontal ocioso (não é falha do sorteio). |
| Seleções | Aprovado funcionalmente | national-squad-640x360/867x400: paginação funciona e área cabe na tela; poucas linhas visíveis, cabeçalho e ferramentas consomem altura. |
| Partida e cenas | Aprovado funcionalmente | aether-live-640/867, arrival-867, press-867: controles e composição legíveis nas capturas; FPS, áudio, latência e transições reais não medidos. |
| Configurações | Aprovado funcionalmente | settings-867: persistência testada; 120 FPS é limite configurável, não medição. |

Prioridades: P1 aumentar área útil de convocação e legibilidade de textos pequenos; P2 remover vestígios roxos sem alterar cores semânticas e melhorar layout de chaveamento com fase única; P2 estados vazios e feedback em telas secundárias. Não foram constatados bloqueios de navegação no teste automatizado executado. Não foi possível executar auditoria Product Design neste modo; exige Work. Não se declara conformidade de acessibilidade, 120 FPS reais ou estabilidade de APK. A versão principal permanece intocada. Nenhum APK gerado.

## Correções da auditoria
- Chaveamento de fase única agora usa grade responsiva, sem área horizontal ociosa; fases múltiplas mantêm a árvore e conexões confirmadas. Estados sem confrontos explicam a próxima etapa.
- Convocação internacional: cabeçalho/abas compactos, busca e formação na mesma linha, paginação fixa no rodapé, linhas com altura explícita e convocados destacados. Teste exige quatro linhas completas em telas de 640×360 ou maiores e verifica paginação.
- Paleta antiga das opções táticas e comandos de jogo corrigida na origem, positivos/negativos com cores semânticas. Tipografia de metadados das competições e áreas administrativas reforçada. Estados vazios de competições, seleção, estratégia, carreira profissional e base ganharam orientação contextual.
- Validação dos novos commits ainda necessária. Auditoria manual anterior não equivale a Product Design ou teste físico Android. Sem APK, sem alterações na main.
