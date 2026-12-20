import { useState, type ReactNode } from "react";
import { Bot, Cpu, Play, UserRound, X } from "lucide-react";
import type { Options } from "../game/match";
import type { Difficulty, Side } from "../game/types";

export const defaults: Options = {
  difficulty: "medium",
  auto: false,
  firstSide: "red",
  humanSide: "red",
};

function Choices<T extends string>({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: [T, string, ReactNode?][];
  value: T;
  change: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="choices">
        {items.map(([id, text, icon]) => (
          <label key={id}>
            <input
              type="radio"
              name={label}
              value={id}
              checked={id === value}
              onChange={() => change(id)}
            />
            <span>
              {icon}
              {text}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Setup({
  initial,
  start,
  close,
}: {
  initial: Options;
  start: (o: Options) => void;
  close?: () => void;
}) {
  const [level, setLevel] = useState(initial.difficulty),
    [mode, setMode] = useState(initial.auto ? "auto" : "human"),
    [first, setFirst] = useState(initial.firstSide),
    [starter, setStarter] = useState(
      initial.firstSide === initial.humanSide ? "human" : "ai",
    );
  const auto = mode === "auto";
  return (
    <form
      className="new-game-form"
      aria-label="New game"
      onSubmit={(e) => {
        e.preventDefault();
        start({
          difficulty: level,
          auto,
          firstSide: first,
          humanSide:
            starter === "human" ? first : first === "red" ? "blue" : "red",
        });
      }}
    >
      {close && (
        <div className="section-heading">
          <h2>New game</h2>
          <button
            className="icon-button"
            aria-label="Cancel new game"
            onClick={close}
            type="button"
          >
            <X />
          </button>
        </div>
      )}
      <Choices
        label="Game mode"
        items={[
          ["human", "Human vs AI", <UserRound />],
          ["auto", "AI vs AI", <Bot />],
        ]}
        value={mode}
        change={setMode}
      />
      <Choices<Difficulty>
        label="Difficulty"
        items={[
          ["easy", "Easy"],
          ["medium", "Medium"],
          ["hard", "Hard"],
        ]}
        value={level}
        change={setLevel}
      />
      <Choices<Side>
        label="First color"
        items={[
          ["red", "Red", <i className="pip red" />],
          ["blue", "Blue", <i className="pip blue" />],
        ]}
        value={first}
        change={setFirst}
      />
      {!auto && (
        <Choices
          label="First mover"
          items={[
            ["human", "Human first", <UserRound />],
            ["ai", "AI first", <Cpu />],
          ]}
          value={starter}
          change={setStarter}
        />
      )}
      <button type="submit" className="primary-button begin">
        <Play fill="currentColor" />
        Begin game
      </button>
    </form>
  );
}
