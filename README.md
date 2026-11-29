# Jungle

Play Dou Shou Qi against the local AI or watch two AIs play. For offline play, open `release/index.html` from a checkout. It includes the artwork, rules engine and Arena download in one file.

[Play Jungle](https://gpt-jungle.pages.dev/) · [Single-file HTML](https://gpt-jungle.pages.dev/release/) · [Download the Arena WASM](https://gpt-jungle.pages.dev/gpt-6-2-astra-codex-2.0.0.wasm)

<!-- release -->

GPT 6.2 Astra · Codex · 2.0.0

- Model GPT 6.2 Astra, code agent Codex, platform official.
- Engine 2.0.0, Rust / WebAssembly.
- Source https://github.com/xmiao76/gpt_jungle_web
- Rules `desktop-jungle-v2` · `a457bbc009e975a9eafe5ff1f8fa40ca2548f2a689b121c8c4ed99dd0f3fdc57`
- `gpt-6-2-astra-codex-2.0.0.wasm` · SHA-256 `cc17fc4561a2ee32790fd66006ead24a833192e2e0947c850ddf6e1735019b34`
- `release/index.html` · SHA-256 `d485e9679b2f48f5f13d68813850e41b1133700e6082fa9168da60282d2e14f8`

<!-- /release -->

## Production deployment

Cloudflare Pages published commit `ad6b168` to the `gpt-jungle` project on November 29, 2026. The WASM and offline HTML at both the production URL and the immutable deployment matched the SHA-256 values above. Chrome, Edge, Firefox and WebKit each completed a game on the production site. [Immutable deployment](https://0349b85b.gpt-jungle.pages.dev/) · [Deployed source](https://github.com/xmiao76/gpt_jungle_web/tree/ad6b168)

## Playing

Select a friendly animal and then a highlighted destination. Dots indicate moves and rings indicate captures. Arrow keys move focus around the board. Flip rotates both presentation and input. Move history always uses the original square numbers. In human games Undo returns to the previous decision. In automatic games it rewinds one ply and pauses. Redo restores the move. Portable version-2 JSON saves replay from their chosen opening. Version-1 saves belong to the earlier variant.

Enter the enemy den, take the last opposing piece or leave the opponent without a legal move to win. A third occurrence of the same board and turn draws the game. A hundred quiet plies also draw. Rats swim and can capture elephants on land. Captures cannot cross a shoreline. Lions jump both river spans, tigers only the short span, and either side’s swimming rat blocks a jump. An enemy trap sets a piece’s rank to zero before the capture comparison. The in-game rules cover every rank and terrain.

## Arena

Select **Download Arena .wasm** in the game. To test it, open the conformance host, choose the downloaded file, select a seat or self-play, and click **Run match**. The replay slider lets you revisit any move. To run the same host locally, use `npm ci` followed by `npm run conformance`. [Browser conformance host](https://gpt-jungle.pages.dev/conformance/)

On November 29, 2026, the public Arena upload URL served the leaderboard homepage. When the upload form is available, choose the WASM there, wait for admission, then select **Play in left seat** or **Play in right seat**. [Public Arena upload page](https://jungle-leaderboard.pages.dev/arena/upload/)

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
npm run test:e2e
npm run benchmark:ai
wasm-tools component wit release/gpt-6-2-astra-codex-2.0.0.wasm
npm run deploy
npm run test:public
```

## Runtime

Rust owns move legality, position updates, terminal outcomes and search. The React shell maintains the undo timeline, user input, audio and animations. Human games search for up to 250 ms on Easy, 750 ms on Medium and one second on Hard. Search runs in a warmed worker. Browsers that block worker construction use short searches over individual root moves with yields between them. The Arena build uses the same engine with deterministic node limits. Easy caps the supplied budget at 1,000 and Medium at 20,000. Hard uses the host budget. Quiescence, roots, revisits, and transposition hits count toward the ceiling.

The component implements [the versioned WIT](wit/jungle.wit), embeds its artwork, and provides its own 448 × 576 RGBA renderer. The host instantiates seats in separate workers. A separate JavaScript referee owns its official position. The legacy two-piece tablebase belongs to the earlier ruleset. Release checks and browser coverage are recorded in [release validation](docs/release-validation.md). See [art credits](docs/art-license.txt).
