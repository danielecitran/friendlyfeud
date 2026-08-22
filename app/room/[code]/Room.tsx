"use client";

import { useEffect, useState } from "react";
import { useGameSocket } from "../../lib/useGameSocket";
import type { GameState, Player, Team } from "../../lib/types";
import { Goose, type GooseMood } from "./Goose";

/** Teams are A/B on the wire but read as 1/2 in the UI. */
const label = (t: Team) => (t === "A" ? "1" : "2");

const skin = (t: Team) =>
  t === "A"
    ? { text: "text-team-a", bg: "bg-team-a", ring: "ring-team-a", glow: "shadow-[0_0_60px_-5px_var(--team-a)]" }
    : { text: "text-team-b", bg: "bg-team-b", ring: "ring-team-b", glow: "shadow-[0_0_60px_-5px_var(--team-b)]" };

function Stars({ n }: { n: number }) {
  return (
    <span className="tracking-widest">
      <span className="text-amber-400">{"★".repeat(n)}</span>
      <span className="text-slate-700">{"★".repeat(Math.max(0, 5 - n))}</span>
    </span>
  );
}

/** `deadline` is already rebased onto this device's clock by useGameSocket. */
function Countdown({ deadline }: { deadline: number | null | undefined }) {
  // Seeded by the first tick rather than at render -- Date.now() is impure.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  if (!deadline || now === null) return null;
  const secs = Math.max(0, Math.ceil((deadline - now) / 1000));
  return (
    <span className={`font-mono tabular-nums ${secs <= 5 ? "text-rose-400" : "text-slate-300"}`}>
      {secs}s
    </span>
  );
}

