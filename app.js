/* ==========================================================================
   app.js — Combined Phase 3 + Bidirectional Scroll-Spy + Scroll-Reactive PCB Bus
   Pure client-side JS: zero backend, safe DOM rendering, strict CSP ready.
   ========================================================================== */

(() => {
  "use strict";

  const CONFIG = window.PORTFOLIO_CONFIG;
  if (!CONFIG) return;

  const THEME_STORAGE_KEY = "ahnaf_portfolio_theme";
  const reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ACRONYMS = new Set([
    "ai", "bms", "cd", "ci", "cpp", "css", "dc", "ee", "esp", "ev", "fydp",
    "gps", "gsm", "html", "i2c", "ic", "ide", "iot", "js", "led", "mcu", "ml",
    "mqtt", "pcb", "pwm", "rfid", "spi", "sql", "tinyml", "uart", "usb"
  ]);

  const state = {
    theme: "light",
    projects: [],
    activeSubsystem: "all",
    scopePreset: "bms",
    scopeFreq: 1.0,
    scopeRunning: !reducedMotion,
    scopePhase: 0,
    lastFrameTime: 0,
    toastTimer: null,
    thumbCache: new Map() // key -> resolved image URL string OR null (miss)
  };

  /* ---------- Utilities ---------- */
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  };

  const safeHttpUrl = (value) => {
    if (!value || typeof value !== "string") return "";
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:"
        ? parsed.href
        : "";
    } catch {
      return "";
    }
  };

  const normalizeRepoKey = (value) =>
    String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const overrideIndex = new Map();
  if (CONFIG.repoOverrides && typeof CONFIG.repoOverrides === "object") {
    Object.entries(CONFIG.repoOverrides).forEach(([key, val]) => {
      if (val && typeof val === "object") {
        overrideIndex.set(normalizeRepoKey(key), val);
      }
    });
  }

  const getRepoOverride = (name) =>
    overrideIndex.get(normalizeRepoKey(name)) || null;

  const encodePathSegments = (path) =>
    path
      .split("/")
      .filter((seg) => seg.length > 0 && seg !== "." && seg !== "..")
      .map((seg) => encodeURIComponent(seg))
      .join("/");

  const resolveThumbnailPath = (rawValue) => {
    const val = String(rawValue || "").trim().replace(/^\.\/+/, "");
    if (!val) return "";
    if (/^https?:\/\//i.test(val)) return safeHttpUrl(val);
    if (val.startsWith("assets/")) return encodePathSegments(val);
    return `assets/thumbnails/${encodePathSegments(val)}`;
  };

  const readStoredTheme = () => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === "dark" || saved === "light" ? saved : "light";
    } catch {
      return "light";
    }
  };

  const saveStoredTheme = (theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const formatRepoTitle = (rawName) => {
    const cleaned = String(rawName || "")
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return "Untitled Project";
    return cleaned
      .split(" ")
      .map((word) => {
        const lower = word.toLowerCase();
        if (lower === "tinyml") return "TinyML";
        if (ACRONYMS.has(lower)) return lower.toUpperCase();
        if (word === word.toLowerCase()) {
          return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return word;
      })
      .join(" ");
  };

  const keywordMatches = (text, keyword) => {
    const kw = String(keyword || "").toLowerCase().trim();
    if (!kw) return false;
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(
      text
    );
  };

  const detectSubsystems = (item) => {
    const validIds = new Set(CONFIG.skillSubsystems.map((s) => s.id));
    if (
      Array.isArray(item.overrideSubsystems) &&
      item.overrideSubsystems.length > 0
    ) {
      const filtered = item.overrideSubsystems.filter((id) => validIds.has(id));
      if (filtered.length > 0) return [...new Set(filtered)];
    }

    const searchBlob = [
      String(item.name || "").replace(/[-_]+/g, " "),
      item.displayTitle || "",
      item.description || "",
      item.language || "",
      ...(Array.isArray(item.extraTags) ? item.extraTags : []),
      ...(Array.isArray(item.topics) ? item.topics : [])
    ].join(" ");

    const matched = [];
    CONFIG.skillSubsystems.forEach((sub) => {
      const hit = sub.keywords.some((kw) => keywordMatches(searchBlob, kw));
      if (hit) matched.push(sub.id);
    });
    return matched;
  };

  const subsystemLabelById = (id) => {
    const found = CONFIG.skillSubsystems.find((s) => s.id === id);
    return found ? found.label : id;
  };

  const showToast = (msg) => {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  };

  const triggerTracePulse = () => {
    if (reducedMotion) return;
    const pulse = document.getElementById("tracePulse");
    if (!pulse) return;
    pulse.classList.remove("is-pulsing");
    void pulse.offsetWidth; // Reflow to restart animation
    pulse.classList.add("is-pulsing");
  };

  /* ---------- Theme Toggle ---------- */
  const applyTheme = (theme) => {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);

    const toggle = document.getElementById("themeToggle");
    const label = document.getElementById("themeToggleLabel");
    if (toggle)
      toggle.setAttribute("aria-checked", String(state.theme === "dark"));
    if (label)
      label.textContent = state.theme === "dark" ? "LAB BENCH" : "DATASHEET";
    saveStoredTheme(state.theme);
    drawScopeFrame();
  };

  const initTheme = () => {
    applyTheme(readStoredTheme());
    const toggle = document.getElementById("themeToggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        applyTheme(state.theme === "light" ? "dark" : "light");
        triggerTracePulse();
      });
    }
  };

  /* ---------- Navigation, Scroll-Spy & PCB Signal Bus ---------- */
  const initNavigation = () => {
    const nav = document.getElementById("primaryNav");
    const navToggle = document.getElementById("navToggle");
    const links = Array.from(document.querySelectorAll(".nav-link"));

    if (navToggle && nav) {
      navToggle.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", String(isOpen));
      });
    }

    document.querySelectorAll("[data-section]").forEach((anchor) => {
      anchor.addEventListener("click", () => {
        triggerTracePulse();
        if (nav && navToggle && nav.classList.contains("is-open")) {
          nav.classList.remove("is-open");
          navToggle.setAttribute("aria-expanded", "false");
        }
      });
    });

    const sections = Array.from(document.querySelectorAll("main section[id]"));
    const header = document.getElementById("siteHeader");
    const copperBus = document.getElementById("copperBus");
    const busViasWrap = document.getElementById("busVias");
    const busReadoutText = document.getElementById("busReadoutText");
    let lastActiveId = "";
    let busViaNodes = [];
    let scrollIdleTimer = null;

    const getScrollMetrics = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const headerHeight = header ? header.offsetHeight : 70;
      const triggerY = Math.max(headerHeight + 48, window.innerHeight * 0.28);
      return { maxScroll, triggerY };
    };

    const positionBusVias = () => {
      if (busViaNodes.length === 0) return;
      const { maxScroll, triggerY } = getScrollMetrics();

      busViaNodes.forEach((node, idx) => {
        if (idx === 0) {
          node.ratio = 0.015;
        } else if (idx === busViaNodes.length - 1) {
          node.ratio = 0.985;
        } else {
          const secTop =
            node.sec.getBoundingClientRect().top + window.scrollY;
          const raw = (secTop - triggerY) / maxScroll;
          node.ratio = Math.max(0.05, Math.min(0.95, raw));
        }
        node.dot.style.left = `${(node.ratio * 100).toFixed(2)}%`;
      });
    };

    const buildBusVias = () => {
      if (!busViasWrap || sections.length === 0) return;
      busViasWrap.innerHTML = "";
      busViaNodes = sections.map((sec) => {
        const dot = el("span", "bus-via");
        dot.dataset.section = sec.id;
        busViasWrap.appendChild(dot);
        return { id: sec.id, sec, dot, ratio: 0 };
      });
      positionBusVias();
    };

    const setActiveLink = (id) => {
      if (id === lastActiveId) return;
      lastActiveId = id;
      links.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.section === id);
      });
    };

    const updateScrollBus = (currentId, progress) => {
      if (!copperBus) return;
      const clamped = Math.max(0, Math.min(1, progress));
      const pct = clamped * 100;
      copperBus.style.setProperty("--bus-pct", `${pct.toFixed(2)}%`);

      if (busReadoutText) {
        const pctInt = Math.round(pct);
        const volts = (clamped * 5.0).toFixed(1);
        busReadoutText.textContent = `BUS ${String(pctInt).padStart(
          2,
          "0"
        )}% · ${volts}V`;
      }

      busViaNodes.forEach((node) => {
        const isCurrent = node.id === currentId;
        const isReached = clamped + 0.004 >= node.ratio || isCurrent;
        node.dot.classList.toggle("is-current", isCurrent);
        node.dot.classList.toggle("is-reached", isReached);
      });
    };

    const updateActiveSection = () => {
      if (sections.length === 0) return;
      const { maxScroll, triggerY } = getScrollMetrics();
      const scrollProgress = window.scrollY / maxScroll;

      const nearBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 20;

      let currentId = sections[0].id;
      if (nearBottom) {
        currentId = sections[sections.length - 1].id;
      } else {
        for (const sec of sections) {
          if (sec.getBoundingClientRect().top <= triggerY) {
            currentId = sec.id;
          }
        }
      }

      setActiveLink(currentId);
      updateScrollBus(currentId, nearBottom ? 1 : scrollProgress);
    };

    let scrollTicking = false;
    const onScroll = () => {
      if (copperBus) {
        copperBus.classList.add("is-scrolling");
        window.clearTimeout(scrollIdleTimer);
        scrollIdleTimer = window.setTimeout(() => {
          copperBus.classList.remove("is-scrolling");
        }, 220);
      }

      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        updateActiveSection();
        scrollTicking = false;
      });
    };

    const onResize = () => {
      positionBusVias();
      window.requestAnimationFrame(updateActiveSection);
    };

    buildBusVias();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    // Re-align via pads automatically when GitHub repos/images change page height
    const mainContent = document.getElementById("mainContent");
    if (mainContent && "ResizeObserver" in window) {
      const mainRo = new ResizeObserver(() => {
        positionBusVias();
        updateActiveSection();
      });
      mainRo.observe(mainContent);
    }

    updateActiveSection();
  };

  /* ---------- Hydrate Static Profile, Experience & Contact ---------- */
  const hydrateStaticContent = () => {
    const p = CONFIG.profile;
    document.getElementById("heroStatusText").textContent = p.status;
    document.getElementById("heroName").textContent = p.name;
    document.getElementById("heroRole").textContent = p.role;
    document.getElementById("heroBio").textContent = p.bio;
    document.getElementById("heroQuoteText").textContent = p.quote;
    document.getElementById("heroQuoteSub").textContent = p.quoteSub;

    const pillarsWrap = document.getElementById("heroPillars");
    pillarsWrap.innerHTML = "";
    p.pillars.forEach((pillar) => {
      pillarsWrap.appendChild(el("span", "pillar-chip", pillar));
    });

    const cvHeader = document.getElementById("cvHeaderBtn");
    const cvHero = document.getElementById("heroCvBtn");
    if (cvHeader) cvHeader.setAttribute("href", p.cvPath);
    if (cvHero) cvHero.setAttribute("href", p.cvPath);

    // Portrait fallback handling (CSP-safe: no inline onerror)
    const portraitImg = document.getElementById("portraitImg");
    const portraitFrame = portraitImg
      ? portraitImg.closest(".portrait-frame")
      : null;
    const portraitBadge = document.getElementById("portraitBadge");
    if (portraitImg && portraitFrame) {
      const showFallback = () => {
        portraitFrame.classList.add("is-fallback");
        if (portraitBadge) portraitBadge.textContent = "AWAITING PHOTO";
      };
      const showLoaded = () => {
        portraitFrame.classList.remove("is-fallback");
        if (portraitBadge) portraitBadge.textContent = "IMG: READY";
      };
      portraitImg.addEventListener("error", showFallback);
      portraitImg.addEventListener("load", showLoaded);
      portraitImg.setAttribute("src", p.portraitPath);
      if (portraitImg.complete) {
        if (portraitImg.naturalWidth > 0) showLoaded();
        else showFallback();
      }
    }

    // Experience timeline
    const timeline = document.getElementById("experienceTimeline");
    timeline.innerHTML = "";
    CONFIG.experience.forEach((item) => {
      const card = el(
        "article",
        `panel timeline-item is-${item.kind || "default"}`
      );
      const head = el("div", "timeline-head");
      head.appendChild(el("span", "timeline-type", item.type));
      head.appendChild(el("span", "timeline-date", item.date));
      card.appendChild(head);
      card.appendChild(el("h3", "timeline-title", item.title));
      card.appendChild(el("p", "timeline-org", item.org));
      if (Array.isArray(item.bullets) && item.bullets.length > 0) {
        const ul = el("ul", "timeline-bullets");
        item.bullets.forEach((b) => ul.appendChild(el("li", "", b)));
        card.appendChild(ul);
      }
      timeline.appendChild(card);
    });

    // Achievements strip
    const achWrap = document.getElementById("achievementsStrip");
    achWrap.innerHTML = "";
    CONFIG.achievements.forEach((ach) => {
      const cell = el("div", "achievement-cell");
      cell.appendChild(el("span", "achievement-year", ach.year));
      cell.appendChild(el("p", "achievement-text", ach.text));
      achWrap.appendChild(cell);
    });

    // Contact links
    document.getElementById("contactLocation").textContent =
      CONFIG.contact.location;
    const linkedin = document.getElementById("contactLinkedin");
    const github = document.getElementById("contactGithub");
    linkedin.href = safeHttpUrl(CONFIG.contact.linkedin) || "#";
    github.href = safeHttpUrl(CONFIG.contact.github) || "#";

    const yearEl = document.getElementById("footerYear");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  };

  /* ---------- Bot-Shielded Email Copy ---------- */
  const initEmailCopy = () => {
    const btn = document.getElementById("copyEmailBtn");
    const status = document.getElementById("emailStatus");
    const masked = document.getElementById("emailMaskedText");
    if (!btn) return;

    const copyText = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(temp);
      return ok;
    };

    btn.addEventListener("click", async () => {
      const parts = CONFIG.contact.emailParts;
      const addr =
        parts.user.join("") + String.fromCharCode(64) + parts.domain.join("");
      let ok = false;
      try {
        ok = await copyText(addr);
      } catch {
        ok = false;
      }
      if (masked) masked.textContent = addr;
      if (status) status.textContent = ok ? "COPIED // READY" : "REVEALED";
      btn.textContent = ok ? "Copied" : "Shown Above";
      showToast(ok ? "COPIED // EMAIL READY" : "EMAIL REVEALED");
      window.setTimeout(() => {
        btn.textContent = "Copy Email";
      }, 2500);
    });
  };

  /* ---------- Live Signal Monitor (Canvas Oscilloscope) ---------- */
  const SCOPE_PRESETS = {
    bms: {
      label: "EV BMS UART",
      readout: "UART 115.2 kbps · 8N1 · FRAME + XOR CHK: OK",
      ch1: (x, phase) => {
        const bits = [1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1];
        const t = ((x * 2.2 + phase * 1.4) % 1 + 1) % 1;
        const idx = Math.floor(t * bits.length);
        return bits[idx] === 1 ? 0.68 : 0.28;
      },
      ch2: (x, phase) => {
        const t = ((x * 2.2 + phase * 1.4) % 1 + 1) % 1;
        return t > 0.08 && t < 0.14 ? 0.86 : 0.16;
      }
    },
    cccv: {
      label: "CC/CV Charge",
      readout: "MODE: CC → CV · V_CELL_MAX: 4.20 V · I_TAPER: EXP",
      ch1: (x, phase) => {
        const t = ((x * 1.0 + phase * 0.25) % 1 + 1) % 1;
        if (t < 0.52) return 0.22 + (t / 0.52) * 0.56;
        return 0.78 + Math.sin(t * 24) * 0.008;
      },
      ch2: (x, phase) => {
        const t = ((x * 1.0 + phase * 0.25) % 1 + 1) % 1;
        if (t < 0.52) return 0.72 + Math.sin(t * 36) * 0.006;
        return 0.14 + 0.58 * Math.exp(-(t - 0.52) * 6.5);
      }
    },
    tinyml: {
      label: "TinyML Motion",
      readout: "IMU: 50 Hz · WINDOW: 64 · INFERENCE: GESTURE_OK",
      ch1: (x, phase) => {
        const t = (x * 1.0 + phase * 0.6) * Math.PI * 2;
        const env = Math.pow(Math.max(0, Math.sin(t * 0.85)), 2);
        return (
          0.5 + env * (0.28 * Math.sin(t * 6.2) + 0.12 * Math.cos(t * 11.4))
        );
      },
      ch2: (x, phase) => {
        const t = (x * 1.0 + phase * 0.6) * Math.PI * 2;
        return Math.sin(t * 0.85) > 0.62 ? 0.84 : 0.22;
      }
    }
  };

  let scopeCanvas = null;
  let scopeCtx = null;

  const resizeScopeCanvas = () => {
    if (!scopeCanvas) return;
    const rect = scopeCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(260, Math.round(rect.width));
    const height = Math.max(140, Math.round(rect.height));
    if (
      scopeCanvas.width !== Math.round(width * dpr) ||
      scopeCanvas.height !== Math.round(height * dpr)
    ) {
      scopeCanvas.width = Math.round(width * dpr);
      scopeCanvas.height = Math.round(height * dpr);
    }
  };

  const drawScopeFrame = () => {
    if (!scopeCanvas || !scopeCtx) return;
    const preset = SCOPE_PRESETS[state.scopePreset];
    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue("--scope-bg").trim();
    const grid = styles.getPropertyValue("--scope-grid").trim();
    const ch1Color = styles.getPropertyValue("--scope-ch1").trim();
    const ch2Color = styles.getPropertyValue("--scope-ch2").trim();

    const w = scopeCanvas.width;
    const h = scopeCanvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    scopeCtx.fillStyle = bg;
    scopeCtx.fillRect(0, 0, w, h);

    scopeCtx.strokeStyle = grid;
    scopeCtx.lineWidth = 1;
    const cols = 10;
    const rows = 6;
    scopeCtx.beginPath();
    for (let i = 1; i < cols; i++) {
      const x = Math.round((w / cols) * i) + 0.5;
      scopeCtx.moveTo(x, 0);
      scopeCtx.lineTo(x, h);
    }
    for (let j = 1; j < rows; j++) {
      const y = Math.round((h / rows) * j) + 0.5;
      scopeCtx.moveTo(0, y);
      scopeCtx.lineTo(w, y);
    }
    scopeCtx.stroke();

    const plot = (fn, color, lineW) => {
      scopeCtx.strokeStyle = color;
      scopeCtx.lineWidth = lineW * dpr;
      scopeCtx.lineJoin = "round";
      scopeCtx.beginPath();
      const samples = Math.min(260, Math.floor(w / dpr));
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const val = fn(u * state.scopeFreq, state.scopePhase);
        const px = u * w;
        const py = h - Math.max(0.08, Math.min(0.92, val)) * h;
        if (i === 0) scopeCtx.moveTo(px, py);
        else scopeCtx.lineTo(px, py);
      }
      scopeCtx.stroke();
    };

    plot(preset.ch2, ch2Color, 1.6);
    plot(preset.ch1, ch1Color, 2.2);

    scopeCtx.font = `600 ${Math.round(10 * dpr)}px "JetBrains Mono", monospace`;
    scopeCtx.fillStyle = ch1Color;
    scopeCtx.fillText("CH1", Math.round(10 * dpr), Math.round(16 * dpr));
    scopeCtx.fillStyle = ch2Color;
    scopeCtx.fillText("CH2", Math.round(38 * dpr), Math.round(16 * dpr));
  };

  const animateScope = (now) => {
    if (!state.lastFrameTime) state.lastFrameTime = now;
    const dt = Math.min(0.05, (now - state.lastFrameTime) / 1000);
    state.lastFrameTime = now;

    if (state.scopeRunning) {
      state.scopePhase += dt * 0.42 * state.scopeFreq;
      drawScopeFrame();
    }
    window.requestAnimationFrame(animateScope);
  };

  const initScope = () => {
    scopeCanvas = document.getElementById("scopeCanvas");
    if (!scopeCanvas) return;
    scopeCtx = scopeCanvas.getContext("2d");

    const presetWrap = document.getElementById("scopePresetBtns");
    const readout = document.getElementById("scopeReadout");
    const freqInput = document.getElementById("scopeFreq");
    const freqVal = document.getElementById("scopeFreqVal");
    const toggleBtn = document.getElementById("scopeToggleBtn");
    const statusBadge = document.getElementById("scopeStatus");

    presetWrap.innerHTML = "";
    Object.entries(SCOPE_PRESETS).forEach(([key, preset]) => {
      const btn = el(
        "button",
        `scope-btn${key === state.scopePreset ? " is-active" : ""}`,
        preset.label
      );
      btn.type = "button";
      btn.dataset.preset = key;
      btn.addEventListener("click", () => {
        state.scopePreset = key;
        presetWrap.querySelectorAll(".scope-btn").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.preset === key);
        });
        readout.textContent = preset.readout;
        triggerTracePulse();
        drawScopeFrame();
      });
      presetWrap.appendChild(btn);
    });

    readout.textContent = SCOPE_PRESETS[state.scopePreset].readout;

    freqInput.addEventListener("input", () => {
      state.scopeFreq = parseFloat(freqInput.value) || 1.0;
      freqVal.textContent = `${state.scopeFreq.toFixed(1)}×`;
      drawScopeFrame();
    });

    const syncScopeButton = () => {
      toggleBtn.textContent = state.scopeRunning ? "Pause" : "Run";
      statusBadge.textContent = state.scopeRunning
        ? "LIVE · TRIG"
        : "HOLD · PAUSED";
      statusBadge.classList.toggle("is-paused", !state.scopeRunning);
    };
    syncScopeButton();

    toggleBtn.addEventListener("click", () => {
      state.scopeRunning = !state.scopeRunning;
      syncScopeButton();
      drawScopeFrame();
    });

    resizeScopeCanvas();
    drawScopeFrame();

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => {
        resizeScopeCanvas();
        drawScopeFrame();
      });
      ro.observe(scopeCanvas);
    } else {
      window.addEventListener("resize", () => {
        resizeScopeCanvas();
        drawScopeFrame();
      });
    }

    window.requestAnimationFrame(animateScope);
  };

  /* ---------- Thumbnail Resolver (Override -> Local -> Repo -> Schematic) ---------- */
  const getThumbnailCandidates = (project) => {
    const rawExts =
      Array.isArray(CONFIG.github.thumbnailExtensions) &&
      CONFIG.github.thumbnailExtensions.length > 0
        ? CONFIG.github.thumbnailExtensions
        : ["png", "jpg", "jpeg", "webp"];
    const exts = [
      ...new Set(
        rawExts
          .map((ext) => String(ext).toLowerCase().replace(/^\.+/, ""))
          .filter(Boolean)
      )
    ];

    const candidates = [];

    // 1. Explicit filename or URL in config.js repoOverrides
    if (project.thumbnailOverride) {
      const explicit = resolveThumbnailPath(project.thumbnailOverride);
      if (explicit) candidates.push(explicit);
    }

    // 2. Local override folder: assets/thumbnails/<exact-repo-name>.<ext>
    const encodedRepo = encodeURIComponent(project.name);
    exts.forEach((ext) => {
      candidates.push(`assets/thumbnails/${encodedRepo}.${ext}`);
    });

    // 3. Remote repo root: thumbnail.<ext>
    if (project.isGitHub) {
      const branch = encodeURIComponent(project.defaultBranch || "main");
      const user = encodeURIComponent(CONFIG.github.username);
      exts.forEach((ext) => {
        candidates.push(
          `https://raw.githubusercontent.com/${user}/${encodedRepo}/${branch}/thumbnail.${ext}`
        );
      });
    }

    return [...new Set(candidates)];
  };

  const buildCardCover = (project, options = {}) => {
    const cover = el("div", "card-cover");

    // Base schematic blueprint card (sits underneath as instant fallback)
    const schem = el("div", "card-cover-schematic");
    const top = el("div", "schematic-top");
    top.appendChild(el("span", "", project.partNo));
    top.appendChild(el("span", "", project.language || "HARDWARE"));
    schem.appendChild(top);

    schem.appendChild(el("div", "schematic-center", project.displayTitle));

    const bottom = el("div", "schematic-bottom");
    const previewSource =
      Array.isArray(project.extraTags) && project.extraTags.length > 0
        ? project.extraTags
        : project.topics || [];
    const previewTags = previewSource.slice(0, 4);
    if (previewTags.length === 0 && project.language) {
      previewTags.push(project.language);
    }
    previewTags.forEach((tag) =>
      bottom.appendChild(el("span", "schematic-tag", tag.toUpperCase()))
    );
    schem.appendChild(bottom);

    cover.appendChild(schem);

    // Check in-memory thumbnail cache before probing again
    const cacheKey = project.cacheKey;
    if (state.thumbCache.has(cacheKey)) {
      const cachedUrl = state.thumbCache.get(cacheKey);
      if (!cachedUrl) return cover; // Known miss: stay on schematic card

      const img = document.createElement("img");
      img.className = "card-cover-img";
      img.alt = `${project.displayTitle} thumbnail`;
      img.loading = options.eager ? "eager" : "lazy";
      img.addEventListener("load", () => img.classList.add("is-loaded"));
      img.addEventListener("error", () => {
        state.thumbCache.delete(cacheKey);
        img.remove();
      });
      img.src = cachedUrl;
      if (img.complete && img.naturalWidth > 0) img.classList.add("is-loaded");
      cover.appendChild(img);
      return cover;
    }

    const candidates = getThumbnailCandidates(project);
    if (candidates.length === 0) return cover;

    const img = document.createElement("img");
    img.className = "card-cover-img";
    img.alt = `${project.displayTitle} thumbnail`;
    img.loading = options.eager ? "eager" : "lazy";

    let idx = 0;
    const markLoaded = () => {
      state.thumbCache.set(cacheKey, candidates[idx]);
      img.classList.add("is-loaded");
    };

    img.addEventListener("load", markLoaded);
    img.addEventListener("error", () => {
      idx += 1;
      if (idx < candidates.length) {
        img.src = candidates[idx];
      } else {
        state.thumbCache.set(cacheKey, null);
        img.remove();
      }
    });

    img.src = candidates[idx];
    if (img.complete && img.naturalWidth > 0) markLoaded();
    cover.appendChild(img);

    return cover;
  };

  /* ---------- Render Projects Grid & Skill Pinout ---------- */
  const renderProjects = () => {
    const grid = document.getElementById("projectsGrid");
    const filterBar = document.getElementById("activeFilterBar");
    const filterLabel = document.getElementById("activeFilterLabel");
    grid.innerHTML = "";

    const isFiltering = state.activeSubsystem !== "all";
    filterBar.hidden = !isFiltering;
    if (isFiltering) {
      filterLabel.textContent = subsystemLabelById(
        state.activeSubsystem
      ).toUpperCase();
    }

    if (state.projects.length === 0) {
      const empty = el("div", "panel", "");
      empty.style.padding = "1.5rem";
      empty.appendChild(
        el(
          "p",
          "section-subtitle",
          "No matching public repositories found. Check config.js filters or refresh."
        )
      );
      grid.appendChild(empty);
      return;
    }

    const sorted = [...state.projects].sort((a, b) => {
      if (!isFiltering) return 0;
      const aMatch = a.subsystems.includes(state.activeSubsystem) ? 0 : 1;
      const bMatch = b.subsystems.includes(state.activeSubsystem) ? 0 : 1;
      return aMatch - bMatch;
    });

    sorted.forEach((proj) => {
      const matchesFilter =
        !isFiltering || proj.subsystems.includes(state.activeSubsystem);
      const card = el(
        "button",
        `project-card${
          isFiltering ? (matchesFilter ? " is-highlighted" : " is-dimmed") : ""
        }`
      );
      card.type = "button";
      card.setAttribute(
        "aria-label",
        `Inspect datasheet for ${proj.displayTitle}`
      );

      card.appendChild(buildCardCover(proj));

      const body = el("div", "card-body");
      const metaTop = el("div", "card-meta-top");
      metaTop.appendChild(el("span", "", proj.partNo));
      metaTop.appendChild(el("span", "", proj.updatedLabel || proj.year || ""));
      body.appendChild(metaTop);

      body.appendChild(el("h3", "card-title", proj.displayTitle));
      body.appendChild(
        el(
          "p",
          "card-desc",
          proj.description ||
            "Repository documentation and source code available on GitHub."
        )
      );

      const tags = el("div", "tag-row");
      proj.subsystems.slice(0, 3).forEach((subId) => {
        tags.appendChild(
          el("span", "pin-tag is-subsystem", subsystemLabelById(subId))
        );
      });
      if (proj.language) {
        tags.appendChild(el("span", "pin-tag", proj.language));
      }
      body.appendChild(tags);

      const footer = el("div", "card-footer");
      footer.appendChild(
        el(
          "span",
          "",
          proj.isGitHub
            ? `GITHUB · ★ ${proj.stars || 0}`
            : proj.source || "SHOWCASE"
        )
      );
      footer.appendChild(el("span", "card-open-hint", "OPEN SPEC →"));
      body.appendChild(footer);

      card.appendChild(body);
      card.addEventListener("click", () => openDrawer(proj));
      grid.appendChild(card);
    });
  };

  const renderSkillPinout = () => {
    const grid = document.getElementById("skillPinoutGrid");
    const detail = document.getElementById("skillDetailPanel");
    grid.innerHTML = "";

    const makeChip = (id, code, label, count) => {
      const btn = el(
        "button",
        `pin-chip${state.activeSubsystem === id ? " is-active" : ""}`
      );
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(state.activeSubsystem === id));
      btn.appendChild(el("span", "pin-code", code));
      btn.appendChild(el("span", "pin-title", label));
      btn.appendChild(
        el(
          "span",
          "pin-count",
          `${count} MATCHING ${count === 1 ? "PROJECT" : "PROJECTS"}`
        )
      );
      btn.addEventListener("click", () => {
        state.activeSubsystem = id;
        triggerTracePulse();
        renderSkillPinout();
        renderProjects();
      });
      return btn;
    };

    grid.appendChild(
      makeChip("all", "PIN-00", "All Subsystems", state.projects.length)
    );
    CONFIG.skillSubsystems.forEach((sub) => {
      const count = state.projects.filter((p) =>
        p.subsystems.includes(sub.id)
      ).length;
      grid.appendChild(makeChip(sub.id, sub.code, sub.label, count));
    });

    detail.innerHTML = "";
    const head = el("div", "pinout-detail-head");
    const listWrap = el("div", "skill-list");

    if (state.activeSubsystem === "all") {
      head.appendChild(el("h3", "", "Complete Toolchain Matrix"));
      const seen = new Set();
      CONFIG.skillSubsystems.forEach((sub) => {
        sub.skills.forEach((skill) => {
          if (!seen.has(skill)) {
            seen.add(skill);
            listWrap.appendChild(el("span", "skill-item", skill));
          }
        });
      });
    } else {
      const active = CONFIG.skillSubsystems.find(
        (s) => s.id === state.activeSubsystem
      );
      head.appendChild(el("h3", "", `${active.code} // ${active.label}`));
      const jumpBtn = el(
        "a",
        "btn btn-sm btn-primary",
        "View Matching Projects ↑"
      );
      jumpBtn.href = "#projects";
      jumpBtn.addEventListener("click", triggerTracePulse);
      head.appendChild(jumpBtn);

      active.skills.forEach((skill) => {
        listWrap.appendChild(el("span", "skill-item", skill));
      });
    }

    detail.appendChild(head);
    detail.appendChild(listWrap);
  };

  /* ---------- Detail Drawer ---------- */
  let lastFocusedElement = null;

  const openDrawer = (project) => {
    lastFocusedElement = document.activeElement;
    const overlay = document.getElementById("drawerOverlay");
    const drawer = document.getElementById("projectDrawer");

    document.getElementById(
      "drawerPartNo"
    ).textContent = `PART NO // ${project.partNo}`;
    document.getElementById("drawerTitle").textContent = project.displayTitle;
    document.getElementById("drawerDesc").textContent =
      project.description ||
      "See the GitHub repository README for hardware architecture, firmware notes, and setup instructions.";

    const visual = document.getElementById("drawerVisual");
    visual.innerHTML = "";
    visual.appendChild(buildCardCover(project, { eager: true }));

    const meta = document.getElementById("drawerMeta");
    meta.innerHTML = "";
    meta.appendChild(
      el(
        "span",
        "",
        `SOURCE: ${project.isGitHub ? "GITHUB LIVE" : project.source || "CV"}`
      )
    );
    if (project.updatedLabel || project.year) {
      meta.appendChild(
        el("span", "", `UPDATED: ${project.updatedLabel || project.year}`)
      );
    }
    if (project.language)
      meta.appendChild(el("span", "", `PRIMARY: ${project.language}`));
    if (project.isGitHub && project.stars > 0) {
      meta.appendChild(el("span", "", `STARS: ${project.stars}`));
    }

    const subWrap = document.getElementById("drawerSubsystems");
    subWrap.innerHTML = "";
    if (project.subsystems.length === 0) {
      subWrap.appendChild(el("span", "pin-tag", "General Engineering"));
    } else {
      project.subsystems.forEach((subId) => {
        subWrap.appendChild(
          el("span", "pin-tag is-subsystem", subsystemLabelById(subId))
        );
      });
    }

    const tagsWrap = document.getElementById("drawerTags");
    tagsWrap.innerHTML = "";
    const merged = [];
    const seenLower = new Set();
    [project.language, ...(project.extraTags || []), ...(project.topics || [])]
      .filter(Boolean)
      .forEach((tag) => {
        const lower = String(tag).toLowerCase();
        if (!seenLower.has(lower)) {
          seenLower.add(lower);
          merged.push(String(tag));
        }
      });

    if (merged.length === 0) {
      tagsWrap.appendChild(el("span", "pin-tag", "No topics tagged yet"));
    } else {
      merged.forEach((tag) => tagsWrap.appendChild(el("span", "pin-tag", tag)));
    }

    const actions = document.getElementById("drawerActions");
    actions.innerHTML = "";
    const repoUrl = safeHttpUrl(project.url);
    if (repoUrl) {
      const link = el(
        "a",
        "btn btn-primary",
        project.isGitHub ? "View on GitHub" : "Open Techro0 GitHub"
      );
      link.href = repoUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      actions.appendChild(link);
    }
    const demoUrl = safeHttpUrl(project.homepage);
    if (demoUrl) {
      const demo = el("a", "btn btn-outline", "Live Demo");
      demo.href = demoUrl;
      demo.target = "_blank";
      demo.rel = "noopener noreferrer";
      actions.appendChild(demo);
    }

    overlay.hidden = false;
    drawer.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("drawerCloseBtn").focus();
  };

  const closeDrawer = () => {
    const overlay = document.getElementById("drawerOverlay");
    const drawer = document.getElementById("projectDrawer");
    overlay.hidden = true;
    drawer.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  };

  const initDrawer = () => {
    document
      .getElementById("drawerCloseBtn")
      .addEventListener("click", closeDrawer);
    document
      .getElementById("drawerOverlay")
      .addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (
        e.key === "Escape" &&
        !document.getElementById("projectDrawer").hidden
      ) {
        closeDrawer();
      }
    });
  };

  /* ---------- GitHub Auto-Sync Engine ---------- */
  const setSyncStatus = (isLive, text) => {
    const dot = document.getElementById("syncStatusDot");
    const label = document.getElementById("syncStatusText");
    if (dot) dot.classList.toggle("is-live", isLive);
    if (label) label.textContent = text;
  };

  const normalizeProject = (raw, isGitHub) => {
    const name = raw.name || "project";
    const override = getRepoOverride(name);
    const updatedDate = raw.updated_at ? new Date(raw.updated_at) : null;
    const updatedTimestamp =
      updatedDate && !Number.isNaN(updatedDate.getTime())
        ? updatedDate.getTime()
        : 0;
    const updatedLabel = updatedTimestamp
      ? updatedDate.toISOString().slice(0, 7)
      : raw.year || "";

    const proj = {
      name,
      cacheKey: `${isGitHub ? "gh" : "cv"}:${name}`,
      displayTitle:
        (override && override.displayTitle) ||
        raw.displayTitle ||
        formatRepoTitle(name),
      description:
        (override && override.description) || raw.description || "",
      language: (override && override.language) || raw.language || "",
      extraTags:
        override && Array.isArray(override.extraTags)
          ? override.extraTags
          : Array.isArray(raw.extraTags)
            ? raw.extraTags
            : [],
      topics: Array.isArray(raw.topics) ? raw.topics : [],
      stars: Number.isFinite(raw.stargazers_count) ? raw.stargazers_count : 0,
      defaultBranch: raw.default_branch || "main",
      url: raw.html_url || raw.url || "",
      homepage: (override && override.homepage) || raw.homepage || "",
      updatedLabel,
      updatedTimestamp,
      year: raw.year || "",
      isGitHub,
      source: raw.source || (isGitHub ? "GITHUB" : "CV SHOWCASE"),
      order: override && Number.isFinite(override.order) ? override.order : null,
      thumbnailOverride:
        override && override.thumbnail ? String(override.thumbnail) : "",
      overrideSubsystems:
        override && Array.isArray(override.subsystems)
          ? override.subsystems
          : null,
      partNo: ""
    };

    proj.subsystems = detectSubsystems(proj);
    return proj;
  };

  const finalizeProjects = (rawList, isGitHub) => {
    const normalized = rawList.map((r) => normalizeProject(r, isGitHub));
    const ordered =
      CONFIG.github.sortMode === "pinned-then-updated"
        ? normalized.sort((a, b) => {
            const aPinned = Number.isFinite(a.order);
            const bPinned = Number.isFinite(b.order);
            if (aPinned && bPinned && a.order !== b.order)
              return a.order - b.order;
            if (aPinned !== bPinned) return aPinned ? -1 : 1;
            return b.updatedTimestamp - a.updatedTimestamp;
          })
        : normalized;

    return ordered.map((proj, index) => {
      proj.partNo = `AA-${isGitHub ? "GH" : "CV"}-${String(index + 1).padStart(
        2,
        "0"
      )}`;
      return proj;
    });
  };

  const loadProjects = async () => {
    const gh = CONFIG.github;
    const excludeSet = new Set(
      [...(gh.excludeRepos || []), ...(gh.hiddenRepos || [])].map((n) =>
        n.toLowerCase()
      )
    );
    const topicRequired = String(gh.topicFilter || "").trim().toLowerCase();

    setSyncStatus(false, `SYNCING // ${gh.username.toUpperCase()}`);

    try {
      const url = `https://api.github.com/users/${encodeURIComponent(
        gh.username
      )}/repos?sort=updated&per_page=${encodeURIComponent(gh.maxRepos || 100)}`;
      const res = await fetch(url, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const repos = await res.json();
      if (!Array.isArray(repos)) throw new Error("Unexpected payload");

      const filtered = repos.filter((r) => {
        if (!r || r.fork || r.private) return false;
        if (excludeSet.has(String(r.name || "").toLowerCase())) return false;
        if (topicRequired) {
          const topics = Array.isArray(r.topics)
            ? r.topics.map((t) => String(t).toLowerCase())
            : [];
          return topics.includes(topicRequired);
        }
        return true;
      });

      if (filtered.length > 0) {
        state.projects = finalizeProjects(filtered, true);
        setSyncStatus(
          true,
          `SYNCED // ${gh.username} · ${state.projects.length} REPOS`
        );
      } else if (gh.showCvFallbackIfOffline) {
        state.projects = finalizeProjects(CONFIG.fallbackProjects, false);
        setSyncStatus(
          false,
          `CV SHOWCASE // ${state.projects.length} ITEMS`
        );
      } else {
        state.projects = [];
        setSyncStatus(true, "SYNCED // 0 REPOS");
      }
    } catch {
      if (gh.showCvFallbackIfOffline) {
        state.projects = finalizeProjects(CONFIG.fallbackProjects, false);
        setSyncStatus(
          false,
          `OFFLINE CACHE // ${state.projects.length} CV ITEMS`
        );
      } else {
        state.projects = [];
        setSyncStatus(false, "SYNC ERROR // RETRY");
      }
    }

    renderSkillPinout();
    renderProjects();
  };

  /* ---------- Init ---------- */
  const init = () => {
    initTheme();
    initNavigation();
    hydrateStaticContent();
    initEmailCopy();
    initScope();
    initDrawer();

    document.getElementById("clearFilterBtn").addEventListener("click", () => {
      state.activeSubsystem = "all";
      triggerTracePulse();
      renderSkillPinout();
      renderProjects();
    });

    document.getElementById("syncRefreshBtn").addEventListener("click", () => {
      state.thumbCache.clear();
      triggerTracePulse();
      loadProjects();
    });

    loadProjects();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();