/* ============================================================
   match.js — suggests possible lost↔found pairs.
   Scoring: similar names, matching category, similar
   descriptions, matching/nearby locations. Suggestions are
   presented as possibilities, never as certainty.
   ============================================================ */

const ReuniteMatch = (() => {
  const STOP = new Set([
    "a", "an", "the", "with", "of", "in", "on", "at", "near", "my", "i", "is",
    "it", "and", "for", "to", "was", "has", "have", "some", "this",
    "that", "by", "from", "me", "you", "lost", "found", "item",
  ]);

  function tokenize(text) {
    return (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 1 && !STOP.has(t));
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const prev = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      let last = prev[0];
      prev[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const temp = prev[j];
        prev[j] = Math.min(
          prev[j] + 1,
          prev[j - 1] + 1,
          last + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
        last = temp;
      }
    }
    return prev[b.length];
  }

  // 0..1 similarity of two words, fuzzy for typos/variants (e.g. milton vs bottle)
  function wordSim(a, b) {
    const d = levenshtein(a, b);
    const max = Math.max(a.length, b.length);
    return d === 0 ? 1 : 1 - d / max;
  }

  // 0..1 similarity between token lists, best-fuzzy pairing.
  function textSim(t1, t2) {
    if (!t1.length || !t2.length) return 0;
    let total = 0;
    for (const a of t1) {
      let best = 0;
      for (const b of t2) {
        const s = a === b ? 1 : wordSim(a, b) >= 0.72 ? wordSim(a, b) : 0;
        if (s > best) best = s;
      }
      total += best;
    }
    return total / Math.max(t1.length, t2.length);
  }

  function sharedTokens(t1, t2) {
    const set2 = new Set(t2);
    return [...new Set(t1)].filter((t) => set2.has(t));
  }

  function score(lost, found) {
    const reasons = [];
    const sameCategory = lost.category === found.category;
    if (sameCategory) reasons.push("Same category: " + lost.category);

    // Name similarity
    const lostNameT = tokenize(lost.name);
    const foundNameT = tokenize(found.name);
    const nameSim = textSim(lostNameT, foundNameT);
    const nameOverlap = sharedTokens(lostNameT, foundNameT);
    if (nameOverlap.length) reasons.push("Similar name: “" + nameOverlap.join("”, “") + "”");

    // Description similarity
    const descSim = textSim(tokenize(lost.description), tokenize(found.description));
    const descOverlap = sharedTokens(tokenize(lost.description), tokenize(found.description));
    if (descOverlap.length >= 2) {
      const words = descOverlap.slice(0, 4).join(", ");
      reasons.push("Overlapping details (" + words + ")");
    }

    // Location similarity
    const locT1 = tokenize(lost.location);
    const locT2 = tokenize(found.location);
    const locSim = textSim(locT1, locT2);
    const locShared = sharedTokens(locT1, locT2);
    if (locShared.length) reasons.push("Nearby location: " + locShared.join(" / "));

    // Date proximity (items lost/found far apart in time are less likely matches)
    const dayGap = Math.abs(
      (new Date(lost.date) - new Date(found.date)) / (24 * 3600 * 1000)
    );
    const dateFactor = dayGap <= 3 ? 1 : dayGap <= 10 ? 0.6 : 0.3;

    const raw =
      nameSim * 3 +
      (sameCategory ? 2 : 0) +
      descSim * 2 +
      locSim * 2;
    const scoreValue = raw * dateFactor;

    // A pair is only suggested when there is real evidence beyond
    // "same category": a similar name, or matching details/location.
    const qualifies =
      scoreValue >= 2.6 &&
      (nameSim >= 0.2 ||
        (sameCategory && (descSim >= 0.3 || locSim >= 0.3)) ||
        (!sameCategory && (descSim >= 0.4 || locSim >= 0.5) && scoreValue >= 3.2));

    return {
      lost, found, scoreValue, qualifies, reasons, nameSim, sameCategory, dayGap: Math.round(dayGap),
    };
  }

  // Returns possible matches, best first.
  function findMatches(items, { limit = 6 } = {}) {
    const actives = items.filter((i) => i.status === "active");
    const losts = actives.filter((i) => i.type === "lost");
    const founds = actives.filter((i) => i.type === "found");
    const pairs = [];
    for (const lost of losts) {
      for (const found of founds) {
        const m = score(lost, found);
        if (m.qualifies) pairs.push(m);
      }
    }
    pairs.sort((a, b) => b.scoreValue - a.scoreValue);
    // Keep at most one suggestion per lost item, so the list stays varied.
    const seen = new Set();
    const out = [];
    for (const p of pairs) {
      if (seen.has(p.lost.id)) continue;
      seen.add(p.lost.id);
      out.push(p);
      if (out.length >= limit) break;
    }
    return out;
  }

  // Best match for one item against the opposite board (used on the item modal).
  function matchesFor(item, items, limit = 2) {
    const actives = items.filter((i) => i.status === "active" && i.id !== item.id && i.type !== item.type);
    return actives
      .map((other) => (item.type === "lost" ? score(item, other) : score(other, item)))
      .filter((m) => m.qualifies)
      .sort((a, b) => b.scoreValue - a.scoreValue)
      .slice(0, limit);
  }

  return { findMatches, matchesFor };
})();