/** The cluster of player dots from the sketch. */
function PlayerDots({ players, meId, team }: { players: Player[]; meId: string | null; team: Team }) {
  const s = skin(team);
  if (players.length === 0) {
    return <div className="h-8 text-xs text-slate-600">niemand im Team</div>;
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {players.map((p) => (
        <div
          key={p.id}
          title={p.name}
          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-slate-950 transition
            ${s.bg} ${p.connected ? "" : "opacity-30"} ${p.id === meId ? "ring-2 ring-white" : ""}`}
        >
          {p.name.slice(0, 2).toUpperCase()}
        </div>
      ))}
    </div>
  );
}

type BuzzerLook = "idle" | "armed" | "won" | "steal";

function Buzzer({
  team,
  look,
  onPress,
  size = "big",
}: {
  team: Team;
  look: BuzzerLook;
  onPress?: () => void;
  size?: "big" | "small";
}) {
  const s = skin(team);
  const dim = size === "big" ? "h-28 w-28 sm:h-32 sm:w-32" : "h-16 w-16";
  const active = look === "armed";
  return (
    <button
      onClick={active ? onPress : undefined}
      disabled={!active}
      aria-label={active ? `Buzzern für Team ${label(team)}` : `Buzzer Team ${label(team)}`}
      className={`${dim} rounded-full border-4 border-slate-950/40 font-black text-slate-950 transition
        ${s.bg}
        ${active ? `cursor-pointer ${s.glow} animate-pulse active:scale-90` : ""}
        ${look === "won" ? `${s.glow} scale-105` : ""}
        ${look === "steal" ? "ring-4 ring-amber-400" : ""}
        ${look === "idle" ? "opacity-25" : ""}`}
    >
      {look === "won" ? "!" : look === "steal" ? "STEAL" : active ? "BUZZ" : ""}
    </button>
  );
}

/** One team's half of the screen. Mirrored: score outermost, then dots, buzzer nearest the center. */
function TeamZone({
  team,
  state,
  meId,
  mine,
  onBuzz,
}: {
  team: Team;
  state: GameState;
  meId: string | null;
  mine: boolean;
  onBuzz: () => void;
}) {
  const s = skin(team);
  const players = state.players.filter((p) => p.team === team);
  const buzzedThisTeam = state.buzzedBy?.team === team;

  let look: BuzzerLook = "idle";
  if (state.phase === "live") look = mine ? "armed" : "idle";
  if (state.phase === "answering") look = buzzedThisTeam ? "won" : "idle";
  if (state.phase === "stealing") look = state.stealTeam === team ? "steal" : "idle";

  const score = (
    <div className="flex items-baseline justify-center gap-3">
      <span className={`text-xs font-bold uppercase tracking-wider ${s.text}`}>Team {label(team)}</span>
      <span className="text-2xl font-black tabular-nums">{state.scores[team]}</span>
      <span className="text-sm font-semibold tabular-nums text-emerald-400">
        ${state.money[team].toLocaleString("en-US")}
      </span>
    </div>
  );

  const dots = <PlayerDots players={players} meId={meId} team={team} />;
  const buzzer = <Buzzer team={team} look={look} onPress={onBuzz} />;

  // mine: buzzer sits at the top (toward center), score at the bottom edge — and vice versa.
  return (
    <section
      className={`flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl p-3 ring-1 transition
        ${mine ? "ring-white/15" : "ring-white/5"}
        ${buzzedThisTeam && state.phase === "answering" ? "bg-white/5" : ""}`}
    >
      {mine ? (
        <>
          {buzzer}
          {dots}
          {score}
        </>
      ) : (
        <>
          {score}
          {dots}
          {buzzer}
        </>
      )}
    </section>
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
  const [answer, setAnswer] = useState("");

  const { state, playerId, connected, send } = useGameSocket(code, name, team);

  const live = state?.phase === "live";
  // Spacebar buzzes on a laptop.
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

  // Direct link without a name: ask for one first.
  if (!name) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <h1 className="text-2xl font-black">Raum {code}</h1>
        <input
          value={joinName}
          onChange={(e) => setJoinName(e.target.value)}
          placeholder="Dein Name"
          className="w-64 rounded-lg bg-slate-900 px-3 py-2 outline-none ring-1 ring-white/10 focus:ring-team-a"
        />
        <div className="flex gap-2">
          {(["A", "B"] as Team[]).map((t) => (
            <button
              key={t}
              onClick={() => setJoinTeam(t)}
              className={`rounded-lg px-4 py-2 font-bold ring-1 ${
                joinTeam === t ? `${skin(t).bg} text-slate-950` : "bg-slate-900 ring-white/10"
              }`}
            >
              Team {label(t)}
            </button>
          ))}
        </div>
        <a
          href={`/room/${code}?name=${encodeURIComponent(joinName)}&team=${joinTeam}`}
          className={`rounded-lg bg-team-a px-6 py-2 font-bold text-slate-950 ${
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
      <main className="flex flex-1 items-center justify-center text-slate-400">
        {connected ? "Lade Raum…" : "Verbinde…"}
      </main>
    );
  }

  const me = state.players.find((p) => p.id === playerId);
  const myTeam: Team = me?.team ?? team;
  const oppTeam: Team = myTeam === "A" ? "B" : "A";
  const amHost = playerId === state.hostId;
  const amBuzzer = state.buzzedBy?.id === playerId;
  const canSteal = state.phase === "stealing" && myTeam === state.stealTeam;
  const myTurn = (state.phase === "answering" && amBuzzer) || canSteal;

  let mood: GooseMood = "idle";
  if (state.phase === "reveal") mood = state.lastResult?.correct ? "happy" : "sad";

  const submitAnswer = () => {
    if (!answer.trim()) return;
    send({ type: "answer", text: answer });
    setAnswer("");
  };

  const topBar = (
    <div className="flex items-center justify-between px-1 text-xs text-slate-500">
      <span>
        Raum <span className="font-mono font-bold text-slate-300">{code}</span>
      </span>
      {state.phase !== "lobby" && state.phase !== "gameover" && (
        <span>
          Frage {state.round.index + 1}/{state.round.total}
        </span>
      )}
      <span className={connected ? "text-emerald-400" : "text-rose-400"}>{connected ? "●" : "○"}</span>
    </div>
  );

  // ---- Lobby ----
  if (state.phase === "lobby") {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
        {topBar}
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <Goose mood="idle" size={110} />
          <h2 className="text-xl font-bold">Lobby</h2>
          <div className="grid w-full grid-cols-2 gap-3">
            {([oppTeam, myTeam].sort() as Team[]).map((t) => (
              <div key={t} className="rounded-xl bg-slate-800/50 p-4 text-center ring-1 ring-white/10">
                <div className={`mb-3 font-black ${skin(t).text}`}>Team {label(t)}</div>
                <PlayerDots players={state.players.filter((p) => p.team === t)} meId={playerId} team={t} />
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-500">
            Code <span className="font-mono font-bold text-slate-300">{code}</span> teilen zum Beitreten
          </p>
          {amHost ? (
            <button
              onClick={() => send({ type: "start" })}
              className="rounded-xl bg-emerald-500 px-8 py-3 text-lg font-black text-slate-950"
            >
              Spiel starten
            </button>
          ) : (
            <p className="text-slate-400">Warte auf den Host…</p>
          )}
        </div>
      </main>
    );
  }

  // ---- Game over ----
  if (state.phase === "gameover") {
    const richest = state.money.A >= state.money.B ? "A" : "B";
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
        {topBar}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <Goose mood="happy" size={120} />
          <h2 className="text-3xl font-black">
            {state.winner === "TIE" ? "Unentschieden!" : `Team ${label(state.winner as Team)} gewinnt! 🎉`}
          </h2>
          <div className="flex w-full gap-3">
            {(["A", "B"] as Team[]).map((t) => (
              <div key={t} className="flex-1 rounded-xl bg-slate-800/60 p-4 ring-1 ring-white/10">
                <div className={`text-sm font-bold ${skin(t).text}`}>Team {label(t)}</div>
                <div className="text-3xl font-black tabular-nums">{state.scores[t]}</div>
                <div className="text-sm font-semibold tabular-nums text-emerald-400">
                  ${state.money[t].toLocaleString("en-US")}
                </div>
              </div>
            ))}
          </div>
          <p className="text-emerald-400">💰 Reichstes Team: Team {label(richest as Team)}</p>
          {amHost ? (
            <button
              onClick={() => send({ type: "rematch" })}
              className="rounded-xl bg-emerald-500 px-8 py-3 font-black text-slate-950"
            >
              Rematch
            </button>
          ) : (
            <p className="text-slate-400">Warte auf den Host…</p>
          )}
        </div>
      </main>
    );
  }

  // ---- Playing: mirrored split screen ----
  const q = state.question;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-2 p-3">
      {topBar}

      {/* Opponent half (top) */}
      <TeamZone team={oppTeam} state={state} meId={playerId} mine={false} onBuzz={() => {}} />

      {/* Center: the question, readable from both sides */}
      <div className="rounded-2xl bg-slate-800/70 px-4 py-3 text-center ring-1 ring-white/10">
        {q && (
          <>
            {/* upside-down copy for the player sitting opposite */}
            <p className="mb-2 rotate-180 text-sm text-slate-500 select-none" aria-hidden="true">
              {state.phase === "reveal" ? state.answer : q.prompt}
            </p>

            <div className="mb-1 flex items-center justify-center gap-3 text-sm">
              <Stars n={q.difficulty} />
              <span className="text-slate-500">{q.difficulty * 100} Pkt</span>
              <span className="text-emerald-500">${q.difficulty * 50}</span>
              {state.deadline && <Countdown deadline={state.deadlineLocal} />}
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="shrink-0 text-slate-400">
                <Goose mood={mood} size={52} />
              </span>
              <p className="text-lg font-bold sm:text-xl">
                {state.phase === "reveal" ? (
                  <>
                    <span className="text-slate-400">Antwort: </span>
                    <span className="text-amber-400">{state.answer}</span>
                  </>
                ) : (
                  q.prompt
                )}
              </p>
            </div>

            {/* Status line */}
            <p className="mt-1 text-xs text-slate-400">
              {state.phase === "prep" && "Gleich geht's los…"}
              {state.phase === "live" && "Buzzern! (oder Leertaste)"}
              {state.phase === "answering" &&
                `${state.buzzedBy?.name} (Team ${label(state.buzzedBy!.team)}) antwortet`}
              {state.phase === "stealing" && `Steal! Team ${label(state.stealTeam!)} darf klauen (50%)`}
              {state.phase === "reveal" &&
                (state.lastResult?.correct
                  ? `Team ${label(state.lastResult.awardedTeam!)} +${state.lastResult.points} Pkt${
                      state.lastResult.steal ? " (Steal)" : ""
                    }`
                  : "Niemand hatte es.")}
            </p>
          </>
        )}
      </div>

      {/* My half (bottom) */}
      <TeamZone
        team={myTeam}
        state={state}
        meId={playerId}
        mine={true}
        onBuzz={() => send({ type: "buzz" })}
      />

      {/* Answer input — only when it's actually my turn */}
      {myTurn && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitAnswer()}
            placeholder={canSteal ? "Klau-Antwort…" : "Deine Antwort…"}
            className="w-full rounded-lg bg-slate-900 px-3 py-3 text-lg outline-none ring-1 ring-white/10 focus:ring-amber-400"
          />
          <button
            onClick={submitAnswer}
            className="shrink-0 rounded-lg bg-amber-400 px-5 font-black text-slate-950"
          >
            OK
          </button>
        </div>
      )}

      {/* Host controls */}
      {amHost && (
        <div className="flex flex-wrap justify-center gap-2 text-xs">
          {(state.phase === "answering" || state.phase === "stealing") && (
            <>
              <button
                onClick={() => send({ type: "override", correct: true })}
                className="rounded bg-emerald-600 px-3 py-1.5 font-semibold"
              >
                Zählt trotzdem
              </button>
              <button
                onClick={() => send({ type: "override", correct: false })}
                className="rounded bg-rose-600 px-3 py-1.5 font-semibold"
              >
                Falsch
              </button>
            </>
          )}
          {state.phase !== "reveal" && (
            <button
              onClick={() => send({ type: "skip" })}
              className="rounded bg-slate-700 px-3 py-1.5 font-semibold"
            >
              Überspringen
            </button>
          )}
          {state.phase === "reveal" && (
            <button
              onClick={() => send({ type: "next" })}
              className="rounded-lg bg-emerald-500 px-6 py-2 text-sm font-black text-slate-950"
            >
              {state.round.index + 1 < state.round.total ? "Nächste Frage" : "Endstand"}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
