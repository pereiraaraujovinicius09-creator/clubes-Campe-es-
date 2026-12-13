# Club Champions — Roadmap Master
Approved December 2026. Incremental implementation; preserve existing saves and validate Android builds. No blanket claim of completion. Current phase: remove commemorative navigation and rebalance energy recovery. Existing historical data remains readable for compatibility.

| System | Scope | Status |
| --- | --- | --- |
| 1. Players and development | Import player-only DataPack, club mapping, researched current ratings and potentials, performance-based evolution without XP, age and position-specific development | Pending DataPack / engine work |
| 2. Physical condition | Realistic readiness, accumulated fatigue, individual stamina, tactical intensity, workload and recovery | Initial recovery and match energy changes; tests pending |
| 3. Living Football | Independent AI for every club, transfers, staff, youth, finances, long-term plans, rise and decline; never delete a bankrupt club | Expand existing partial systems |
| 4. Sponsorship | Slots, local/global partners, negotiation, installments, bonuses, renewals and defaults | Planned |
| 5. Debt and sanctions | Creditors, due dates, interest, notices, tribunal, appeals, repayment and registration bans for user and AI | Planned |
| 6. SAF and investors | Investor profiles, governance, equity, staged capital, failed promises, ownership changes | Planned |
| 7. Governance | Statutes, elections, opposition, ethics, impeachment with defense and judicial intervention; SAF-specific rules | Planned |
| 8. Infrastructure | Verified facilities for all clubs, upgrades, ownership/rent/sale, construction plans, estimates, actual durations, licenses, municipal approvals, inspections and naming rights | Planned |
| 9. Supporters | Correspondence, praise, complaints, pitch and facilities feedback from fans and players, consequences for attendance and approval | Planned |
| 10. Cinematics and cleanup | Arrival, presentation, optional scenes; remove memories, mascots, albums and commemorative cards | Commemorative navigation removed; cinematics pending |
| 11. Medical | Injury categories, realistic recovery, prevention, rehabilitation, medically assessed return and recurrence | Planned |
| 12. Dressing room | Hierarchy, promises, languages, integration, meetings, incentives | Expand existing partial systems |
| 13. Scouting and agents | Regional scouting, progressive knowledge, agent relationships, clauses, financial and registration rules by league | Expand existing partial systems |
| 14. Match engine | Tactical familiarity, individual instructions, set pieces, dynamic opponent decisions | Expand existing partial systems |
| 15. Media | Press conferences, fictional backstage events, leaks, TV revenue and audience | Planned |
| 16. Logistics | Travel, altitude, congested fixtures, preseason tours, international call-ups | Planned |
| 17. Federations | Officials, competition registration, windows, foreign-player limits and historical records | Planned |
| 18. Conflicts of interest | External influence as regulated integrity risk, not legitimate contractual control over selection | Planned |
| 19. Arena events and weather | Shared venue, shows, surface type, deterioration, weather, inspections and relocation | Planned |
| 20. Integrity | Fictional investigations, due process, athlete support; no accusations against real people | Planned |
| 21. Personality | Loyalty, professionalism, ambition and adaptation | Expand existing partial systems |
| 22. Post-playing careers | Retirement into coaching, scouting, staff and management | Expand existing partial systems |
| 23. Elections | Terms, candidacies, campaigns and transitions under club statutes | Planned |
| 24. Role and coaching market | President only, coach only, or both; AI fills other roles, independent reputations, job offers and lawful appointments/elections, national teams, resignation and dismissal | Planned |
| 25. Membership | Season tickets, supporter plans, pricing and attendance | Planned |
| 26. National teams | Manager offers, squad selection, international calendar and tournaments | Planned |
| 27. Youth | U15, U17, U20, leagues, recruitment and promotion | Expand existing partial systems |
| 28. Legal | Lawyers, contractual disputes, appeals and governance | Planned |
| 29. Dynamic reputation | Leagues and nations rise/fall over decades | Planned |
| 30. Persistent universe | Move clubs and roles without resetting world, history and economy; unemployed career continues | Planned |

## Engineering constraints
One world state, deterministic simulation, bounded work per day, separate role permissions, save schema migration, testable financial ledger. No invented real-world player data where evidence is missing. Research applicable regulations before implementing sanctions, ownership and licensing. Support up to 120 FPS where hardware permits; simulation must be independent of rendering. New functions requiring space use dedicated screens. No mandatory purchases or gambling mechanics.

