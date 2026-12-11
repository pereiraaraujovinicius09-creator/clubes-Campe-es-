# Manager systems — integration v1

This upgrade keeps CareerV2 and the live-match snapshot schema compatible by adding optional fields. Missing fatigue is zero. Existing finance, contract ownership, save, tactical formations and schedule are retained.

## Rules and tuning
- Fatigue 0–100: 90 minutes adds 24 + (100-stamina)*0.12; daily recovery 8 (12 on recovery plan, 7 injured); weekday intensive training adds 5. Match strength loses 0.075 rating per fatigue point; 2D movement multiplier 1-0.0012*fatigue. Quick simulated injury probability = (0.003+0.025*(1-energy/100)^2+0.018*(fatigue/100)^2)*minutes/90, bounded at 6%. Live engine retains its injury tick and includes fatigue in risk. These are game tuning parameters, not medical estimates.
- Utility AI: pass, shoot and carry compared by normalized scores; fourth power weighted selection with seeded engine RNG and original-style cadence. Shooting unavailable before progress 67%. Pressing ranks distance, energy, tackle skill, pressing instruction and fatigue; remaining players keep formation/recovery behavior. Quick score model remains calibrated separately.
- Rival buying: 32 positional need + 28 upgrade + 15 resale + 15 affordability + 10 wage affordability minus competition. 85% cash ceiling, squad limit and availability checks, original transfer ledger used. Seller premium +12% for a thin position, up to +12% competition; expiring contracts retain original discount. This is not yet a full auction/bidding-war system.
- Locker room: influence 55% leadership +30% experience +15% age factor. High-rated senior players with fewer than 45 minutes across 3 games lose 2–3 morale per match; existing promise system 120 minutes/3 games and captain remain. Three unhappy players can trigger a locker-room event; existing event cooldown/limit applies.
- Scout: deterministic bounded estimates, initial margin 10 GER/13 POT, each completed mission multiplies width by .66 (floor 2); staff quality modifies margin. Estimated confidence is UI feedback, not a probability guarantee. Market presentation now uses ranges; underlying price and ranking are still calculated from internal values.
- Priority cards: fatigue >=65 / energy <60, last-match promises, active offers and agreements expiring within one day. On exact expiry date publish a news alert. Existing deal deadlines are used; country-specific transfer windows are not introduced here.

## Verification
1. Unit tests for fatigue, utility, scouting, buyer score.
2. Existing transfer/save/calendar/live-engine regression checks.
3. Existing two landscape resolution browser tests.
4. Play real device, sample season distributions and compare live/quick goals before adjusting balance. Do not reset careers.
