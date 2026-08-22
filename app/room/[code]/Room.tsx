"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGameSocket } from "../../lib/useGameSocket";
import { statusLine, teamLabel } from "../../lib/gameUi";
import { useCountdown } from "../../lib/useCountdown";
import type { GooseMood } from "./Goose";
import type { Team } from "../../lib/types";
import { PlayHud } from "./arena/PlayHud";
import { GameHeader } from "./arena/GameHeader";
import { RefereeStage } from "./arena/RefereeStage";
import { TeamBuzzer } from "./arena/TeamBuzzer";

export function Room({
  code,
  initialName,
  initialTeam,
}: {
  code: string;
  initialName: string;
  initialTeam: Team;
}) {
  const router = useRouter();
  const [name] = useState(initialName);
  const [team] = useState<Team>(initialTeam);
  const [joinName, setJoinName] = useState("");
  const [joinTeam, setJoinTeam] = useState<Team>("A");
  const [answer, setAnswer] = useState("");

  const { state, playerId, connected, error, send } = useGameSocket(code, name, team);

  const bothTeamsReady =
    !!state &&
    state.players.some((p) => p.team === "A") &&
    state.players.some((p) => p.team === "B");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/rooms?code=${encodeURIComponent(code)}`)
      .then((res) => res.json())
      .then((data: { exists?: boolean }) => {
        if (cancelled || data.exists) return;
        sessionStorage.setItem("ff:joinError", "Dieser Raum existiert nicht.");
        router.replace("/");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code, router]);

  useEffect(() => {
    if (error === "Dieser Raum existiert nicht.") {
      sessionStorage.setItem("ff:joinError", error);
      router.replace("/");
    }
  }, [error, router]);

  const me = state?.players.find((p) => p.id === playerId);
  const myTeam: Team = me?.team ?? team;
  const freezeLeft = useCountdown(state?.frozenLocal ?? null);

  const live = state?.phase === "live";
  const lobbyBuzz = state?.phase === "lobby" && bothTeamsReady;
  useEffect(() => {
    if (!live && !lobbyBuzz) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        send({ type: "buzz" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live, lobbyBuzz, send]);

  if (!name) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 p-6">
        <h1 className="text-2xl font-bold">Mitspielen</h1>
        <p className="text-sm text-muted">Raum {code}</p>
        <input
          value={joinName}
          onChange={(e) => setJoinName(e.target.value)}
          placeholder="Dein Name"
          className="rounded-xl border border-stroke bg-white px-3 py-2 text-ink outline-none"
        />
        <div className="flex gap-4 text-sm">
          {(["A", "B"] as Team[]).map((t) => (
            <label key={t} className="flex items-center gap-2">
              <input
                type="radio"
                name="joinTeam"
                checked={joinTeam === t}
                onChange={() => setJoinTeam(t)}
              />
              Team {teamLabel(t)}
            </label>
          ))}
        </div>
        <a
          href={`/room/${code}?name=${encodeURIComponent(joinName)}&team=${joinTeam}`}
          className={`rounded-xl bg-gold py-3 text-center font-bold text-ink ${
            joinName.trim() ? "" : "pointer-events-none opacity-35"
          }`}
        >
          Mitspielen
        </a>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-sm">
        <p className="text-muted">{connected ? "Verbinde…" : "Verbinde…"}</p>
      </main>
    );
  }

  const amHost = playerId === state.hostId;
  const autoHost = state.autoHost;
  const canRun = autoHost || amHost;
  const canModerate = amHost && !autoHost;
  const amBuzzer = state.buzzedBy?.id === playerId;
  const canSteal = state.phase === "stealing" && myTeam === state.stealTeam;
  const myTurn = (state.phase === "answering" && amBuzzer) || canSteal;
  const teamA = state.players.filter((p) => p.team === "A");
  const teamB = state.players.filter((p) => p.team === "B");
  const frozenA = state.frozen?.team === "A" && freezeLeft != null && freezeLeft > 0;
  const frozenB = state.frozen?.team === "B" && freezeLeft != null && freezeLeft > 0;
  const livePhase = state.phase === "live";
  const lobbyBuzzReady = state.phase === "lobby" && bothTeamsReady;

  let mood: GooseMood = "idle";
  if (state.phase === "reveal") mood = state.lastResult?.correct ? "happy" : "sad";

  const submitAnswer = () => {
    if (!answer.trim()) return;
    send({ type: "answer", text: answer });
    setAnswer("");
  };

  if (state.sacked) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink p-6 text-center text-cream">
        <p className="text-2xl font-bold">Sack über dem Kopf</p>
        <p className="max-w-sm text-sm text-cream/70">
          Du siehst diese Runde nichts. Spätestens nach 6 Sekunden geht es automatisch weiter.
        </p>
        <a
          href="/"
          className="mt-2 rounded-xl bg-cream/15 px-4 py-2.5 text-sm font-medium text-cream hover:bg-cream/25"
        >
          Spiel verlassen
        </a>
      </main>
    );
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-6 py-5 lg:px-12">
      <GameHeader
        code={code}
        roundIndex={state.round.index}
        roundTotal={state.round.total}
        showRound={state.phase !== "lobby" && state.phase !== "gameover"}
      />

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5">
        <p className="max-w-md text-center text-sm text-muted">
          {statusLine(state, { amHost, autoHost })}
        </p>

        <div className="grid w-full grid-cols-3 items-center gap-4 sm:gap-10 lg:gap-16">
          <div className="justify-self-start">
            <TeamBuzzer
              team="A"
              players={teamA}
              meId={playerId}
              money={state.money.A}
              armed={(livePhase || lobbyBuzzReady) && myTeam === "A"}
              lit={state.buzzedBy?.team === "A"}
              frozen={frozenA}
              onBuzz={() => send({ type: "buzz" })}
            />
          </div>
          <div className="justify-self-center">
            <RefereeStage state={state} mood={mood} />
          </div>
          <div className="justify-self-end">
            <TeamBuzzer
              team="B"
              players={teamB}
              meId={playerId}
              money={state.money.B}
              armed={(livePhase || lobbyBuzzReady) && myTeam === "B"}
              lit={state.buzzedBy?.team === "B"}
              frozen={frozenB}
              onBuzz={() => send({ type: "buzz" })}
            />
          </div>
        </div>
      </div>

      <div className="flex shrink-0 justify-center pb-2 pt-4">
        <PlayHud
          state={state}
          code={code}
          myTeam={myTeam}
          canRun={canRun}
          canModerate={canModerate}
          autoHost={autoHost}
          amHost={amHost}
          myTurn={myTurn}
          canSteal={canSteal}
          answer={answer}
          setAnswer={setAnswer}
          onSubmit={submitAnswer}
          onSend={send}
          bothTeamsReady={bothTeamsReady}
        />
      </div>
    </main>
  );
}
