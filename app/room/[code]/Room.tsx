"use client";

import { useEffect, useState } from "react";
import { useGameSocket } from "../../lib/useGameSocket";
import type { GameState, Notice, Player, ShopView, Team } from "../../lib/types";
import { Goose, type GooseMood } from "./Goose";
import { ShareLink } from "../../ShareLink";

const label = (t: Team) => (t === "A" ? "1" : "2");

function noticeText(n: Notice): string {
  if (n.kind === "freeze") return `Team ${label(n.byTeam)} hat Freeze eingesetzt.`;
  return `Team ${label(n.byTeam)} hat ${n.targetName} einen Sack über den Kopf gezogen.`;
}

/** Counts the remaining freeze on the buzzer. Deadline is already device-local. */
function FreezeNote({ frozenLocal, mine }: { frozenLocal: number; mine: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);
  if (now === null || now >= frozenLocal) return null;
  const secs = ((frozenLocal - now) / 1000).toFixed(1);
  return (
    <p className="border border-neutral-700 bg-neutral-200 px-2 py-1 text-sm font-bold">
      {mine ? `Euer Buzzer ist eingefroren: ${secs}s` : `Gegner eingefroren: ${secs}s`}
    </p>
  );
}

function Shop({
  shop,
  money,
  onBuy,
}: {
  shop: ShopView;
  money: number;
  onBuy: (itemId: string, targetPlayerId?: string) => void;
}) {
  const [picking, setPicking] = useState<string | null>(null);

  if (!shop.open) return null;

  return (
    <div className="border border-neutral-400 bg-white p-3">
      <div className="flex justify-between font-bold">
        <span>Shop</span>
        <span>${money}</span>
      </div>
      <p className="text-sm">
        Nächste Frage: {"*".repeat(shop.nextDifficulty ?? 0)}
        {"-".repeat(Math.max(0, 5 - (shop.nextDifficulty ?? 0)))}
        {shop.discountPct > 0 && ` · Rückstand-Rabatt -${shop.discountPct}%`}
      </p>

      {shop.alreadyBought ? (
        <p className="mt-2 text-sm">
          Gekauft:{" "}
          {shop.purchased
            .map((p) => (p.targetName ? `${p.name} (${p.targetName})` : p.name))
            .join(", ")}
          . Wirkt bei der nächsten Frage.
        </p>
      ) : (
        <div className="mt-2 flex flex-col gap-2">
          {shop.items.map((item) => {
            const affordable = money >= item.price;
            const isPicking = picking === item.id;
            return (
              <div key={item.id} className="border border-neutral-300 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{item.name}</span>
                  <button
                    onClick={() => {
                      if (item.needsTarget) setPicking(isPicking ? null : item.id);
                      else onBuy(item.id);
                    }}
                    disabled={!affordable || (item.needsTarget && shop.targets.length === 0)}
                    className="border border-neutral-700 bg-neutral-200 px-2 py-1 text-sm disabled:opacity-40"
                  >
                    ${item.price}
                    {item.price !== item.cost && (
                      <span className="ml-1 text-neutral-500 line-through">${item.cost}</span>
                    )}
                  </button>
                </div>
                <p className="text-sm text-neutral-600">{item.desc}</p>
                {isPicking && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {shop.targets.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          onBuy(item.id, t.id);
                          setPicking(null);
                        }}
                        className="border border-neutral-700 bg-neutral-200 px-2 py-1 text-sm"
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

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
  if (state.phase === "voting" && state.guess) {
    return `${state.guess.name} sagt: „${state.guess.text}“. Zählt das? Teams gleich gewichtet.`;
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
  initialWantHost = false,
}: {
  code: string;
  initialName: string;
  initialTeam: Team;
  initialWantHost?: boolean;
}) {
  const [name] = useState(initialName);
  const [team] = useState<Team>(initialTeam);
  const [joinName, setJoinName] = useState("");
  const [joinTeam, setJoinTeam] = useState<Team>("A");
  const [answer, setAnswer] = useState("");

  const { state, playerId, connected, send } = useGameSocket(code, name, team, initialWantHost);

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
  const autoHost = state.autoHost;
  const canRun = autoHost || amHost;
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
        <ShareLink code={code} />
        {autoHost ? (
          <p className="text-sm">
            {bothTeamsReady
              ? "Automatischer Host: Spiel startet gleich."
              : "Automatischer Host: startet, sobald beide Teams da sind."}
            {bothTeamsReady && state.deadline ? (
              <>
                {" "}
                <Countdown deadline={state.deadlineLocal} />
              </>
            ) : null}
          </p>
        ) : amHost ? (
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
        {canRun ? (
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

  // "Sack über den Kopf": the server withholds the question entirely, so there
  // is nothing to leak here -- this is just the screen the target stares at.
  if (state.sacked) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-black p-6 text-center text-white">
        <p className="text-2xl font-bold">Sack über dem Kopf</p>
        <p>Das Gegnerteam hat dich sabotiert.</p>
        <p className="text-sm text-neutral-400">
          Du siehst diese Runde nichts und kannst nicht buzzern. Ab der nächsten Frage bist du
          wieder dabei.
        </p>
      </main>
    );
  }

  const q = state.question;
  const frozenIsMine = state.frozen?.team === myTeam;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4">
      {header}

      {state.notices && state.notices.length > 0 && (
        <div className="border border-neutral-700 bg-neutral-200 p-2 text-sm">
          {state.notices.map((n, i) => (
            <p key={i}>{noticeText(n)}</p>
          ))}
        </div>
      )}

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
            {state.hint && (
              <p className="mt-1 border border-neutral-300 px-2 py-1 text-sm">
                Hinweis: <strong>{state.hint}</strong>
              </p>
            )}
          </>
        )}
      </div>

      {state.frozen && state.frozenLocal && (
        <FreezeNote frozenLocal={state.frozenLocal} mine={frozenIsMine} />
      )}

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

      {state.phase === "voting" && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">
            {state.vote ? `${state.vote.voted}/${state.vote.total} Stimmen` : ""}
            {state.deadline ? (
              <>
                {" "}
                · <Countdown deadline={state.deadlineLocal} />
              </>
            ) : null}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => send({ type: "vote", correct: true })}
              className={`flex-1 border px-3 py-2 ${
                state.vote?.mine === true ? "border-neutral-800 bg-neutral-300" : "border-neutral-400 bg-white"
              }`}
            >
              Zählt trotzdem
            </button>
            <button
              onClick={() => send({ type: "vote", correct: false })}
              className={`flex-1 border px-3 py-2 ${
                state.vote?.mine === false ? "border-neutral-800 bg-neutral-300" : "border-neutral-400 bg-white"
              }`}
            >
              Falsch
            </button>
          </div>
        </div>
      )}

      {state.shop && (
        <Shop
          shop={state.shop}
          money={state.money[myTeam]}
          onBuy={(itemId, targetPlayerId) => send({ type: "buy", itemId, targetPlayerId })}
        />
      )}

      {canRun && (
        <div className="flex flex-wrap gap-2 text-sm">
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
              {state.round.index + 1 < state.round.total
                ? autoHost
                  ? "Weiter (Shop überspringen)"
                  : "Nächste Frage"
                : "Endstand"}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
