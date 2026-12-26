/* =========================================================
   Orbia — Authentication Adapter (Supabase Auth + Local Fallback)
   Uses real Supabase Auth when js/supabase-client.js has your
   publishable key; falls back to local demo accounts otherwise.
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const SESSION_KEY = "orbia_session_v1";
  const ACCOUNTS_KEY = "orbia_demo_accounts_v1";

  let cachedSession = null;

  function delay(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function loadAccounts() {
    try {
      const raw = window.localStorage.getItem(ACCOUNTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveAccounts(accounts) {
    try {
      window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore storage restrictions
    }
  }

  function persistSession(session, remember) {
    cachedSession = session;
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
      if (session) {
        const target = remember ? window.localStorage : window.sessionStorage;
        target.setItem(SESSION_KEY, JSON.stringify(session));
      }
    } catch {
      // Ignore storage restrictions
    }
    return session;
  }

  function getInitials(name) {
    const cleaned = String(name || "").trim();
    if (!cleaned) return "G";
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function deriveNameFromEmail(email) {
    const local = String(email || "").split("@")[0] || "Explorer";
    return (
      local
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim() || "Explorer"
    );
  }

  function mapSupabaseUser(user) {
    if (!user) return null;
    const rawMetaName =
      user.user_metadata && typeof user.user_metadata.display_name === "string"
        ? user.user_metadata.display_name.trim()
        : "";
    const name = rawMetaName || deriveNameFromEmail(user.email);
    return {
      id: user.id,
      name,
      email: user.email || null,
      initials: getInitials(name),
      mode: "account",
      provider: "supabase",
      signedInAt: user.last_sign_in_at || new Date().toISOString()
    };
  }

  function getSupabase() {
    return window.Orbia.Supabase ? window.Orbia.Supabase.getClient() : null;
  }

  function getSession() {
    if (cachedSession) return cachedSession;
    try {
      const rawLocal = window.localStorage.getItem(SESSION_KEY);
      if (rawLocal) {
        cachedSession = JSON.parse(rawLocal);
        return cachedSession;
      }
      const rawSession = window.sessionStorage.getItem(SESSION_KEY);
      if (rawSession) {
        cachedSession = JSON.parse(rawSession);
        return cachedSession;
      }
    } catch {
      return null;
    }
    return null;
  }

  async function initSession() {
    const sb = getSupabase();
    if (!sb) return getSession();

    try {
      const { data, error } = await sb.auth.getUser();
      if (!error && data && data.user) {
        const session = mapSupabaseUser(data.user);
        persistSession(session, true);
        return session;
      }
      // If a real Supabase session is absent, keep guest mode if user chose it
      const existing = getSession();
      if (existing && existing.mode === "guest") return existing;
      if (existing && existing.provider === "supabase") {
        persistSession(null, true);
        return null;
      }
      return existing;
    } catch {
      return getSession();
    }
  }

  function onAuthChange(callback) {
    const sb = getSupabase();
    if (!sb) return null;
    const { data } = sb.auth.onAuthStateChange((_event, sbSession) => {
      if (sbSession && sbSession.user) {
        const mapped = mapSupabaseUser(sbSession.user);
        persistSession(mapped, true);
        callback(mapped);
      } else {
        const existing = getSession();
        if (!existing || existing.provider === "supabase") {
          persistSession(null, true);
          callback(null);
        }
      }
    });
    return data && data.subscription ? data.subscription : null;
  }

  // Lightweight non-cryptographic hash solely for offline demo accounts.
  function demoFingerprint(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 33) ^ str.charCodeAt(i);
    }
    return (hash >>> 0).toString(36);
  }

  async function signUp({ name, email, password }) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const displayName = String(name || "").trim() || deriveNameFromEmail(normalizedEmail);
    const sb = getSupabase();

    if (sb) {
      try {
        const { data, error } = await sb.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { display_name: displayName }
          }
        });

        if (error) {
          const msg = error.message || "Could not create account.";
          const isEmailErr = /email|already|registered/i.test(msg);
          return {
            ok: false,
            field: isEmailErr ? "email" : "password",
            error: msg
          };
        }

        // Email confirmation may be required before a live session is issued
        if (data && data.user && !data.session) {
          return {
            ok: false,
            needsConfirmation: true,
            error:
              "Account created! Check your email inbox to verify your address, then sign in."
          };
        }

        const session = persistSession(mapSupabaseUser(data.user), true);
        return { ok: true, session };
      } catch (err) {
        return { ok: false, error: err.message || "Network error during sign up." };
      }
    }

    // Local demo fallback
    await delay(420);
    const accounts = loadAccounts();
    if (accounts.some((acc) => acc.email === normalizedEmail)) {
      return {
        ok: false,
        field: "email",
        error: "An account with this email already exists. Try signing in instead."
      };
    }

    const account = {
      id: `demo_${Date.now().toString(36)}`,
      name: displayName,
      email: normalizedEmail,
      fingerprint: demoFingerprint(`${normalizedEmail}:${password}`),
      createdAt: new Date().toISOString()
    };
    accounts.push(account);
    saveAccounts(accounts);

    const session = persistSession(
      {
        id: account.id,
        name: account.name,
        email: account.email,
        initials: getInitials(account.name),
        mode: "account",
        provider: "demo",
        signedInAt: new Date().toISOString()
      },
      true
    );
    return { ok: true, session };
  }

  async function signIn({ email, password, remember }) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const sb = getSupabase();

    if (sb) {
      try {
        const { data, error } = await sb.auth.signInWithPassword({
          email: normalizedEmail,
          password
        });

        if (error) {
          const msg = error.message || "Invalid email or password.";
          const isEmailErr = /email|confirm/i.test(msg);
          return {
            ok: false,
            field: isEmailErr ? "email" : "password",
            error: msg
          };
        }

        const session = persistSession(mapSupabaseUser(data.user), Boolean(remember));
        return { ok: true, session };
      } catch (err) {
        return { ok: false, error: err.message || "Network error during sign in." };
      }
    }

    // Local demo fallback
    await delay(420);
    const accounts = loadAccounts();
    const match = accounts.find((acc) => acc.email === normalizedEmail);

    if (!match) {
      return {
        ok: false,
        field: "email",
        error: "No demo account found for that email. Switch to Sign Up or continue as guest."
      };
    }

    if (match.fingerprint !== demoFingerprint(`${normalizedEmail}:${password}`)) {
      return {
        ok: false,
        field: "password",
        error: "Incorrect password. Double-check and try again."
      };
    }

    const session = persistSession(
      {
        id: match.id,
        name: match.name,
        email: match.email,
        initials: getInitials(match.name),
        mode: "account",
        provider: "demo",
        signedInAt: new Date().toISOString()
      },
      Boolean(remember)
    );
    return { ok: true, session };
  }

  async function continueAsGuest() {
    await delay(200);
    const session = persistSession(
      {
        id: "guest",
        name: "Guest",
        email: null,
        initials: "G",
        mode: "guest",
        provider: "guest",
        signedInAt: new Date().toISOString()
      },
      true
    );
    return { ok: true, session };
  }

  async function requestPasswordReset(email) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return { ok: false, error: "Enter your email address first." };
    }

    const sb = getSupabase();
    if (sb) {
      try {
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo
        });
        if (error) return { ok: false, error: error.message };
        return {
          ok: true,
          message: `Password reset link sent to ${normalizedEmail}. Check your inbox.`
        };
      } catch (err) {
        return { ok: false, error: err.message || "Could not send reset email." };
      }
    }

    await delay(360);
    return {
      ok: true,
      message: `Demo mode: if an account exists for ${normalizedEmail}, a reset link will be sent once your Supabase publishable key is added.`
    };
  }

  async function signOut() {
    const sb = getSupabase();
    if (sb) {
      try {
        await sb.auth.signOut();
      } catch {
        // Ignore network errors while clearing local state
      }
    }
    persistSession(null, true);
  }

  window.Orbia.Auth = {
    getSession,
    initSession,
    onAuthChange,
    signIn,
    signUp,
    continueAsGuest,
    requestPasswordReset,
    signOut,
    getInitials
  };
})();
