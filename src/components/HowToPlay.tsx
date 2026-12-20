import { Modal } from "./Modal";
import { pieceAsset, terrainAsset } from "../assets";
import { kinds } from "../game/match";
import { PIECE_NAMES } from "../game/types";
import { Handshake, Footprints, Waves, SlidersHorizontal } from "lucide-react";

export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to play" onClose={onClose} wide>
      <div
        className="rank-strip"
        aria-label="Animal ranks from weakest to strongest"
      >
        {kinds.map((kind) => (
          <img
            key={kind}
            src={pieceAsset({ side: "red", kind })}
            alt={PIECE_NAMES[kind] + " rank " + (kinds.indexOf(kind) + 1)}
          />
        ))}
      </div>
      <div className="rules-grid">
        <section>
          <h3>
            <img src={terrainAsset("blue-den")} alt="Den" />
            How to win
          </h3>
          <p>
            Reach the enemy den, capture every opposing animal, or leave your
            opponent with no legal move. You can never enter your own den.
          </p>
        </section>
        <section>
          <h3>
            <Footprints />
            Moving
          </h3>
          <p>
            Select your animal, then move one square up, down, left or right.
            Dots mark open squares and rings mark captures. The number on each
            animal shows its rank.
          </p>
        </section>
        <section>
          <h3>
            <img src={terrainAsset("red-trap")} alt="Trap" />
            Ranks and traps
          </h3>
          <p>
            Capture an equal or lower rank. A rat on land can capture an
            elephant. An elephant can only take a trapped rat. Enemy traps
            reduce your rank to zero until you leave. Your own traps are safe.
          </p>
        </section>
        <section>
          <h3>
            <Waves />
            Rivers
          </h3>
          <p>
            Only rats swim. Rats can catch each other in water, but cannot
            capture across a shoreline. Lions jump over two or three water
            squares. Tigers jump over two. Any swimming rat blocks a jump.
          </p>
        </section>
        <section>
          <h3>
            <Handshake />
            Draws
          </h3>
          <p>
            A draw occurs the third time the board and side to move match, or
            after 100 consecutive moves without capture. Each side’s move counts
            as one ply.
          </p>
        </section>
        <section>
          <h3>
            <SlidersHorizontal />
            Controls
          </h3>
          <p>
            Undo returns to your last decision. In AI vs AI it pauses and
            rewinds one move. Redo restores it. Flip rotates the board, the
            speaker mutes sounds, and Save and Load use local files.
          </p>
        </section>
      </div>
      <button className="primary-button" type="button" onClick={onClose}>
        Ready to play
      </button>
    </Modal>
  );
}
