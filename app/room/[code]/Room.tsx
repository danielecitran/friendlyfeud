"use client";

import { useEffect, useState } from "react";
import { useGameSocket } from "../../lib/useGameSocket";
import type { GameState, Player, Team } from "../../lib/types";
import { Goose, type GooseMood } from "./Goose";

const label = (t: Team) => (t === "A" ? "1" : "2");

function Stars({ n }: { n: number }) {
  return <span>{"*".repeat(n)}{"-".repeat(Math.max(0, 5 - n))}</span>;
}

function Countdown({ deadline }: { deadline: number | null | undefined }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  if (!deadline || now === null) return null;
  const secs = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <span>{secs}s</span>;
}

function TeamList({
  team,
  players,
  meId,
  scores,
  money,
}: {
  team: Team;
  players: Player[];
  meId: string | null;
  scores: number;
  money: number;
}) {
  return (
    <div className="flex-1 border border-neutral-400 bg-white p-3">
      <div className="font-bold">Team {label(team)}</div>
      <div>
        {scores} Pkt / ${money}
      </div>
      <ul className="mt-2 list-disc pl-5">
        {players.length === 0 && <li className="list-none text-neutral-500">niemand</li>}
        {players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === meId ? " (du)" : ""}
            {p.connected ? "" : " (offline)"}
          </li>
        ))}
      </ul>
    </div>
  );
}

function statusLine(state: GameState): string {
  if (state.phase === "prep") return "Gleich geht's los.";
  if (state.phase === "live") return "Buzzern (Button oder Leertaste).";
  if (state.phase === "answering" && state.buzzedBy) {
    return `${state.buzzedBy.name} (Team ${label(state.buzzedBy.team)}) antwortet.`;
  }
  if (state.phase === "stealing" && state.stealTeam) {
    return `Steal: Team ${label(state.stealTeam)} darf klauen (halbe Punkte).`;
  }
  if (state.phase === "reveal") {
    if (state.lastResult?.correct && state.lastResult.awardedTeam) {
      return `Richtig. Team ${label(state.lastResult.awardedTeam)} +${state.lastResult.points} Pkt${
        state.lastResult.steal ? " (Steal)" : ""
      }.`;
    }
    return "Niemand hatte die Antwort.";
  }
  return "";
}

