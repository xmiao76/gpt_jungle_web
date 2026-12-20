import type { PieceData } from "./game/types";
import type { TerrainKind } from "./game/terrain";

import valley from "./assets/valley.webp";
import logo from "./assets/jungle.webp";
export { logo, valley };

const imported = import.meta.glob<string>("./assets/game/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

const assets = new Map<string, string>();
for (const [path, url] of Object.entries(imported)) {
  const name = path.split("/").at(-1);
  if (name) assets.set(name, url);
}

function requireAsset(name: string): string {
  const asset = assets.get(name);
  if (!asset) throw new Error(`Missing bundled game asset: ${name}`);
  return asset;
}

export function pieceAsset(piece: PieceData): string {
  return requireAsset(`${piece.side}_${piece.kind.toLowerCase()}.png`);
}

export function terrainAsset(terrain: TerrainKind): string {
  if (terrain === "land" || terrain === "water") return "";
  return requireAsset(terrain.replace("-", "_") + "_tile.png");
}

export const boardBackgroundAsset = requireAsset("board_background.png");

export async function preloadArtwork(onProgress: (fraction: number) => void) {
  let decoded = 0;
  const images = [...assets.values(), logo, valley];
  await Promise.all(
    images.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      onProgress(++decoded / images.length);
    }),
  );
}
