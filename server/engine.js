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

module.exports = { normalize, levenshtein, isCorrect, award, toleranceFor };
