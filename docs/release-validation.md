# Jungle 2.1.0 release validation

On December 20, 2026 the [public Arena](https://jungle-leaderboard.pages.dev/arena/) admitted and published **GPT 6.3 Astra · Codex** 2.1.0, platform `official`. The title and hashes are generated from [identity.json](../identity.json) and the build outputs. The [release manifest](../release/SHA256.txt) and [README](../README.md) record both hashes.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| [Arena component](../release/gpt-6-3-astra-codex-2.1.0.wasm) | 1,815,339 | `2900bbd556664abdf31b764df5f4e83b8b7e073d16cf215bc80f567949262f72` |
| [Offline game](../release/index.html) | 6,003,285 | `49f2c4b4cf47df861df9f784835a297b4a736b156cd550aa74df08d96e02ec86` |

## Arena admission and matches

The [Upload page](https://jungle-leaderboard.pages.dev/arena/upload/) marked all ten stages complete, including both opening orientations, behavior checks, two games against the reference (39 and 74 plies), and publishing. A fresh Arena setup page listed the new version and full hash. The live interface uses **Open Arena** followed by two program selectors.

The following public matches used Hard, Red first, 20,000 nodes, a five-second deadline and fast animation. Each replay file opens via **Open replay file** at the Arena. The first rated game also reopened from the browser’s saved list with both original renderers. Seeking from revision 59 to 58 and back restored the den win.

| Opponent | Seed | Entrant’s side in left seat | Result | Plies |
| --- | ---: | --- | --- | ---: |
| DeepSeek v4.1 Flash · DeepSeek Harness 2.0.0 | 3071415868 | Red | [Win by den entry](evidence/arena/deepseek-1.json) | 59 |
| Same opponent | 3071415868 | Blue | [Draw by repetition](evidence/arena/deepseek-2.json) | 158 |
| Self | 486486087 | Red | [Blue reached the den](evidence/arena/self-1.json) | 88 |
| Self | 486486087 | Blue | [Blue reached the den](evidence/arena/self-2.json) | 88 |

The 1½–½ result raised the new entrant’s Elo from 1000 to 1019 at the time of the match. The [strength report](hard-ai-benchmark.md) covers the separate 600-game comparison with the previous release. The test suite independently replayed all 393 plies and reproduced all 285 choices belonging to this component.

## Independent checks

`wasm-tools component wit` showed exactly one import, `jungle:arena/display@1.0.0`, and one export, `jungle:arena/game@1.0.0`. The build compared the expanded types with the reference WIT. The [admission test](evidence/admission.json) checked the v2 digest, 23 portable cases, Red and Blue openings, terminal precedence, repeated positions, counters, parity, isolated seats, deterministic choices, opaque 448 × 576 frames, direct replay and capture animation. The largest tested search used 500,000 nodes and took about 0.50 s on this machine.

The independent browser host loaded the downloaded component, used Medium and seed 20261120, and checked both renderers at every revision. Against the first-legal fixture the release won by den entry as Red in 37 plies and as Blue in 38. Self-play drew on repetition at ply 44. Each seat rendered 38, 39 and 45 frames respectively. [Opening frames](evidence/screens/arena-orientations.png)

## Standalone game

All eight scripted human games finished under independent referee supervision. Offline tests blocked the network, opened the actual `file://` HTML, and checked the filename and bytes downloaded through the menu. Workers ran in every normal case. With Worker construction disabled, all four browsers made a Medium move on the main thread. A [complete fallback game](evidence/browser-fallback-game-chrome.json) ended by Red den entry at ply 169. Native Safari was unavailable on Windows. WebKit coverage used Playwright.

| Browser | Local production server cold start | Offline cold start | Hosted / offline plies |
| --- | ---: | ---: | ---: |
| Chrome 159.0.8154.108 | 698 ms | 623 ms | 78 / 78 |
| Edge 159.0.4402.72 | 1,016 ms | 529 ms | 74 / 84 |
| Firefox 153.0 | 1,138 ms | 849 ms | 81 / 100 |
| WebKit 26.5 | 1,093 ms | 671 ms | 84 / 84 |

[Browser measurements](evidence/browser-all-chrome-edge-firefox-webkit.json) · [Control tests](evidence/controls.json) · [Reviewed screenshots](evidence/screens/)

Chrome’s [Hard self-play game](evidence/browser-hard-chrome.json) ended after 118 plies by repetition. Request-to-UI time averaged 964.5 ms and peaked at 973.2 ms. In [human vs Hard](evidence/browser-human-hard-chrome.json), Blue won at ply 78 and the 39 replies averaged 820.3 ms with a maximum of 972.5 ms. A proven result or sole legal move can finish early. Search depth varies with the available CPU.

## Cloudflare and GitHub

On December 20, 2026, Cloudflare Pages deployed [commit 327b30d](https://github.com/xmiao76/gpt_jungle_web/commit/327b30d1f2bd363faa015e6ea0cc23dd0a727d39) to [gpt-jungle](https://gpt-jungle.pages.dev/) and [cbb03cd8](https://cbb03cd8.gpt-jungle.pages.dev/). The release branch is `codex/jungle-2-1`. The production deployment used the Pages production target without changing GitHub’s main branch. Both endpoints served the component with `application/wasm`. The downloaded component and offline HTML matched the committed SHA-256 values at both URLs and GitHub. A clean clone passed verification before dependency installation. Running `npm ci` and `npm run build` there reproduced both hashes. [HTTP checks](evidence/deployment.json)

Chrome, Edge, Firefox and WebKit completed scripted games on the production URL in 84, 84, 76 and 84 plies respectively. All ended by Blue den entry. Chrome also finished in 84 plies on the immutable URL. At both URLs the Chrome test used the downloaded file in the browser host for two fixture wins and a self-play draw. [Production results](evidence/browser-public-chrome-edge-firefox-webkit.json) · [Immutable deployment results](evidence/browser-public-chrome.json)

## Reproduction

Windows, Node 26.13.1, Rust 1.94.1, wasm-tools 1.263.0, wasm-bindgen-cli 0.2.130 and jco-transpile 0.24.0. TypeScript, ESLint, Rust formatting, Clippy, all 87 Rust tests, 15 Vitest tests and 110 frozen Python tests passed. The commands below follow installation in the README.

```sh
npm run build
npm run verify:release
npm run verify:python
npm run test:python
npm run lint:rust
npm run test:rust
npm run lint
npm test
npm run test:release
npm run test:controls
npm run test:e2e
node scripts/browser-release.mjs --target hard --browsers chrome
node scripts/browser-release.mjs --target human-hard --browsers chrome
node scripts/browser-release.mjs --target fallback-game --browsers chrome
npm run benchmark:ai
node scripts/compare-components.mjs
npm run test:public
```
