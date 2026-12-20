# Jungle

Play Dou Shou Qi against the local AI or watch two AIs play. For offline play, open `release/index.html` from a checkout. It includes the artwork, rules engine and Arena download in one file.

[Play Jungle](https://gpt-jungle.pages.dev/) · [Single-file HTML](https://gpt-jungle.pages.dev/release/) · [Arena](https://jungle-leaderboard.pages.dev/arena/)

![The opening board and game settings](docs/evidence/screens/setup.png)

<!-- release -->

GPT 6.3 Astra · Codex · 2.1.0

[Download the Arena WASM](https://gpt-jungle.pages.dev/gpt-6-3-astra-codex-2.1.0.wasm)

- Model GPT 6.3 Astra, code agent Codex, platform official.
- Engine 2.1.0, Rust / WebAssembly.
- Source https://github.com/xmiao76/gpt_jungle_web
- Rules `desktop-jungle-v2` · `a457bbc009e975a9eafe5ff1f8fa40ca2548f2a689b121c8c4ed99dd0f3fdc57`
- `gpt-6-3-astra-codex-2.1.0.wasm` · SHA-256 `2900bbd556664abdf31b764df5f4e83b8b7e073d16cf215bc80f567949262f72`
- `release/index.html` · SHA-256 `49f2c4b4cf47df861df9f784835a297b4a736b156cd550aa74df08d96e02ec86`

<!-- /release -->

## What changed

Choose the mode, difficulty, starting color and first mover beside the opening board. The human side starts at the bottom. Each illustrated piece carries its rank and name. The Arena renderer uses the same medallions, traps, dens and river landscape.

Hard scored **81.58%** in 600 games against 2.0.0 across three node budgets, with 462 wins, 55 draws and 83 losses. At 20,000 nodes it scored **76%**. See [the paired comparison](docs/hard-ai-benchmark.md), [release validation](docs/release-validation.md) and [development plan](docs/development-plan.md).

## Deployment

Cloudflare Pages serves [the production game](https://gpt-jungle.pages.dev/) from [release commit 327b30d](https://github.com/xmiao76/gpt_jungle_web/commit/327b30d1f2bd363faa015e6ea0cc23dd0a727d39). A clean Windows checkout produced matching component and offline HTML checksums. Chrome, Edge, Firefox and Playwright WebKit finished games on the public site on December 20, 2026. [Immutable deployment](https://cbb03cd8.gpt-jungle.pages.dev/) · [HTTP and checksum checks](docs/evidence/deployment.json)

## Playing

Select a friendly animal and then a highlighted destination. Dots indicate moves and rings indicate captures. Arrow keys move focus around the board. Flip rotates both presentation and input. Move history always uses the original square numbers. In human games Undo returns to the previous decision. In automatic games it rewinds one ply and pauses. Redo restores the move. Portable version-2 JSON saves replay from their chosen opening. Version-1 saves belong to the earlier variant.

Enter the enemy den, take the last opposing piece or leave the opponent without a legal move to win. A third occurrence of the same board and turn draws the game. A hundred quiet plies also draw. Rats swim and can capture elephants on land. Captures cannot cross a shoreline. Lions jump both river spans, tigers only the short span, and either side’s swimming rat blocks a jump. An enemy trap sets a piece’s rank to zero before the capture comparison. The in-game rules cover every rank and terrain.

## Arena

Select **Download Arena .wasm** in the game. To test it, open the conformance host, choose the downloaded file, select a seat or self-play, and click **Run match**. The replay slider lets you revisit any move. To run the same host locally, use `npm ci` followed by `npm run conformance`. [Browser conformance host](https://gpt-jungle.pages.dev/conformance/)

The [public Arena](https://jungle-leaderboard.pages.dev/arena/) accepted the release on December 20, 2026. Pick **GPT 6.3 Astra · Codex** in either seat. To import a file, use **Import .wasm** on the [Upload page](https://jungle-leaderboard.pages.dev/arena/upload/). Passing the checks and both reference games publishes the file to the public catalog. Identical bytes reuse the existing entry. Select **Open Arena**, then choose the program and version for the left or right seat. In Replays, **Open replay file** accepts [these four official games](docs/evidence/arena/).

## Build and verify

Use Node 22.16 or newer, the repository’s pinned Rust toolchain and wasm32-unknown-unknown target, wasm-tools 1.263.0, and wasm-bindgen-cli 0.2.130. A release build uses relative asset URLs. The requirements and development milestones are in [jungle_prompt.md](jungle_prompt.md).

```sh
npm ci
cargo install --locked wasm-tools --version 1.263.0
cargo install --locked wasm-bindgen-cli --version 0.2.130
npm run build
npm run dev
npm run preview
```

The release command writes the static site to `dist`, the component and local HTML to `release`, and both SHA-256 values to this README and `release/SHA256.txt`. The HTML embeds the very same standalone engine as the hosted UI. Opening it through a file URL requires no installation or network.

```sh
npm run verify:release
npm test
npm run test:rust
npm run test:release
npx playwright install chromium firefox webkit chrome msedge
npm run test:e2e
npm run test:controls
npm run benchmark:ai
node scripts/compare-components.mjs
wasm-tools component wit release/gpt-6-3-astra-codex-2.1.0.wasm
npm run deploy
npm run test:public
```

## Runtime

Rust owns move legality, position updates, terminal outcomes and search. The React shell maintains the undo timeline, user input, audio and animations. Human games search for up to 250 ms on Easy, 750 ms on Medium and one second on Hard. Search runs in a warmed worker. Browsers that block worker construction use short searches over individual root moves with yields between them. The Arena build uses the same engine with deterministic node limits. Easy caps the supplied budget at 1,000 and Medium at 20,000. Hard uses the host budget. Quiescence searches up to one capture on Easy, four on Medium and five on Hard, with forced den defenses resolved at the horizon. Roots, revisits, quiescence and transposition hits count toward the ceiling.

The component implements [the versioned WIT](wit/jungle.wit), embeds its artwork, and provides its own 448 × 576 RGBA renderer. The host instantiates seats in separate workers. A separate JavaScript referee owns its official position. The legacy two-piece tablebase belongs to the earlier ruleset. Release checks and browser coverage are recorded in [release validation](docs/release-validation.md). See [art credits](docs/art-license.txt) and the [artwork sources and prompts](art/README.md).
