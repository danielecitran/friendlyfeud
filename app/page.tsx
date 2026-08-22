"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShareLink } from "./ShareLink";

function randomCode() {
  return Array.from({ length: 4 }, () =>
    "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)],
  ).join("");
}

function OrDivider() {
  return (
    <div className="flex items-center gap-4">
      <div className="h-px flex-1 bg-stroke" />
      <span className="text-xs font-medium uppercase tracking-widest text-muted/70">Oder</span>
      <div className="h-px flex-1 bg-stroke" />
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [team, setTeam] = useState<"A" | "B">("A");
  const [created, setCreated] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const msg = sessionStorage.getItem("ff:joinError");
    if (msg) {
      setJoinError(msg);
      sessionStorage.removeItem("ff:joinError");
    }
  }, []);

  const enterRoom = (roomCode: string) => {
    const c = roomCode.toUpperCase().trim();
    const params = new URLSearchParams({ name: name.trim(), team });
    router.push(`/room/${c}?${params.toString()}`);
  };

  const join = async (roomCode: string) => {
    const c = roomCode.toUpperCase().trim();
    if (!c || !name.trim() || joining) return;

    setJoinError(null);
    setJoining(true);
    try {
      const res = await fetch(`/api/rooms?code=${encodeURIComponent(c)}`);
      const data = (await res.json()) as { exists?: boolean };
      if (!data.exists) {
        setJoinError("Dieser Raum existiert nicht.");
        return;
      }
      enterRoom(c);
    } catch {
      setJoinError("Verbindung zum Server fehlgeschlagen.");
    } finally {
      setJoining(false);
    }
  };

  const create = async () => {
    if (!name.trim() || creating) return;
    setCreating(true);
    setCreateError(null);
    setJoinError(null);

    for (let attempt = 0; attempt < 5; attempt++) {
      const nextCode = randomCode();
      try {
        const res = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: nextCode }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          code?: string;
          hostToken?: string;
          message?: string;
        };
        if (data.ok && data.code && data.hostToken) {
          sessionStorage.setItem(`ff:host:${data.code}`, data.hostToken);
          setCreated(data.code);
          setCreating(false);
          return;
        }
        if (res.status !== 409) {
          setCreateError(data.message || "Raum konnte nicht erstellt werden.");
          setCreating(false);
          return;
        }
      } catch {
        setCreateError("Verbindung zum Server fehlgeschlagen.");
        setCreating(false);
        return;
      }
    }

    setCreateError("Raum konnte nicht erstellt werden.");
    setCreating(false);
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Friendly Feud</h1>
        <p className="mt-2 text-sm text-muted">
          Wer zuerst buzzert, darf antworten. Liegt ihr daneben, klaut der Gegner.
        </p>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Dein Name</span>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setJoinError(null);
          }}
          placeholder="Rene Uo"
          className="w-full rounded-xl border border-stroke px-4 py-3 shadow-sm outline-none placeholder:text-muted/50"
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Dein Team auswählen</legend>
        <div className="flex gap-2">
          {(["A", "B"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTeam(t)}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                team === t ? "bg-ink text-cream" : "border border-stroke shadow-sm"
              }`}
            >
              Team {t === "A" ? "1" : "2"}
            </button>
          ))}
        </div>
      </fieldset>

      {created ? (
        <>
          <ShareLink code={created} />
          <button
            type="button"
            onClick={() => enterRoom(created)}
            disabled={!name.trim()}
            className="rounded-xl bg-ink py-3.5 text-sm font-semibold text-cream disabled:opacity-35"
          >
            Raum betreten
          </button>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Raumcode eingeben</span>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setJoinError(null);
                }}
                placeholder="Raumcode"
                maxLength={6}
                className="w-full rounded-xl border border-stroke px-4 py-3 uppercase shadow-sm outline-none placeholder:normal-case placeholder:text-muted/50"
              />
              <button
                type="button"
                onClick={() => join(code)}
                disabled={!name.trim() || !code.trim() || joining}
                className="shrink-0 rounded-xl bg-ink px-5 text-sm font-semibold text-cream disabled:opacity-35"
              >
                {joining ? "…" : "Beitreten"}
              </button>
            </div>
            {joinError && (
              <p className="rounded-xl border border-stroke bg-white px-3 py-2 text-sm font-medium">
                {joinError}
              </p>
            )}
          </div>

          <OrDivider />

          <button
            type="button"
            onClick={create}
            disabled={!name.trim() || creating}
            className="rounded-xl border border-stroke py-3.5 text-sm font-semibold shadow-sm disabled:opacity-35"
          >
            {creating ? "Erstelle Raum…" : "Neuen Raum erstellen"}
          </button>
          {createError && (
            <p className="rounded-xl border border-stroke bg-white px-3 py-2 text-center text-sm font-medium">
              {createError}
            </p>
          )}
        </>
      )}
    </main>
  );
}
