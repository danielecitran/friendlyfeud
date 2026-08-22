// Quiz: Renuo AG & Kantonsschule Hottingen. Answers accept any casing/spacing/punctuation.

/** @typedef {{ prompt: string, answers: string[], difficulty: number, category: string }} Question */

/** @type {Question[]} */
const QUESTIONS = [
  {
    prompt: "In welchem Jahr wurde Renuo gegründet?",
    answers: ["2011"],
    difficulty: 1,
    category: "Renuo",
  },
  {
    prompt: "Wo befindet sich der Hauptstandort von Renuo?",
    answers: ["Wallisellen"],
    difficulty: 1,
    category: "Renuo",
  },
  {
    prompt: "Auf welche Art von Software ist Renuo besonders spezialisiert?",
    answers: ["Web- und Mobileapplikationen", "Web und Mobile Applikationen"],
    difficulty: 2,
    category: "Renuo",
  },
  {
    prompt: "Welche agile Methode verwendet Renuo unter anderem bei seiner Arbeitsweise?",
    answers: ["Scrum"],
    difficulty: 1,
    category: "Renuo",
  },
  {
    prompt: "Welche Programmiersprache gehört zum Technologie-Umfeld von Renuo?",
    answers: ["Ruby"],
    difficulty: 1,
    category: "Renuo",
  },
  {
    prompt: "Welche Arten von Projekten entwickelt Renuo unter anderem?",
    answers: [
      "Websites, Plattformen und individuelle Softwarelösungen",
      "Websites Plattformen und individuelle Softwarelösungen",
    ],
    difficulty: 3,
    category: "Renuo",
  },
  {
    prompt: "In welchem Kanton liegt die Kantonsschule Hottingen?",
    answers: ["Zürich", "Zuerich"],
    difficulty: 1,
    category: "KSH",
  },
  {
    prompt: "An welcher Adresse befindet sich die Kantonsschule Hottingen?",
    answers: ["Minervastrasse 14, Zürich", "Minervastrasse 14 Zürich"],
    difficulty: 2,
    category: "KSH",
  },
  {
    prompt: "Welche drei Bildungswege werden an der Kantonsschule Hottingen angeboten?",
    answers: [
      "Gymnasium, Handelsmittelschule und Informatikmittelschule",
      "Gymnasium Handelsmittelschule und Informatikmittelschule",
    ],
    difficulty: 3,
    category: "KSH",
  },
  {
    prompt:
      "Was verbindet die Informatikmittelschule an der Kantonsschule Hottingen mit der Informatikausbildung?",
    answers: [
      "Sie verbindet eine schulische Ausbildung mit einer Informatikausbildung.",
      "Sie verbindet eine schulische Ausbildung mit einer Informatikausbildung",
    ],
    difficulty: 4,
    category: "KSH",
  },
  {
    prompt: "Welchen Abschluss kann man an der Handelsmittelschule der Kantonsschule Hottingen erwerben?",
    answers: [
      "Eidgenössisches Fähigkeitszeugnis Kaufmann/Kauffrau EFZ mit Berufsmaturität",
      "Eidgenössisches Fähigkeitszeugnis Kaufmann Kauffrau EFZ mit Berufsmaturität",
      "Eidgenössisches Fähigkeitszeugnis",
      "Eidgenössisches Fähigkeitszeugniss",
      "EFZ",
      "BM",
      "Berufsmaturität",
    ],
    difficulty: 5,
    category: "KSH",
  },
  {
    prompt: "Welche Richtung gehört zum Gymnasium der Kantonsschule Hottingen?",
    answers: ["Wirtschaft und Recht"],
    difficulty: 2,
    category: "KSH",
  },
  {
    prompt: "Welche Gemeinsamkeit haben Renuo und die Kantonsschule Hottingen im Bereich Informatik?",
    answers: [
      "Renuo entwickelt Software, während die Kantonsschule Hottingen unter anderem Informatik ausbildet.",
      "Renuo entwickelt Software während die Kantonsschule Hottingen unter anderem Informatik ausbildet",
    ],
    difficulty: 3,
    category: "Quiz",
  },
  {
    prompt: "Was für ein Unternehmen ist Renuo?",
    answers: [
      "Eine Schweizer Digitalagentur und Softwareentwicklungsfirma",
      "Schweizer Digitalagentur und Softwareentwicklungsfirma",
    ],
    difficulty: 2,
    category: "Renuo",
  },
  {
    prompt: "Welche zwei wichtigen Fachbereiche werden an der Kantonsschule Hottingen unter anderem angeboten?",
    answers: ["Wirtschaft und Informatik"],
    difficulty: 2,
    category: "KSH",
  },
];

module.exports = { QUESTIONS };
