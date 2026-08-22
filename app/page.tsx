"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Goose } from "./room/[code]/Goose";

function randomCode() {
  return Array.from({ length: 4 }, () =>
    "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)],
  ).join("");
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [team, setTeam] = useState<"A" | "B">("A");

  const go = (roomCode: string) => {
    const c = roomCode.toUpperCase().trim();
    if (!c || !name.trim()) return;
    const params = new URLSearchParams({ name: name.trim(), team });
    router.push(`/room/${c}?${params.toString()}`);
  };

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="text-team-a">
          <Goose mood="idle" size={140} />
        </div>
        <h1 className="text-4xl font-black tracking-tight">Friendly Feud</h1>
        <p className="max-w-sm text-slate-400">
          Zwei Teams, ein Buzzer-Duell. Wer zuerst buzzert, darf antworten — falsch, und das
          andere Team klaut die Punkte.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-slate-800/60 p-6 ring-1 ring-white/10">
        <label className="block">
          <span className="mb-1 block text-sm text-slate-400">Dein Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z. B. Lasse"
            className="w-full rounded-lg bg-slate-900 px-3 py-2 outline-none ring-1 ring-white/10 focus:ring-team-a"
          />
        </label>

        <div>
          <span className="mb-1 block text-sm text-slate-400">Team</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setTeam("A")}
              className={`rounded-lg py-2 font-bold ring-1 transition ${
                team === "A" ? "bg-team-a text-slate-900 ring-team-a" : "bg-slate-900 ring-white/10"
              }`}
            >
              Team A
            </button>
            <button
              onClick={() => setTeam("B")}
              className={`rounded-lg py-2 font-bold ring-1 transition ${
                team === "B" ? "bg-team-b text-slate-900 ring-team-b" : "bg-slate-900 ring-white/10"
              }`}
            >
              Team B
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="RAUMCODE"
            maxLength={6}
            className="w-full rounded-lg bg-slate-900 px-3 py-2 uppercase tracking-widest outline-none ring-1 ring-white/10 focus:ring-team-a"
          />
          <button
            onClick={() => go(code)}
            disabled={!name.trim() || !code.trim()}
            className="shrink-0 rounded-lg bg-team-a px-4 py-2 font-bold text-slate-900 disabled:opacity-40"
          >
            Beitreten
          </button>
        </div>

        <button
          onClick={() => go(randomCode())}
          disabled={!name.trim()}
          className="w-full rounded-lg bg-white/10 py-2 font-semibold hover:bg-white/20 disabled:opacity-40"
        >
          Neuen Raum erstellen
        </button>
      </div>
    </main>
  );
}
