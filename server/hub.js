// In-memory game hub: rooms, the buzz/steal/reveal state machine, and WS wiring.
// Server is the single source of truth; clients receive full state snapshots.

const { randomUUID } = require("crypto");
const { QUESTIONS } = require("./questions");
const { award, tallyVotes } = require("./engine");
const { ITEMS, byId, discountPct, priceFor } = require("./shop");

const PREP_MS = 1000; // buzz is locked for ~1s after a question goes live
const ANSWER_MS = 15000; // time to type an answer (buzz and steal)
const VOTE_MS = 12000; // poll window for "zählt trotzdem" / "falsch"
const FREEZE_MS = 3000; // "Freeze": extra buzzer lock on the target team
const EXTRA_MS = 5000; // "Extra Zeit": added to the buyer's answer window
// Seed money. Without it a team that never wins a question has $0 all match, so
// the trailing-team discount would be a discount on an empty wallet -- the shop
// would be dead for exactly the team it is meant to help.
const START_MONEY = 100;
const LOBBY_START_MS = 5000; // auto-host: wait so the other team can still join
const REVEAL_AUTO_MS = 20000; // auto-host: shop window between questions
const GAMEOVER_REVEAL_MS = 5000; // last question has no shop
const MAX_TEAM_PLAYERS = 3;

/** Effects in force for the current question. Rebuilt every question. */
function emptyEffects() {
  return {
    freezeTeam: null, // team whose buzzer is delayed
    freezeUntil: null, // absolute time the delay ends
    extraTime: { A: false, B: false },
    hint: { A: false, B: false },
    sackedPlayerId: null, // this player sees a black screen this round
    sackedByTeam: null,
  };
}

function emptyShop() {
  return {
    pending: { A: [], B: [] }, // bought during this reveal, applied next question
    bought: { A: false, B: false }, // one purchase per team per round
    active: emptyEffects(),
    notices: [], // public sabotage announcements for the current question
  };
}

/** @type {Map<string, Room>} */
const rooms = new Map();

function buildMatch() {
  // Simple first: play every question, ascending difficulty (finale peaks).
  return [...QUESTIONS].sort((a, b) => a.difficulty - b.difficulty);
}

function newRoomState(code, hostToken) {
  return {
    code,
    hostToken,
    hostTokenUsed: false,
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
    shop: emptyShop(),
    votes: new Map(), // playerId -> boolean (true = zählt)
    pendingGuess: null,
    pendingBy: null,
    pendingKind: null, // "buzz" | "steal"
  };
}

function createRoom(code) {
  const normalized = String(code || "").toUpperCase().trim();
  if (!normalized || normalized.length < 4 || normalized.length > 6) {
    return { ok: false, message: "Ungültiger Raumcode." };
  }
  if (rooms.has(normalized)) {
    return { ok: false, message: "Raum existiert bereits." };
  }
  const hostToken = randomUUID();
  rooms.set(normalized, newRoomState(normalized, hostToken));
  return { ok: true, code: normalized, hostToken };
}

function getRoom(code) {
  return rooms.get(String(code || "").toUpperCase().trim()) || null;
}

