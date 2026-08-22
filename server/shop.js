// Shop catalogue and pricing. Bought during the reveal phase, effects apply to
// the NEXT question. Pure data + math; the hub owns when things actually fire.

/**
 * @typedef {{ id: string, name: string, cost: number, needsTarget: boolean,
 *             secret: boolean, desc: string }} Item
 * `secret: true` means the purchase is never announced to the other team --
 * buffs stay hidden, sabotage gets a public banner when it lands.
 */

/** @type {Item[]} */
const ITEMS = [
  {
    id: "hinweis",
    name: "Hinweis",
    cost: 30,
    needsTarget: false,
    secret: true,
    desc: "Erster Buchstabe und Länge der Antwort — nur für euer Team.",
  },
  {
    id: "extrazeit",
    name: "Extra Zeit",
    cost: 50,
    needsTarget: false,
    secret: true,
    desc: "+3 Sekunden auf euer Antwortfenster.",
  },
  {
    id: "freeze",
    name: "Freeze",
    cost: 65,
    needsTarget: false,
    secret: false,
    desc: "Der Buzzer des Gegnerteams bleibt 3s länger gesperrt.",
  },
  {
    id: "sack",
    name: "Sack über den Kopf",
    cost: 85,
    needsTarget: true,
    secret: false,
    desc: "Eine Person im Gegnerteam sieht eine Runde lang nur Schwarz.",
  },
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));

/**
 * Rubber banding: the trailing team buys cheaper, based on cash behind.
 */
function discountPct(money, team) {
  const other = team === "A" ? "B" : "A";
  const behind = (money[other] || 0) - (money[team] || 0);
  if (behind >= 180) return 35;
  if (behind >= 80) return 25;
  return 0;
}

/** Discounted price, rounded to whole $5 so the shop reads cleanly. */
function priceFor(itemId, money, team) {
  const item = byId.get(itemId);
  if (!item) return null;
  const pct = discountPct(money, team);
  return Math.round((item.cost * (100 - pct)) / 100 / 5) * 5;
}

module.exports = { ITEMS, byId, discountPct, priceFor };
