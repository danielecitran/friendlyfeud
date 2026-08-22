// In-memory game hub: rooms, the buzz/steal/reveal state machine, and WS wiring.
// Server is the single source of truth; clients receive full state snapshots.

const { randomUUID } = require("crypto");
const { QUESTIONS } = require("./questions");
const { isCorrect, award } = require("./engine");

const PREP_MS = 1000; // buzz is locked for ~1s after a question goes live
const ANSWER_MS = 15000; // time to type an answer (buzz and steal)

/** @type {Map<string, Room>} */
const rooms = new Map();

function buildMatch() {
  // Simple first: play every question, ascending difficulty (finale peaks).
  return [...QUESTIONS].sort((a, b) => a.difficulty - b.difficulty);
}

function getOrCreateRoom(code) {
  let room = rooms.get(code);
  if (!room) {
    room = {
      code,
      players: new Map(), // id -> { id, name, team, ws, connected }
      hostId: null,
      phase: "lobby",
      match: [],
      roundIndex: 0,
      scores: { A: 0, B: 0 },
      money: { A: 0, B: 0 },
      buzzedBy: null,
      stealTeam: null,
      deadline: null,
      lastResult: null,
      revealedAnswer: null,
      timer: null,
    };
    rooms.set(code, room);
  }
  return room;
}

function currentQuestion(room) {
  return room.match[room.roundIndex] || null;
}

function teamOf(room, playerId) {
  const p = room.players.get(playerId);
  return p ? p.team : null;
}

function connectedOnTeam(room, team) {
  return [...room.players.values()].some((p) => p.team === team && p.connected);
}

function clearTimer(room) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
}

function publicPlayer(room, id) {
  const p = room.players.get(id);
  if (!p) return null;
  return { id: p.id, name: p.name, team: p.team };
}

function serialize(room) {
  const showQuestion = ["prep", "live", "answering", "stealing", "reveal"].includes(room.phase);
  const q = currentQuestion(room);
  let winner = null;
  if (room.phase === "gameover") {
    winner = room.scores.A === room.scores.B ? "TIE" : room.scores.A > room.scores.B ? "A" : "B";
  }
  return {
    type: "state",
    state: {
      code: room.code,
      phase: room.phase,
      players: [...room.players.values()].map((p) => ({
        id: p.id,
        name: p.name,
        team: p.team,
        connected: p.connected,
      })),
      hostId: room.hostId,
      scores: room.scores,
      money: room.money,
      round: { index: room.roundIndex, total: room.match.length },
      question: showQuestion && q ? { prompt: q.prompt, difficulty: q.difficulty, category: q.category } : null,
      buzzedBy: room.buzzedBy ? publicPlayer(room, room.buzzedBy) : null,
      stealTeam: room.stealTeam,
      deadline: room.deadline,
      // Clients must not subtract an absolute server timestamp from their own
      // clock -- device clocks drift. Ship ours so they can correct for it.
      serverNow: Date.now(),
      lastResult: room.lastResult,
      answer: ["reveal", "gameover"].includes(room.phase) ? room.revealedAnswer : null,
      winner,
    },
  };
}

function broadcast(room) {
  const msg = JSON.stringify(serialize(room));
  for (const p of room.players.values()) {
    if (p.connected && p.ws.readyState === 1) {
      try {
        p.ws.send(msg);
      } catch {
        /* ignore broken pipe */
      }
    }
  }
}

// ---- State transitions ----

function startQuestion(room) {
  clearTimer(room);
  room.phase = "prep";
  room.buzzedBy = null;
  room.stealTeam = null;
  room.deadline = null;
  room.lastResult = null;
  room.revealedAnswer = null;
  broadcast(room);
  room.timer = setTimeout(() => {
    room.phase = "live"; // buzzers open
    broadcast(room);
  }, PREP_MS);
}

function reveal(room, result) {
  clearTimer(room);
  const q = currentQuestion(room);
  room.phase = "reveal";
  room.revealedAnswer = q ? q.answers[0] : null;
  room.lastResult = result;
  room.deadline = null;
  broadcast(room);
}

function goToSteal(room) {
  clearTimer(room);
  const buzzTeam = teamOf(room, room.buzzedBy);
  const stealTeam = buzzTeam === "A" ? "B" : "A";
  if (buzzTeam !== "A" && buzzTeam !== "B") {
    reveal(room, { correct: false, reason: "no-buzzer" });
    return;
  }
  room.stealTeam = stealTeam;
  if (!connectedOnTeam(room, stealTeam)) {
    reveal(room, { correct: false, reason: "no-steal-players" });
    return;
  }
  room.phase = "stealing";
  room.deadline = Date.now() + ANSWER_MS;
  broadcast(room);
  room.timer = setTimeout(() => {
    reveal(room, { correct: false, reason: "steal-timeout" });
  }, ANSWER_MS);
}

function applyCorrect(room, team, isSteal) {
  if (team !== "A" && team !== "B") return;
  const q = currentQuestion(room);
  if (!q) return;
  const { points, money } = award(q.difficulty, isSteal);
  room.scores[team] += points;
  room.money[team] += money;
  reveal(room, { correct: true, awardedTeam: team, points, money, steal: isSteal });
}

