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

  function updateNav(activeScreen, isDaily = true) {
    document.querySelectorAll(".nav-pill").forEach((pill) => {
      const route = pill.dataset.route;
      const inPlay = activeScreen === "game" || activeScreen === "results";
      const isMatch =
        route === activeScreen ||
        (inPlay && isDaily && route === "home") ||
        (inPlay && !isDaily && route === "practice");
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
      updateNav(screenId, navOptions.isDaily !== false);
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
      : currentSession.email || "Demo account";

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

      const chip = el("span", "orbit-node__chip", word);
      node.appendChild(chip);
      spinner.appendChild(node);
    });

    const poly = document.createElementNS(SVG_NS, "polygon");
    poly.setAttribute("points", polygonPoints.join(" "));
    poly.setAttribute("fill", "rgba(99, 102, 241, 0.05)");
    poly.setAttribute("stroke", "rgba(167, 139, 250, 0.3)");
    poly.setAttribute("stroke-width", "1.2");
    connectors.prepend(poly);

    // Reset stage states
    const stage = document.getElementById("orbit-stage");
    stage.classList.remove("is-warning", "is-urgent", "is-converging", "is-paused");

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

  window.Orbia.UI = {
    showScreen,
    renderHeaderStats,
    renderHomeDashboard,
    setAuthMode,
    setAuthAlert,
    setFieldError,
    setButtonLoading,
    renderOrbitStage,
    updateTimerDisplay,
    renderResults,
    renderLexicon,
    renderPracticeGrid,
    showToast
  };
})();
