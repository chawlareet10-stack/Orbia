/* =========================================================
   Orbia — Live Leaderboard & Public Lobbies Adapter
   Uses Supabase Postgres + Realtime when configured; cleanly
   falls back to clearly-labeled local preview data otherwise.
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const DEMO_LOBBIES_KEY = "orbia_demo_lobbies_v1";
  const DEMO_SCORES_KEY = "orbia_demo_leaderboard_v1";
  const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let activeChannels = [];
  let activeLobbyId = null;

  function generateRoomCode(len = 6) {
    let out = "";
    const bytes = new Uint8Array(len);
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      window.crypto.getRandomValues(bytes);
      for (let i = 0; i < len; i++) {
        out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
      }
    } else {
      for (let i = 0; i < len; i++) {
        out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
    }
    return out;
  }

  function safeInitials(name) {
    return window.Orbia.Auth && typeof window.Orbia.Auth.getInitials === "function"
      ? window.Orbia.Auth.getInitials(name)
      : "EX";
  }

  /* ---------- Local Demo Fallback Data ---------- */

  function seedDemoLeaderboard() {
    const today = window.Orbia.Data.getTodayKey();
    return [
      {
        id: "demo-1",
        user_id: "demo-nova",
        display_name: "Maya Lin",
        initials: "ML",
        current_streak: 14,
        puzzle_id: window.Orbia.Data.getDailyPuzzle().id,
        mode: "daily",
        score: 948,
        total_score: 6420,
        total_completed: 28,
        time_used: 5.4,
        tier: "Singularity",
        played_date: today,
        created_at: new Date().toISOString(),
        isDemo: true
      },
      {
        id: "demo-2",
        user_id: "demo-orion",
        display_name: "Dev Sharma",
        initials: "DS",
        current_streak: 9,
        puzzle_id: window.Orbia.Data.getDailyPuzzle().id,
        mode: "daily",
        score: 892,
        total_score: 5110,
        total_completed: 21,
        time_used: 7.2,
        tier: "Nova Leap",
        played_date: today,
        created_at: new Date().toISOString(),
        isDemo: true
      },
      {
        id: "demo-3",
        user_id: "demo-lyra",
        display_name: "Sofia Ortiz",
        initials: "SO",
        current_streak: 7,
        puzzle_id: window.Orbia.Data.getDailyPuzzle().id,
        mode: "lobby",
        score: 846,
        total_score: 4390,
        total_completed: 17,
        time_used: 8.8,
        tier: "Pulsar Spark",
        played_date: today,
        created_at: new Date().toISOString(),
        isDemo: true
      },
      {
        id: "demo-4",
        user_id: "demo-vega",
        display_name: "Liam Chen",
        initials: "LC",
        current_streak: 4,
        puzzle_id: window.Orbia.Data.getDailyPuzzle().id,
        mode: "daily",
        score: 790,
        total_score: 2980,
        total_completed: 12,
        time_used: 11.1,
        tier: "Comet Link",
        played_date: today,
        created_at: new Date().toISOString(),
        isDemo: true
      },
      {
        id: "demo-5",
        user_id: "demo-iris",
        display_name: "Aanya Patel",
        initials: "AP",
        current_streak: 3,
        puzzle_id: window.Orbia.Data.getDailyPuzzle().id,
        mode: "lobby",
        score: 735,
        total_score: 2140,
        total_completed: 9,
        time_used: 12.6,
        tier: "Classic Orbit",
        played_date: today,
        created_at: new Date().toISOString(),
        isDemo: true
      }
    ];
  }

  function loadDemoScores() {
    try {
      const raw = window.localStorage.getItem(DEMO_SCORES_KEY);
      if (!raw) return seedDemoLeaderboard();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : seedDemoLeaderboard();
    } catch {
      return seedDemoLeaderboard();
    }
  }

  function saveDemoScores(rows) {
    try {
      window.localStorage.setItem(DEMO_SCORES_KEY, JSON.stringify(rows));
    } catch {
      // Ignore storage errors
    }
  }

  function seedDemoLobbies() {
    const puzzles = window.Orbia.Data.PUZZLES;
    const p1 = puzzles[0];
    const p2 = puzzles[1] || puzzles[0];
    const p3 = puzzles[2] || puzzles[0];
    return [
      {
        id: "demo-lobby-1",
        code: "NOVA24",
        name: "Evening Word Sprint",
        puzzle_id: p1.id,
        host_id: "demo-nova",
        host_name: "Maya Lin",
        status: "open",
        max_players: 8,
        is_public: true,
        isDemo: true,
        members: [
          { user_id: "demo-nova", display_name: "Maya Lin", initials: "ML", status: "ready", score: null },
          { user_id: "demo-orion", display_name: "Dev Sharma", initials: "DS", status: "ready", score: null },
          { user_id: "demo-lyra", display_name: "Sofia Ortiz", initials: "SO", status: "submitted", score: 846 }
        ]
      },
      {
        id: "demo-lobby-2",
        code: "COSM77",
        name: "Lateral Thinkers Club",
        puzzle_id: p2.id,
        host_id: "demo-orion",
        host_name: "Dev Sharma",
        status: "open",
        max_players: 6,
        is_public: true,
        isDemo: true,
        members: [
          { user_id: "demo-orion", display_name: "Dev Sharma", initials: "DS", status: "ready", score: null },
          { user_id: "demo-vega", display_name: "Liam Chen", initials: "LC", status: "playing", score: null }
        ]
      },
      {
        id: "demo-lobby-3",
        code: "ORBI99",
        name: "Quick 20s Warm-Up",
        puzzle_id: p3.id,
        host_id: "demo-iris",
        host_name: "Aanya Patel",
        status: "in_progress",
        max_players: 10,
        is_public: true,
        isDemo: true,
        members: [
          { user_id: "demo-iris", display_name: "Aanya Patel", initials: "AP", status: "submitted", score: 735 },
          { user_id: "demo-vega", display_name: "Liam Chen", initials: "LC", status: "submitted", score: 790 }
        ]
      }
    ];
  }

  function loadDemoLobbies() {
    try {
      const raw = window.localStorage.getItem(DEMO_LOBBIES_KEY);
      if (!raw) return seedDemoLobbies();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : seedDemoLobbies();
    } catch {
      return seedDemoLobbies();
    }
  }

  function saveDemoLobbies(lobbies) {
    try {
      window.localStorage.setItem(DEMO_LOBBIES_KEY, JSON.stringify(lobbies));
    } catch {
      // Ignore storage errors
    }
  }

  /* ---------- Leaderboard Queries ---------- */

  async function fetchLeaderboard(scope = "daily") {
    const sb = window.Orbia.Supabase.getClient();
    const todayKey = window.Orbia.Data.getTodayKey();

    if (!sb) {
      let rows = loadDemoScores();
      if (scope === "daily") {
        rows = rows
          .filter((r) => r.played_date === todayKey)
          .sort((a, b) => b.score - a.score || a.time_used - b.time_used);
      } else if (scope === "lobby") {
        rows = rows
          .filter((r) => r.mode === "lobby")
          .sort((a, b) => b.score - a.score || a.time_used - b.time_used);
      } else {
        rows = rows.sort((a, b) => (b.total_score || b.score) - (a.total_score || a.score));
      }
      return { ok: true, isLive: false, rows };
    }

    try {
      if (scope === "alltime") {
        const { data, error } = await sb
          .from("profiles")
          .select("id, display_name, initials, total_score, best_score, total_completed, current_streak, longest_streak")
          .order("total_score", { ascending: false })
          .order("best_score", { ascending: false })
          .limit(50);

        if (error) return { ok: false, isLive: true, error: error.message, rows: [] };
        const rows = (data || []).map((p) => ({
          id: p.id,
          user_id: p.id,
          display_name: p.display_name,
          initials: p.initials,
          current_streak: p.current_streak || 0,
          score: p.total_score || 0,
          best_score: p.best_score || 0,
          total_score: p.total_score || 0,
          total_completed: p.total_completed || 0,
          mode: "alltime"
        }));
        return { ok: true, isLive: true, rows };
      }

      let query = sb
        .from("v_leaderboard")
        .select("id, user_id, display_name, initials, current_streak, puzzle_id, mode, score, rarity_pct, time_used, tier, played_date, created_at")
        .order("score", { ascending: false })
        .order("time_used", { ascending: true })
        .limit(50);

      if (scope === "daily") {
        query = query.eq("played_date", todayKey);
      } else if (scope === "lobby") {
        query = query.eq("mode", "lobby");
      }

      const { data, error } = await query;
      if (error) return { ok: false, isLive: true, error: error.message, rows: [] };
      return { ok: true, isLive: true, rows: data || [] };
    } catch (err) {
      return { ok: false, isLive: true, error: err.message || "Could not load leaderboard.", rows: [] };
    }
  }

  /* ---------- Public Lobbies Queries & Actions ---------- */

  async function fetchPublicLobbies() {
    const sb = window.Orbia.Supabase.getClient();
    if (!sb) {
      return { ok: true, isLive: false, lobbies: loadDemoLobbies() };
    }

    try {
      const { data: lobbies, error } = await sb
        .from("lobbies")
        .select(`
          id, code, name, puzzle_id, host_id, status, max_players, is_public, created_at, updated_at,
          host:profiles!lobbies_host_id_fkey ( display_name ),
          members:lobby_members ( user_id, display_name, initials, score, time_used, status, joined_at )
        `)
        .eq("is_public", true)
        .in("status", ["open", "in_progress"])
        .order("updated_at", { ascending: false })
        .limit(30);

      if (error) return { ok: false, isLive: true, error: error.message, lobbies: [] };

      const normalized = (lobbies || []).map((row) => ({
        ...row,
        host_name: row.host && row.host.display_name ? row.host.display_name : "Host",
        members: Array.isArray(row.members) ? row.members : []
      }));

      return { ok: true, isLive: true, lobbies: normalized };
    } catch (err) {
      return { ok: false, isLive: true, error: err.message || "Could not load public lobbies.", lobbies: [] };
    }
  }

  async function createLobby({ name, puzzleId, maxPlayers, session }) {
    const cleanedName = String(name || "").trim();
    if (cleanedName.length < 3) {
      return { ok: false, error: "Lobby name must be at least 3 characters." };
    }
    if (!session || session.mode === "guest") {
      return { ok: false, error: "Sign in to create a public lobby." };
    }

    const code = generateRoomCode(6);
    const maxP = Math.max(2, Math.min(24, Number(maxPlayers) || 8));
    const sb = window.Orbia.Supabase.getClient();

    if (!sb) {
      const lobbies = loadDemoLobbies();
      const created = {
        id: `demo-lobby-${Date.now().toString(36)}`,
        code,
        name: cleanedName,
        puzzle_id: puzzleId,
        host_id: session.id,
        host_name: session.name,
        status: "open",
        max_players: maxP,
        is_public: true,
        isDemo: true,
        members: [
          {
            user_id: session.id,
            display_name: session.name,
            initials: session.initials || safeInitials(session.name),
            status: "ready",
            score: null
          }
        ]
      };
      lobbies.unshift(created);
      saveDemoLobbies(lobbies);
      activeLobbyId = created.id;
      return { ok: true, isLive: false, lobby: created };
    }

    try {
      const { data: lobby, error } = await sb
        .from("lobbies")
        .insert({
          code,
          name: cleanedName,
          puzzle_id: puzzleId,
          host_id: session.id,
          max_players: maxP,
          is_public: true,
          status: "open"
        })
        .select()
        .single();

      if (error) return { ok: false, error: error.message };

      const { error: memberErr } = await sb.from("lobby_members").insert({
        lobby_id: lobby.id,
        user_id: session.id,
        display_name: session.name,
        initials: session.initials || safeInitials(session.name),
        status: "ready"
      });

      if (memberErr) {
        console.warn("[Orbia Arena] Host membership insert warning:", memberErr.message);
      }

      activeLobbyId = lobby.id;
      return {
        ok: true,
        isLive: true,
        lobby: {
          ...lobby,
          host_name: session.name,
          members: [
            {
              user_id: session.id,
              display_name: session.name,
              initials: session.initials || safeInitials(session.name),
              status: "ready",
              score: null
            }
          ]
        }
      };
    } catch (err) {
      return { ok: false, error: err.message || "Unable to create lobby." };
    }
  }

  async function joinLobby({ lobbyId, code, session }) {
    if (!session || session.mode === "guest") {
      return { ok: false, error: "Sign in to join a public lobby." };
    }

    const sb = window.Orbia.Supabase.getClient();
    if (!sb) {
      const lobbies = loadDemoLobbies();
      const target = lobbies.find((l) =>
        lobbyId ? l.id === lobbyId : l.code.toUpperCase() === String(code || "").trim().toUpperCase()
      );
      if (!target) return { ok: false, error: "Lobby not found. Double-check the room code." };
      const existing = target.members.find((m) => m.user_id === session.id);
      if (!existing && target.members.length >= target.max_players) {
        return { ok: false, error: "This lobby is full." };
      }
      if (!existing) {
        target.members.push({
          user_id: session.id,
          display_name: session.name,
          initials: session.initials || safeInitials(session.name),
          status: "ready",
          score: null
        });
        saveDemoLobbies(lobbies);
      }
      activeLobbyId = target.id;
      return { ok: true, isLive: false, lobby: target };
    }

    try {
      let query = sb
        .from("lobbies")
        .select(`
          id, code, name, puzzle_id, host_id, status, max_players, is_public,
          host:profiles!lobbies_host_id_fkey ( display_name ),
          members:lobby_members ( user_id, display_name, initials, score, time_used, status, joined_at )
        `)
        .eq("is_public", true)
        .in("status", ["open", "in_progress"]);

      if (lobbyId) {
        query = query.eq("id", lobbyId);
      } else {
        query = query.eq("code", String(code || "").trim().toUpperCase());
      }

      const { data: lobby, error } = await query.maybeSingle();
      if (error) return { ok: false, error: error.message };
      if (!lobby) return { ok: false, error: "Lobby not found or already closed." };

      const members = Array.isArray(lobby.members) ? lobby.members : [];
      const alreadyIn = members.some((m) => m.user_id === session.id);
      if (!alreadyIn && members.length >= lobby.max_players) {
        return { ok: false, error: "This lobby is currently full." };
      }

      if (!alreadyIn) {
        const { error: joinErr } = await sb.from("lobby_members").insert({
          lobby_id: lobby.id,
          user_id: session.id,
          display_name: session.name,
          initials: session.initials || safeInitials(session.name),
          status: "ready"
        });
        if (joinErr) return { ok: false, error: joinErr.message };
      }

      activeLobbyId = lobby.id;
      const refreshed = await fetchLobbyById(lobby.id);
      return refreshed.ok
        ? { ok: true, isLive: true, lobby: refreshed.lobby }
        : { ok: true, isLive: true, lobby: { ...lobby, host_name: lobby.host?.display_name || "Host", members } };
    } catch (err) {
      return { ok: false, error: err.message || "Could not join lobby." };
    }
  }

  async function fetchLobbyById(lobbyId) {
    const sb = window.Orbia.Supabase.getClient();
    if (!sb) {
      const lobby = loadDemoLobbies().find((l) => l.id === lobbyId) || null;
      return lobby ? { ok: true, isLive: false, lobby } : { ok: false, error: "Lobby not found." };
    }
    try {
      const { data, error } = await sb
        .from("lobbies")
        .select(`
          id, code, name, puzzle_id, host_id, status, max_players, is_public, created_at, updated_at,
          host:profiles!lobbies_host_id_fkey ( display_name ),
          members:lobby_members ( user_id, display_name, initials, score, time_used, status, joined_at )
        `)
        .eq("id", lobbyId)
        .maybeSingle();
      if (error || !data) return { ok: false, error: error ? error.message : "Lobby closed." };
      return {
        ok: true,
        isLive: true,
        lobby: {
          ...data,
          host_name: data.host && data.host.display_name ? data.host.display_name : "Host",
          members: Array.isArray(data.members) ? data.members : []
        }
      };
    } catch (err) {
      return { ok: false, error: err.message || "Could not load lobby." };
    }
  }

  async function leaveLobby(lobbyId, session) {
    if (activeLobbyId === lobbyId) activeLobbyId = null;
    if (!session || session.mode === "guest") return { ok: true };

    const sb = window.Orbia.Supabase.getClient();
    if (!sb) {
      const lobbies = loadDemoLobbies();
      const idx = lobbies.findIndex((l) => l.id === lobbyId);
      if (idx !== -1) {
        lobbies[idx].members = lobbies[idx].members.filter((m) => m.user_id !== session.id);
        saveDemoLobbies(lobbies);
      }
      return { ok: true };
    }

    try {
      await sb
        .from("lobby_members")
        .delete()
        .eq("lobby_id", lobbyId)
        .eq("user_id", session.id);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function updateLobbyMemberStatus(lobbyId, session, updates) {
    if (!lobbyId || !session || session.mode === "guest") return { ok: false };
    const sb = window.Orbia.Supabase.getClient();

    if (!sb) {
      const lobbies = loadDemoLobbies();
      const lobby = lobbies.find((l) => l.id === lobbyId);
      if (!lobby) return { ok: false };
      const member = lobby.members.find((m) => m.user_id === session.id);
      if (member) {
        Object.assign(member, updates);
        saveDemoLobbies(lobbies);
      }
      return { ok: true, isLive: false };
    }

    try {
      const { error } = await sb
        .from("lobby_members")
        .update(updates)
        .eq("lobby_id", lobbyId)
        .eq("user_id", session.id);
      return { ok: !error, isLive: true, error: error ? error.message : null };
    } catch (err) {
      return { ok: false, isLive: true, error: err.message };
    }
  }

  async function submitScore({ puzzle, result, mode, session, lobbyId }) {
    if (!session || session.mode === "guest") return { ok: false, skipped: true };

    const sb = window.Orbia.Supabase.getClient();
    const todayKey = window.Orbia.Data.getTodayKey();
    const finalMode = lobbyId ? "lobby" : mode === "daily" ? "daily" : "practice";

    if (!sb) {
      const scores = loadDemoScores();
      scores.push({
        id: `demo-score-${Date.now().toString(36)}`,
        user_id: session.id,
        display_name: session.name,
        initials: session.initials || safeInitials(session.name),
        current_streak: window.Orbia.Storage.load().streak || 0,
        puzzle_id: puzzle.id,
        mode: finalMode,
        score: result.score,
        total_score: result.score,
        time_used: Number(result.timeUsed.toFixed(1)),
        tier: result.tier,
        played_date: todayKey,
        created_at: new Date().toISOString(),
        isDemo: true
      });
      saveDemoScores(scores);
      if (lobbyId) {
        await updateLobbyMemberStatus(lobbyId, session, {
          status: "submitted",
          score: result.score,
          time_used: Number(result.timeUsed.toFixed(1))
        });
      }
      return { ok: true, isLive: false };
    }

    try {
      const { error } = await sb.from("leaderboard_entries").insert({
        user_id: session.id,
        puzzle_id: puzzle.id,
        mode: finalMode,
        score: result.score,
        rarity_pct: result.rarityPct !== null ? Number(result.rarityPct) : null,
        time_used: Number(Math.max(0, result.timeUsed).toFixed(2)),
        tier: result.tier,
        played_date: todayKey
      });

      if (lobbyId) {
        await updateLobbyMemberStatus(lobbyId, session, {
          status: "submitted",
          score: result.score,
          time_used: Number(Math.max(0, result.timeUsed).toFixed(2))
        });
      }

      return { ok: !error, isLive: true, error: error ? error.message : null };
    } catch (err) {
      return { ok: false, isLive: true, error: err.message };
    }
  }

  /* ---------- Realtime Subscriptions ---------- */

  function unsubscribeAll() {
    const sb = window.Orbia.Supabase.getClient();
    if (!sb) {
      activeChannels = [];
      return;
    }
    activeChannels.forEach((ch) => {
      try {
        sb.removeChannel(ch);
      } catch {
        // Ignore cleanup errors
      }
    });
    activeChannels = [];
  }

  function subscribeArena({ onLeaderboardChange, onLobbiesChange }) {
    unsubscribeAll();
    const sb = window.Orbia.Supabase.getClient();
    if (!sb) return false;

    const lbChannel = sb
      .channel("orbia-arena-leaderboard")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "leaderboard_entries" },
        () => {
          if (typeof onLeaderboardChange === "function") onLeaderboardChange();
        }
      )
      .subscribe();

    const lobbiesChannel = sb
      .channel("orbia-arena-lobbies")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobbies" },
        () => {
          if (typeof onLobbiesChange === "function") onLobbiesChange();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobby_members" },
        () => {
          if (typeof onLobbiesChange === "function") onLobbiesChange();
        }
      )
      .subscribe();

    activeChannels = [lbChannel, lobbiesChannel];
    return true;
  }

  window.Orbia.Arena = {
    fetchLeaderboard,
    fetchPublicLobbies,
    fetchLobbyById,
    createLobby,
    joinLobby,
    leaveLobby,
    updateLobbyMemberStatus,
    submitScore,
    subscribeArena,
    unsubscribeAll,
    getActiveLobbyId: () => activeLobbyId,
    clearActiveLobby: () => {
      activeLobbyId = null;
    }
  };
})();
