/* =========================================================
   Orbia — LocalStorage Persistence (Progress, Streaks, Lexicon)
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const STORAGE_KEY = "orbia_state_v1";

  function defaultState() {
    return {
      streak: 0,
      longestStreak: 0,
      lastDailyDate: null,
      dailyCompleted: {}, // { "YYYY-MM-DD": { puzzleId, result } }
      practiceScores: {}, // { puzzleId: bestScore }
      unlockedLexicon: ["ephemeral"],
      savedLexicon: [],
      totalCompleted: 0,
      bestScore: 0
    };
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        dailyCompleted: parsed.dailyCompleted || {},
        practiceScores: parsed.practiceScores || {},
        unlockedLexicon: Array.isArray(parsed.unlockedLexicon) ? parsed.unlockedLexicon : ["ephemeral"],
        savedLexicon: Array.isArray(parsed.savedLexicon) ? parsed.savedLexicon : []
      };
    } catch {
      return defaultState();
    }
  }

  function save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }

  function getYesterdayKey(todayKey) {
    const [y, m, d] = todayKey.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 1);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  }

  function getActiveStreak(state, todayKey) {
    if (!state.lastDailyDate) return 0;
    const yesterdayKey = getYesterdayKey(todayKey);
    if (state.lastDailyDate === todayKey || state.lastDailyDate === yesterdayKey) {
      return state.streak || 0;
    }
    return 0;
  }

  function recordCompletion(puzzle, result, isDaily) {
    const state = load();
    const todayKey = window.Orbia.Data.getTodayKey();
    const prevBest = state.bestScore || 0;

    state.totalCompleted = (state.totalCompleted || 0) + 1;
    state.bestScore = Math.max(prevBest, result.score);

    // Unlock associated lexicon entry
    if (puzzle.lexiconId && !state.unlockedLexicon.includes(puzzle.lexiconId)) {
      state.unlockedLexicon.push(puzzle.lexiconId);
    }

    // Track per-puzzle best
    const currentPuzzleBest = state.practiceScores[puzzle.id] || 0;
    if (result.score > currentPuzzleBest) {
      state.practiceScores[puzzle.id] = result.score;
    }

    // Daily streak progression (only record once per day)
    if (isDaily && !state.dailyCompleted[todayKey]) {
      const yesterdayKey = getYesterdayKey(todayKey);
      if (state.lastDailyDate === yesterdayKey) {
        state.streak = (state.streak || 0) + 1;
      } else {
        state.streak = 1;
      }
      state.longestStreak = Math.max(state.longestStreak || 0, state.streak);
      state.lastDailyDate = todayKey;
      state.dailyCompleted[todayKey] = {
        puzzleId: puzzle.id,
        result
      };
    }

    save(state);
    return state;
  }

  function toggleSavedLexicon(lexiconId) {
    const state = load();
    const idx = state.savedLexicon.indexOf(lexiconId);
    let saved = false;
    if (idx === -1) {
      state.savedLexicon.push(lexiconId);
      saved = true;
    } else {
      state.savedLexicon.splice(idx, 1);
      saved = false;
    }
    save(state);
    return { saved, state };
  }

  function unlockLexicon(lexiconId) {
    const state = load();
    if (!state.unlockedLexicon.includes(lexiconId)) {
      state.unlockedLexicon.push(lexiconId);
      save(state);
    }
    return state;
  }

  function reset() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  window.Orbia.Storage = {
    load,
    save,
    getActiveStreak,
    recordCompletion,
    toggleSavedLexicon,
    unlockLexicon,
    reset
  };
})();
