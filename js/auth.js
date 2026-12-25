/* =========================================================
   Orbia — Authentication Adapter (Local Demo Implementation)
   Designed with a clean async API so Supabase Auth can be
   dropped in later without changing UI code:
     - getSession()
     - signIn({ email, password, remember })
     - signUp({ name, email, password })
     - continueAsGuest()
     - requestPasswordReset(email)
     - signOut()
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const SESSION_KEY = "orbia_session_v1";
  const ACCOUNTS_KEY = "orbia_demo_accounts_v1";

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
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
      const target = remember ? window.localStorage : window.sessionStorage;
      target.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage restrictions
    }
    return session;
  }

  function getSession() {
    try {
      const rawLocal = window.localStorage.getItem(SESSION_KEY);
      if (rawLocal) return JSON.parse(rawLocal);
      const rawSession = window.sessionStorage.getItem(SESSION_KEY);
      if (rawSession) return JSON.parse(rawSession);
    } catch {
      return null;
    }
    return null;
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
    return local
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .trim() || "Explorer";
  }

  // Lightweight non-cryptographic hash solely for local demo account checks.
  // Replace with Supabase Auth (never store raw or client-hashed passwords in production).
  function demoFingerprint(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 33) ^ str.charCodeAt(i);
    }
    return (hash >>> 0).toString(36);
  }

  async function signUp({ name, email, password }) {
    await delay(550);
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const displayName = String(name || "").trim() || deriveNameFromEmail(normalizedEmail);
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
        signedInAt: new Date().toISOString()
      },
      true
    );

    return { ok: true, session };
  }

  async function signIn({ email, password, remember }) {
    await delay(520);
    const normalizedEmail = String(email || "").trim().toLowerCase();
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
        signedInAt: new Date().toISOString()
      },
      Boolean(remember)
    );

    return { ok: true, session };
  }

  async function continueAsGuest() {
    await delay(260);
    const session = persistSession(
      {
        id: "guest",
        name: "Guest",
        email: null,
        initials: "G",
        mode: "guest",
        signedInAt: new Date().toISOString()
      },
      true
    );
    return { ok: true, session };
  }

  async function requestPasswordReset(email) {
    await delay(460);
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return { ok: false, error: "Enter your email address first." };
    }
    // Simulated response — swap with supabase.auth.resetPasswordForEmail(email)
    return {
      ok: true,
      message: `Demo mode: if an account exists for ${normalizedEmail}, a reset link would be sent once Supabase is connected.`
    };
  }

  function signOut() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }

  window.Orbia.Auth = {
    getSession,
    signIn,
    signUp,
    continueAsGuest,
    requestPasswordReset,
    signOut,
    getInitials
  };
})();
