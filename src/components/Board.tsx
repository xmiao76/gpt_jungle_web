import type { CSSProperties, KeyboardEvent } from "react";
import { boardBackgroundAsset, pieceAsset, terrainAsset } from "../assets";
import {
  coordinateOf,
  displayToCanonical,
  canonicalToDisplay,
  columnOf,
  rowOf,
} from "../game/orientation";
import { terrainAt, terrainLabel } from "../game/terrain";
import {
  PIECE_NAMES,
  PIECE_RANKS,
  type LegalTarget,
  type PieceData,
} from "../game/types";

interface BoardProps {
  snapshot: {
    gameState: { board: (PieceData | null)[] };
    lastMove: { origin: number; destination: number } | null;
  };
  captured?: { piece: PieceData; square: number; rev: number } | null;
  flipped: boolean;
  selected: number | null;
  targets: LegalTarget[];
  disabled: boolean;
  onSquare: (canonicalIndex: number) => void;
}

function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
  const target = event.target as HTMLElement;
  const value = target.dataset.displayIndex;
  if (value === undefined) return;
  const current = Number(value);
  const row = rowOf(current);
  const column = columnOf(current);
  let next = current;
  if (event.key === "ArrowLeft" && column > 0) next -= 1;
  else if (event.key === "ArrowRight" && column < 6) next += 1;
  else if (event.key === "ArrowUp" && row > 0) next -= 7;
  else if (event.key === "ArrowDown" && row < 8) next += 7;
  else if (event.key === "Home") next = row * 7;
  else if (event.key === "End") next = row * 7 + 6;
  else return;
  event.preventDefault();
  const nextButton = event.currentTarget.querySelector<HTMLButtonElement>(
    `[data-display-index="${next}"]`,
  );
  nextButton?.focus();
}

export function Board({
  snapshot,
  captured,
  flipped,
  selected,
  targets,
  disabled,
  onSquare,
}: BoardProps) {
  const targetMap = new Map(
    targets.map((target) => [target.destination, target]),
  );
  const lastOrigin = snapshot.lastMove?.origin;
  const lastDestination = snapshot.lastMove?.destination;
  const frameStyle = {
    "--board-background-image": `url(${boardBackgroundAsset})`,
  } as CSSProperties;

  return (
    <div className="board-frame" style={frameStyle}>
      <i className="inlay top" aria-hidden="true" />
      <i className="inlay bottom" aria-hidden="true" />
      <div
        className={`board${disabled ? " board--disabled" : ""}`}
        role="grid"
        aria-label={`Jungle board, ${flipped ? "flipped" : "canonical"} orientation`}
        onKeyDown={onGridKeyDown}
      >
        <div className="square-layer">
          {Array.from({ length: 63 }, (_, displayIndex) => {
            const canonicalIndex = displayToCanonical(displayIndex, flipped);
            const terrain = terrainAt(canonicalIndex);
            const piece = snapshot.gameState.board[canonicalIndex];
            const target = targetMap.get(canonicalIndex);
            const classes = [
              "board-square",
              selected === canonicalIndex ? "board-square--selected" : "",
              target
                ? target.capture
                  ? "board-square--capture"
                  : "board-square--legal"
                : "",
              lastOrigin === canonicalIndex ? "board-square--last-origin" : "",
              lastDestination === canonicalIndex
                ? "board-square--last-destination"
                : "",
            ]
              .filter(Boolean)
              .join(" ");
            const label = [
              coordinateOf(canonicalIndex),
              terrainLabel(terrain),
              piece
                ? `${piece.side} ${PIECE_NAMES[piece.kind]}, rank ${PIECE_RANKS[piece.kind]}`
                : "empty",
              target ? (target.capture ? "legal capture" : "legal move") : "",
            ]
              .filter(Boolean)
              .join(", ");
            return (
              <button
                key={displayIndex}
                type="button"
                role="gridcell"
                className={classes}
                data-display-index={displayIndex}
                data-canonical-index={canonicalIndex}
                aria-label={label}
                aria-selected={selected === canonicalIndex}
                disabled={disabled}
                onClick={() => onSquare(canonicalIndex)}
                title={label}
                style={
                  terrainAsset(terrain)
                    ? { backgroundImage: `url(${terrainAsset(terrain)})` }
                    : undefined
                }
              />
            );
          })}
        </div>

        <div className="piece-layer">
          {captured && (
            <div
              key={captured.rev}
              aria-hidden="true"
              className="piece piece--captured"
              style={
                {
                  "--piece-row": rowOf(
                    canonicalToDisplay(captured.square, flipped),
                  ),
                  "--piece-column": columnOf(
                    canonicalToDisplay(captured.square, flipped),
                  ),
                } as CSSProperties
              }
            >
              <img src={pieceAsset(captured.piece)} alt="" />
            </div>
          )}
          {snapshot.gameState.board.map((piece, canonicalIndex) => {
            if (!piece) return null;
            const displayIndex = canonicalToDisplay(canonicalIndex, flipped);
            const style = {
              "--piece-row": rowOf(displayIndex),
              "--piece-column": columnOf(displayIndex),
            } as CSSProperties;
            return (
              <div
                className={`piece piece--${piece.side}${selected === canonicalIndex ? " lifted" : ""}${lastDestination === canonicalIndex ? " moved" : ""}`}
                style={style}
                key={`${piece.side}-${piece.kind}`}
                data-piece={`${piece.side}-${piece.kind.toLowerCase()}`}
                data-piece-index={canonicalIndex}
              >
                <img
                  src={pieceAsset(piece)}
                  alt={`${piece.side === "blue" ? "Blue" : "Red"} ${PIECE_NAMES[piece.kind]} at ${coordinateOf(canonicalIndex)}`}
                  draggable={false}
                />
                <span className="visually-hidden">
                  {PIECE_NAMES[piece.kind]}
                </span>
              </div>
            );
          })}
        </div>

        <div className="feedback-layer" aria-hidden="true">
          {Array.from({ length: 63 }, (_, displayIndex) => {
            const canonicalIndex = displayToCanonical(displayIndex, flipped);
            const target = targetMap.get(canonicalIndex);
            const classes = [
              "feedback-square",
              selected === canonicalIndex ? "feedback-square--selected" : "",
              target
                ? target.capture
                  ? "feedback-square--capture"
                  : "feedback-square--legal"
                : "",
              lastOrigin === canonicalIndex
                ? "feedback-square--last-origin"
                : "",
              lastDestination === canonicalIndex
                ? "feedback-square--last-destination"
                : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <span
                className={classes}
                data-feedback-index={canonicalIndex}
                key={displayIndex}
              >
                {target ? <span className="move-marker" /> : null}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
