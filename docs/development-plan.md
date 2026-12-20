# Jungle 2.1 development plan

1. Preserve the v2 profile, opening fixtures, saved games and Arena WIT. Pin the prior 2.0.0 engine at commit `01bd669` for comparison.
2. Evaluate den guards, live rat and elephant interactions, river mobility and coordinated attacks. Resolve threats at the search horizon, then test selective search against the first candidate. Choose the stronger candidate on paired openings.
3. Replace the initial overlay with a visible board and direct choices. Give every piece a portrait, name, rank and side. Share pre-rendered art between the browser and the component.
4. Test new positions, rule and move parity, cancellations, save and replay handling, full games, timing and the two orientations. Review desktop, phone and component screenshots.
5. Evaluate the final engine on a separate sample of 300 color-swapped opening pairs. Publish the raw records, intervals and commands.
6. Package the component, static game and offline HTML in one build. Check both hashes. Commit the outputs together on the release branch. Verify Cloudflare Pages, the independent browser referee and the public Arena, including a replay seek.
