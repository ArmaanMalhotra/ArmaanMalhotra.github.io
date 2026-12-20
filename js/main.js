/* =========================================================
   Shared interactions for every page.
   Each feature checks that its elements exist first.
   ========================================================= */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    let el = $(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  /* ---------- Colour "modes" ---------- */
  const MODES = [
    { id: "night", label: "🌌 Night Launch", msg: "Night Launch mode: the classic." },
    { id: "mars", label: "🔴 Mars Dust", msg: "Mars Dust mode: 38% gravity, 100% vibes." },
    { id: "oxblood", label: "🍷 Oxblood", msg: "Oxblood mode: very 'I own a leather armchair'." },
  ];
  const root = document.documentElement;
  let modeIdx = Math.max(0, MODES.findIndex((m) => m.id === localStorage.getItem("am-mode")));
  function applyMode(i, announce) {
    modeIdx = i;
    const m = MODES[i];
    if (m.id === "night") root.removeAttribute("data-mode");
    else root.setAttribute("data-mode", m.id);
    localStorage.setItem("am-mode", m.id);
    $$(".mode-toggle").forEach((b) => (b.textContent = m.label));
    if (announce) toast(m.msg);
  }
  applyMode(modeIdx, false);
  $$(".mode-toggle").forEach((b) =>
    b.addEventListener("click", () => applyMode((modeIdx + 1) % MODES.length, true))
  );

  /* ---------- Missing-photo placeholders ---------- */
  function fallback(img) {
    const ph = document.createElement("span");
    ph.className = "ph";
    ph.innerHTML = `<span><span class="emoji">${img.dataset.emoji || "📷"}</span><small>${img.dataset.fallback || "photo coming soon"}</small></span>`;
    ph.setAttribute("role", "img");
    ph.setAttribute("aria-label", img.alt);
    img.replaceWith(ph);
  }
  $$("img[data-fallback], img[data-emoji]").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) fallback(img);
    else img.addEventListener("error", () => fallback(img), { once: true });
  });

  /* ---------- Cursor spotlight ---------- */
  if (window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      root.style.setProperty("--mx", e.clientX + "px");
      root.style.setProperty("--my", e.clientY + "px");
    });
  }

  /* ---------- Mobile nav ---------- */
  const navToggle = $(".nav-toggle");
  if (navToggle) {
    navToggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", open);
      navToggle.textContent = open ? "✕" : "☰";
    });
    $$(".side-nav a").forEach((a) =>
      a.addEventListener("click", () => {
        document.body.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.textContent = "☰";
      })
    );
  }

  /* ---------- Active section in nav + reveal on scroll ---------- */
  if ("IntersectionObserver" in window) {
    const navLinks = $$(".side-nav a[href^='#']");
    const sectionObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    $$("main section[id]").forEach((s) => sectionObs.observe(s));

    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("visible");
          $$("[data-count]", en.target).forEach(countUp);
          revealObs.unobserve(en.target);
        });
      },
      { threshold: 0.15 }
    );
    $$(".reveal").forEach((el) => revealObs.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("visible"));
    $$("[data-count]").forEach(countUp);
  }

  /* ---------- Counters ---------- */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    const target = parseFloat(el.dataset.count);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const fmt = (v) => prefix + Math.round(v).toLocaleString("en-US") + suffix;
    if (reduceMotion) { el.textContent = fmt(target); return; }
    const dur = 1600;
    const t0 = performance.now();
    (function tick(now) {
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(target * eased);
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Typewriter roles ---------- */
  const tw = $("#typewriter");
  if (tw) {
    const roles = [
      "astrophysicist-in-training",
      "ex-pet-shop CEO",
      "VC club board member",
      "amateur boxer",
      "poker 'strategist'",
      "spreadsheet enjoyer",
      "Londoner in Chicago",
    ];
    const textEl = $(".tw-text", tw);
    if (reduceMotion) {
      textEl.textContent = roles[0];
    } else {
      let r = 0, i = 0, deleting = false;
      (function loop() {
        const word = roles[r];
        textEl.textContent = word.slice(0, i);
        let delay = deleting ? 35 : 75;
        if (!deleting && i === word.length) { deleting = true; delay = 1600; }
        else if (deleting && i === 0) { deleting = false; r = (r + 1) % roles.length; delay = 300; }
        else i += deleting ? -1 : 1;
        setTimeout(loop, delay);
      })();
    }
  }

  /* ---------- Thought bubble ---------- */
  const bubble = $("#thought-bubble");
  if (bubble && window.THOUGHTS) {
    const txt = $(".bubble-text", bubble);
    let last = -1;
    const show = () => {
      let i;
      do { i = Math.floor(Math.random() * THOUGHTS.length); } while (i === last && THOUGHTS.length > 1);
      last = i;
      txt.textContent = THOUGHTS[i].text;
    };
    show();
    bubble.addEventListener("click", show);
  }

  /* ---------- Avatar wobble quips ---------- */
  const avatar = $(".avatar");
  if (avatar) {
    avatar.addEventListener("click", () =>
      toast(pick(["Yes, that's me.", "Photo taken before the E&M midterm.", "Best side, obviously.", "Stop poking me 🥊"]))
    );
  }

  /* ---------- Flight log expand ---------- */
  $$(".log-head").forEach((head) =>
    head.addEventListener("click", () => {
      const item = head.closest(".log-item");
      const open = item.classList.toggle("open");
      head.setAttribute("aria-expanded", open);
    })
  );

  /* ---------- Flip cards ---------- */
  $$(".card").forEach((card) => {
    const flip = () => {
      card.classList.toggle("flipped");
      card.setAttribute("aria-pressed", card.classList.contains("flipped"));
    };
    card.addEventListener("click", flip);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
    });
  });

  /* ---------- Asteroid-mining quiz ---------- */
  const quiz = $("#quiz");
  if (quiz) {
    const Q = [
      {
        q: "An asteroid worth $10 quintillion floats by. You…",
        a: [["Buy it. Obviously.", 2], ["Ask about the shipping costs", 3], ["Wait for the Series B", 1]],
      },
      {
        q: "What's the biggest risk in asteroid mining?",
        a: [["Launch costs", 3], ["Crashing the platinum price", 3], ["Space pirates", 1]],
      },
      {
        q: "How long would you wait for a return?",
        a: [["Next quarter", 0], ["About 20 years", 3], ["I'm immortal, so forever", 2]],
      },
    ];
    const qEl = $(".quiz-q", quiz), optEl = $(".quiz-options", quiz), prog = $(".quiz-progress", quiz), verdict = $(".verdict", quiz);
    let step = 0, score = 0;
    function render() {
      verdict.textContent = "";
      if (step >= Q.length) {
        qEl.textContent = "Mission analysis complete.";
        prog.textContent = `Score: ${score}/9`;
        verdict.textContent =
          score >= 8 ? "You are qualified to write a 40,000-word dissertation on this. Trust me, I know. 🪨"
          : score >= 5 ? "Cautiously bullish. Like every VC on a Tuesday. 📈"
          : "Maybe stick to index funds. The asteroids will understand. 🛰️";
        optEl.innerHTML = "";
        const again = document.createElement("button");
        again.textContent = "Retake the quiz";
        again.addEventListener("click", () => { step = 0; score = 0; render(); });
        optEl.appendChild(again);
        return;
      }
      const cur = Q[step];
      qEl.textContent = cur.q;
      prog.textContent = `Question ${step + 1} of ${Q.length}`;
      optEl.innerHTML = "";
      cur.a.forEach(([label, pts]) => {
        const b = document.createElement("button");
        b.textContent = label;
        b.addEventListener("click", () => { score += pts; step++; render(); });
        optEl.appendChild(b);
      });
    }
    render();
  }

  /* ---------- Poker hand ---------- */
  const pokerBtn = $("#poker-btn");
  if (pokerBtn) {
    const handEl = $("#hand"), result = $("#poker-result");
    const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
    const SUITS = ["♠", "♥", "♦", "♣"];
    function evaluate(cards) {
      const vals = cards.map((c) => RANKS.indexOf(c.r)).sort((a, b) => a - b);
      const counts = Object.values(vals.reduce((m, v) => ((m[v] = (m[v] || 0) + 1), m), {})).sort((a, b) => b - a);
      const flush = cards.every((c) => c.s === cards[0].s);
      const uniq = [...new Set(vals)];
      const straight = uniq.length === 5 && (vals[4] - vals[0] === 4 || vals.join() === "0,1,2,3,12");
      if (straight && flush) return "Straight flush. Screenshot this, it'll never happen again.";
      if (counts[0] === 4) return "Four of a kind. Statistically, you're cheating.";
      if (counts[0] === 3 && counts[1] === 2) return "Full house. Mortgage-free, too.";
      if (flush) return "Flush. Very classy.";
      if (straight) return "Straight. Like my A-Level grades.";
      if (counts[0] === 3) return "Three of a kind. Solid.";
      if (counts[0] === 2 && counts[1] === 2) return "Two pair. Respectable.";
      if (counts[0] === 2) return "One pair. It's something.";
      return "High card. A true bluffer's hand.";
    }
    pokerBtn.addEventListener("click", () => {
      const deck = RANKS.flatMap((r) => SUITS.map((s) => ({ r, s })));
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const hand = deck.slice(0, 5);
      handEl.innerHTML = hand
        .map((c, i) => {
          const red = c.s === "♥" || c.s === "♦";
          return `<div class="playing-card${red ? " red" : ""}" style="animation-delay:${i * 80}ms" aria-label="${c.r} of ${c.s}"><span>${c.r}${c.s}</span><span class="br">${c.r}${c.s}</span></div>`;
        })
        .join("");
      result.textContent = `${evaluate(hand)} Armaan would've gone all-in anyway.`;
      pokerBtn.textContent = "Deal again";
    });
  }

  /* ---------- Boxing glove ---------- */
  const glove = $("#glove");
  if (glove) {
    const bag = $("#bag"), countEl = $("#punch-count"), msg = $("#punch-msg");
    let punches = 0;
    const milestones = {
      1: "Jab! Nice.",
      5: "Combo! DofE-level discipline.",
      10: "Ten hits. The bag wants a lawyer.",
      25: "Okay, Rocky. Easy.",
      50: "50 punches. Are you procrastinating?",
      100: "100. You are definitely procrastinating. Respect.",
    };
    glove.addEventListener("click", () => {
      punches++;
      countEl.textContent = punches;
      glove.classList.remove("punch"); bag.classList.remove("hit");
      void glove.offsetWidth; // restart animations
      glove.classList.add("punch"); bag.classList.add("hit");
      if (milestones[punches]) msg.textContent = milestones[punches];
    });
  }

  /* ---------- Memes ---------- */
  function memeHTML(m) {
    const media = m.src
      ? `<img src="${m.src}" alt="${m.alt || m.top || "meme"}" loading="lazy">`
      : `<div class="scene anim-${m.anim || "float"}" style="--meme-bg:${m.bg || "#3a1d5c"}"><span>${m.scene}</span></div>`;
    return `${media}<div class="top">${m.top || ""}</div><div class="bottom">${m.bottom || ""}</div>`;
  }
  window.memeHTML = memeHTML;

  const memeBtn = $("#meme-btn");
  if (memeBtn && window.MEMES) {
    const slot = $("#meme-slot");
    let last = -1;
    const show = () => {
      let i;
      do { i = Math.floor(Math.random() * MEMES.length); } while (i === last && MEMES.length > 1);
      last = i;
      slot.innerHTML = `<figure class="meme">${memeHTML(MEMES[i])}</figure>`;
    };
    show();
    memeBtn.addEventListener("click", show);
  }

  /* ---------- GIF wall page ---------- */
  const wall = $("#gif-wall");
  if (wall && window.MEMES) {
    const lightbox = $("#lightbox");
    wall.innerHTML = MEMES.map(
      (m, i) => `<button class="meme" data-i="${i}" aria-label="Enlarge: ${m.top} — ${m.bottom}">${memeHTML(m)}</button>`
    ).join("");
    wall.addEventListener("click", (e) => {
      const b = e.target.closest(".meme");
      if (!b || !lightbox) return;
      lightbox.innerHTML = `<div class="meme">${memeHTML(MEMES[b.dataset.i])}</div>`;
      lightbox.showModal();
    });
    lightbox?.addEventListener("click", () => lightbox.close());
  }

  /* ---------- Thoughts page ---------- */
  const tList = $("#thought-list");
  if (tList && window.THOUGHTS) {
    const fmtDate = (d) =>
      new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const render = (arr) => {
      tList.innerHTML = arr
        .map(
          (t, i) =>
            `<li style="animation-delay:${i * 40}ms"><span class="mood" aria-hidden="true">${t.mood}</span><time datetime="${t.date}">${fmtDate(t.date)}</time><p>${t.text}</p></li>`
        )
        .join("");
    };
    render(THOUGHTS);
    $("#shuffle-btn")?.addEventListener("click", () => {
      const copy = [...THOUGHTS];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      render(copy);
      toast(pick(["Thoughts shuffled. Still no coherent narrative.", "Reorganised my brain. Same contents.", "Shuffled. Chronology is a social construct."]));
    });
  }

  /* ---------- Peekers ---------- */
  $$(".peeker").forEach((p) => {
    const tip = document.createElement("span");
    tip.className = "peeker-tip";
    tip.textContent = p.dataset.tip;
    p.after(tip);
    p.addEventListener("click", () => {
      tip.classList.add("show");
      setTimeout(() => tip.classList.remove("show"), 2200);
    });
  });

  /* ---------- Meteor shower easter egg ---------- */
  function meteorShower() {
    toast("☄️ Meteor shower unlocked. You found the secret!");
    if (reduceMotion) return;
    for (let i = 0; i < 45; i++) {
      const m = document.createElement("div");
      m.className = "meteor";
      m.style.left = Math.random() * 140 + "vw";
      m.style.animationDuration = 0.9 + Math.random() * 1.4 + "s";
      m.style.animationDelay = Math.random() * 1.8 + "s";
      document.body.appendChild(m);
      m.addEventListener("animationend", () => m.remove());
    }
  }

  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kPos = 0;
  window.addEventListener("keydown", (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = key === KONAMI[kPos] ? kPos + 1 : key === KONAMI[0] ? 1 : 0;
    if (kPos === KONAMI.length) { kPos = 0; meteorShower(); }
  });

  const logo = $(".name");
  if (logo) {
    let clicks = 0, timer;
    logo.addEventListener("click", () => {
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(() => (clicks = 0), 600);
      if (clicks === 3) { clicks = 0; meteorShower(); }
    });
  }

  /* ---------- Footer year ---------- */
  $$(".year").forEach((y) => (y.textContent = new Date().getFullYear()));

  /* ---------- Console hello for the nosy ---------- */
  console.log(
    "%c👋 Hey, fellow nerd. Try the Konami code (↑↑↓↓←→←→BA) or triple-click my name.",
    "color:#e0a84f;font-size:14px;font-family:monospace"
  );
})();
