"use client";

import { useState } from "react";
import { ShareLink } from "../../../ShareLink";
import type { GameSocket } from "../../../lib/useGameSocket";
import { noticeText } from "../../../lib/gameUi";
import { useCountdown } from "../../../lib/useCountdown";
import type { GameState, ShopView, Team } from "../../../lib/types";

function ShopPanel({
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
    <div className="rounded-2xl bg-cream/90 p-4 shadow-sm">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="font-semibold text-ink">Shop</p>
        <p className="text-sm font-semibold text-gold">${money} verfügbar</p>
      </div>
      <p className="mb-3 text-xs text-muted">
        Wirkt bei der nächsten Frage
        {shop.discountPct > 0 ? ` · ${shop.discountPct}% Rabatt` : ""}
      </p>
      {shop.alreadyBought ? (
        <p className="text-sm text-ink/80">
          Gekauft:{" "}
          {shop.purchased
            .map((p) => (p.targetName ? `${p.name} → ${p.targetName}` : p.name))
            .join(", ")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {shop.items.map((item) => {
            const affordable = money >= item.price;
            const isPicking = picking === item.id;
            return (
              <div key={item.id} className="rounded-xl bg-floor/20 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">{item.name}</p>
                    <p className="mt-0.5 text-xs text-muted">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.needsTarget) setPicking(isPicking ? null : item.id);
                      else onBuy(item.id);
                    }}
                    disabled={!affordable || (item.needsTarget && shop.targets.length === 0)}
                    className="shrink-0 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-cream disabled:opacity-35"
                  >
                    ${item.price}
                  </button>
                </div>
                {isPicking && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {shop.targets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onBuy(item.id, t.id);
                          setPicking(null);
                        }}
                        className="rounded-lg bg-cream px-2.5 py-1 text-xs font-medium text-ink"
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

export function PlayHud({
  state,
  code,
  myTeam,
  canRun,
  autoHost,
  amHost,
  myTurn,
  canSteal,
  answer,
  setAnswer,
  onSubmit,
  onSend,
  bothTeamsReady,
}: {
  state: GameState;
  code: string;
  myTeam: Team;
  canRun: boolean;
  autoHost: boolean;
  amHost: boolean;
  myTurn: boolean;
  canSteal: boolean;
  answer: string;
  setAnswer: (v: string) => void;
  onSubmit: () => void;
  onSend: GameSocket["send"];
  bothTeamsReady: boolean;
}) {
  const lobbySecs = useCountdown(state.phase === "lobby" ? state.deadlineLocal : null);
  const frozenMine =
    state.frozen?.team === myTeam &&
    state.frozenLocal != null &&
    Date.now() < state.frozenLocal;

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      {state.notices.length > 0 && (
        <div className="rounded-xl bg-cream/90 px-4 py-3 text-sm text-ink shadow-sm">
          {state.notices.map((n, i) => (
            <p key={i}>{noticeText(n)}</p>
          ))}
        </div>
      )}

      {frozenMine && state.phase === "live" && (
        <p className="text-center text-sm font-medium text-ink">
          Euer Buzzer ist kurz gesperrt.
        </p>
      )}

      {state.phase === "lobby" && (
        <>
          <ShareLink code={code} />
          {autoHost ? (
            <p className="text-center text-sm text-muted">
              {bothTeamsReady
                ? `Start in ${lobbySecs ?? "…"} Sekunden`
                : "Es fehlt noch jemand im anderen Team."}
            </p>
          ) : amHost ? (
            <button
              type="button"
              onClick={() => onSend({ type: "start" })}
              disabled={!bothTeamsReady}
              className="rounded-xl bg-ink py-3.5 text-sm font-semibold text-cream disabled:opacity-35"
            >
              {bothTeamsReady ? "Spiel starten" : "Warte auf Spieler"}
            </button>
          ) : (
            <p className="text-center text-sm text-muted">Warte auf den Host…</p>
          )}
        </>
      )}

      {state.phase === "voting" && state.guess && (
        <div className="flex flex-col gap-3">
          {state.vote && (
            <p className="text-center text-sm text-muted">
              {state.vote.voted} von {state.vote.total} haben abgestimmt
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSend({ type: "vote", correct: true })}
              className={`rounded-xl py-3.5 text-sm font-semibold ${
                state.vote?.mine === true
                  ? "bg-ink text-cream"
                  : "bg-cream/90 text-ink shadow-sm"
              }`}
            >
              Zählt
            </button>
            <button
              type="button"
              onClick={() => onSend({ type: "vote", correct: false })}
              className={`rounded-xl py-3.5 text-sm font-semibold ${
                state.vote?.mine === false
                  ? "bg-ink text-cream"
                  : "bg-cream/90 text-ink shadow-sm"
              }`}
            >
              Falsch
            </button>
          </div>
        </div>
      )}

      {myTurn && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <input
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={canSteal ? "Eure Klaue-Antwort" : "Eure Antwort"}
            className="w-full rounded-xl bg-cream/95 px-4 py-3.5 text-ink outline-none shadow-sm placeholder:text-muted/60"
          />
          <button
            type="submit"
            className="rounded-xl bg-ink px-5 text-sm font-semibold text-cream"
          >
            Senden
          </button>
        </form>
      )}

      {state.phase === "gameover" &&
        (canRun ? (
          <button
            type="button"
            onClick={() => onSend({ type: "rematch" })}
            className="rounded-xl bg-ink py-3.5 text-sm font-semibold text-cream"
          >
            Nochmal spielen
          </button>
        ) : (
          <p className="text-center text-sm text-muted">Warte auf den Host…</p>
        ))}

      {state.shop && (
        <ShopPanel
          shop={state.shop}
          money={state.money[myTeam]}
          onBuy={(itemId, targetPlayerId) => onSend({ type: "buy", itemId, targetPlayerId })}
        />
      )}

      {canRun && state.phase !== "lobby" && state.phase !== "gameover" && (
        <div className="flex justify-center gap-2 pt-1">
          {state.phase !== "reveal" && (
            <button
              type="button"
              onClick={() => onSend({ type: "skip" })}
              className="text-sm text-muted underline-offset-2 hover:text-ink hover:underline"
            >
              Frage überspringen
            </button>
          )}
          {state.phase === "reveal" && (
            <button
              type="button"
              onClick={() => onSend({ type: "next" })}
              className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-cream"
            >
              {state.round.index + 1 < state.round.total ? "Weiter" : "Zum Endstand"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
