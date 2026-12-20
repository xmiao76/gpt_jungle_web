# Hard engine strength

Hard scored **81.58%** against the 2.0.0 search from commit `01bd6697f2301caf82bdd14e287a2bdafa7bf61e`. Over 300 openings, each played twice with colors exchanged, it won 462 games, drew 55 and lost 83. The paired 95% bootstrap interval is **78.58%–84.42%**.

| Nodes per move | Games | Wins | Draws | Losses | Score | Paired 95% interval |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 200 | 169 | 8 | 23 | 86.50% | 81.75%–90.75% |
| 5,000 | 200 | 154 | 21 | 25 | 82.25% | 77.00%–87.00% |
| 20,000 | 200 | 139 | 26 | 35 | 76.00% | 70.75%–81.00% |

A win counts as 1, a draw as ½ and a loss as 0. Each pair uses the same seed, position, reversible history and budget. The 95% intervals use 10,000 resamples of whole opening pairs with bootstrap seed 20261120. As Red, 2.1.0 scored 231 wins, 24 draws and 45 losses. As Blue it recorded 231 wins, 31 draws and 38 losses.

## Candidate selection

The first candidate scored 70.42% in 60 development pairs against 2.0.0. It evaluated trap coverage, coordinated den attacks, rat survival and jumps. It resolved den threats at the horizon and scored each move once for ordering. [First trial](evidence/search-pilot.json)

The second candidate increased elephant and lion values, rewarded forward river jumps and used deeper reductions on late quiet moves with re-search. A shallow static cutoff skips some low-risk branches. Against the first candidate it scored 58.75% in 120 new pairs, with a paired 95% interval of 53.33%–64.17%. The combined result favored the second candidate. The 1,000- and 20,000-node individual trial intervals included 50%. [Second trial](evidence/search-trial.json)

The final comparison uses a separate range of opening seeds. Each starts from the canonical Red opening followed by 6–25 deterministic random legal moves, stopping before a terminal move. Both engines use the same native Rust v2 referee, one fresh search per move and a fixed node ceiling. The tests separately compare the standalone and component decisions. These estimates describe the sampled positions and budgets. They do not establish optimal play or measure time-limited browser strength.

## Reproduce

Run `npm run benchmark:ai` from a checkout containing the 2.0.0 commit. The default parameters are 300 pairs and opening offset 300. The script compiles the historical strategy in an ignored directory, applies each chosen move with the current rules, checks both node ceilings and writes [all game records](evidence/strength.json). For a short run use `npm run benchmark:ai -- 6 300` and set `JUNGLE_REPORT` to a separate output path. Set `JUNGLE_BASELINE` to `171e08a541f955d8c6ee699d97085220866c32f1` and pass `120 120` for the second trial.

## Distributed binaries

Run `node scripts/compare-components.mjs` after `npm ci` to play the checked-in 2.1.0 and 2.0.0 components against each other with the independent JavaScript referee. Both components render every revision. From the canonical Red opening at seed 20261120 the release won by den entry in all four games. At 20,000 nodes it won in 53 plies as Red and 100 as Blue. At 100,000 nodes it won in 141 plies as Red and 78 as Blue. The small sample confirms play from the standard opening, separately from the randomized comparison. [Binary hashes and moves](evidence/component-games.json)

## Public Arena

On December 20, 2026 the release scored 1½–½ against DeepSeek v4.1 Flash · DeepSeek Harness v2.0.0 on Hard at 20,000 nodes per move. It won by den entry as Red and drew by repetition as Blue. The Arena updated its initial 1000 Elo to 1019. This one official pair is an integration result. The confidence intervals above refer to the much larger 2.0.0 comparison. [Official replays](evidence/arena/)
