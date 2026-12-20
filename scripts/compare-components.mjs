// Supplement the large native trial with end-to-end games between the two
// distributed Arena files from the canonical opening.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { compile } from "../conformance/compile.mjs";
import { instantiate } from "../conformance/seat.mjs";
import { Referee, legal, wire } from "../conformance/referee.mjs";

const [hash, name] = readFileSync("release/SHA256.txt", "utf8").split(/\s+/);
const contract = new Uint8Array(readFileSync("conformance/contract.wasm"));
const load = (file) =>
  compile(new Uint8Array(readFileSync("release/" + file)), contract);
const current = await load(name);
const previous = await load("gpt-6-2-astra-codex-2.0.0.wasm");
assert.equal(current.hash, hash);
assert.equal(
  previous.hash,
  "cc17fc4561a2ee32790fd66006ead24a833192e2e0947c850ddf6e1735019b34",
);
const games = [];
const seed = 20261120;
for (const budget of [20000, 100000]) {
  for (const candidate of ["red", "blue"]) {
    const ref = new Referee();
    const players = {};
    for (const side of ["red", "blue"]) {
      const entry = side === candidate ? current : previous;
      const player = await instantiate(
        entry,
        (src) =>
          import(
            "data:text/javascript;base64," + Buffer.from(src).toString("base64")
          ),
      );
      player.init({ seat: side, difficulty: "hard", seed });
      players[side] = player;
    }
    while (true) {
      const s = ref.state,
        state = wire(s);
      for (const side of ["red", "blue"]) {
        players[side].frame(state, side === "blue", 1000);
      }
      if (s.status !== "playing") break;
      const moves = legal(s);
      const index = players[s.toPlay].move(state, moves, budget);
      assert(moves[index]);
      ref.apply(moves[index]);
    }
    const { winner, reason, history } = ref.state;
    console.log({ budget, candidate, winner, reason, plies: history.length });
    games.push({ budget, candidate, winner, reason, history });
  }
}
writeFileSync(
  "docs/evidence/component-games.json",
  JSON.stringify(
    {
      current: current.hash,
      previous: previous.hash,
      seed,
      difficulty: "hard",
      games,
    },
    null,
    2,
  ) + "\n",
);
