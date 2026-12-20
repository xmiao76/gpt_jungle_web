import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Board } from "./components/Board";
import { HowToPlay } from "./components/HowToPlay";
import { Modal } from "./components/Modal";
import { Setup, defaults } from "./components/Setup";
import { ReleaseInfo, download } from "./components/ReleaseInfo";
import {
  apply,
  fresh,
  legal,
  piece,
  readSave,
  type Match,
  type Options,
  type Ply,
} from "./game/match";
import { Runtime, type Choice } from "./game/runtime";
import { PIECE_NAMES } from "./game/types";
import {
  Activity,
  BookOpen,
  Download,
  FolderOpen,
  History,
  Pause,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { logo, preloadArtwork } from "./assets";
import { jungleAudio } from "./audio";
import meta from "../generated/metadata.json";
function Brand() {
  return (
    <h1 className="brand">
      <img src={logo} alt="Jungle" />
      <span>Dou Shou Qi</span>
    </h1>
  );
}
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const reasons: Record<string, string> = {
  den: "The opposing den was reached.",
  elimination: "Every opposing animal was captured.",
  immobilization: "The opponent has no legal move.",
  repetition: "The same board and side to move occurred three times.",
  "no-capture": "One hundred consecutive plies passed without a capture.",
};

export default function App() {
  const [runtime, setRuntime] = useState<Runtime | null>(null),
    [progress, setProgress] = useState(5),
    [error, setError] = useState("");
  const [line, setLine] = useState<Match[]>([]),
    [cursor, setCursor] = useState(0),
    [options, setOptions] = useState<Options>(defaults);
  const [setup, setSetup] = useState(true),
    [started, setStarted] = useState(false),
    [help, setHelp] = useState(false),
    [review, setReview] = useState(false);
  const [paused, setPaused] = useState(false),
    [flipped, setFlipped] = useState(false),
    [muted, setMuted] = useState(false),
    [selected, select] = useState<number | null>(null);
  const [stats, setStats] = useState<
      (Choice & { elapsed: number; started: number }) | null
    >(null),
    [diagnostics, setDiagnostics] = useState(false);
  const upload = useRef<HTMLInputElement>(null),
    lastUndo = useRef(1);
  const state = line[cursor];
  const moves = useMemo(() => (state ? legal(state) : []), [state]);
  useEffect(() => {
    let live = true;
    const rt = new Runtime();
    const load = async () => {
      await preloadArtwork((fraction) => {
        if (live) setProgress(Math.round(5 + fraction * 55));
      });
      if (!live) return;
      await rt.start(() => {
        if (live) setProgress(85);
      });
    };
    load()
      .then(() => {
        if (live) {
          setLine([fresh("red")]);
          setProgress(100);
          setRuntime(rt);
        }
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    return () => {
      live = false;
      rt.close();
    };
  }, []);
  const aiTurn =
    !!state &&
    started &&
    !setup &&
    !help &&
    !diagnostics &&
    !paused &&
    state.status === "playing" &&
    (options.auto || options.humanSide !== state.toPlay);
  useEffect(() => {
    if (!runtime || !state || !aiTurn) return;
    let live = true;
    // Let a fast forced reply show its preceding move before the next
    // request. The search clock starts inside Runtime.move.
    const timer = window.setTimeout(
      () => {
        runtime
          .move(state, options.difficulty)
          .then((result) => {
            if (!live || !result) return;
            const next = apply(state, result.move);
            setLine((prev) => [...prev.slice(0, cursor + 1), next]);
            setCursor(cursor + 1);
            select(null);
            setStats({
              ...result.choice,
              elapsed: result.elapsed,
              started: result.started,
            });
            jungleAudio.play(
              next.status !== "playing"
                ? "win"
                : state.board[result.move.dst]
                  ? "capture"
                  : "move",
            );
          })
          .catch((e) => {
            if (live) {
              setError(String(e));
              setPaused(true);
            }
          });
      },
      options.auto && cursor ? 180 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      live = false;
      runtime.cancel();
    };
  }, [aiTurn, cursor, options.auto, options.difficulty, runtime, state]);
  useLayoutEffect(() => {
    if (stats)
      performance.measure("jungle.ai." + options.difficulty, {
        start: stats.started,
        end: performance.now(),
      });
  }, [stats, options.difficulty]);
  if (!state || !runtime)
    return (
      <main className="loading-screen">
        <Brand />
        <p>
          {error ||
            (progress < 60
              ? "Preparing the board…"
              : "Starting the local engine…")}
        </p>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="Loading game"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: progress + "%" }} />
        </div>
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    );
  const stop = () => {
    runtime.cancel();
    select(null);
    setStats(null);
    setReview(false);
    setError("");
  };
  const start = (o: Options) => {
    stop();
    setOptions(o);
    setLine([fresh(o.firstSide)]);
    setCursor(0);
    setSetup(false);
    setStarted(true);
    setPaused(false);
    window.scrollTo(0, 0);
    setFlipped(!o.auto && o.humanSide === "blue");
  };
  const undo = () => {
    stop();
    const n =
      !options.auto && state.toPlay === options.humanSide && cursor >= 2
        ? 2
        : 1;
    lastUndo.current = n;
    setCursor(Math.max(0, cursor - n));
    setPaused(
      options.auto || (cursor === 1 && state.firstSide !== options.humanSide),
    );
  };
  const play = (m: Ply) => {
    const n = apply(state, m);
    jungleAudio.play(
      n.status !== "playing" ? "win" : state.board[m.dst] ? "capture" : "move",
    );
    setLine([...line.slice(0, cursor + 1), n]);
    setCursor(cursor + 1);
    select(null);
    setStats(null);
    setReview(false);
    setPaused(false);
  };
  const square = (i: number) => {
    const m = moves.find((m) => m.src === selected && m.dst === i);
    if (m) play(m);
    else
      select(
        i !== selected && piece(state.board[i])?.side === options.humanSide
          ? i
          : null,
      );
  };
  const save = () =>
    download(
      JSON.stringify(
        {
          schema: "gpt-jungle-save",
          version: 2,
          rulesId: meta.rulesId,
          settings: options,
          flipped,
          history: state.history,
        },
        null,
        2,
      ),
      "jungle-save.json",
      "application/json",
    );
  const last = state.history.at(-1),
    old = cursor > 0 ? line[cursor - 1] : undefined;
  const captured = last && old ? piece(old.board[last.dst]) : null;
  const terminal = state.status !== "playing",
    result = state.winner ? title(state.winner) + " wins" : "Draw";
  const selectedMoves = moves.filter((m) => m.src === selected);
  const board = {
    gameState: { board: state.board.map(piece) },
    lastMove: last ? { origin: last.src, destination: last.dst } : null,
  };
  return (
    <div
      className="app-shell"
      onPointerDown={() => jungleAudio.unlock()}
      onKeyDown={() => jungleAudio.unlock()}
    >
      <main
        className={`game-layout ${setup ? "setting-up" : "in-play"}`}
        data-revision={state.rev}
        data-side={state.toPlay}
        data-status={state.status}
        data-runtime={runtime.mode}
        data-reason={state.reason}
      >
        <section className="board-column" aria-label="Game board">
          <Board
            snapshot={board}
            captured={
              captured && last
                ? { piece: captured, square: last.dst, rev: state.rev }
                : null
            }
            flipped={flipped}
            selected={selected}
            onSquare={square}
            disabled={
              setup ||
              paused ||
              terminal ||
              options.auto ||
              aiTurn ||
              state.toPlay !== options.humanSide
            }
            targets={selectedMoves.map((m) => ({
              destination: m.dst,
              capture: !!state.board[m.dst],
              captured: null,
              jump:
                Math.abs(m.src - m.dst) > 7 || Math.abs(m.src - m.dst) === 3,
              note: "",
            }))}
          />
        </section>
        <aside
          className="side-panel"
          aria-label="Game controls and information"
        >
          <Brand />
          <div className="control-panel">
            {setup ? (
              <Setup
                initial={options}
                start={start}
                close={started ? () => setSetup(false) : undefined}
              />
            ) : (
              <>
                <section
                  className={"status-card status-card--" + state.toPlay}
                  aria-live="polite"
                >
                  <div className="status-heading">
                    <span>
                      {options.auto
                        ? "AI vs AI"
                        : "You play " + title(options.humanSide)}
                    </span>
                    <span>{title(options.difficulty)} AI</span>
                  </div>
                  <h2>
                    <i
                      className={
                        "pip " + state.toPlay + (aiTurn ? " thinking" : "")
                      }
                    />
                    {terminal
                      ? result
                      : paused
                        ? "Game paused"
                        : title(state.toPlay) +
                          (aiTurn ? " is thinking…" : " to move")}
                  </h2>
                  <p>
                    {terminal
                      ? reasons[state.reason]
                      : paused
                        ? "Resume to continue the game."
                        : selected !== null
                          ? PIECE_NAMES[piece(state.board[selected])!.kind] +
                            " · " +
                            selectedMoves.length +
                            " legal destinations"
                          : aiTurn
                            ? "Searching for the best move…"
                            : "Select an animal to move."}
                  </p>
                </section>
                <div className="toolbar">
                  <button onClick={undo} disabled={!cursor}>
                    <Undo2 />
                    Undo
                  </button>
                  <button
                    disabled={cursor >= line.length - 1}
                    onClick={() => {
                      stop();
                      setCursor(
                        Math.min(line.length - 1, cursor + lastUndo.current),
                      );
                      setPaused(options.auto);
                    }}
                  >
                    <Redo2 />
                    Redo
                  </button>
                  <button onClick={() => setFlipped(!flipped)}>
                    <RefreshCw />
                    Flip board
                  </button>
                  <button
                    aria-pressed={paused}
                    onClick={() => {
                      runtime.cancel();
                      setPaused(!paused);
                      select(null);
                    }}
                    disabled={terminal}
                  >
                    {paused ? <Play /> : <Pause />}
                    {paused ? "Resume" : "Pause"}
                  </button>
                </div>
                <section className="history-card">
                  <div className="section-heading">
                    <h2>
                      <History />
                      Move history
                    </h2>
                    <span>
                      {cursor} {cursor === 1 ? "ply" : "plies"}
                    </span>
                  </div>
                  <ol className="move-history">
                    {!cursor && <li className="empty-history">No moves yet</li>}
                    {state.history
                      .map((m, i) => {
                        const p = piece(line[i].board[m.src])!,
                          victim = piece(line[i].board[m.dst]);
                        return (
                          <li key={i}>
                            <span className="history-number">{i + 1}</span>
                            <i
                              className={"pip " + p.side}
                              aria-label={p.side}
                            />
                            <strong>{PIECE_NAMES[p.kind]}</strong>
                            <small>
                              {m.src} → {m.dst}
                            </small>
                            {victim && (
                              <span className="victim">
                                × {PIECE_NAMES[victim.kind]}
                              </span>
                            )}
                          </li>
                        );
                      })
                      .reverse()}
                  </ol>
                  <div className="counters">
                    <span>{title(state.firstSide)} first</span>
                    <span>{state.noCapturePlies} / 100 quiet plies</span>
                  </div>
                </section>
                <div className="game-actions">
                  <button
                    className="primary-button"
                    onClick={() => {
                      stop();
                      setSetup(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Plus />
                    New game
                  </button>
                  <button onClick={() => start(options)}>
                    <RotateCcw />
                    Restart
                  </button>
                </div>
                <div className="utilities">
                  <button onClick={save}>
                    <Download />
                    Save
                  </button>
                  <button onClick={() => upload.current?.click()}>
                    <FolderOpen />
                    Load
                  </button>
                  <button onClick={() => setDiagnostics(true)}>
                    <Activity />
                    Diagnostics
                  </button>
                </div>
              </>
            )}
            <div className="utilities secondary">
              <button onClick={() => setHelp(true)}>
                <BookOpen />
                How to play
              </button>
              {setup && (
                <button onClick={() => upload.current?.click()}>
                  <FolderOpen />
                  Load game
                </button>
              )}
              <button
                aria-pressed={muted}
                title={muted ? "Unmute" : "Mute"}
                aria-label={muted ? "Unmute" : "Mute"}
                onClick={() => {
                  setMuted(!muted);
                  jungleAudio.setMuted(!muted);
                }}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
            </div>
          </div>
          {setup && <ReleaseInfo />}
        </aside>
      </main>
      {diagnostics && (
        <Modal title="Engine" onClose={() => setDiagnostics(false)}>
          <div className="metrics">
            <strong>
              {meta.title} · {meta.engineVersion}
            </strong>
            <p>
              {meta.runtime} · {runtime.mode}
            </p>
            <p>
              {title(options.difficulty)} · Revision {state.rev}
            </p>
            {stats ? (
              <p>
                Depth {stats.depth} · {stats.nodes.toLocaleString()} nodes ·{" "}
                {stats.elapsed.toFixed(1)} ms
              </p>
            ) : (
              <p>Search statistics appear after the AI moves.</p>
            )}
          </div>
          <ReleaseInfo />
        </Modal>
      )}
      <input
        type="file"
        accept=".json,application/json"
        className="visually-hidden"
        ref={upload}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            const data = readSave(await f.text());
            stop();
            setLine(data.line);
            setCursor(data.line.length - 1);
            setOptions(data.options);
            setFlipped(data.flipped);
            setPaused(data.options.auto);
            setSetup(false);
            setStarted(true);
            window.scrollTo(0, 0);
          } catch (err) {
            setError(String(err));
          }
        }}
      />
      {help && <HowToPlay onClose={() => setHelp(false)} />}
      {terminal && !review && !setup && !help && (
        <Modal title={result} onClose={() => setReview(true)}>
          <div className="result-content">
            <Trophy className="trophy" />
            <strong>
              {cursor} plies · {title(options.difficulty)} AI
            </strong>
            <p>{reasons[state.reason]}</p>
            <div className="modal-actions">
              <button
                className="primary-button"
                onClick={() => {
                  setSetup(true);
                  window.scrollTo(0, 0);
                }}
              >
                New game
              </button>
              <button
                className="secondary-button"
                onClick={() => setReview(true)}
              >
                Review board
              </button>
            </div>
          </div>
        </Modal>
      )}
      {error && (
        <div className="toast toast--error" role="alert">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
