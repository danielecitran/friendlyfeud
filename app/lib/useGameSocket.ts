"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState, Team } from "./types";

type Outgoing =
  | { type: "join"; code: string; name: string; team: Team; playerId?: string }
  | { type: "buzz" }
  | { type: "answer"; text: string }
  | { type: "start" }
  | { type: "next" }
  | { type: "skip" }
  | { type: "override"; correct: boolean }
  | { type: "rematch" };

export interface GameSocket {
  state: GameState | null;
  playerId: string | null;
  connected: boolean;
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
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!code || !name) return;
    let closed = false;
    let retry: ReturnType<typeof setTimeout>;

    const storageKey = `ff:pid:${code}`;

    const connect = () => {
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        const savedId = sessionStorage.getItem(storageKey) || undefined;
        ws.send(JSON.stringify({ type: "join", code, name, team, playerId: savedId }));
      };

      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type === "welcome") {
          sessionStorage.setItem(storageKey, msg.playerId);
          setPlayerId(msg.playerId);
        } else if (msg.type === "state") {
          setState(msg.state as GameState);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) retry = setTimeout(connect, 1000);
      };
    };

    connect();

    return () => {
      closed = true;
      clearTimeout(retry);
      wsRef.current?.close();
    };
  }, [code, name, team]);

  const send = useCallback((msg: Outgoing) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }, []);

  return { state, playerId, connected, send };
}