export function Room({
  code,
  initialName,
  initialTeam,
}: {
  code: string;
  initialName: string;
  initialTeam: Team;
}) {
  const [name] = useState(initialName);
  const [team] = useState<Team>(initialTeam);
  const [joinName, setJoinName] = useState("");
  const [joinTeam, setJoinTeam] = useState<Team>("A");
  const [answer, setAnswer] = useState("");

  const { state, playerId, connected, send } = useGameSocket(code, name, team);

  const live = state?.phase === "live";
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        send({ type: "buzz" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live, send]);

  if (!name) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 p-6">
        <h1 className="text-xl font-bold">Raum {code}</h1>
        <input
          value={joinName}
          onChange={(e) => setJoinName(e.target.value)}
          placeholder="Dein Name"
          className="border border-neutral-400 bg-white px-2 py-1"
        />
        <div>
          {(["A", "B"] as Team[]).map((t) => (
            <label key={t} className="mr-4">
              <input
                type="radio"
                name="joinTeam"
                checked={joinTeam === t}
                onChange={() => setJoinTeam(t)}
              />{" "}
              Team {label(t)}
            </label>
          ))}
        </div>
        <a
          href={`/room/${code}?name=${encodeURIComponent(joinName)}&team=${joinTeam}`}
          className={`inline-block border border-neutral-700 bg-neutral-200 px-3 py-1 ${
            joinName.trim() ? "" : "pointer-events-none opacity-40"
          }`}
        >
          Beitreten
        </a>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="p-6">{connected ? "Lade Raum…" : "Verbinde…"}</main>
    );
  }

  const me = state.players.find((p) => p.id === playerId);
  const myTeam: Team = me?.team ?? team;
  const amHost = playerId === state.hostId;
  const amBuzzer = state.buzzedBy?.id === playerId;
  const canSteal = state.phase === "stealing" && myTeam === state.stealTeam;
  const myTurn = (state.phase === "answering" && amBuzzer) || canSteal;
  const teamA = state.players.filter((p) => p.team === "A");
  const teamB = state.players.filter((p) => p.team === "B");
  const bothTeamsReady = teamA.length > 0 && teamB.length > 0;

  let mood: GooseMood = "idle";
  if (state.phase === "reveal") mood = state.lastResult?.correct ? "happy" : "sad";

  const submitAnswer = () => {
    if (!answer.trim()) return;
    send({ type: "answer", text: answer });
    setAnswer("");
  };

  const header = (
    <div className="flex justify-between border-b border-neutral-400 pb-2 text-sm">
      <span>
        Raum <strong>{code}</strong>
      </span>
      {state.phase !== "lobby" && state.phase !== "gameover" && (
        <span>
          Frage {state.round.index + 1}/{state.round.total}
        </span>
      )}
      <span>{connected ? "online" : "offline"}</span>
    </div>
  );

  if (state.phase === "lobby") {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
        {header}
        <div className="text-center">
          <Goose mood="idle" size={64} />
          <h2 className="text-lg font-bold">Lobby</h2>
        </div>
        <div className="flex gap-3">
          <TeamList team="A" players={teamA} meId={playerId} scores={state.scores.A} money={state.money.A} />
          <TeamList team="B" players={teamB} meId={playerId} scores={state.scores.B} money={state.money.B} />
        </div>
        <p className="text-sm">Code {code} teilen zum Beitreten.</p>
        {amHost ? (
          <button
            onClick={() => send({ type: "start" })}
            disabled={!bothTeamsReady}
            className="border border-neutral-700 bg-neutral-200 px-3 py-2 disabled:opacity-40"
          >
            {bothTeamsReady ? "Spiel starten" : "Warte auf beide Teams"}
          </button>
        ) : (
          <p>Warte auf den Host…</p>
        )}
      </main>
    );
  }

  if (state.phase === "gameover") {
    const richest = state.money.A >= state.money.B ? "A" : "B";
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
        {header}
        <div className="text-center">
          <Goose mood="happy" size={64} />
          <h2 className="text-xl font-bold">
            {state.winner === "TIE" ? "Unentschieden" : `Team ${label(state.winner as Team)} gewinnt`}
          </h2>
        </div>
        <div className="flex gap-3">
          <TeamList team="A" players={teamA} meId={playerId} scores={state.scores.A} money={state.money.A} />
          <TeamList team="B" players={teamB} meId={playerId} scores={state.scores.B} money={state.money.B} />
        </div>
        <p>Reichstes Team: Team {label(richest)}</p>
        {amHost ? (
          <button
            onClick={() => send({ type: "rematch" })}
            className="border border-neutral-700 bg-neutral-200 px-3 py-2"
          >
            Rematch
          </button>
        ) : (
          <p>Warte auf den Host…</p>
        )}
      </main>
    );
  }

  const q = state.question;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
      {header}

      <div className="flex gap-3">
        <TeamList team="A" players={teamA} meId={playerId} scores={state.scores.A} money={state.money.A} />
        <TeamList team="B" players={teamB} meId={playerId} scores={state.scores.B} money={state.money.B} />
      </div>

      <div className="border border-neutral-400 bg-white p-4">
        {q && (
          <>
            <div className="mb-2 text-sm">
              <Stars n={q.difficulty} /> {q.difficulty * 100} Pkt / ${q.difficulty * 50}
              {state.deadline ? (
                <>
                  {" "}
                  · <Countdown deadline={state.deadlineLocal} />
                </>
              ) : null}
            </div>
            <div className="flex items-start gap-3">
              <Goose mood={mood} size={48} />
              <p className="text-lg font-bold">
                {state.phase === "reveal" ? (
                  <>
                    Antwort: {state.answer}
                  </>
                ) : (
                  q.prompt
                )}
              </p>
            </div>
            <p className="mt-2 text-sm">{statusLine(state)}</p>
          </>
        )}
      </div>

      {state.phase === "live" && (
        <button
          onClick={() => send({ type: "buzz" })}
          className="border border-neutral-700 bg-neutral-200 py-3 text-lg font-bold"
        >
          Buzz
        </button>
      )}

      {myTurn && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitAnswer()}
            placeholder={canSteal ? "Steal-Antwort" : "Deine Antwort"}
            className="w-full border border-neutral-400 bg-white px-2 py-2"
          />
          <button
            onClick={submitAnswer}
            className="border border-neutral-700 bg-neutral-200 px-4"
          >
            OK
          </button>
        </div>
      )}

      {amHost && (
        <div className="flex flex-wrap gap-2 text-sm">
          {(state.phase === "answering" || state.phase === "stealing") && (
            <>
              <button
                onClick={() => send({ type: "override", correct: true })}
                className="border border-neutral-700 bg-neutral-200 px-2 py-1"
              >
                Zählt trotzdem
              </button>
              <button
                onClick={() => send({ type: "override", correct: false })}
                className="border border-neutral-700 bg-neutral-200 px-2 py-1"
              >
                Falsch
              </button>
            </>
          )}
          {state.phase !== "reveal" && (
            <button
              onClick={() => send({ type: "skip" })}
              className="border border-neutral-700 bg-neutral-200 px-2 py-1"
            >
              Überspringen
            </button>
          )}
          {state.phase === "reveal" && (
            <button
              onClick={() => send({ type: "next" })}
              className="border border-neutral-700 bg-neutral-200 px-3 py-1"
            >
              {state.round.index + 1 < state.round.total ? "Nächste Frage" : "Endstand"}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
