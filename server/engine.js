// Pure game helpers: answer matching + scoring. No I/O, no timers.

/** Lowercase, fold umlauts, strip everything except letters and digits. */
function normalize(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]/g, "");
}

/** Is `guess` an accepted answer? Exact match after normalize (formatting ignored). */
function isCorrect(guess, acceptedAnswers) {
  const g = normalize(guess);
  if (!g) return false;
  return acceptedAnswers.some((ans) => g === normalize(ans));
}

/** Cash for a correct answer. Steal = half. */
function award(difficulty, isSteal) {
  const money = Math.round(difficulty * 40 * (isSteal ? 0.5 : 1));
  return { money };
}

module.exports = { normalize, isCorrect, award };
