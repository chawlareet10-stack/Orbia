/* =========================================================
   Orbia — Supabase Client Configuration & Safe Bootstrap
   Paste your project's PUBLISHABLE key (sb_publishable_... or
   legacy anon key) below. NEVER put a service_role / secret
   key or database password in frontend code.
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const CONFIG = {
    url: "https://fdfgudyzbyteqkslpaaj.supabase.co",
    publishableKey: "sb_publishable_V7SFn1V9OuKiyiMcqFz1aQ_uv9iBc54"
  };

  let clientInstance = null;
  let lastError = null;

  function isSecretLikeKey(key) {
    if (!key) return false;
    return (
      key.startsWith("sb_secret_") ||
      key.toLowerCase().includes("service_role")
    );
  }

  function hasValidConfig() {
    const url = String(CONFIG.url || "").trim();
    const key = String(CONFIG.publishableKey || "").trim();
    if (!url || !key) return false;
    if (key.includes("YOUR_") || key.includes("REPLACE_")) return false;
    if (isSecretLikeKey(key)) {
      lastError =
        "Refused to initialize Supabase with a secret/service_role key. Use your publishable key instead.";
      console.error("[Orbia Supabase]", lastError);
      return false;
    }
    return true;
  }

  function getClient() {
    if (clientInstance) return clientInstance;
    if (!hasValidConfig()) return null;

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      lastError = "Supabase JS SDK did not load. Running in local demo mode.";
      console.warn("[Orbia Supabase]", lastError);
      return null;
    }

    try {
      clientInstance = window.supabase.createClient(
        CONFIG.url.trim(),
        CONFIG.publishableKey.trim(),
        {
          auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
          }
        }
      );
      lastError = null;
      return clientInstance;
    } catch (err) {
      lastError = err && err.message ? err.message : "Unable to initialize Supabase client.";
      console.error("[Orbia Supabase]", err);
      return null;
    }
  }

  function isConfigured() {
    return Boolean(getClient());
  }

  function getStatus() {
    if (isConfigured()) {
      return {
        mode: "live",
        label: "Live · Supabase",
        url: CONFIG.url,
        error: null
      };
    }
    return {
      mode: "demo",
      label: "Local Demo Preview",
      url: CONFIG.url,
      error:
        lastError ||
        "Add your Supabase publishable key in js/supabase-client.js to turn on live auth, leaderboard, and lobbies."
    };
  }

  window.Orbia.Supabase = {
    CONFIG,
    getClient,
    isConfigured,
    getStatus
  };
})();
