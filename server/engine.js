// Pure game helpers: answer matching + scoring. No I/O, no timers.

/** Normalize an answer string: lowercase, trim, fold umlauts, collapse whitespace. */
function normalize(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, " ");
}

/** Levenshtein edit distance between two strings. */
function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  let curr = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/**
 * How much typo tolerance an answer earns. Short answers get none: with a flat
 * tolerance of 1, every single character would match "8", and "1988" would pass
 * for "1989". Numbers are always exact for the same reason.
 */
function toleranceFor(answer) {
  if (/\d/.test(answer)) return 0; // years, counts: must be exact
  if (answer.length <= 4) return 0;
  if (answer.length <= 7) return 1;
  return 2;
}

/** Is `guess` an accepted answer? Exact after normalize, or within length-scaled edit distance. */
function isCorrect(guess, acceptedAnswers) {
  const g = normalize(guess);
  if (!g) return false;
  return acceptedAnswers.some((ans) => {
    const a = normalize(ans);
    if (g === a) return true;
    return levenshtein(g, a) <= toleranceFor(a);
  });
}

/** Points + money for a correct answer. Steal = half. */
function award(difficulty, isSteal) {
  const factor = isSteal ? 0.5 : 1;
  return {
    points: Math.round(difficulty * 100 * factor),
    money: Math.round(difficulty * 50 * factor),
  };
}

/**
 * Team-weighted poll. Each connected team has total weight 1, split equally
 * among that team's connected players. Tie (including no votes) = not correct.
 *
 * @param {{ id: string, team: "A" | "B", connected: boolean }[]} players
 * @param {Map<string, boolean> | Record<string, boolean>} votes true = zählt
 */
function tallyVotes(players, votes) {
  const get = votes instanceof Map ? (id) => (votes.has(id) ? votes.get(id) : undefined) : (id) => votes[id];
  const connected = players.filter((p) => p.connected && (p.team === "A" || p.team === "B"));
  const size = {
    A: connected.filter((p) => p.team === "A").length,
    B: connected.filter((p) => p.team === "B").length,
  };
  let yes = 0;
  let no = 0;
  let voted = 0;
  for (const p of connected) {
    const choice = get(p.id);
    if (choice === undefined) continue;
    voted += 1;
    const n = size[p.team];
    const w = n > 0 ? 1 / n : 0;
    if (choice) yes += w;
    else no += w;
  }
  return { yes, no, voted, total: connected.length, correct: yes > no };
}

module.exports = { normalize, levenshtein, isCorrect, award, toleranceFor, tallyVotes };
