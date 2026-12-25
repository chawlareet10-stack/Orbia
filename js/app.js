/* =========================================================
   Orbia — App Controller, Auth Flows, Countdown & Routing
   ========================================================= */

(function () {
  const { Data, Storage, Auth, Evaluator, UI } = window.Orbia;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const AppState = {
    screen: "auth",
    session: null,
    puzzle: Data.getDailyPuzzle(),
    isDaily: true,
    lastResult: null,
    timerId: null,
    roundEndsAt: 0,
    secondsRemaining: Data.ROUND_SECONDS,
    roundActive: false,
    usedNudge: false,
    announcedThresholds: new Set(),
    lexiconFilter: "all",
    activeLexiconId: Data.getDailyPuzzle().lexiconId,
    filteredLexicon: Data.LEXICON,
    authBusy: false
  };

  function stopTimer() {
    if (AppState.timerId !== null) {
      window.clearInterval(AppState.timerId);
      AppState.timerId = null;
    }
    AppState.roundActive = false;
  }

  function announceTimer(sec) {
    const live = document.getElementById("timer-live");
    if (!live) return;
    if ((sec === 10 || sec === 5) && !AppState.announcedThresholds.has(sec)) {
      AppState.announcedThresholds.add(sec);
      live.textContent = `${sec} seconds remaining`;
    }
  }

  function startTimer() {
    stopTimer();
    AppState.secondsRemaining = Data.ROUND_SECONDS;
    AppState.roundEndsAt = performance.now() + Data.ROUND_SECONDS * 1000;
    AppState.roundActive = true;
    AppState.announcedThresholds.clear();

    UI.updateTimerDisplay(AppState.secondsRemaining, Data.ROUND_SECONDS);

    AppState.timerId = window.setInterval(() => {
      const remaining = Math.max(0, (AppState.roundEndsAt - performance.now()) / 1000);
      AppState.secondsRemaining = remaining;
      UI.updateTimerDisplay(remaining, Data.ROUND_SECONDS);
      announceTimer(Math.ceil(remaining));

      if (remaining <= 0) {
        finishRound("", "timeout");
      }
    }, 80);
  }

  function refreshAllMeta() {
    const state = Storage.load();
    AppState.session = Auth.getSession();
    UI.renderHeaderStats(state, AppState.session);
    return state;
  }

  function navigateTo(screen, options = {}) {
    if (AppState.screen === "game" && screen !== "game") {
      stopTimer();
    }
    AppState.screen = screen;
    const state = refreshAllMeta();

    if (screen === "practice") {
      UI.renderPracticeGrid(Data.PUZZLES, state, (puzzle) => launchPuzzle(puzzle, false));
    }

    if (screen === "lexicon") {
      if (options.lexiconId) AppState.activeLexiconId = options.lexiconId;
      if (options.filter) AppState.lexiconFilter = options.filter;
      const rendered = UI.renderLexicon(
        Data.LEXICON,
        AppState.activeLexiconId,
        state,
        AppState.lexiconFilter
      );
      AppState.filteredLexicon = rendered.filtered;
      if (rendered.activeEntry) AppState.activeLexiconId = rendered.activeEntry.id;
    }

    if (screen === "auth") {
      UI.setAuthMode(options.authMode || "signin");
      clearAllAuthErrors();
    }

    UI.showScreen(
      screen,
      () => {
        if (screen === "game") {
          const input = document.getElementById("answer-input");
          if (input) input.focus({ preventScroll: true });
        }
      },
      { isDaily: AppState.isDaily }
    );
  }

  function launchPuzzle(puzzle, isDaily) {
    AppState.puzzle = puzzle;
    AppState.isDaily = isDaily;
    AppState.usedNudge = false;
    AppState.activeLexiconId = puzzle.lexiconId;

    UI.renderOrbitStage(puzzle, isDaily);
    navigateTo("game");
    startTimer();
  }

  function finishRound(rawAnswer, reason) {
    if (!AppState.roundActive && reason === "submit") return;
    stopTimer();

    const input = document.getElementById("answer-input");
    const submitBtn = document.getElementById("btn-submit-answer");
    input.disabled = true;
    submitBtn.disabled = true;

    const stage = document.getElementById("orbit-stage");
    stage.classList.add("is-converging");

    const result = Evaluator.evaluate(
      AppState.puzzle,
      rawAnswer,
      AppState.secondsRemaining,
      AppState.usedNudge,
      reason
    );
    AppState.lastResult = result;

    const updatedState = Storage.recordCompletion(AppState.puzzle, result, AppState.isDaily);
    UI.renderHeaderStats(updatedState, AppState.session);

    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 40 : 420;
    window.setTimeout(() => {
      UI.renderResults(AppState.puzzle, result, AppState.isDaily);
      navigateTo("results");
    }, delay);
  }

  function handlePlayToday() {
    const state = Storage.load();
    const todayKey = Data.getTodayKey();
    const dailyPuzzle = Data.getDailyPuzzle();
    const existing = state.dailyCompleted[todayKey];

    if (existing && existing.result) {
      AppState.puzzle = dailyPuzzle;
      AppState.isDaily = true;
      AppState.lastResult = existing.result;
      AppState.activeLexiconId = dailyPuzzle.lexiconId;
      UI.renderResults(dailyPuzzle, existing.result, true);
      navigateTo("results");
    } else {
      launchPuzzle(dailyPuzzle, true);
    }
  }

  function handleAnswerSubmit(event) {
    event.preventDefault();
    if (!AppState.roundActive) return;

    const input = document.getElementById("answer-input");
    const bar = document.getElementById("answer-bar");
    const feedback = document.getElementById("answer-feedback");

    const check = Evaluator.validateInput(input.value, AppState.puzzle);
    if (!check.ok) {
      feedback.textContent = check.message;
      feedback.classList.add("is-error");
      bar.classList.remove("is-shake");
      void bar.offsetWidth;
      bar.classList.add("is-shake");
      input.focus();
      return;
    }

    feedback.classList.remove("is-error");
    finishRound(check.cleaned, "submit");
  }

  function handleNudge() {
    if (!AppState.roundActive || AppState.usedNudge) return;
    AppState.usedNudge = true;
    const banner = document.getElementById("nudge-banner");
    const btn = document.getElementById("btn-nudge");
    banner.textContent = `Nudge: ${AppState.puzzle.nudge}`;
    banner.hidden = false;
    btn.disabled = true;
    document.getElementById("answer-input").focus();
  }

  function handleSpeakWord() {
    const entry = Data.getLexiconById(AppState.activeLexiconId);
    if (!entry) return;
    if (!("speechSynthesis" in window)) {
      UI.showToast(`Pronunciation guide: ${entry.phonetic}`);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(entry.word);
      utterance.lang = "en-US";
      utterance.rate = 0.88;
      window.speechSynthesis.speak(utterance);
    } catch {
      UI.showToast(`Pronunciation guide: ${entry.phonetic}`);
    }
  }

  function cycleLexicon(direction) {
    const list = AppState.filteredLexicon;
    if (!list || list.length <= 1) return;
    const idx = list.findIndex((item) => item.id === AppState.activeLexiconId);
    const nextIdx = (idx + direction + list.length) % list.length;
    AppState.activeLexiconId = list[nextIdx].id;
    const rendered = UI.renderLexicon(Data.LEXICON, AppState.activeLexiconId, Storage.load(), AppState.lexiconFilter);
    AppState.filteredLexicon = rendered.filtered;
  }

  /* ---------- Auth Helpers ---------- */

  function clearAllAuthErrors() {
    UI.setFieldError("signin-email", "signin-email-error", "");
    UI.setFieldError("signin-password", "signin-password-error", "");
    UI.setFieldError("signup-name", "signup-name-error", "");
    UI.setFieldError("signup-email", "signup-email-error", "");
    UI.setFieldError("signup-password", "signup-password-error", "");
    UI.setFieldError("signup-confirm", "signup-confirm-error", "");
    UI.setFieldError("reset-email", "reset-email-error", "");
  }

  function togglePasswordVisibility(button) {
    const targetId = button.dataset.togglePassword;
    const input = document.getElementById(targetId);
    if (!input) return;
    const willShow = input.type === "password";
    input.type = willShow ? "text" : "password";
    button.setAttribute("aria-pressed", String(willShow));
    button.setAttribute("aria-label", willShow ? "Hide password" : "Show password");

    const svg = button.querySelector("svg");
    if (svg) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      const ns = "http://www.w3.org/2000/svg";
      const eye = document.createElementNS(ns, "path");
      eye.setAttribute(
        "d",
        "M2.5 10C4.2 6.8 6.9 5 10 5C13.1 5 15.8 6.8 17.5 10C15.8 13.2 13.1 15 10 15C6.9 15 4.2 13.2 2.5 10Z"
      );
      eye.setAttribute("stroke", "currentColor");
      eye.setAttribute("stroke-width", "1.5");
      svg.appendChild(eye);

      const pupil = document.createElementNS(ns, "circle");
      pupil.setAttribute("cx", "10");
      pupil.setAttribute("cy", "10");
      pupil.setAttribute("r", "2.5");
      pupil.setAttribute("stroke", "currentColor");
      pupil.setAttribute("stroke-width", "1.5");
      svg.appendChild(pupil);

      if (willShow) {
        const slash = document.createElementNS(ns, "path");
        slash.setAttribute("d", "M3.5 16.5L16.5 3.5");
        slash.setAttribute("stroke", "currentColor");
        slash.setAttribute("stroke-width", "1.6");
        slash.setAttribute("stroke-linecap", "round");
        svg.appendChild(slash);
      }
    }
  }

  async function handleSignInSubmit(event) {
    event.preventDefault();
    if (AppState.authBusy) return;
    clearAllAuthErrors();

    const email = document.getElementById("signin-email").value.trim();
    const password = document.getElementById("signin-password").value;
    const remember = document.getElementById("signin-remember").checked;
    const btn = document.getElementById("btn-signin-submit");

    let valid = true;
    if (!email || !EMAIL_PATTERN.test(email)) {
      UI.setFieldError("signin-email", "signin-email-error", "Please enter a valid email address.");
      valid = false;
    }
    if (!password) {
      UI.setFieldError("signin-password", "signin-password-error", "Please enter your password.");
      valid = false;
    }
    if (!valid) return;

    AppState.authBusy = true;
    UI.setButtonLoading(btn, true, "Sign In", "Signing in…");

    const res = await Auth.signIn({ email, password, remember });
    AppState.authBusy = false;

    if (!res.ok) {
      UI.setButtonLoading(btn, false, "Sign In", "Signing in…");
      if (res.field === "email") UI.setFieldError("signin-email", "signin-email-error", res.error);
      else if (res.field === "password") UI.setFieldError("signin-password", "signin-password-error", res.error);
      UI.setAuthAlert(res.error, "error");
      return;
    }

    UI.setButtonLoading(btn, false, "Signed in!", "Signing in…");
    UI.setAuthAlert(`Welcome back, ${res.session.name.split(/\s+/)[0]}! Entering your orbit…`, "success");
    AppState.session = res.session;

    window.setTimeout(() => {
      UI.setButtonLoading(btn, false, "Sign In", "Signing in…");
      navigateTo("home");
    }, 480);
  }

  async function handleSignUpSubmit(event) {
    event.preventDefault();
    if (AppState.authBusy) return;
    clearAllAuthErrors();

    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;
    const confirm = document.getElementById("signup-confirm").value;
    const btn = document.getElementById("btn-signup-submit");

    let valid = true;
    if (name.length < 2) {
      UI.setFieldError("signup-name", "signup-name-error", "Please enter your name (at least 2 characters).");
      valid = false;
    }
    if (!email || !EMAIL_PATTERN.test(email)) {
      UI.setFieldError("signup-email", "signup-email-error", "Please enter a valid email address.");
      valid = false;
    }
    if (password.length < 6) {
      UI.setFieldError("signup-password", "signup-password-error", "Password must be at least 6 characters.");
      valid = false;
    }
    if (confirm !== password) {
      UI.setFieldError("signup-confirm", "signup-confirm-error", "Passwords don’t match.");
      valid = false;
    }
    if (!valid) return;

    AppState.authBusy = true;
    UI.setButtonLoading(btn, true, "Create Account", "Creating account…");

    const res = await Auth.signUp({ name, email, password });
    AppState.authBusy = false;

    if (!res.ok) {
      UI.setButtonLoading(btn, false, "Create Account", "Creating account…");
      if (res.field === "email") UI.setFieldError("signup-email", "signup-email-error", res.error);
      UI.setAuthAlert(res.error, "error");
      return;
    }

    UI.setButtonLoading(btn, false, "Account created!", "Creating account…");
    UI.setAuthAlert(`You’re all set, ${res.session.name.split(/\s+/)[0]}! Launching Orbia…`, "success");
    AppState.session = res.session;

    window.setTimeout(() => {
      UI.setButtonLoading(btn, false, "Create Account", "Creating account…");
      navigateTo("home");
    }, 520);
  }

  async function handleResetSubmit(event) {
    event.preventDefault();
    if (AppState.authBusy) return;
    clearAllAuthErrors();

    const email = document.getElementById("reset-email").value.trim();
    const btn = document.getElementById("btn-reset-submit");

    if (!email || !EMAIL_PATTERN.test(email)) {
      UI.setFieldError("reset-email", "reset-email-error", "Please enter a valid email address.");
      return;
    }

    AppState.authBusy = true;
    UI.setButtonLoading(btn, true, "Send Reset Link", "Sending…");
    const res = await Auth.requestPasswordReset(email);
    AppState.authBusy = false;
    UI.setButtonLoading(btn, false, "Send Reset Link", "Sending…");

    if (res.ok) {
      UI.setAuthAlert(res.message, "success");
    } else {
      UI.setAuthAlert(res.error, "error");
    }
  }

  async function handleContinueGuest() {
    if (AppState.authBusy) return;
    AppState.authBusy = true;
    const btn = document.getElementById("btn-continue-guest");
    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = "Opening Orbia…";

    const res = await Auth.continueAsGuest();
    AppState.authBusy = false;
    btn.disabled = false;
    btn.textContent = original;
    AppState.session = res.session;
    navigateTo("home");
  }

  function handleModeCardSelect(action) {
    if (action === "daily") handlePlayToday();
    else if (action === "practice") navigateTo("practice");
    else if (action === "lexicon") navigateTo("lexicon");
  }

  function bindEvents() {
    // Global route buttons
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.nav));
    });

    // Auth segmented switch tabs
    document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        clearAllAuthErrors();
        UI.setAuthMode(tab.dataset.authTab);
      });
    });

    // Auth forms & helpers
    document.getElementById("form-signin").addEventListener("submit", handleSignInSubmit);
    document.getElementById("form-signup").addEventListener("submit", handleSignUpSubmit);
    document.getElementById("form-reset").addEventListener("submit", handleResetSubmit);
    document.getElementById("btn-continue-guest").addEventListener("click", handleContinueGuest);
    document.getElementById("btn-forgot-password").addEventListener("click", () => {
      clearAllAuthErrors();
      UI.setAuthMode("reset");
      const currentEmail = document.getElementById("signin-email").value.trim();
      if (currentEmail) document.getElementById("reset-email").value = currentEmail;
    });
    document.getElementById("btn-back-to-signin").addEventListener("click", () => {
      clearAllAuthErrors();
      UI.setAuthMode("signin");
    });

    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      btn.addEventListener("click", () => togglePasswordVisibility(btn));
    });

    // Clear field errors on typing
    ["signin-email", "signin-password", "signup-name", "signup-email", "signup-password", "signup-confirm", "reset-email"].forEach((id) => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener("input", () => UI.setFieldError(id, `${id}-error`, ""));
      }
    });

    // Home interactive mode cards (entire card clickable + keyboard accessible)
    document.querySelectorAll("[data-mode-action]").forEach((card) => {
      const action = card.dataset.modeAction;
      card.addEventListener("click", () => handleModeCardSelect(action));
      card.addEventListener("keydown", (event) => {
        if ((event.key === "Enter" || event.key === " ") && event.target === card) {
          event.preventDefault();
          handleModeCardSelect(action);
        }
      });
    });

    // Game screen controls
    document.getElementById("answer-form").addEventListener("submit", handleAnswerSubmit);
    document.getElementById("btn-nudge").addEventListener("click", handleNudge);
    document.getElementById("btn-skip-orbit").addEventListener("click", () => {
      if (AppState.roundActive) finishRound("", "skipped");
    });
    document.getElementById("btn-game-back").addEventListener("click", () => {
      navigateTo(AppState.isDaily ? "home" : "practice");
    });

    // Pause orbit drift gently while hovering word chips
    const spinner = document.getElementById("orbit-spinner");
    const stage = document.getElementById("orbit-stage");
    spinner.addEventListener("pointerover", (e) => {
      if (e.target.closest(".orbit-node__chip")) stage.classList.add("is-paused");
    });
    spinner.addEventListener("pointerout", (e) => {
      if (!e.relatedTarget || !e.relatedTarget.closest(".orbit-node__chip")) {
        stage.classList.remove("is-paused");
      }
    });

    // Results screen actions
    document.getElementById("btn-results-continue").addEventListener("click", () => {
      Storage.unlockLexicon(AppState.puzzle.lexiconId);
      navigateTo("lexicon", { lexiconId: AppState.puzzle.lexiconId, filter: "all" });
    });

    document.getElementById("btn-results-retry").addEventListener("click", () => {
      launchPuzzle(AppState.puzzle, AppState.isDaily);
    });

    // Lexicon controls
    document.querySelectorAll("[data-lexicon-filter]").forEach((tab) => {
      tab.addEventListener("click", () => {
        AppState.lexiconFilter = tab.dataset.lexiconFilter;
        const rendered = UI.renderLexicon(
          Data.LEXICON,
          AppState.activeLexiconId,
          Storage.load(),
          AppState.lexiconFilter
        );
        AppState.filteredLexicon = rendered.filtered;
        if (rendered.activeEntry) AppState.activeLexiconId = rendered.activeEntry.id;
      });
    });

    document.getElementById("btn-lex-save").addEventListener("click", () => {
      const { saved, state } = Storage.toggleSavedLexicon(AppState.activeLexiconId);
      UI.showToast(saved ? "Saved to your Orbit Lexicon" : "Removed from saved words");
      const rendered = UI.renderLexicon(
        Data.LEXICON,
        AppState.activeLexiconId,
        state,
        AppState.lexiconFilter
      );
      AppState.filteredLexicon = rendered.filtered;
      if (rendered.activeEntry) AppState.activeLexiconId = rendered.activeEntry.id;
    });

    document.getElementById("btn-lex-speak").addEventListener("click", handleSpeakWord);
    document.getElementById("btn-lex-prev").addEventListener("click", () => cycleLexicon(-1));
    document.getElementById("btn-lex-next").addEventListener("click", () => cycleLexicon(1));

    document.getElementById("btn-lex-practice-linked").addEventListener("click", () => {
      const entry = Data.getLexiconById(AppState.activeLexiconId);
      const linkedPuzzle = Data.getPuzzleById(entry.puzzleId);
      const isDailyMatch = linkedPuzzle.id === Data.getDailyPuzzle().id;
      launchPuzzle(linkedPuzzle, isDailyMatch);
    });

    document.getElementById("lexicon-shelf").addEventListener("click", (event) => {
      const item = event.target.closest("[data-lex-id]");
      if (!item) return;
      AppState.activeLexiconId = item.dataset.lexId;
      const rendered = UI.renderLexicon(
        Data.LEXICON,
        AppState.activeLexiconId,
        Storage.load(),
        AppState.lexiconFilter
      );
      AppState.filteredLexicon = rendered.filtered;
    });

    // Practice random launcher
    document.getElementById("btn-random-practice").addEventListener("click", () => {
      const dailyId = Data.getDailyPuzzle().id;
      const pool = Data.PUZZLES.filter((p) => p.id !== dailyId);
      const pick = pool[Math.floor(Math.random() * pool.length)] || Data.PUZZLES[0];
      launchPuzzle(pick, false);
    });

    // Profile & Stats dialog controls (opened by either streak chip or avatar icon)
    const dialog = document.getElementById("stats-dialog");
    const openStatsDialog = () => {
      refreshAllMeta();
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    };
    document.getElementById("streak-chip").addEventListener("click", openStatsDialog);
    document.getElementById("btn-profile-avatar").addEventListener("click", openStatsDialog);

    const closeStats = () => {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    };
    document.getElementById("btn-close-stats").addEventListener("click", closeStats);
    document.getElementById("btn-done-stats").addEventListener("click", closeStats);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeStats();
    });

    document.getElementById("btn-signout").addEventListener("click", () => {
      Auth.signOut();
      AppState.session = null;
      closeStats();
      UI.showToast("Signed out of local session");
      navigateTo("auth", { authMode: "signin" });
    });

    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      const fresh = Storage.reset();
      UI.renderHeaderStats(fresh, AppState.session);
      if (AppState.screen === "practice") {
        UI.renderPracticeGrid(Data.PUZZLES, fresh, (puzzle) => launchPuzzle(puzzle, false));
      } else if (AppState.screen === "lexicon") {
        UI.renderLexicon(Data.LEXICON, AppState.activeLexiconId, fresh, AppState.lexiconFilter);
      }
      UI.showToast("Local progress cleared");
      closeStats();
    });

    // Escape key closes stats dialog (native) or returns from game
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && AppState.screen === "game" && !dialog.open) {
        navigateTo(AppState.isDaily ? "home" : "practice");
      }
    });
  }

  function init() {
    refreshAllMeta();
    if (!("speechSynthesis" in window)) {
      const speakBtn = document.getElementById("btn-lex-speak");
      if (speakBtn) speakBtn.hidden = true;
    }
    bindEvents();
    UI.updateTimerDisplay(Data.ROUND_SECONDS, Data.ROUND_SECONDS);

    // Show Home directly if returning with an active session, otherwise Auth
    const existingSession = Auth.getSession();
    if (existingSession) {
      AppState.session = existingSession;
      navigateTo("home");
    } else {
      navigateTo("auth", { authMode: "signin" });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
