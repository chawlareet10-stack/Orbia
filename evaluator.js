/* =========================================================
   Orbia — Creative Association Evaluator & Scoring Engine
   Supports exact matches, aliases, light stems, typo tolerance,
   and creative wildcard bridges.
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  function normalize(raw) {
    return String(raw || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z\s-]/g, "")
      .replace(/\s+/g, " ");
  }

  function simpleStem(word) {
    if (word.length <= 3) return word;
    if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
    if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
    if (word.endsWith("ed") && word.length > 4) return word.slice(0, -2);
    if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
    if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
    return word;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    const matrix = Array.from({ length: b.length + 1 }, () => new Array(a.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= b.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= b.length; j++) {
      for (let i = 1; i <= a.length; i++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + cost
        );
      }
    }
    return matrix[b.length][a.length];
  }

  function rarityToPosition(rarityPct) {
    // Lower rarity % = further right toward "Rare Spark"
    const clamped = Math.max(1, Math.min(70, rarityPct));
    const ratio = (70 - clamped) / 69;
    return Math.round(10 + ratio * 84);
  }

  function computeScore(fit, rarityPct, secondsRemaining, usedNudge) {
    const totalSeconds = window.Orbia.Data.ROUND_SECONDS;
    const fitPoints = Math.round(520 * fit);
    // Rarer answers get larger creative bonuses
    const rarityRatio = Math.max(0, Math.min(1, (55 - rarityPct) / 53));
    const rarityBonus = Math.round(330 * Math.pow(rarityRatio, 0.85));
    const speedRatio = Math.max(0, Math.min(1, secondsRemaining / totalSeconds));
    const speedBonus = Math.round(150 * speedRatio);
    const nudgePenalty = usedNudge ? 80 : 0;

    const rawTotal = fitPoints + rarityBonus + speedBonus - nudgePenalty;
    return {
      score: Math.max(120, Math.min(1000, rawTotal)),
      fitPoints,
      rarityBonus,
      speedBonus: Math.max(0, speedBonus - nudgePenalty)
    };
  }

  function raritySummaryText(rarityPct, status) {
    if (status === "timeout" || status === "skipped") {
      return "Not scored — explore the sample connections below";
    }
    if (status === "unmapped") {
      return "Unmapped in demo dataset";
    }
    if (rarityPct <= 4) {
      return `Only ~${rarityPct}% picked this spark — Singularity find`;
    }
    if (rarityPct <= 9) {
      return `~${rarityPct}% similarity — Rare creative leap`;
    }
    if (rarityPct <= 20) {
      return `~${rarityPct}% similarity — Uncommon connection`;
    }
    return `~${rarityPct}% similarity — Popular anchor word`;
  }

  function validateInput(raw, puzzle) {
    const cleaned = normalize(raw);
    if (!cleaned) {
      return { ok: false, message: "Type a single connecting word before submitting." };
    }
    if (cleaned.length < 2) {
      return { ok: false, message: "Try a full word (at least 2 letters)." };
    }
    const orbitWords = puzzle.words.map((w) => normalize(w));
    const orbitStems = orbitWords.map((w) => simpleStem(w));
    if (orbitWords.includes(cleaned) || orbitStems.includes(simpleStem(cleaned))) {
      return {
        ok: false,
        message: "Pick a new word that connects them — not one already in orbit."
      };
    }
    return { ok: true, cleaned };
  }

  function evaluate(puzzle, rawAnswer, secondsRemaining, usedNudge, reason) {
    const totalSeconds = window.Orbia.Data.ROUND_SECONDS;
    const timeUsed = Math.max(0, Math.min(totalSeconds, Number((totalSeconds - secondsRemaining).toFixed(1))));
    const topCluster = puzzle.clusters[0];
    const otherLinks = puzzle.clusters
      .slice(0, 5)
      .map((c) => ({ word: c.canonical, rarityPct: c.rarityPct }));

    if (reason === "timeout" || reason === "skipped") {
      const isTimeout = reason === "timeout";
      return {
        status: reason,
        playerWord: isTimeout ? "Time expired" : "Revealed",
        matchedWord: null,
        headline: isTimeout ? "Out of orbit" : "Here’s the hidden thread",
        tier: isTimeout ? "Drift" : "Revealed",
        isRare: false,
        isMiss: true,
        score: 0,
        fitPoints: 0,
        rarityBonus: 0,
        speedBonus: 0,
        timeUsed,
        rarityPct: null,
        meterPosition: 0,
        raritySummary: raritySummaryText(null, reason),
        explanation: `A strong anchor word here is “${topCluster.canonical}”. ${topCluster.explanation}`,
        otherLinks
      };
    }

    const cleaned = normalize(rawAnswer);
    const stem = simpleStem(cleaned);
    const tokens = cleaned.split(" ").filter(Boolean);

    // 1. Direct match or alias / stem match across curated clusters
    let bestMatch = null;
    let typoCorrected = null;

    for (const cluster of puzzle.clusters) {
      const candidates = [cluster.canonical, ...(cluster.aliases || [])].map(normalize);
      const exactHit = candidates.some(
        (cand) => cand === cleaned || simpleStem(cand) === stem || tokens.includes(cand)
      );
      if (exactHit) {
        bestMatch = cluster;
        typoCorrected = candMatchesExact(cleaned, cluster.canonical) ? null : cluster.canonical;
        break;
      }
    }

    // 2. Fuzzy typo tolerance (edit distance 1 for short words, 2 for longer words)
    if (!bestMatch && cleaned.length >= 4 && tokens.length === 1) {
      let bestDist = 3;
      for (const cluster of puzzle.clusters) {
        const candidates = [cluster.canonical, ...(cluster.aliases || [])].map(normalize);
        for (const cand of candidates) {
          if (cand.includes(" ")) continue;
          const threshold = cand.length >= 7 ? 2 : 1;
          const dist = levenshtein(cleaned, cand);
          if (dist <= threshold && dist < bestDist) {
            bestDist = dist;
            bestMatch = cluster;
            typoCorrected = cand;
          }
        }
      }
    }

    if (bestMatch) {
      const scoring = computeScore(bestMatch.fit, bestMatch.rarityPct, secondsRemaining, usedNudge);
      const headline =
        bestMatch.rarityPct <= 5
          ? "Extraordinary leap!"
          : bestMatch.rarityPct <= 14
            ? "Sharp creative spark"
            : bestMatch.rarityPct <= 26
              ? "Clean connection"
              : "Locked into orbit";

      return {
        status: "matched",
        playerWord: cleaned,
        matchedWord: typoCorrected && typoCorrected !== cleaned ? typoCorrected : null,
        headline,
        tier: bestMatch.tier,
        isRare: bestMatch.rarityPct <= 9,
        isMiss: false,
        score: scoring.score,
        fitPoints: scoring.fitPoints,
        rarityBonus: scoring.rarityBonus,
        speedBonus: scoring.speedBonus,
        timeUsed,
        rarityPct: bestMatch.rarityPct,
        meterPosition: rarityToPosition(bestMatch.rarityPct),
        raritySummary: raritySummaryText(bestMatch.rarityPct, "matched"),
        explanation: bestMatch.explanation,
        otherLinks: puzzle.clusters
          .filter((c) => c.canonical !== bestMatch.canonical)
          .slice(0, 4)
          .map((c) => ({ word: c.canonical, rarityPct: c.rarityPct }))
      };
    }

    // 3. Creative Wildcard semantic pool
    const wildcardList = (puzzle.wildcards || []).map(normalize);
    const wildcardHit = wildcardList.some(
      (wc) => wc === cleaned || simpleStem(wc) === stem || tokens.includes(wc)
    );

    if (wildcardHit) {
      const simRarity = 9;
      const scoring = computeScore(0.76, simRarity, secondsRemaining, usedNudge);
      return {
        status: "wildcard",
        playerWord: cleaned,
        matchedWord: null,
        headline: "Wildcard connection!",
        tier: "Wildcard Orbit",
        isRare: true,
        isMiss: false,
        score: scoring.score,
        fitPoints: scoring.fitPoints,
        rarityBonus: scoring.rarityBonus,
        speedBonus: scoring.speedBonus,
        timeUsed,
        rarityPct: simRarity,
        meterPosition: rarityToPosition(simRarity),
        raritySummary: `~${simRarity}% similarity — Creative wildcard`,
        explanation: `Nice lateral thinking with “${cleaned}”! It taps into the right atmosphere around ${puzzle.words.join(", ")}. One of the tightest classic anchors is “${topCluster.canonical}”: ${topCluster.explanation}`,
        otherLinks
      };
    }

    // 4. Honest unmapped demo-dictionary response
    return {
      status: "unmapped",
      playerWord: cleaned,
      matchedWord: null,
      headline: "Off-orbit in demo dataset",
      tier: "Uncharted",
      isRare: false,
      isMiss: true,
      score: 180,
      fitPoints: 180,
      rarityBonus: 0,
      speedBonus: 0,
      timeUsed,
      rarityPct: null,
      meterPosition: 0,
      raritySummary: raritySummaryText(null, "unmapped"),
      explanation: `This offline prototype uses a small curated dataset, so it couldn’t verify “${cleaned}” — even if you invented a clever link! A core anchor for ${puzzle.words.join(", ")} is “${topCluster.canonical}”: ${topCluster.explanation}`,
      otherLinks
    };
  }

  function candMatchesExact(cleaned, canonical) {
    return normalize(cleaned) === normalize(canonical);
  }

  window.Orbia.Evaluator = {
    normalize,
    validateInput,
    evaluate
  };
})();
