"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playJoinSound } from "./playGameSound";
import type { GameState, Team } from "./types";

type Outgoing =
  | { type: "join"; code: string; name: string; team: Team; playerId?: string; hostToken?: string }
  | { type: "buzz" }
  | { type: "answer"; text: string }
  | { type: "start" }
  | { type: "next" }
  | { type: "skip" }
  | { type: "vote"; correct: boolean }
  | { type: "rematch" }
  | { type: "buy"; itemId: string; targetPlayerId?: string };

export interface GameSocket {
  state: GameState | null;
  playerId: string | null;
  connected: boolean;
  error: string | null;
  send: (msg: Outgoing) => void;
}

/**
 * Connects to /ws, joins the room, and exposes the latest server state snapshot.
 * playerId persists in sessionStorage so a refresh reconnects as the same player.
 */
export function useGameSocket(code: string, name: string, team: Team): GameSocket {
  const [state, setState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!code || !name) return;
    // `disposed` belongs to THIS effect run. Fast Refresh and StrictMode mount the
    // component more than once, so each run must only ever touch the socket it
    // opened itself -- otherwise a stale cleanup closes the live socket and every
    // later send() silently no-ops against a dead one.
    let disposed = false;
    let retry: ReturnType<typeof setTimeout>;
    let own: WebSocket | null = null;

    const storageKey = `ff:pid:${code}`;
    const hostKey = `ff:host:${code}`;

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${window.location.host}/ws`);
      own = ws;
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        setConnected(true);
        const savedId = sessionStorage.getItem(storageKey) || undefined;
        const hostToken = sessionStorage.getItem(hostKey) || undefined;
        ws.send(JSON.stringify({ type: "join", code, name, team, playerId: savedId, hostToken }));
      };

      ws.onmessage = (ev) => {
        if (disposed) return;
        const msg = JSON.parse(ev.data);
        if (msg.type === "welcome") {
          const hadSavedId = sessionStorage.getItem(storageKey);
          sessionStorage.setItem(storageKey, msg.playerId);
          setPlayerId(msg.playerId);
          setError(null);
          if (!hadSavedId) playJoinSound();
        } else if (msg.type === "error") {
          setError(typeof msg.message === "string" ? msg.message : "Beitritt fehlgeschlagen.");
          disposed = true;
          ws.close();
        } else if (msg.type === "state") {
          const next = msg.state as GameState;
          // Rebase the server's absolute deadline onto this device's clock once,
          // here at receipt -- device clocks drift from the server's by seconds.
          next.deadlineLocal =
            next.deadline != null ? Date.now() + (next.deadline - next.serverNow) : null;
          next.frozenLocal = next.frozen
            ? Date.now() + (next.frozen.until - next.serverNow)
            : null;
          setState(next);
        }
      };

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (disposed) return;
        setConnected(false);
        retry = setTimeout(connect, 1000);
      };
    };

    connect();

    return () => {
      disposed = true;
      clearTimeout(retry);
      const ws = own;
      if (!ws) return;
      if (wsRef.current === ws) wsRef.current = null;
      ws.onopen = ws.onmessage = ws.onclose = null;
      // Closing a CONNECTING socket logs a console error; wait for open instead.
      if (ws.readyState === WebSocket.OPEN) ws.close();
      else if (ws.readyState === WebSocket.CONNECTING) {
        ws.addEventListener("open", () => ws.close());
      }
    };
  }, [code, name, team]);

  const send = useCallback((msg: Outgoing) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else if (process.env.NODE_ENV !== "production") {
      console.warn("[ff] dropped -- socket not open:", msg.type, ws?.readyState);
    }
  }, []);

  return { state, playerId, connected, error, send };
}
