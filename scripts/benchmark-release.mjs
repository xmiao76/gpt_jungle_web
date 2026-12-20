import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
const dir = "generated/strength",
  ref =
    process.env.JUNGLE_BASELINE ?? "01bd6697f2301caf82bdd14e287a2bdafa7bf61e";
for (const sub of ["baseline/src", "src"])
  mkdirSync(dir + "/" + sub, { recursive: true });
const git = (...args) => execFileSync("git", args);
const files = git(
  "ls-tree",
  "-r",
  "--name-only",
  ref,
  "engine/crates/jungle-search/src",
)
  .toString()
  .trim()
  .split(/\r?\n/);
// Use the unmodified search and evaluation of the previous v2 release.
for (const file of files) {
  const source = git("show", ref + ":" + file);
  writeFileSync(dir + "/baseline/src/" + file.split("/").at(-1), source);
}
// Compile the historical level, seed and table-size policy as well. Only the
// path of the search import changes when game.rs lives inside its own crate.
writeFileSync(
  dir + "/baseline/src/game.rs",
  git("show", ref + ":engine/crates/jungle-entry/src/game.rs")
    .toString()
    .replace("use jungle_search::{", "use crate::{"),
);
writeFileSync(dir + "/baseline/src/lib.rs", "\npub mod game;\n", { flag: "a" });
writeFileSync(
  dir + "/baseline/Cargo.toml",
  '[package]\nname="baseline-search"\nversion="2.0.0"\nedition="2024"\n[dependencies]\njungle-core={path="../../../engine/crates/jungle-core"}\nserde={version="1",features=["derive"]}\nthiserror="2"\nserde_json="1"\n',
);
writeFileSync(
  dir + "/Cargo.toml",
  '[package]\nname="strength"\nversion="2.1.0"\nedition="2024"\n[dependencies]\njungle-entry={path="../../engine/crates/jungle-entry"}\njungle-core={path="../../engine/crates/jungle-core"}\nbaseline-search={path="baseline"}\nserde_json="1"\nserde={version="1",features=["derive"]}\n[profile.release]\nopt-level=3\nlto=true\n',
);
writeFileSync(
  dir + "/src/main.rs",
  readFileSync("tools/strength.rs", "utf8").replace(
    "../engine/crates/jungle-cli/src/stats.rs",
    "stats.rs",
  ),
);
copyFileSync("engine/crates/jungle-cli/src/stats.rs", dir + "/src/stats.rs");
writeFileSync(dir + "/Cargo.lock", readFileSync("engine/Cargo.lock"));
execFileSync(
  "cargo",
  [
    "run",
    "--release",
    "--manifest-path",
    dir + "/Cargo.toml",
    "--",
    ...process.argv.slice(2),
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      JUNGLE_BASELINE: ref,
      CARGO_TARGET_DIR: resolve("engine/target/strength"),
    },
  },
);
