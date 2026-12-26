/* =========================================================
   Orbia — Safe DOM Rendering Helpers & View Updates
   ========================================================= */

(function () {
  window.Orbia = window.Orbia || {};

  const SVG_NS = "http://www.w3.org/2000/svg";
  const RING_CIRCUMFERENCE = 2 * Math.PI * 60; // matches r="60" in index.html

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function updateNav(activeScreen, isDaily = true, isLobby = false) {
    document.querySelectorAll(".nav-pill").forEach((pill) => {
      const route = pill.dataset.route;
      const inPlay = activeScreen === "game" || activeScreen === "results";
      const isMatch =
        route === activeScreen ||
        (inPlay && isLobby && route === "arena") ||
        (inPlay && !isLobby && isDaily && route === "home") ||
        (inPlay && !isLobby && !isDaily && route === "practice");
      pill.classList.toggle("is-active", isMatch);
      if (isMatch) {
        pill.setAttribute("aria-current", "page");
      } else {
        pill.removeAttribute("aria-current");
      }
    });
  }

  function showScreen(screenId, onAfterSwap, navOptions = {}) {
    const performSwap = () => {
      document.body.classList.toggle("is-auth-view", screenId === "auth");
      document.querySelectorAll(".screen").forEach((sec) => {
        const isTarget = sec.dataset.screen === screenId;
        sec.hidden = !isTarget;
        sec.classList.toggle("is-active", isTarget);
      });
      updateNav(screenId, navOptions.isDaily !== false, Boolean(navOptions.isLobby));
      if (typeof onAfterSwap === "function") onAfterSwap();
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    if (typeof document.startViewTransition === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(performSwap);
    } else {
      performSwap();
    }
  }

  function renderHeaderStats(state, session) {
    const todayKey = window.Orbia.Data.getTodayKey();
    const activeStreak = window.Orbia.Storage.getActiveStreak(state, todayKey);
    const currentSession = session || window.Orbia.Auth.getSession();

    const streakCount = document.getElementById("nav-streak-count");
    const streakChip = document.getElementById("streak-chip");
    if (streakCount) streakCount.textContent = String(activeStreak);
    if (streakChip) streakChip.classList.toggle("has-streak", activeStreak > 0);

    // Avatar & Profile Dialog info
    const initials = currentSession ? currentSession.initials || "G" : "G";
    const profileName = currentSession ? currentSession.name || "Guest" : "Guest";
    const isGuest = !currentSession || currentSession.mode === "guest";
    const profileEmail = isGuest
      ? "Guest session · local progress"
      : currentSession.email || (currentSession.provider === "supabase" ? "Supabase account" : "Demo account");

    const navAvatar = document.getElementById("nav-avatar-initials");
    if (navAvatar) navAvatar.textContent = initials;

    const dialogAvatar = document.getElementById("dialog-avatar");
    const dialogName = document.getElementById("dialog-profile-name");
    const dialogEmail = document.getElementById("dialog-profile-email");
    const signOutBtn = document.getElementById("btn-signout");
    if (dialogAvatar) dialogAvatar.textContent = initials;
    if (dialogName) dialogName.textContent = profileName;
    if (dialogEmail) dialogEmail.textContent = profileEmail;
    if (signOutBtn) signOutBtn.textContent = isGuest ? "Sign In" : "Sign Out";

    // Dialog stats
    document.getElementById("dialog-streak").textContent = String(activeStreak);
    document.getElementById("dialog-longest").textContent = String(state.longestStreak || 0);
    document.getElementById("dialog-total").textContent = String(state.totalCompleted || 0);
    document.getElementById("dialog-best-score").textContent = state.bestScore > 0 ? String(state.bestScore) : "—";

    // Home dashboard content
    renderHomeDashboard(state, currentSession, activeStreak, todayKey);
  }

  function renderHomeDashboard(state, session, activeStreak, todayKey) {
    const dailyPuzzle = window.Orbia.Data.getDailyPuzzle();
    const totalWords = window.Orbia.Data.LEXICON.length;
    const discovered = state.unlockedLexicon.length;
    const pct = Math.max(0, Math.min(100, Math.round((discovered / totalWords) * 100)));
    const doneToday = Boolean(state.dailyCompleted[todayKey]);

    const firstName = session && session.name
      ? session.name.trim().split(/\s+/)[0]
      : "Explorer";

    const greetEl = document.getElementById("home-greeting-line");
    if (greetEl) {
      greetEl.textContent = `Welcome back, ${firstName}.`;
    }

    const dateTag = document.getElementById("home-date-tag");
    if (dateTag) {
      dateTag.textContent = `${window.Orbia.Data.formatDisplayDate()} · ${doneToday ? "Daily Solved" : "Daily Ready"}`;
    }

    const dailyBadge = document.getElementById("home-daily-badge");
    if (dailyBadge) {
      dailyBadge.textContent = doneToday ? "Completed Today" : "Daily Challenge";
      dailyBadge.className = doneToday ? "mode-card__badge mode-card__badge--mint" : "mode-card__badge";
    }

    const dailyNum = document.getElementById("home-daily-num");
    if (dailyNum) dailyNum.textContent = `Orbit #${dailyPuzzle.number}`;

    const dailyBtnLabel = document.getElementById("btn-home-daily-label");
    if (dailyBtnLabel) dailyBtnLabel.textContent = doneToday ? "View Today’s Orbit" : "Play Daily Orbit";

    const practiceCount = document.getElementById("home-practice-count");
    if (practiceCount) practiceCount.textContent = `${window.Orbia.Data.PUZZLES.length} orbits`;

    const vocabCount = document.getElementById("home-vocab-count");
    if (vocabCount) vocabCount.textContent = `${discovered} / ${totalWords}`;

    // Preview mini-orbit words inside Daily Orbit card
    const miniSpinner = document.getElementById("home-daily-orbit-spinner");
    if (miniSpinner) {
      clearEl(miniSpinner);
      const count = dailyPuzzle.words.length;
      const startAngle = count === 3 ? -90 : -45;
      dailyPuzzle.words.forEach((word, index) => {
        const deg = startAngle + (360 / count) * index;
        const node = el("div", "mini-orbit__node");
        node.style.setProperty("--angle", `${deg}deg`);
        node.appendChild(el("span", "mini-orbit__chip", word));
        miniSpinner.appendChild(node);
      });
    }

    // Preview vocab card matched to today's lexicon word
    const previewLex = window.Orbia.Data.getLexiconById(dailyPuzzle.lexiconId);
    if (previewLex) {
      const pPos = document.getElementById("home-vocab-preview-pos");
      const pWord = document.getElementById("home-vocab-preview-word");
      const pIpa = document.getElementById("home-vocab-preview-ipa");
      if (pPos) pPos.textContent = previewLex.partOfSpeech;
      if (pWord) pWord.textContent = previewLex.word;
      if (pIpa) pIpa.textContent = previewLex.ipa;
    }

    // Secondary progress strip
    const statStreak = document.getElementById("home-stat-streak");
    const statPlayed = document.getElementById("home-stat-played");
    const statWords = document.getElementById("home-stat-words");
    const pctEl = document.getElementById("home-progress-pct");
    const fillEl = document.getElementById("home-progress-fill");
    const barEl = document.getElementById("home-progress-bar");

    if (statStreak) statStreak.textContent = String(activeStreak);
    if (statPlayed) statPlayed.textContent = String(state.totalCompleted || 0);
    if (statWords) statWords.textContent = `${discovered} / ${totalWords}`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    if (barEl) barEl.setAttribute("aria-valuenow", String(pct));
  }

  function setAuthMode(mode) {
    const switchEl = document.getElementById("auth-switch");
    const tabSignin = document.getElementById("tab-signin");
    const tabSignup = document.getElementById("tab-signup");
    const formSignin = document.getElementById("form-signin");
    const formSignup = document.getElementById("form-signup");
    const formReset = document.getElementById("form-reset");
    const alert = document.getElementById("auth-alert");

    if (alert) {
      alert.hidden = true;
      alert.textContent = "";
      alert.className = "auth-alert";
    }

    if (switchEl) {
      switchEl.hidden = mode === "reset";
      switchEl.dataset.mode = mode === "signup" ? "signup" : "signin";
    }

    const isSignin = mode === "signin";
    const isSignup = mode === "signup";
    const isReset = mode === "reset";

    if (tabSignin) {
      tabSignin.classList.toggle("is-active", isSignin);
      tabSignin.setAttribute("aria-selected", String(isSignin));
    }
    if (tabSignup) {
      tabSignup.classList.toggle("is-active", isSignup);
      tabSignup.setAttribute("aria-selected", String(isSignup));
    }

    if (formSignin) formSignin.hidden = !isSignin;
    if (formSignup) formSignup.hidden = !isSignup;
    if (formReset) formReset.hidden = !isReset;
  }

  function setAuthAlert(message, type) {
    const alert = document.getElementById("auth-alert");
    if (!alert) return;
    alert.textContent = message;
    alert.className = `auth-alert ${type === "success" ? "auth-alert--success" : "auth-alert--error"}`;
    alert.hidden = false;
  }

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (input) input.classList.toggle("has-error", Boolean(message));
    if (err) {
      err.textContent = message || "";
      err.hidden = !message;
    }
  }

  function setButtonLoading(button, loading, idleLabel, loadingLabel) {
    if (!button) return;
    button.disabled = loading;
    clearEl(button);
    if (loading) {
      const spin = el("span", "btn-spinner");
      spin.setAttribute("aria-hidden", "true");
      button.appendChild(spin);
      button.appendChild(el("span", "btn-label", loadingLabel));
    } else {
      button.appendChild(el("span", "btn-label", idleLabel));
    }
  }

  function renderOrbitStage(puzzle, isDaily) {
    const modeLabel = document.getElementById("game-mode-label");
    const themeLabel = document.getElementById("game-theme-label");
    modeLabel.textContent = isDaily ? `Daily Orbit #${puzzle.number}` : `Practice Orbit #${puzzle.number}`;
    themeLabel.textContent = `${puzzle.title} · ${puzzle.words.length} words`;

    const spinner = document.getElementById("orbit-spinner");
    const connectors = document.getElementById("orbit-connectors");
    clearEl(connectors);

    // Remove previously appended word nodes while keeping the connector SVG
    Array.from(spinner.querySelectorAll(".orbit-node")).forEach((n) => n.remove());

    const count = puzzle.words.length;
    const startAngle = count === 3 ? -90 : -45;
    const radiusSvg = 148;
    const cx = 200;
    const cy = 200;

    // Subtle polygon + radial SVG constellation lines rotating with the words
    const polygonPoints = [];
    puzzle.words.forEach((word, index) => {
      const deg = startAngle + (360 / count) * index;
      const rad = (deg * Math.PI) / 180;
      const px = cx + Math.cos(rad) * radiusSvg;
      const py = cy + Math.sin(rad) * radiusSvg;
      polygonPoints.push(`${px.toFixed(1)},${py.toFixed(1)}`);

      const ray = document.createElementNS(SVG_NS, "line");
      ray.setAttribute("x1", String(cx));
      ray.setAttribute("y1", String(cy));
      ray.setAttribute("x2", px.toFixed(1));
      ray.setAttribute("y2", py.toFixed(1));
      ray.setAttribute("stroke", "rgba(125, 211, 252, 0.25)");
      ray.setAttribute("stroke-width", "1.2");
      ray.setAttribute("stroke-dasharray", "3 5");
      connectors.appendChild(ray);

      const node = el("div", "orbit-node");
      node.style.setProperty("--angle", `${deg}deg`);

      const chip = el("span", `orbit-node__chip orbit-node__chip--p${index % 4}`);
      chip.appendChild(el("span", "orbit-node__label", word));
      node.appendChild(chip);
      spinner.appendChild(node);
    });

    const poly = document.createElementNS(SVG_NS, "polygon");
    poly.setAttribute("points", polygonPoints.join(" "));
    poly.setAttribute("fill", "rgba(99, 102, 241, 0.05)");
    poly.setAttribute("stroke", "rgba(167, 139, 250, 0.3)");
    poly.setAttribute("stroke-width", "1.2");
    connectors.prepend(poly);

    // Reset stage & launch states
    const stage = document.getElementById("orbit-stage");
    stage.classList.remove("is-warning", "is-urgent", "is-converging", "is-paused", "is-launching", "is-launch-miss");
    stage.style.removeProperty("--launch-y");
    stage.style.removeProperty("--launch-color");

    const telemetry = document.getElementById("launch-telemetry");
    if (telemetry) telemetry.hidden = true;

    resetAtmosphereRail();

    const nudgeBanner = document.getElementById("nudge-banner");
    const nudgeBtn = document.getElementById("btn-nudge");
    nudgeBanner.hidden = true;
    nudgeBanner.textContent = "";
    nudgeBtn.disabled = false;

    const feedback = document.getElementById("answer-feedback");
    feedback.textContent = "Creative, lateral answers earn higher rarity bonuses.";
    feedback.classList.remove("is-error");

    const input = document.getElementById("answer-input");
    input.value = "";
    input.disabled = false;
    document.getElementById("btn-submit-answer").disabled = false;
  }

  const ATMOSPHERE_ORDER = [
    "troposphere",
    "stratosphere",
    "mesosphere",
    "thermosphere",
    "exosphere",
    "deepspace"
  ];

  function getAtmosphereInfo(result) {
    if (!result || result.isMiss || result.rarityPct === null) {
      return {
        key: null,
        name: "Launchpad",
        km: 0,
        altLabel: "0 km",
        pct: 0,
        launchY: 8,
        color: "#fb7185",
        isMiss: true
      };
    }

    const r = result.rarityPct;
    if (r <= 2) {
      const km = Math.round(1150 + (2 - Math.max(0.5, r)) * 420);
      return { key: "deepspace", name: "Deep Space", km, altLabel: `${km.toLocaleString()} km`, pct: 98, screenPct: 68, durationMs: 3400, launchY: -268, color: "#f5d0fe", isMiss: false };
    }
    if (r <= 4) {
      const km = Math.round(460 + (4 - r) * 240);
      return { key: "exosphere", name: "Exosphere", km, altLabel: `${km.toLocaleString()} km`, pct: 82, screenPct: 60, durationMs: 2950, launchY: -228, color: "#f0abfc", isMiss: false };
    }
    if (r <= 8) {
      const km = Math.round(110 + (8 - r) * 72);
      return { key: "thermosphere", name: "Thermosphere", km, altLabel: `${km} km`, pct: 64, screenPct: 50, durationMs: 2550, launchY: -188, color: "#e879f9", isMiss: false };
    }
    if (r <= 15) {
      const km = Math.round(52 + (15 - r) * 4.5);
      return { key: "mesosphere", name: "Mesosphere", km, altLabel: `${km} km`, pct: 46, screenPct: 40, durationMs: 2100, launchY: -148, color: "#c084fc", isMiss: false };
    }
    if (r <= 26) {
      const km = Math.round(14 + (26 - r) * 3.1);
      return { key: "stratosphere", name: "Stratosphere", km, altLabel: `${km} km`, pct: 28, screenPct: 30, durationMs: 1700, launchY: -108, color: "#a78bfa", isMiss: false };
    }
    const km = Math.max(3, Math.round(12 - Math.min(9, (r - 26) * 0.32)));
    return { key: "troposphere", name: "Troposphere", km, altLabel: `${km} km`, pct: 12, screenPct: 20, durationMs: 1350, launchY: -72, color: "#818cf8", isMiss: false };
  }

  function layerNameForKm(km) {
    if (km <= 0) return "Launchpad";
    if (km < 12) return "Troposphere";
    if (km < 50) return "Stratosphere";
    if (km < 85) return "Mesosphere";
    if (km < 400) return "Thermosphere";
    if (km < 1000) return "Exosphere";
    return "Deep Space";
  }

  function colorForKm(km) {
    if (km <= 0) return "#fb7185";
    if (km < 12) return "#818cf8";
    if (km < 50) return "#a78bfa";
    if (km < 85) return "#c084fc";
    if (km < 400) return "#e879f9";
    if (km < 1000) return "#f0abfc";
    return "#f5d0fe";
  }

  let launchRafId = 0;

  function stopLaunchFlight() {
    if (launchRafId) {
      cancelAnimationFrame(launchRafId);
      launchRafId = 0;
    }
    const overlay = document.getElementById("launch-overlay");
    if (overlay) {
      overlay.classList.remove("is-visible", "is-flying", "is-miss", "is-apex");
      overlay.hidden = true;
    }
  }

  function playLaunchFlight(result, onComplete) {
    const info = getAtmosphereInfo(result);
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const overlay = document.getElementById("launch-overlay");
    if (!overlay || reduced) {
      if (typeof onComplete === "function") onComplete();
      return info;
    }

    stopLaunchFlight();

    const sky = document.getElementById("launch-sky");
    const rocket = document.getElementById("launch-rocket");
    const trail = document.getElementById("launch-rocket-trail");
    const wordEl = document.getElementById("launch-hud-word");
    const altEl = document.getElementById("launch-hud-alt");
    const layerEl = document.getElementById("launch-hud-layer");
    const gFill = document.getElementById("launch-gauge-fill");
    const gPin = document.getElementById("launch-gauge-pin");
    const skipBtn = document.getElementById("btn-launch-skip");

    let finished = false;
    const openedAt = performance.now();
    const handleKey = (e) => {
      if (e.repeat || performance.now() - openedAt < 220) return;
      if (e.key === "Enter" || e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        finishOnce();
      }
    };
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      document.removeEventListener("keydown", handleKey);
      overlay.classList.remove("is-visible");
      window.setTimeout(() => {
        stopLaunchFlight();
        if (typeof onComplete === "function") onComplete();
      }, 240);
    };

    const handleSkip = () => finishOnce();
    overlay.onclick = handleSkip;
    if (skipBtn) skipBtn.onclick = handleSkip;
    document.addEventListener("keydown", handleKey);

    if (wordEl) {
      wordEl.textContent = info.isMiss
        ? result.playerWord || "No lift"
        : `“${result.playerWord}” · ~${result.rarityPct}% rarity`;
    }
    if (altEl) altEl.textContent = "0 km";
    if (layerEl) layerEl.textContent = info.isMiss ? "Launchpad" : "Igniting…";

    overlay.style.setProperty("--launch-color", info.color);
    overlay.classList.toggle("is-miss", info.isMiss);
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("is-visible"));

    if (info.isMiss) {
      if (sky) sky.style.transform = "translate3d(0, -66.6667%, 0)";
      if (rocket) rocket.style.transform = "translate3d(-50%, 0, 0)";
      if (trail) trail.style.height = "0px";
      if (gFill) gFill.style.height = "0%";
      if (gPin) gPin.style.bottom = "0%";
      window.setTimeout(finishOnce, 1050);
      return info;
    }

    const totalMs = info.durationMs || 1800;
    const flightMs = Math.max(850, totalMs - 480); // hold briefly at apex so user enjoys the altitude!
    const targetPct = info.pct;
    const targetKm = info.km;
    const targetRisePx = Math.round((window.innerHeight * (info.screenPct || 35)) / 100);
    const startSkyPct = -66.6667;
    const endSkyPct = startSkyPct + (targetPct / 100) * 66.6667;

    overlay.classList.add("is-flying");
    const t0 = performance.now();

    function step(now) {
      if (finished) return;
      const elapsed = now - t0;
      const raw = Math.min(1, elapsed / flightMs);
      // Smooth rocket acceleration then gentle zero-G deceleration into apex
      const eased = 1 - Math.pow(1 - raw, 2.7);

      const curKm = Math.round(targetKm * eased);
      const curPct = targetPct * eased;
      const curColor = colorForKm(curKm);
      const curLayer = layerNameForKm(curKm);

      if (sky) {
        sky.style.transform = `translate3d(0, ${(startSkyPct + (endSkyPct - startSkyPct) * eased).toFixed(3)}%, 0)`;
      }
      if (rocket) {
        const y = -Math.round(targetRisePx * eased);
        rocket.style.transform = `translate3d(-50%, ${y}px, 0)`;
      }
      if (trail) {
        const h = Math.round(40 + Math.min(260, targetRisePx * 0.52) * Math.sin(raw * Math.PI * 0.85));
        trail.style.height = `${h}px`;
      }
      if (gFill) gFill.style.height = `${curPct.toFixed(1)}%`;
      if (gPin) gPin.style.bottom = `${curPct.toFixed(1)}%`;
      if (altEl) altEl.textContent = `↑ ${curKm.toLocaleString()} km`;
      if (layerEl) layerEl.textContent = curLayer;
      overlay.style.setProperty("--launch-color", curColor);

      if (raw < 1) {
        launchRafId = requestAnimationFrame(step);
      } else {
        launchRafId = 0;
        overlay.classList.remove("is-flying");
        overlay.classList.add("is-apex");
        if (altEl) altEl.textContent = `↑ ${targetKm.toLocaleString()} km`;
        if (layerEl) layerEl.textContent = info.name;
        if (trail) trail.style.height = "56px";
        window.setTimeout(finishOnce, 480);
      }
    }

    launchRafId = requestAnimationFrame(step);
    return info;
  }

  function resetAtmosphereRail() {
    const fill = document.getElementById("atmo-rail-fill");
    const pin = document.getElementById("atmo-astronaut-pin");
    const readout = document.getElementById("atmo-rail-readout");
    if (fill) fill.style.height = "0%";
    if (pin) {
      pin.style.bottom = "0%";
      pin.style.setProperty("--atmo-pin-pct", "0%");
    }
    if (readout) readout.textContent = "0 km";
    document.querySelectorAll("#atmo-layers .atmo-layer").forEach((item) => {
      item.classList.remove("is-reached", "is-current");
    });
  }

  function triggerAstronautLaunch(result) {
    const info = getAtmosphereInfo(result);
    const stage = document.getElementById("orbit-stage");
    const telemetry = document.getElementById("launch-telemetry");
    const altEl = document.getElementById("launch-telemetry-alt");
    const layerEl = document.getElementById("launch-telemetry-layer");
    const fill = document.getElementById("atmo-rail-fill");
    const pin = document.getElementById("atmo-astronaut-pin");
    const readout = document.getElementById("atmo-rail-readout");

    if (stage) {
      stage.style.setProperty("--launch-y", `${info.launchY}px`);
      stage.style.setProperty("--launch-color", info.color);
      stage.classList.toggle("is-launch-miss", info.isMiss);
      stage.classList.add("is-launching");
    }

    if (telemetry && altEl && layerEl) {
      altEl.textContent = info.isMiss ? "0 km" : `↑ ${info.altLabel}`;
      layerEl.textContent = info.name;
      telemetry.hidden = false;
    }

    if (fill) fill.style.height = `${info.pct}%`;
    if (pin) {
      pin.style.bottom = `${info.pct}%`;
      pin.style.setProperty("--atmo-pin-pct", `${info.pct}%`);
    }
    if (readout) readout.textContent = info.altLabel;

    const targetIdx = info.key ? ATMOSPHERE_ORDER.indexOf(info.key) : -1;
    document.querySelectorAll("#atmo-layers .atmo-layer").forEach((item) => {
      const idx = ATMOSPHERE_ORDER.indexOf(item.dataset.layer);
      item.classList.toggle("is-reached", targetIdx >= 0 && idx <= targetIdx);
      item.classList.toggle("is-current", targetIdx >= 0 && idx === targetIdx);
    });

    return info;
  }

  function updateTimerDisplay(secondsRemaining, totalSeconds) {
    const valueEl = document.getElementById("timer-value");
    const ringEl = document.getElementById("timer-ring-progress");
    const stage = document.getElementById("orbit-stage");

    const displaySec = Math.max(0, Math.ceil(secondsRemaining));
    valueEl.textContent = String(displaySec);

    const progress = Math.max(0, Math.min(1, secondsRemaining / totalSeconds));
    const offset = RING_CIRCUMFERENCE * (1 - progress);
    ringEl.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ringEl.style.strokeDashoffset = offset.toFixed(2);

    stage.classList.toggle("is-warning", secondsRemaining <= 10 && secondsRemaining > 5);
    stage.classList.toggle("is-urgent", secondsRemaining <= 5);
  }

  function renderResults(puzzle, result, isDaily) {
    const tierBadge = document.getElementById("result-tier-badge");
    tierBadge.textContent = result.tier;
    tierBadge.className = "tier-badge";
    if (result.isRare) tierBadge.classList.add("tier-badge--rare");
    if (result.isMiss) tierBadge.classList.add("tier-badge--miss");

    document.getElementById("result-mode-tag").textContent = isDaily
      ? `Daily Orbit #${puzzle.number}`
      : `Practice Orbit #${puzzle.number}`;

    document.getElementById("result-score").textContent = String(result.score);
    document.getElementById("results-title").textContent = result.headline;
    document.getElementById("result-player-word").textContent = result.playerWord;

    const matchedNote = document.getElementById("result-matched-note");
    if (result.matchedWord) {
      matchedNote.hidden = false;
      matchedNote.textContent = `(Matched: ${result.matchedWord})`;
    } else {
      matchedNote.hidden = true;
      matchedNote.textContent = "";
    }

    const recap = document.getElementById("result-orbit-words");
    clearEl(recap);
    puzzle.words.forEach((word) => {
      recap.appendChild(el("span", "orbit-recap__pill", word));
    });

    document.getElementById("result-explanation").textContent = result.explanation;
    document.getElementById("rarity-summary").textContent = result.raritySummary;

    const atmo = getAtmosphereInfo(result);
    const altBanner = document.getElementById("result-altitude-banner");
    const altDot = document.getElementById("result-altitude-dot");
    const altText = document.getElementById("result-altitude-text");
    if (altBanner && altDot && altText) {
      altDot.style.background = atmo.color;
      altDot.style.boxShadow = `0 0 12px ${atmo.color}`;
      altText.textContent = atmo.isMiss
        ? "Altitude reached: Launchpad · 0 km"
        : `Astronaut reached: ${atmo.name} · ↑ ${atmo.altLabel}`;
      altBanner.style.borderColor = `${atmo.color}66`;
      altBanner.hidden = false;
    }

    const fill = document.getElementById("rarity-meter-fill");
    const marker = document.getElementById("rarity-meter-marker");
    fill.style.width = "0%";
    marker.style.left = "0%";
    marker.style.opacity = result.rarityPct === null ? "0.25" : "1";

    // Animate rarity bar on next frame for smooth reveal
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = result.meterPosition || 0;
        fill.style.width = `${target}%`;
        marker.style.left = `${target}%`;
      });
    });

    document.getElementById("breakdown-fit").textContent = `+${result.fitPoints}`;
    document.getElementById("breakdown-rarity").textContent = `+${result.rarityBonus}`;
    document.getElementById("breakdown-speed").textContent = `+${result.speedBonus}`;
    document.getElementById("breakdown-time").textContent = `${result.timeUsed.toFixed(1)}s`;

    const otherContainer = document.getElementById("result-other-links");
    clearEl(otherContainer);
    (result.otherLinks || []).forEach((item) => {
      const chip = el("span", "spark-chip");
      chip.appendChild(document.createTextNode(item.word));
      chip.appendChild(el("span", "spark-chip__rarity", `~${item.rarityPct}%`));
      otherContainer.appendChild(chip);
    });
  }

  function renderLexicon(entries, activeId, state, filter) {
    const filtered = entries.filter((item) => {
      if (filter === "unlocked") return state.unlockedLexicon.includes(item.id);
      if (filter === "saved") return state.savedLexicon.includes(item.id);
      return true;
    });

    document.querySelectorAll(".filter-tab").forEach((tab) => {
      const active = tab.dataset.lexiconFilter === filter;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    const featuredCard = document.getElementById("lexicon-featured-card");
    const shelf = document.getElementById("lexicon-shelf");
    clearEl(shelf);

    if (filtered.length === 0) {
      featuredCard.hidden = true;
      const msg =
        filter === "saved"
          ? "No saved words yet. Tap Save on any Orbit Lexicon card to build your study deck."
          : "Solve a puzzle to unlock its vocabulary card here.";
      shelf.appendChild(el("div", "shelf-empty", msg));
      return { activeEntry: null, filtered };
    }

    featuredCard.hidden = false;
    let index = filtered.findIndex((item) => item.id === activeId);
    if (index === -1) index = 0;
    const entry = filtered[index];

    const isUnlocked = state.unlockedLexicon.includes(entry.id);
    const isSaved = state.savedLexicon.includes(entry.id);

    document.getElementById("lex-pos").textContent = entry.partOfSpeech;
    document.getElementById("lex-status").textContent = isUnlocked ? "Unlocked" : "Preview";
    document.getElementById("lex-word").textContent = entry.word;
    document.getElementById("lex-ipa").textContent = entry.ipa;
    document.getElementById("lex-phonetic").textContent = entry.phonetic;
    document.getElementById("lex-definition").textContent = entry.definition;
    document.getElementById("lex-example").textContent = `“${entry.example}”`;
    document.getElementById("lex-hook").textContent = entry.hook;

    const saveBtn = document.getElementById("btn-lex-save");
    saveBtn.setAttribute("aria-pressed", String(isSaved));
    document.getElementById("lex-save-label").textContent = isSaved ? "Saved" : "Save";

    const relatedWrap = document.getElementById("lex-related");
    const relatedNote = document.getElementById("lex-related-note");
    clearEl(relatedWrap);
    relatedNote.hidden = true;
    relatedNote.textContent = "";

    entry.related.forEach((rel) => {
      const chip = el("button", "related-chip", rel.word);
      chip.type = "button";
      chip.addEventListener("click", () => {
        relatedWrap.querySelectorAll(".related-chip").forEach((c) => c.classList.remove("is-selected"));
        chip.classList.add("is-selected");
        relatedNote.hidden = false;
        relatedNote.textContent = `${rel.word} — ${rel.note}`;
      });
      relatedWrap.appendChild(chip);
    });

    document.getElementById("lex-counter").textContent = `${index + 1} / ${filtered.length}`;
    document.getElementById("btn-lex-prev").disabled = filtered.length <= 1;
    document.getElementById("btn-lex-next").disabled = filtered.length <= 1;

    // Shelf thumbnails
    filtered.forEach((item) => {
      const btn = el("button", "shelf-item");
      btn.type = "button";
      btn.dataset.lexId = item.id;
      if (item.id === entry.id) btn.classList.add("is-active");

      const top = el("div", "shelf-item__top");
      top.appendChild(el("span", "shelf-item__word", item.word));
      if (state.unlockedLexicon.includes(item.id)) {
        const dot = el("span", "shelf-item__dot");
        dot.title = "Unlocked";
        top.appendChild(dot);
      }

      btn.appendChild(top);
      btn.appendChild(el("span", "shelf-item__meta", item.partOfSpeech));
      shelf.appendChild(btn);
    });

    return { activeEntry: entry, filtered };
  }

  function renderPracticeGrid(puzzles, state, onSelectPuzzle) {
    const grid = document.getElementById("practice-grid");
    clearEl(grid);

    const dailyId = window.Orbia.Data.getDailyPuzzle().id;
    // Show practice puzzles with daily puzzle labeled clearly too
    puzzles.forEach((puzzle) => {
      const card = el("button", "practice-card");
      card.type = "button";

      const head = el("div", "practice-card__head");
      const label = puzzle.id === dailyId ? `ORBIT #${puzzle.number} · TODAY` : `ORBIT #${puzzle.number}`;
      head.appendChild(el("span", "practice-card__num", label));

      const best = state.practiceScores[puzzle.id];
      const status = el(
        "span",
        best !== undefined ? "practice-card__status" : "practice-card__status is-new",
        best !== undefined ? `Best ${best}` : "New"
      );
      head.appendChild(status);

      const words = el("div", "practice-card__words");
      puzzle.words.forEach((w) => words.appendChild(el("span", "mini-word", w)));

      const foot = el("div", "practice-card__foot");
      foot.appendChild(el("span", null, "Launch Orbit →"));
      foot.appendChild(el("span", "practice-card__diff", `${puzzle.words.length} words · ${puzzle.difficulty}`));

      card.appendChild(head);
      card.appendChild(words);
      card.appendChild(foot);

      card.addEventListener("click", () => onSelectPuzzle(puzzle));
      grid.appendChild(card);
    });
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => {
        if (!toast.classList.contains("is-visible")) toast.hidden = true;
      }, 240);
    }, 2400);
  }

  function updateArenaStatus(status) {
    const pill = document.getElementById("arena-live-pill");
    const label = document.getElementById("arena-live-label");
    const notice = document.getElementById("arena-demo-notice");
    const authNote = document.getElementById("auth-demo-note");
    const isLive = status && status.mode === "live";

    if (pill) pill.classList.toggle("is-live", isLive);
    if (label) label.textContent = isLive ? "Live · Supabase" : "Local Demo Preview";
    if (notice) notice.hidden = isLive;
    if (authNote) {
      authNote.textContent = isLive
        ? "Powered by Supabase Auth — your profile, scores, and lobbies sync live."
        : "Local demo mode — paste your Supabase publishable key in js/supabase-client.js to go live.";
    }
  }

  function renderLeaderboard(rows, scope, session) {
    const podium = document.getElementById("arena-podium");
    const list = document.getElementById("arena-lb-list");
    if (!podium || !list) return;

    clearEl(podium);
    clearEl(list);

    if (!rows || rows.length === 0) {
      list.appendChild(
        el(
          "div",
          "arena-empty",
          scope === "daily"
            ? "No Daily Orbit scores recorded yet today. Be the first on the board!"
            : scope === "lobby"
              ? "No public lobby matches finished yet. Join or host a lobby to climb this board."
              : "No ranked players yet. Complete an orbit to earn your spot!"
        )
      );
      return;
    }

    const myId = session && session.mode !== "guest" ? session.id : null;
    const scoreSuffix = scope === "alltime" ? " pts" : "";

    // Top 3 podium
    const topThree = rows.slice(0, 3);
    topThree.forEach((row, idx) => {
      const rank = idx + 1;
      const card = el("div", `podium-card podium-card--${rank}`);
      card.appendChild(el("span", "podium-rank", `#${rank} ${rank === 1 ? "Apex" : rank === 2 ? "Runner-Up" : "Third"}`));
      card.appendChild(el("div", "podium-avatar", row.initials || "EX"));
      card.appendChild(el("div", "podium-name", row.display_name || "Explorer"));
      const val = scope === "alltime" ? row.total_score || row.score || 0 : row.score || 0;
      card.appendChild(el("div", "podium-score", `${val}${scoreSuffix}`));
      const metaText =
        scope === "alltime"
          ? `${row.total_completed || 0} orbits · ${row.current_streak || 0}d streak`
          : `${row.tier || "Orbit"} · ${Number(row.time_used || 0).toFixed(1)}s`;
      card.appendChild(el("div", "podium-meta", metaText));
      podium.appendChild(card);
    });

    // Full ranked list
    rows.forEach((row, idx) => {
      const rank = idx + 1;
      const isMe = Boolean(myId && row.user_id === myId);
      const item = el("div", isMe ? "lb-row is-me" : "lb-row");

      item.appendChild(el("span", "lb-row__rank", `#${rank}`));

      const player = el("div", "lb-row__player");
      player.appendChild(el("span", "lb-row__avatar", row.initials || "EX"));

      const nameWrap = el("div", "lb-row__name-wrap");
      const nameRow = el("div", "lb-row__name");
      nameRow.appendChild(document.createTextNode(row.display_name || "Explorer"));
      if (isMe) nameRow.appendChild(el("span", "you-tag", "You"));
      nameWrap.appendChild(nameRow);

      const subText =
        scope === "alltime"
          ? `Best ${row.best_score || 0} · ${row.total_completed || 0} played`
          : `${row.mode === "lobby" ? "Lobby Match" : "Daily Orbit"} · ${row.tier || "Orbit"}`;
      nameWrap.appendChild(el("span", "lb-row__sub", subText));
      player.appendChild(nameWrap);
      item.appendChild(player);

      const metaText =
        scope === "alltime"
          ? `${row.current_streak || 0}d streak`
          : `${Number(row.time_used || 0).toFixed(1)}s`;
      item.appendChild(el("span", "lb-row__meta", metaText));

      const scoreVal = scope === "alltime" ? row.total_score || row.score || 0 : row.score || 0;
      item.appendChild(el("span", "lb-row__score", `${scoreVal}`));

      list.appendChild(item);
    });
  }

  function renderPublicLobbies(lobbies, session, searchText, handlers) {
    const grid = document.getElementById("arena-lobby-grid");
    if (!grid) return;
    clearEl(grid);

    const query = String(searchText || "").trim().toLowerCase();
    const filtered = (lobbies || []).filter((lobby) => {
      if (!query) return true;
      return (
        String(lobby.name || "").toLowerCase().includes(query) ||
        String(lobby.code || "").toLowerCase().includes(query) ||
        String(lobby.host_name || "").toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      grid.appendChild(
        el(
          "div",
          "arena-empty",
          query
            ? `No public lobbies match “${query}”. Try another code or create your own!`
            : "No open public lobbies right now. Create one and invite other players!"
        )
      );
      return;
    }

    const isGuest = !session || session.mode === "guest";

    filtered.forEach((lobby) => {
      const members = Array.isArray(lobby.members) ? lobby.members : [];
      const puzzle = window.Orbia.Data.getPuzzleById(lobby.puzzle_id);
      const isFull = members.length >= (lobby.max_players || 8);
      const isMember = Boolean(!isGuest && members.some((m) => m.user_id === session.id));

      const card = el("article", "lobby-card");

      const top = el("div", "lobby-card__top");
      top.appendChild(el("span", "lobby-code-badge", lobby.code));
      const statusPill = el(
        "span",
        lobby.status === "in_progress" ? "lobby-status is-playing" : "lobby-status",
        lobby.status === "in_progress" ? "In Round" : "Open"
      );
      top.appendChild(statusPill);
      card.appendChild(top);

      card.appendChild(el("h3", "lobby-card__title", lobby.name));
      card.appendChild(
        el(
          "p",
          "lobby-card__meta",
          `Orbit #${puzzle.number}: ${puzzle.title} · Host: ${lobby.host_name || "Explorer"}`
        )
      );

      const avatarRow = el("div", "lobby-card__avatars");
      members.slice(0, 6).forEach((m) => {
        const av = el("span", "mini-avatar", m.initials || "EX");
        av.title = m.display_name || "Player";
        avatarRow.appendChild(av);
      });
      if (members.length > 6) {
        avatarRow.appendChild(el("span", "mini-avatar", `+${members.length - 6}`));
      }
      card.appendChild(avatarRow);

      const foot = el("div", "lobby-card__foot");
      foot.appendChild(
        el("span", "lobby-card__meta", `${members.length} / ${lobby.max_players || 8} players`)
      );

      const btn = el(
        "button",
        isMember ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
        isGuest ? "Sign in to join" : isMember ? "Enter Room" : isFull ? "Full" : "Join Lobby"
      );
      btn.type = "button";
      btn.disabled = !isGuest && !isMember && isFull;
      btn.addEventListener("click", () => {
        if (isGuest) handlers.onRequireAuth();
        else handlers.onJoin(lobby);
      });
      foot.appendChild(btn);

      card.appendChild(foot);
      grid.appendChild(card);
    });
  }

  function renderActiveLobby(lobby, session, handlers) {
    const wrap = document.getElementById("arena-active-lobby");
    if (!wrap) return;
    clearEl(wrap);

    if (!lobby) {
      wrap.hidden = true;
      return;
    }

    wrap.hidden = false;
    const puzzle = window.Orbia.Data.getPuzzleById(lobby.puzzle_id);
    const members = Array.isArray(lobby.members) ? lobby.members : [];
    const card = el("div", "active-lobby-card");

    const head = el("div", "active-lobby-head");
    const headLeft = el("div");
    headLeft.appendChild(el("p", "eyebrow eyebrow--compact", `Active Lobby · Code ${lobby.code}`));
    headLeft.appendChild(el("h3", "lobby-card__title", lobby.name));
    headLeft.appendChild(
      el(
        "p",
        "lobby-card__meta",
        `Orbit #${puzzle.number}: ${puzzle.title} (${puzzle.words.length} words · ${puzzle.difficulty})`
      )
    );
    head.appendChild(headLeft);

    const headRight = el("div", "arena-header__right");
    const copyBtn = el("button", "btn btn--ghost btn--sm", `Copy Code (${lobby.code})`);
    copyBtn.type = "button";
    copyBtn.addEventListener("click", () => handlers.onCopyCode(lobby.code));
    headRight.appendChild(copyBtn);

    const leaveBtn = el("button", "btn btn--ghost btn--sm", "Leave");
    leaveBtn.type = "button";
    leaveBtn.addEventListener("click", () => handlers.onLeave(lobby));
    headRight.appendChild(leaveBtn);

    head.appendChild(headRight);
    card.appendChild(head);

    const memberGrid = el("div", "active-lobby-members");
    const sortedMembers = [...members].sort((a, b) => (b.score || -1) - (a.score || -1));
    sortedMembers.forEach((m) => {
      const chip = el("div", "member-chip");
      const left = el("div", "member-chip__left");
      left.appendChild(el("span", "mini-avatar", m.initials || "EX"));
      const nameLabel =
        session && m.user_id === session.id ? `${m.display_name} (You)` : m.display_name;
      left.appendChild(el("span", "member-chip__name", nameLabel));
      chip.appendChild(left);

      const isSubmitted = m.status === "submitted" && m.score !== null && m.score !== undefined;
      const stateText = isSubmitted
        ? `${m.score} pts`
        : m.status === "playing"
          ? "Playing…"
          : "Ready";
      chip.appendChild(
        el("span", isSubmitted ? "member-chip__state is-submitted" : "member-chip__state", stateText)
      );
      memberGrid.appendChild(chip);
    });
    card.appendChild(memberGrid);

    const actions = el("div", "active-lobby-actions");
    actions.appendChild(
      el("span", "lobby-card__meta", `${members.length} / ${lobby.max_players || 8} in room · Scores update live`)
    );
    const playBtn = el("button", "btn btn--primary", "Start Lobby Orbit →");
    playBtn.type = "button";
    playBtn.addEventListener("click", () => handlers.onPlayLobby(lobby, puzzle));
    actions.appendChild(playBtn);
    card.appendChild(actions);

    wrap.appendChild(card);
  }

  window.Orbia.UI = {
    showScreen,
    renderHeaderStats,
    renderHomeDashboard,
    setAuthMode,
    setAuthAlert,
    setFieldError,
    setButtonLoading,
    renderOrbitStage,
    triggerAstronautLaunch,
    playLaunchFlight,
    stopLaunchFlight,
    updateTimerDisplay,
    renderResults,
    renderLexicon,
    renderPracticeGrid,
    updateArenaStatus,
    renderLeaderboard,
    renderPublicLobbies,
    renderActiveLobby,
    showToast
  };
})();
