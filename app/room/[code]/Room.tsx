"use client";

import { useEffect, useState } from "react";
import { useGameSocket } from "../../lib/useGameSocket";
import type { Team } from "../../lib/types";
import { Goose, type GooseMood } from "./Goose";

function Stars({ n }: { n: number }) {
  return (
    <span className="tracking-widest text-amber-400">
      {"★".repeat(n)}
      <span className="text-slate-600">{"★".repeat(Math.max(0, 5 - n))}</span>
    </span>
  );
}

function Countdown({ deadline }: { deadline: number | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  if (!deadline) return null;
  const secs = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <span className="tabular-nums font-mono text-2xl">{secs}s</span>;
}

function TeamCard({ team, name, points, coins }: { team: Team; name: string; points: number; coins: number }) {
  const color = team === "A" ? "text-team-a" : "text-team-b";
  return (
    <div className="flex-1 rounded-xl bg-slate-800/60 p-3 text-center ring-1 ring-white/10">
      <div className={`text-sm font-bold ${color}`}>{name}</div>
      <div className="text-3xl font-black tabular-nums">{points}</div>
      <div className="text-sm text-amber-400">🪙 {coins}</div>
    </div>
  );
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
  const joined = !!name;

  const { state, playerId, connected, send } = useGameSocket(code, name, team);
  const [answer, setAnswer] = useState("");

  // Direct link without a name: ask for one, then bounce through the lobby URL.
  if (!joined) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <h1 className="text-2xl font-black">Raum {code}</h1>
        <input
          value={joinName}
          onChange={(e) => setJoinName(e.target.value)}
          placeholder="Dein Name"
          className="w-64 rounded-lg bg-slate-900 px-3 py-2 ring-1 ring-white/10 outline-none focus:ring-team-a"
        />
        <div className="flex gap-2">
          {(["A", "B"] as Team[]).map((t) => (
            <button
              key={t}
              onClick={() => setJoinTeam(t)}
              className={`rounded-lg px-4 py-2 font-bold ring-1 ${
                joinTeam === t ? (t === "A" ? "bg-team-a text-slate-900" : "bg-team-b text-slate-900") : "bg-slate-900 ring-white/10"
              }`}
            >
              Team {t}
            </button>
          ))}
        </div>
        <a
          href={`/room/${code}?name=${encodeURIComponent(joinName)}&team=${joinTeam}`}
          className={`rounded-lg bg-team-a px-6 py-2 font-bold text-slate-900 ${joinName.trim() ? "" : "pointer-events-none opacity-40"}`}
        >
          Beitreten
        </a>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="flex flex-1 items-center justify-center text-slate-400">
        {connected ? "Lade Raum…" : "Verbinde…"}
      </main>
    );
  }

  const me = state.players.find((p) => p.id === playerId);
  const myTeam = me?.team;
  const amHost = playerId === state.hostId;
  const amBuzzer = state.buzzedBy?.id === playerId;
  const canSteal = state.phase === "stealing" && myTeam === state.stealTeam;

  const teamName = (t: Team) => `Team ${t}`;
  const nameA = teamName("A");
  const nameB = teamName("B");

  let mood: GooseMood = "idle";
  if (state.phase === "reveal") mood = state.lastResult?.correct ? "happy" : "sad";

  const submitAnswer = () => {
    if (!answer.trim()) return;
    send({ type: "answer", text: answer });
    setAnswer("");
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>
          Raum <span className="font-mono font-bold text-slate-200">{code}</span>
        </span>
        {state.phase !== "lobby" && state.phase !== "gameover" && (
          <span>
            Frage {state.round.index + 1}/{state.round.total}
          </span>
        )}
        <span className={connected ? "text-emerald-400" : "text-rose-400"}>
          {connected ? "●" : "○"}
        </span>
      </div>

      {/* Scoreboard */}
      <div className="flex gap-3">
        <TeamCard team="A" name={nameA} points={state.scores.A} coins={state.money.A} />
        <div className="flex items-center">
          <span className={myTeam === "A" ? "text-team-a" : myTeam === "B" ? "text-team-b" : "text-slate-500"}>
            <Goose mood={mood} size={72} />
          </span>
        </div>
        <TeamCard team="B" name={nameB} points={state.scores.B} coins={state.money.B} />
      </div>

      {/* Main panel */}
      <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-2xl bg-slate-800/40 p-6 text-center ring-1 ring-white/10">
        {state.phase === "lobby" && (
          <>
            <h2 className="text-xl font-bold">Lobby</h2>
            <div className="grid w-full grid-cols-2 gap-4">
              {(["A", "B"] as Team[]).map((t) => (
                <div key={t} className="rounded-xl bg-slate-900/60 p-3">
                  <div className={`mb-2 font-bold ${t === "A" ? "text-team-a" : "text-team-b"}`}>
                    Team {t}
                  </div>
                  <ul className="space-y-1 text-sm">
                    {state.players
                      .filter((p) => p.team === t)
                      .map((p) => (
                        <li key={p.id} className={p.connected ? "" : "opacity-40"}>
                          {p.name}
                          {p.id === state.hostId && " 👑"}
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
            {amHost ? (
              <button
                onClick={() => send({ type: "start" })}
                className="rounded-xl bg-team-a px-8 py-3 text-lg font-black text-slate-900"
              >
                Spiel starten
              </button>
            ) : (
              <p className="text-slate-400">Warte auf den Host…</p>
            )}
          </>
        )}

        {(state.phase === "prep" ||
          state.phase === "live" ||
          state.phase === "answering" ||
          state.phase === "stealing") &&
          state.question && (
            <>
              <div className="text-lg">
                <Stars n={state.question.difficulty} />
                <span className="ml-2 text-sm text-slate-500">
                  {state.question.difficulty * 100} Punkte
                </span>
              </div>
              <h2 className="text-2xl font-bold">{state.question.prompt}</h2>

              {state.phase === "prep" && <p className="text-slate-400">Gleich geht&apos;s los…</p>}

              {state.phase === "live" && (
                <button
                  onClick={() => send({ type: "buzz" })}
                  className="h-40 w-40 rounded-full bg-amber-400 text-2xl font-black text-slate-900 shadow-lg active:scale-95"
                >
                  BUZZ!
                </button>
              )}

              {state.phase === "answering" && (
                <div className="w-full space-y-3">
                  <p className="text-slate-300">
                    <span className={state.buzzedBy?.team === "A" ? "text-team-a" : "text-team-b"}>
                      {state.buzzedBy?.name}
                    </span>{" "}
                    ({teamName(state.buzzedBy!.team)}) antwortet — <Countdown deadline={state.deadline} />
                  </p>
                  {amBuzzer ? (
                    <div className="flex gap-2">
                      <input
                        autoFocus
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && submitAnswer()}
                        placeholder="Deine Antwort"
                        className="w-full rounded-lg bg-slate-900 px-3 py-2 ring-1 ring-white/10 outline-none focus:ring-team-a"
                      />
                      <button
                        onClick={submitAnswer}
                        className="rounded-lg bg-team-a px-4 font-bold text-slate-900"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <p className="text-slate-500">Nur {state.buzzedBy?.name} darf tippen.</p>
                  )}
                </div>
              )}

              {state.phase === "stealing" && (
                <div className="w-full space-y-3">
                  <p className="text-slate-300">
                    Steal! {teamName(state.stealTeam!)} darf klauen (50%) —{" "}
                    <Countdown deadline={state.deadline} />
                  </p>
                  {canSteal ? (
                    <div className="flex gap-2">
                      <input
                        autoFocus
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && submitAnswer()}
                        placeholder="Klau-Antwort"
                        className="w-full rounded-lg bg-slate-900 px-3 py-2 ring-1 ring-white/10 outline-none focus:ring-team-b"
                      />
                      <button
                        onClick={submitAnswer}
                        className="rounded-lg bg-team-b px-4 font-bold text-slate-900"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <p className="text-slate-500">Das andere Team versucht zu klauen…</p>
                  )}
                </div>
              )}

              {/* Host controls */}
              {amHost && (state.phase === "answering" || state.phase === "stealing") && (
                <div className="flex gap-2 pt-2 text-sm">
                  <button
                    onClick={() => send({ type: "override", correct: true })}
                    className="rounded bg-emerald-600 px-3 py-1 font-semibold"
                  >
                    Zählt (richtig)
                  </button>
                  <button
                    onClick={() => send({ type: "override", correct: false })}
                    className="rounded bg-rose-600 px-3 py-1 font-semibold"
                  >
                    Falsch
                  </button>
                  <button
                    onClick={() => send({ type: "skip" })}
                    className="rounded bg-slate-600 px-3 py-1 font-semibold"
                  >
                    Überspringen
                  </button>
                </div>
              )}
            </>
          )}

        {state.phase === "reveal" && (
          <>
            <div className="text-lg">
              {state.lastResult?.correct ? (
                <span className="text-emerald-400">Richtig!</span>
              ) : (
                <span className="text-rose-400">Niemand hatte es.</span>
              )}
            </div>
            <h2 className="text-2xl font-bold">
              Antwort: <span className="text-amber-400">{state.answer}</span>
            </h2>
            {state.lastResult?.correct && (
              <p className="text-slate-300">
                {teamName(state.lastResult.awardedTeam!)} +{state.lastResult.points} Punkte
                {state.lastResult.steal && " (Steal)"}
              </p>
            )}
            {amHost ? (
              <button
                onClick={() => send({ type: "next" })}
                className="rounded-xl bg-team-a px-8 py-3 font-black text-slate-900"
              >
                {state.round.index + 1 < state.round.total ? "Nächste Frage" : "Endstand"}
              </button>
            ) : (
              <p className="text-slate-400">Warte auf den Host…</p>
            )}
          </>
        )}

        {state.phase === "gameover" && (
          <>
            <h2 className="text-3xl font-black">
              {state.winner === "TIE" ? "Unentschieden!" : `${teamName(state.winner as Team)} gewinnt! 🎉`}
            </h2>
            <div className="flex gap-3">
              <TeamCard team="A" name={nameA} points={state.scores.A} coins={state.money.A} />
              <TeamCard team="B" name={nameB} points={state.scores.B} coins={state.money.B} />
            </div>
            <p className="text-amber-400">
              Reichstes Team: {state.money.A >= state.money.B ? nameA : nameB}
            </p>
            {amHost ? (
              <button
                onClick={() => send({ type: "rematch" })}
                className="rounded-xl bg-team-a px-8 py-3 font-black text-slate-900"
              >
                Rematch
              </button>
            ) : (
              <p className="text-slate-400">Warte auf den Host…</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
