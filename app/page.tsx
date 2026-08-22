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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <Goose mood="idle" size={80} />
        <h1 className="mt-2 text-2xl font-bold">Friendly Feud</h1>
        <p className="mt-1 text-sm">
          Zwei Teams. Wer zuerst buzzert, darf antworten. Falsch = das andere Team darf stehlen.
        </p>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Dein Name"
          className="w-full border border-neutral-400 bg-white px-2 py-1"
        />
      </label>

      <fieldset>
        <legend className="mb-1 text-sm">Team</legend>
        <label className="mr-4">
          <input type="radio" name="team" checked={team === "A"} onChange={() => setTeam("A")} /> Team
          1
        </label>
        <label>
          <input type="radio" name="team" checked={team === "B"} onChange={() => setTeam("B")} /> Team
          2
        </label>
      </fieldset>

      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="RAUMCODE"
          maxLength={6}
          className="w-full border border-neutral-400 bg-white px-2 py-1 uppercase"
        />
        <button
          onClick={() => go(code)}
          disabled={!name.trim() || !code.trim()}
          className="border border-neutral-700 bg-neutral-200 px-3 py-1 disabled:opacity-40"
        >
          Beitreten
        </button>
      </div>

      <button
        onClick={() => go(randomCode())}
        disabled={!name.trim()}
        className="border border-neutral-700 bg-neutral-200 py-1 disabled:opacity-40"
      >
        Neuen Raum erstellen
      </button>
    </main>
  );
}