// ---- Message handlers ----

function handleBuzz(room, playerId) {
  if (room.phase !== "live") return; // ignore out-of-phase / late buzzes
  clearTimer(room);
  room.buzzedBy = playerId;
  room.phase = "answering";
  room.deadline = Date.now() + ANSWER_MS;
  broadcast(room);
  room.timer = setTimeout(() => goToSteal(room), ANSWER_MS);
}

function handleAnswer(room, playerId, text) {
  const q = currentQuestion(room);
  if (!q) return;
  if (!String(text || "").trim()) return; // empty is not a guess
  if (room.phase === "answering") {
    if (playerId !== room.buzzedBy) return; // only the buzzing player may answer
    if (isCorrect(text, q.answers)) applyCorrect(room, teamOf(room, playerId), false);
    else goToSteal(room);
  } else if (room.phase === "stealing") {
    if (teamOf(room, playerId) !== room.stealTeam) return; // only the steal team
    if (isCorrect(text, q.answers)) applyCorrect(room, room.stealTeam, true);
    else reveal(room, { correct: false, reason: "steal-wrong" });
  }
}

function handleOverride(room, correct) {
  if (room.phase === "answering") {
    if (correct) applyCorrect(room, teamOf(room, room.buzzedBy), false);
    else goToSteal(room);
  } else if (room.phase === "stealing") {
    if (correct) applyCorrect(room, room.stealTeam, true);
    else reveal(room, { correct: false, reason: "override" });
  }
}

function handleNext(room) {
  if (room.phase !== "reveal") return;
  if (room.roundIndex + 1 < room.match.length) {
    room.roundIndex += 1;
    startQuestion(room);
  } else {
    clearTimer(room);
    room.phase = "gameover";
    room.deadline = null;
    broadcast(room);
  }
}

function handleStart(room, ws) {
  if (!connectedOnTeam(room, "A") || !connectedOnTeam(room, "B")) {
    send(ws, { type: "error", message: "Beide Teams brauchen mindestens eine Person." });
    return;
  }
  room.match = buildMatch();
  room.roundIndex = 0;
  room.scores = { A: 0, B: 0 };
  room.money = { A: 0, B: 0 };
  startQuestion(room);
}

function handleRematch(room) {
  clearTimer(room);
  room.phase = "lobby";
  room.roundIndex = 0;
  room.scores = { A: 0, B: 0 };
  room.money = { A: 0, B: 0 };
  room.buzzedBy = null;
  room.stealTeam = null;
  room.deadline = null;
  room.lastResult = null;
  room.revealedAnswer = null;
  broadcast(room);
}

function handleSkip(room) {
  if (!["prep", "live", "answering", "stealing"].includes(room.phase)) return;
  reveal(room, { correct: false, reason: "skipped" });
}

function send(ws, obj) {
  if (ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function createHub() {
  function handleConnection(ws) {
    ws.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === "join") {
        const code = String(msg.code || "").toUpperCase().trim();
        if (!code) return send(ws, { type: "error", message: "Kein Raumcode." });
        const room = getOrCreateRoom(code);

        let playerId = msg.playerId;
        if (playerId && room.players.has(playerId)) {
          // reconnect
          const p = room.players.get(playerId);
          p.ws = ws;
          p.connected = true;
          if (msg.name) p.name = String(msg.name).slice(0, 24);
        } else {
          playerId = randomUUID();
          room.players.set(playerId, {
            id: playerId,
            name: String(msg.name || "Spieler").slice(0, 24),
            team: msg.team === "B" ? "B" : "A",
            ws,
            connected: true,
          });
          if (!room.hostId) room.hostId = playerId;
        }
        ws.roomCode = code;
        ws.playerId = playerId;
        send(ws, { type: "welcome", playerId, hostId: room.hostId });
        broadcast(room);
        return;
      }

      const room = rooms.get(ws.roomCode);
      if (!room || !ws.playerId || !room.players.has(ws.playerId)) return;
      const isHost = ws.playerId === room.hostId;

      switch (msg.type) {
        case "buzz":
          handleBuzz(room, ws.playerId);
          break;
        case "answer":
          handleAnswer(room, ws.playerId, msg.text);
          break;
        case "start":
          if (isHost && (room.phase === "lobby" || room.phase === "gameover")) handleStart(room, ws);
          break;
        case "next":
          if (isHost) handleNext(room);
          break;
        case "skip":
          if (isHost) handleSkip(room);
          break;
        case "override":
          if (isHost) handleOverride(room, !!msg.correct);
          break;
        case "rematch":
          if (isHost) handleRematch(room);
          break;
        default:
          break;
      }
    });

    ws.on("close", () => {
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      const p = room.players.get(ws.playerId);
      if (p) {
        p.connected = false;
        if (room.hostId === ws.playerId) {
          const nextHost = [...room.players.values()].find((x) => x.connected);
          room.hostId = nextHost ? nextHost.id : null;
        }
        broadcast(room);
      }
    });
  }

  return { handleConnection };
}

module.exports = { createHub };
