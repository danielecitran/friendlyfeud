// Question bank for the MVP. Difficulty 1-5 (stars). Answers are all accepted variants.
// Kept in-code for the "simple first" slice; moves to Postgres later.

/** @typedef {{ prompt: string, answers: string[], difficulty: number, category: string }} Question */

/** @type {Question[]} */
const QUESTIONS = [
  {
    prompt: "Welches Tier ist das Maskottchen dieses Spiels?",
    answers: ["gans", "goose", "ente"],
    difficulty: 1,
    category: "Meta",
  },
  {
    prompt: "Wie viele Beine hat eine Spinne?",
    answers: ["8", "acht"],
    difficulty: 1,
    category: "Natur",
  },
  {
    prompt: "Welche Farbe entsteht, wenn man Blau und Gelb mischt?",
    answers: ["gruen", "grün"],
    difficulty: 2,
    category: "Allgemein",
  },
  {
    prompt: "Hauptstadt der Schweiz?",
    answers: ["bern"],
    difficulty: 2,
    category: "Geografie",
  },
  {
    prompt: "In welchem Jahr fiel die Berliner Mauer?",
    answers: ["1989"],
    difficulty: 3,
    category: "Geschichte",
  },
  {
    prompt: "Wie heißt das größte Organ des menschlichen Körpers?",
    answers: ["haut"],
    difficulty: 3,
    category: "Biologie",
  },
  {
    prompt: "Welches chemische Element hat das Symbol 'Au'?",
    answers: ["gold"],
    difficulty: 4,
    category: "Chemie",
  },
  {
    prompt: "Wie heißt der längste Fluss der Welt?",
    answers: ["nil", "amazonas"],
    difficulty: 5,
    category: "Geografie",
  },
];

module.exports = { QUESTIONS };