function roomExists(code) {
  return rooms.has(String(code || "").toUpperCase().trim());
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

function isAutoHost(room) {
  if (!room.hostId) return true;
  const host = room.players.get(room.hostId);
  return !host?.connected;
}

function assignHost(room) {
  if (room.hostId) {
    const host = room.players.get(room.hostId);
    if (host?.connected) return;
  }
  const any = [...room.players.values()].find((p) => p.connected);
  room.hostId = any ? any.id : null;
}

/** In auto-host mode, start once both teams are present (short countdown). */
function maybeAutoStart(room) {
  if (room.phase !== "lobby") return;
  if (!isAutoHost(room) || !connectedOnTeam(room, "A") || !connectedOnTeam(room, "B")) {
    if (room.lobbyStartAt) {
      room.lobbyStartAt = null;
      room.deadline = null;
      clearTimer(room);
      broadcast(room);
    }
    return;
  }
  if (room.lobbyStartAt) return;
  room.lobbyStartAt = Date.now() + LOBBY_START_MS;
  room.deadline = room.lobbyStartAt;
  broadcast(room);
  clearTimer(room);
  room.timer = setTimeout(() => {
    room.lobbyStartAt = null;
    if (room.phase !== "lobby") return;
    handleStart(room, null);
  }, LOBBY_START_MS);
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

/**
 * "gans" -> "G··· (4 Zeichen)". Only ever sent to the team that bought the hint.
 * Answers of 1-2 characters (numbers, mostly) get length only -- revealing the
 * first character of "8" would hand over the whole answer.
 */
function hintFor(q) {
  const a = String((q.answers && q.answers[0]) || "");
  if (!a) return null;
  if (a.length <= 2) return `${"·".repeat(a.length)} (${a.length} Zeichen)`;
  return `${a[0].toUpperCase()}${"·".repeat(a.length - 1)} (${a.length} Zeichen)`;
}

/** The shop as one team sees it: their prices, their purchases, their targets. */
function buildShopView(room, team) {
  if (team !== "A" && team !== "B") return null;
  const nextQ = room.match[room.roundIndex + 1] || null;
  return {
    // Shop is open during reveal, and only while a next question still exists.
    open: room.phase === "reveal" && room.roundIndex + 1 < room.match.length,
    discountPct: discountPct(room.scores, team),
    alreadyBought: room.shop.bought[team],
    nextDifficulty: nextQ ? nextQ.difficulty : null,
    items: ITEMS.map((i) => ({
      id: i.id,
      name: i.name,
      desc: i.desc,
      cost: i.cost,
      price: priceFor(i.id, room.scores, team),
      needsTarget: i.needsTarget,
    })),
    targets: [...room.players.values()]
      .filter((p) => p.team !== team && p.connected)
      .map((p) => ({ id: p.id, name: p.name })),
    purchased: room.shop.pending[team].map((p) => ({
      id: p.id,
      name: byId.get(p.id) ? byId.get(p.id).name : p.id,
      targetName: p.targetPlayerId ? (room.players.get(p.targetPlayerId) || {}).name || null : null,
    })),
  };
}

/**
 * Serialized per viewer, not once for the room: the hint must reach only the
 * team that paid for it, and a sacked player must not receive the question text
 * at all (hiding it client-side would leave it readable in devtools).
 */
function serialize(room, viewerId) {
  const viewer = room.players.get(viewerId);
  const vTeam = viewer ? viewer.team : null;
  if (!room.shop) room.shop = emptyShop();
  const act = room.shop.active || emptyEffects();
  const inRound = ["prep", "live", "answering", "stealing"].includes(room.phase);
  const sacked = inRound && act.sackedPlayerId === viewerId;

  const showQuestion =
    ["prep", "live", "answering", "stealing", "voting", "reveal"].includes(room.phase) && !sacked;
  const q = currentQuestion(room);
  let winner = null;
  if (room.phase === "gameover") {
    winner = room.scores.A === room.scores.B ? "TIE" : room.scores.A > room.scores.B ? "A" : "B";
  }
  const connected = [...room.players.values()].filter((p) => p.connected);
  const guesser = room.pendingBy ? publicPlayer(room, room.pendingBy) : null;
  return {
    type: "state",
    state: {
      sacked: !!sacked,
      hint: inRound && vTeam && act.hint[vTeam] && q ? hintFor(q) : null,
      frozen:
        act.freezeTeam && act.freezeUntil
          ? { team: act.freezeTeam, until: act.freezeUntil }
          : null,
      notices: room.shop.notices || [],
      shop: buildShopView(room, vTeam),
      code: room.code,
      phase: room.phase,
      players: [...room.players.values()].map((p) => ({
        id: p.id,
        name: p.name,
        team: p.team,
        connected: p.connected,
      })),
      hostId: room.hostId,
      autoHost: isAutoHost(room),
      scores: room.scores,
      money: room.money,
      round: { index: room.roundIndex, total: room.match.length },
      question: showQuestion && q ? { prompt: q.prompt, difficulty: q.difficulty, category: q.category } : null,
      buzzedBy: room.buzzedBy ? publicPlayer(room, room.buzzedBy) : null,
      stealTeam: room.stealTeam,
      deadline: room.deadline,
      serverNow: Date.now(),
      lastResult: room.lastResult,
      answer: ["reveal", "gameover"].includes(room.phase) ? room.revealedAnswer : null,
      winner,
      guess:
        room.phase === "voting" && room.pendingGuess && guesser
          ? { text: room.pendingGuess, name: guesser.name, team: guesser.team }
          : null,
      vote:
        room.phase === "voting"
          ? {
              mine: room.votes.has(viewerId) ? room.votes.get(viewerId) : null,
              voted: connected.filter((p) => room.votes.has(p.id)).length,
              total: connected.length,
            }
          : null,
    },
  };
}

function broadcast(room) {
  // One payload per player -- see serialize(): hints and blackouts are per viewer.
  for (const p of room.players.values()) {
    if (p.connected && p.ws.readyState === 1) {
      try {
        p.ws.send(JSON.stringify(serialize(room, p.id)));
      } catch {
        /* ignore broken pipe */
      }
    }
  }
}

// ---- State transitions ----

/** Turn everything bought during the last reveal into this question's effects. */
function promotePurchases(room) {
  const active = emptyEffects();
  const notices = [];
  for (const team of ["A", "B"]) {
    const opp = team === "A" ? "B" : "A";
    for (const p of room.shop.pending[team]) {
      if (p.id === "freeze") {
        active.freezeTeam = opp;
        notices.push({ kind: "freeze", byTeam: team });
      } else if (p.id === "extrazeit") {
        active.extraTime[team] = true;
      } else if (p.id === "hinweis") {
        active.hint[team] = true;
      } else if (p.id === "sack") {
        const target = room.players.get(p.targetPlayerId);
        if (target) {
          active.sackedPlayerId = target.id;
          active.sackedByTeam = team;
          notices.push({ kind: "sack", byTeam: team, targetName: target.name });
        }
      }
    }
  }
  room.shop.active = active;
  room.shop.notices = notices; // buffs stay silent; sabotage is announced
  room.shop.pending = { A: [], B: [] };
  room.shop.bought = { A: false, B: false };
}

function startQuestion(room) {
  clearTimer(room);
  promotePurchases(room);
  room.phase = "prep";
  room.buzzedBy = null;
  room.stealTeam = null;
  room.deadline = null;
  room.lastResult = null;
  room.revealedAnswer = null;
  room.votes = new Map();
  room.pendingGuess = null;
  room.pendingBy = null;
  room.pendingKind = null;
  broadcast(room);
  room.timer = setTimeout(() => {
    room.phase = "live"; // buzzers open
    // The freeze clock starts now, not at prep, so it always costs a full 3s.
    if (room.shop.active.freezeTeam) {
      room.shop.active.freezeUntil = Date.now() + FREEZE_MS;
    }
    broadcast(room);
  }, PREP_MS);
}

function reveal(room, result) {
  clearTimer(room);
  const q = currentQuestion(room);
  // Effects last exactly one question: lift the blackout so the sacked player
  // sees the answer and can shop along with everyone else.
  room.shop.active = emptyEffects();
  room.phase = "reveal";
  room.revealedAnswer = q ? q.answers[0] : null;
  room.lastResult = result;
  const hasNext = room.roundIndex + 1 < room.match.length;
  if (isAutoHost(room)) {
    const wait = hasNext ? REVEAL_AUTO_MS : GAMEOVER_REVEAL_MS;
    room.deadline = Date.now() + wait;
    broadcast(room);
    room.timer = setTimeout(() => handleNext(room), wait);
  } else {
    room.deadline = null;
    broadcast(room);
  }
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
  room.votes = new Map();
  room.pendingGuess = null;
  room.pendingBy = null;
  room.pendingKind = null;
  if (!connectedOnTeam(room, stealTeam)) {
    reveal(room, { correct: false, reason: "no-steal-players" });
    return;
  }
  room.phase = "stealing";
  const window = ANSWER_MS + (room.shop.active.extraTime[stealTeam] ? EXTRA_MS : 0);
  room.deadline = Date.now() + window;
  broadcast(room);
  room.timer = setTimeout(() => {
    reveal(room, { correct: false, reason: "steal-timeout" });
  }, window);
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

function startVote(room, playerId, text, kind) {
  clearTimer(room);
  room.phase = "voting";
  room.pendingGuess = String(text).trim();
  room.pendingBy = playerId;
  room.pendingKind = kind;
  room.votes = new Map();
  room.deadline = Date.now() + VOTE_MS;
  broadcast(room);
  room.timer = setTimeout(() => resolveVote(room), VOTE_MS);
}

function resolveVote(room) {
  if (room.phase !== "voting") return;
  const result = tallyVotes([...room.players.values()], room.votes);
  const isSteal = room.pendingKind === "steal";
  if (result.correct) {
    const team = isSteal ? room.stealTeam : teamOf(room, room.pendingBy);
    applyCorrect(room, team, isSteal);
  } else if (isSteal) {
    reveal(room, { correct: false, reason: "vote-wrong" });
  } else {
    goToSteal(room);
  }
}

function maybeFinishVote(room) {
  if (room.phase !== "voting") return;
  const connected = [...room.players.values()].filter((p) => p.connected);
  if (connected.length === 0 || connected.every((p) => room.votes.has(p.id))) {
    resolveVote(room);
  }
}

function handleVote(room, playerId, correct) {
  if (room.phase !== "voting") return;
  const p = room.players.get(playerId);
  if (!p || !p.connected) return;
  room.votes.set(playerId, !!correct);
  maybeFinishVote(room);
  if (room.phase === "voting") broadcast(room);
}

// ---- Message handlers ----

function handleBuzz(room, playerId) {
  if (room.phase !== "live") return; // ignore out-of-phase / late buzzes
  const act = room.shop.active;
  if (act.sackedPlayerId === playerId) return; // blacked out this round
  const team = teamOf(room, playerId);
  if (act.freezeTeam === team && act.freezeUntil && Date.now() < act.freezeUntil) {
    return; // still frozen
  }
  clearTimer(room);
  room.buzzedBy = playerId;
  room.phase = "answering";
  const window = ANSWER_MS + (act.extraTime[team] ? EXTRA_MS : 0);
  room.deadline = Date.now() + window;
  broadcast(room);
  room.timer = setTimeout(() => goToSteal(room), window);
}

function handleAnswer(room, playerId, text) {
  const q = currentQuestion(room);
  if (!q) return;
  const guess = String(text || "").trim();
  if (!guess) return;
  if (room.shop.active.sackedPlayerId === playerId) return;
  if (room.phase === "answering") {
    if (playerId !== room.buzzedBy) return;
    startVote(room, playerId, guess, "buzz");
  } else if (room.phase === "stealing") {
    if (teamOf(room, playerId) !== room.stealTeam) return;
    startVote(room, playerId, guess, "steal");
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
    if (ws) send(ws, { type: "error", message: "Beide Teams brauchen mindestens eine Person." });
    return;
  }
  room.lobbyStartAt = null;
  room.match = buildMatch();
  room.roundIndex = 0;
  room.scores = { A: 0, B: 0 };
  room.money = { A: START_MONEY, B: START_MONEY };
  room.shop = emptyShop();
  startQuestion(room);
}

function handleRematch(room) {
  clearTimer(room);
  room.phase = "lobby";
  room.roundIndex = 0;
  room.scores = { A: 0, B: 0 };
  room.money = { A: START_MONEY, B: START_MONEY };
  room.shop = emptyShop();
  room.buzzedBy = null;
  room.stealTeam = null;
  room.deadline = null;
  room.lastResult = null;
  room.revealedAnswer = null;
  room.votes = new Map();
  room.pendingGuess = null;
  room.pendingBy = null;
  room.pendingKind = null;
  broadcast(room);
  maybeAutoStart(room);
}

/**
 * Buy from the shop. Any teammate may spend the shared team pot; the server is
 * the only thing that decides whether it goes through, so two simultaneous
 * clicks cannot both succeed.
 */
function handleBuy(room, playerId, itemId, targetPlayerId) {
  if (room.phase !== "reveal") return; // shop only opens between questions
  if (room.roundIndex + 1 >= room.match.length) return; // nothing left to affect
  const team = teamOf(room, playerId);
  if (team !== "A" && team !== "B") return;
  if (room.shop.bought[team]) return; // one purchase per team per round
  const item = byId.get(itemId);
  if (!item) return;

  const price = priceFor(itemId, room.scores, team);
  if (price == null || room.money[team] < price) return;

  let target = null;
  if (item.needsTarget) {
    const t = room.players.get(targetPlayerId);
    if (!t || t.team === team || !t.connected) return; // must be a live opponent
    target = t.id;
  }

  room.money[team] -= price;
  room.shop.bought[team] = true;
  room.shop.pending[team].push({ id: item.id, targetPlayerId: target, price });
  broadcast(room);
}

function handleSkip(room) {
  if (!["prep", "live", "answering", "stealing", "voting"].includes(room.phase)) return;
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
        const room = getRoom(code);
        if (!room) {
          send(ws, { type: "error", message: "Dieser Raum existiert nicht." });
          ws.close();
          return;
        }

        let playerId = msg.playerId;
        let claimHost = false;
        if (
          msg.hostToken &&
          room.hostToken === msg.hostToken &&
          !room.hostTokenUsed
        ) {
          claimHost = true;
          room.hostTokenUsed = true;
        }
        if (playerId && room.players.has(playerId)) {
          // reconnect
          const p = room.players.get(playerId);
          p.ws = ws;
          p.connected = true;
          if (msg.name) p.name = String(msg.name).slice(0, 24);
        } else {
          const team = msg.team === "B" ? "B" : "A";
          const teamCount = [...room.players.values()].filter(
            (p) => p.team === team && p.connected,
          ).length;
          if (teamCount >= MAX_TEAM_PLAYERS) {
            send(ws, { type: "error", message: "Dieses Team ist voll (max. 3 Spieler)." });
            ws.close();
            return;
          }
          playerId = randomUUID();
          room.players.set(playerId, {
            id: playerId,
            name: String(msg.name || "Spieler").slice(0, 24),
            team,
            ws,
            connected: true,
          });
          if (claimHost || !room.hostId) room.hostId = playerId;
        }
        assignHost(room);
        ws.roomCode = code;
        ws.playerId = playerId;
        send(ws, { type: "welcome", playerId, hostId: room.hostId });
        broadcast(room);
        maybeAutoStart(room);
        return;
      }

      const room = rooms.get(ws.roomCode);
      if (!room || !ws.playerId || !room.players.has(ws.playerId)) return;
      const isHost = ws.playerId === room.hostId;
      const auto = isAutoHost(room);
      const canRun = auto || isHost;

      switch (msg.type) {
        case "buzz":
          handleBuzz(room, ws.playerId);
          break;
        case "answer":
          handleAnswer(room, ws.playerId, msg.text);
          break;
        case "start":
          if (canRun && (room.phase === "lobby" || room.phase === "gameover")) handleStart(room, ws);
          break;
        case "next":
          if (isHost && !auto) handleNext(room);
          break;
        case "skip":
          if (isHost && !auto) handleSkip(room);
          break;
        case "vote":
          handleVote(room, ws.playerId, !!msg.correct);
          break;
        case "rematch":
          if (canRun) handleRematch(room);
          break;
        case "buy":
          // Any teammate may spend the shared pot -- no host check.
          handleBuy(room, ws.playerId, msg.itemId, msg.targetPlayerId);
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
        assignHost(room);
        if (room.phase === "voting") {
          maybeFinishVote(room);
          if (room.phase === "voting") broadcast(room);
        } else if (room.phase === "lobby") {
          maybeAutoStart(room);
          if (room.phase === "lobby") broadcast(room);
        } else {
          broadcast(room);
        }
      }
    });
  }

  return { handleConnection, createRoom, roomExists };
}

module.exports = { createHub };
