/* =========================================================
   Orbia — Persistence (LocalStorage + Optional Supabase Sync)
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
      totalScore: 0,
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

  async function syncProfileToCloud(state, session) {
    const sb = window.Orbia.Supabase ? window.Orbia.Supabase.getClient() : null;
    if (!sb || !session || session.mode === "guest" || session.provider !== "supabase") {
      return { ok: false, skipped: true };
    }
    try {
      const payload = {
        id: session.id,
        display_name: String(session.name || "Explorer").slice(0, 48),
        initials: String(session.initials || "EX").slice(0, 2).toUpperCase(),
        total_score: Math.max(0, Math.round(state.totalScore || 0)),
        best_score: Math.max(0, Math.min(1000, Math.round(state.bestScore || 0))),
        total_completed: Math.max(0, Math.round(state.totalCompleted || 0)),
        current_streak: Math.max(0, Math.round(state.streak || 0)),
        longest_streak: Math.max(0, Math.round(state.longestStreak || 0)),
        last_daily_date: state.lastDailyDate || null,
        unlocked_lexicon: Array.from(new Set(state.unlockedLexicon || ["ephemeral"])),
        saved_lexicon: Array.from(new Set(state.savedLexicon || []))
      };
      const { error } = await sb.from("profiles").upsert(payload, { onConflict: "id" });
      return { ok: !error, error: error ? error.message : null };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function hydrateFromCloud(session) {
    const sb = window.Orbia.Supabase ? window.Orbia.Supabase.getClient() : null;
    if (!sb || !session || session.mode === "guest" || session.provider !== "supabase") {
      return load();
    }
    try {
      const { data, error } = await sb
        .from("profiles")
        .select(
          "total_score, best_score, total_completed, current_streak, longest_streak, last_daily_date, unlocked_lexicon, saved_lexicon"
        )
        .eq("id", session.id)
        .maybeSingle();

      if (error || !data) return load();
      const local = load();
      const merged = {
        ...local,
        totalScore: Math.max(local.totalScore || 0, data.total_score || 0),
        bestScore: Math.max(local.bestScore || 0, data.best_score || 0),
        totalCompleted: Math.max(local.totalCompleted || 0, data.total_completed || 0),
        streak:
          data.last_daily_date && (!local.lastDailyDate || data.last_daily_date >= local.lastDailyDate)
            ? data.current_streak || 0
            : local.streak || 0,
        longestStreak: Math.max(local.longestStreak || 0, data.longest_streak || 0),
        lastDailyDate:
          data.last_daily_date && (!local.lastDailyDate || data.last_daily_date > local.lastDailyDate)
            ? data.last_daily_date
            : local.lastDailyDate,
        unlockedLexicon: Array.from(
          new Set([...(local.unlockedLexicon || ["ephemeral"]), ...(data.unlocked_lexicon || [])])
        ),
        savedLexicon: Array.from(
          new Set([...(local.savedLexicon || []), ...(data.saved_lexicon || [])])
        )
      };
      save(merged);
      return merged;
    } catch {
      return load();
    }
  }

  function recordCompletion(puzzle, result, isDaily) {
    const state = load();
    const todayKey = window.Orbia.Data.getTodayKey();
    const prevBest = state.bestScore || 0;

    state.totalCompleted = (state.totalCompleted || 0) + 1;
    state.totalScore = (state.totalScore || 0) + (result.score || 0);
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
    const session = window.Orbia.Auth ? window.Orbia.Auth.getSession() : null;
    if (session) {
      syncProfileToCloud(state, session);
    }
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
    const session = window.Orbia.Auth ? window.Orbia.Auth.getSession() : null;
    if (session) {
      syncProfileToCloud(state, session);
    }
    return { saved, state };
  }

  function unlockLexicon(lexiconId) {
    const state = load();
    if (!state.unlockedLexicon.includes(lexiconId)) {
      state.unlockedLexicon.push(lexiconId);
      save(state);
      const session = window.Orbia.Auth ? window.Orbia.Auth.getSession() : null;
      if (session) {
        syncProfileToCloud(state, session);
      }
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
    syncProfileToCloud,
    hydrateFromCloud,
    reset
  };
})();