## Phase 2 — financial compliance
Initial salary arrears, creditor notices, simulated tribunal decision and 45-day settlement grace period, registration restriction shared by AI and human acquisition paths, payment and release, new Tribunal view. FIFA Football Tribunal FAQ (https://inside.fifa.com/en/legal/football-tribunal/faq) used as reference; 30/60-day predecision timing and generic windows are game abstractions. Existing loans and debt amortization unchanged; transfer installments, actual league windows, appeals and advanced legal simulation remain pending. Player rating/import/development system explicitly last per user direction.

## Batch 1 — 11 of the 29 systems (player data/OVR/evolution deferred)
Selected: 2 physical, 3 Living Football, 4 sponsorship, 5 compliance, 8 infrastructure, 9 supporters, 10 cinematics/cleanup, 11 medical, 12 dressing room, 19 arena, 25 membership. V163 adds functional first-pass facility conditions and timed projects, complaints, AI repairs, arena reservations and revenue, pitch risk in quick matches, membership and discounted gate income, simulated medical classification in live and quick matches, protected training, adaptation to new clubs, additional commercial slots and conflict guard. Existing scene and governance mechanics remain. None of these 11 are certified complete; real facility research, climate postponements, neutral venues, full licenses, AI parity, rehabilitation detail and cinema settings still pending. Tests added but CI result pending.

### V164 — compliance expansion
Implemented purchase/sale installments, due-date cash movements, receivable settlement, tribunal payment agreements and review requests. Generic three-full-window limit based on FIFA Football Tribunal FAQ https://inside.fifa.com/en/legal/football-tribunal/faq; actual federation dates, appeals to independent bodies, interest and sanctions for other obligations still need further work. No changes to player ratings or development.

### V165–166 — facilities, commercial, supporter and presentation work
Added simulated weather inspections, postponements before subsequent fixtures, alternate venue and reduced gate capacity; neutral quick-match calibration and pitch effects in 2D. IFAB Laws 1 and 5: https://www.theifab.com/laws/latest/the-field-of-play/ and https://www.theifab.com/laws/latest/the-referee/ . Venue rules are game abstractions, not verified local licensing rules. New commercial contracts use fictional sponsors, ledger payment delays, settlement, renewal and default termination. Facility correspondence can be answered; completed work resolves related letters. Optional arrival scenes and cinematics setting. Remaining: exhaustive real infrastructure data, detailed ownership/legal permits, AI parity for sponsorship/membership/medical, individual physiotherapy, explicit same-site recurrence, richer scenes, and validated long seasons. Player data/development unchanged.

### V167 — individual physical state for AI
Sparse per-athlete condition persisted after AI matches, lazy recovery, injury exclusion, transfer/loan preservation, age effects on recovery and pressing in quick energy drain. Medical history and simulated recurrence records. Existing player rating/potential/XP work stays deferred. AI commercial and membership parity and extensive performance validation remain incomplete.

### V169 — autonomous commercial and membership economy
AI clubs now maintain independent supporter approval, paid membership, recurring commercial slots and actual home attendance revenue instead of a fixed per-match payment. User membership presets include priority and differentiated prices/discounts. This does not certify full commercial parity, and the priority benefit is currently modeled through demand rather than a ticket-queue interface.

### V170 — locker room and medical plans
Added captaincy, reinforcement and starting-position commitments, team meetings, collective victory rewards, leadership departure consequences, individual prevention settings and medical staff quality. Starting-position promises use the recorded starting formation, not every live position change. Rehabilitative stages are fictional game labels, not medical treatment instructions. No overhaul of player OVR/XP.

### V171 — property and project management
Added source-backed facility identities for Corinthians, Flamengo and Palmeiras; remaining clubs retain explicit unverified entries. Added separate asset tenure, construction proposals with technical study, board approval, simulated permits and revision, execution payments, suspension, inspection and inauguration; asset purchase, rental, disposal and naming contracts. Generic licensing flow draws on https://prefeitura.sp.gov.br/web/licenciamento/w/servicos/3573 and https://prefeitura.sp.gov.br/web/licenciamento/w/servicos/265080 ; specific requirements, costs and durations are fictional. This is not exhaustive real-world property research or municipal-law implementation for all countries. New stadium construction creates an asset but selecting it as the primary venue is still pending.

## Batch 2 — ten systems selected
6 SAF/investors; 7 governance; 21 personality; 22 post-playing careers; 23 elections; 24 roles/coaching market; 26 national teams; 28 legal; 29 league reputation; 30 persistent universe. Batch 1 remains open. V172 initial role selection, coach delegation, manual UI permission guard, independent reputation, job offers and club change preserving fixtures and transfer history. Archived local club assets do not fully evolve offscreen yet. No unemployment or simultaneous national-team job yet. Other second-lot systems pending. Player OVR/XP deferred.

### V173 — institutional foundation
Simulated investor offers with ownership participation, council support gate, phased capital and defaults, debt/football allocation, election terms/candidacy/vote, documented arrears inquiry and defense, legal office contracts/review. Infrastructure allocation currently earmarked only by choice, not a dedicated restricted ledger. Generic rules, not real club statutes/SAF law or jurisdiction-specific legal process. AI governance parity, automatic interim management, full judicial process and election campaigns remain pending.

### V174 — professional personality, retirement transitions, reputation
Added deterministic fictional professional preferences used in transfer acceptance, retired coach careers and hireable ex-athlete staff, yearly league/country reputation based on competitive results, squad quality, facilities and economic strength. Reputation influences transfer willingness. Agent careers are classified but not yet integrated with negotiations. Historical player data/OVR/XP untouched.

### V175 — national-team foundation
Independent national-team invites, four-year simulated contracts, nationality-based selection from available rosters, call-up editing, formation, friendly calendar and automatic results with club-date conflict checks and player fatigue. No official international competitions or universal nationality verification yet. Batch 2 has initial implementations of all ten selected systems, not integral completion. Both batches remain open. Eight additional systems remain before the deferred player OVR/data/evolution overhaul.

## Batch 3 — remaining eight systems
13 Scouting/agents; 14 tactical engine; 15 media; 16 logistics; 17 federations; 18 conflict of interest; 20 integrity; 27 youth. V176 adds a dedicated operations screen, progressive scout confidence, fictional agent profiles, tactical familiarity affecting quick matches, set-piece preparation and taker registration, paid travel and fatigue, tour, TV rights, press responses, optional registration lists, fictional referee profiles, cumulative club records and independent integrity review, youth division fix and registration ban checks. No betting gameplay, no harmful misconduct instructions, no accusations against real people. Agent commissions and set-piece execution still require integration, real federation rules and world parity pending. This is not full completion.

### V177 — cross-system integration
Managed-side set-piece takers and preparation in the live engine; fictional referee strictness affects cards; sampled AI clubs maintain youth cohorts, invest and promote eligible prospects under registration sanctions. All 29 selected systems have foundations, but original exhaustive requirements are not complete. Player overhaul remains deferred.

### V178 — integration verification checkpoint
Optional intermediary fee is included in initial cash, total transfer budget, accepted contract and finance ledger; removed-president guard respects actual active mandate. Third batch and prior batches are still open for full real-world rule coverage, robust AI parity and long-horizon testing. This is a release checkpoint, not a 100% completion claim. Player overhaul remains deferred.

### V179 — mandatory expanded regression suite
The existing world-life accounting assertion now explicitly includes the independently tracked academy expense. All twelve new roadmap test files are included in both required build and Android workflows (previous green runs only covered selected older regressions). No certification until results are known.

### V180 — cross-system closure work
CBF official 2027 international registration periods (4 Jan–2 Mar and 19 Jul–10 Sep) are used for known international arrivals in Brazil and registration-ban window counting. Source: https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro/a/cbf-oficializa-calendario-do-futebol-profissional-masculino-de-2027 ; other years/countries remain modeled, not verified. Completed new stadiums can become the main venue, with capacity reflected by careerClub, and receive naming rights. Infrastructure investment earmark is tracked (not a legally restricted separate cash account). Expired investor offers clear; interim AI administration now handles commercial offers when the user lacks presidential authority. Daily sports operations are idempotent; medical prevention affects energy recovery. Player OVR/evolution overhaul remains deferred. Full real-world rules and complete global facility verification remain open.

### V181 — persistent former clubs and multi-season checks
When leaving a club, preserve its commercial contracts and member base in the AI economy. On returning, load current AI commercial contracts rather than old expired copies. Former managed clubs continue paying debt installments and advancing property projects using independent balances, without duplicating ordinary AI payroll. Added a reduced two-season end-to-end simulation test and cross-system tests to both CI workflows. This is a bounded regression scenario, not certification of decades with every DataPack club. Historical sponsor arrears conversion and full offscreen institutional governance remain incomplete.

### V182 — employment and institutional continuity
Renunciation and sole-president dismissal now enter an explicit unemployed state; the last club remains an observed club and its fixtures are automatically processed through the existing match engine on calendar advancement. Club decisions are blocked and monthly job offers continue. Full independent no-club dashboard is represented by a dedicated home panel. Archived clubs continue investment installments and legal fees without triggering user dismissal from the wrong club. Brazil 2026 registration dates also recorded (CBF). No rating/XP overhaul. Full international regulatory coverage and all real club facilities remain unverified. Tests added to existing required continuity suite.

### V183 — delegated recruitment and fair youth competition
Coach-only reinforcement requests now actually attempt an autonomous transfer using the existing contractual, budget, registration and roster constraints rather than simply displaying approval. Youth competitions use deterministic double round robin with byes when necessary; all opponents meet home and away. CBF 2026/2027 international arrival windows enforced where countries are known. Existing player progression code unchanged. No global completeness certification; real data and official national-team competition coverage still require work.

### V184 — national competition engine
Added fictional continental and world cups with roster eligibility, deterministic group schedule, standings, qualification into semifinals/final, tiebreak winners, historical champions, and a dedicated tournament view. Missing eligible squads or unavailable dates never produce fabricated results. This is an expandable simulated competition format for 4/8 teams, not official FIFA/CONMEBOL/UEFA rules or a verified 48-team World Cup. Nationality data and official qualifying cycles remain pending; no change to player OVR/evolution.

### V185 — election campaigns and national calendar consistency
Fictional club elections now have competing slates, declared platforms, periodic deterministic polls, campaign debates/member meetings, cooldown, candidacy deadline, actual share tally and persistent election history. Rules are simulated (plurality voting), not a claim of individual club statute compliance. National cup years suppress overlapping friendly fixtures. Tests added to existing mandatory CI suites. No change to player data/OVR/development.

### V186 — international bracket foundations
Added parameterized senior/youth national tournament group sizes and single-leg knockout stages, including best thirds and bronze; original 4/8-team simulated careers remain compatible. The official qualification/calendar, edition-specific group tiebreaks and third-place mappings, squad-age enforcement, wider country roster data and global tournament activation are not yet integrated. Club World Cup 32-team format and Intercontinental bracket with explicit six confederation slots added to the existing matchday engine; cyclical champion qualification and real calendar remain pending. Intercontinental roles must be supplied explicitly; current ordering uses AFC/OFC opener as a game assumption, not edition-specific host rotation. Added regression cases; CI not yet verified. No player overhaul.

### V187 — international calendar and eligibility safeguards
Club World Cup is scheduled only in the 2025+four-year cycle using a recurring simulated June/July calendar. Intercontinental alternates AFC/CAF opening opponent against OFC (FIFA source: https://www.fifa.com/en/tournaments/mens/fifa-club-world-cup/articles/fifa-council-confirms-key-details-club-world-cup-2025), and may start from six completed current-career continental championships when all six are present in the competition scope. No generic knockout fallback for intentionally unavailable formats in new schedules. Existing played seasons are not rewritten. World Cup group size verified against https://www.fifa.com/en/articles/article-fifa-world-cup-2026-mexico-canada-usa-new-format-tournament-football-soccer; bracket uses generic group separation rather than official match allocation. Full qualifying systems and national tournament activation remain pending. Tests added; no certification until CI passes.

### V188 — selection qualifiers and edition-aware rules
Added a reusable group schedule, standings and playoff path engine, CONMEBOL 2026 90-match format/result selection, 2026 intercontinental playoff seeding and final entrant validation, declarative stages for all six confederations, and partial FIFA Series schedules. National career recognizes all ten CONMEBOL countries plus previous European countries; no players invented. EURO uses the official 15 third-place pairings from UEFA 2026–28 Art. 21. Edition templates distinguish EURO 2024/2028 and UEFA Nations League's 2026/27 transition to three 18-team leagues. Other stage plans are data, not automatic simulation: full persistent global qualifying cycles, actual country database, ranking and exact regulation tiebreaks, 2030 host-specific access lists, CAF/AFC/CONCACAF/OFC progression, Nations League and continental qualification integrations remain open. FIFA Series knockout consolation match not yet integrated. Sources: https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/road-to-world-cup-26-qualifiers-usa-canada-mexico/ ; https://documents.uefa.com/r/Regulations-of-the-UEFA-European-Football-Championship-2026-28/Article-21-Match-system-final-tournament-knockout-stage-Online ; https://www.uefa.com/euro2028/news/0299-1dcf36ade17c-099c9d4b7d85-1000--euro-2028-qualification-system-approved/ ; https://www.uefa.com/uefanationsleague/news/0298-1d6ef1acfaef-b54fcf1da859-1000/ . No overhaul of OVR/evolution.
