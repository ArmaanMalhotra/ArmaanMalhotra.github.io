/* =========================================================
   Launch pad: canvas starfield + rocket launch state machine
   States: idle → countdown → ignition → ascent → done → idle
           (2nd launch: countdown → misfire → idle)
   ========================================================= */
(() => {
  const canvas = document.getElementById("launch-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const wrap = canvas.parentElement;
  const btn = document.getElementById("launch-btn");
  const statusEl = document.getElementById("launch-status");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0, H = 0, dpr = 1;
  let stars = [];
  let particles = [];
  let shooting = null;
  let mouse = { x: 0.5, y: 0.5 };

  let state = "idle";
  let stateStart = 0;
  let launches = 0;
  let hasScrolled = false;

  const rocket = { x: 0, y: 0, vy: 0, tilt: 0, scale: 1, visible: true };
  let starDrift = 0;

  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ---------- Setup ---------- */
  function groundY() {
    return H - Math.max(28, H * 0.08);
  }

  function padX() {
    return W < 560 ? W * 0.66 : W * 0.6;
  }

  function resetRocket() {
    rocket.x = padX();
    rocket.y = groundY();
    rocket.vy = 0;
    rocket.tilt = 0;
    rocket.visible = true;
    rocket.scale = Math.max(0.7, Math.min(1.25, H / 430));
  }

  function makeStars() {
    const count = Math.round((W * H) / 2600);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.3 + 0.2,
      depth: Math.random() * 0.9 + 0.1,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 2 + 0.5,
      hue: Math.random() < 0.15 ? "255,210,150" : Math.random() < 0.1 ? "170,200,255" : "255,255,255",
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeStars();
    if (state === "idle" || state === "done") resetRocket();
    if (state === "done") rocket.visible = false;
    if (reduceMotion) draw(0);
  }

  function setState(s, now) {
    state = s;
    stateStart = now;
  }

  function say(text) {
    statusEl.textContent = text;
  }

  /* ---------- Particles ---------- */
  function emit(type, n) {
    const s = rocket.scale;
    const baseX = rocket.x + Math.sin(rocket.tilt) * 0;
    const baseY = rocket.y + 4 * s;
    for (let i = 0; i < n; i++) {
      if (type === "flame") {
        particles.push({
          type, x: baseX + (Math.random() - 0.5) * 10 * s, y: baseY,
          vx: (Math.random() - 0.5) * 1.2, vy: Math.random() * 4 + 3,
          life: 0, max: 18 + Math.random() * 14, r: (Math.random() * 4 + 3) * s,
        });
      } else {
        const onGround = rocket.y > groundY() - 60;
        particles.push({
          type, x: baseX + (Math.random() - 0.5) * 16 * s, y: onGround ? groundY() - 4 : baseY + 10,
          vx: (Math.random() - 0.5) * (onGround ? 5 : 1.5), vy: onGround ? -Math.random() * 1.2 : Math.random() * 1.5,
          life: 0, max: 70 + Math.random() * 60, r: (Math.random() * 8 + 6) * s,
        });
      }
    }
  }

  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      if (p.type === "smoke") {
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.r += 0.35;
        if (p.y > groundY() - 2) { p.y = groundY() - 2; p.vy = -Math.abs(p.vy) * 0.3; }
      } else {
        if (p.y > groundY()) { p.y = groundY(); p.vy = 0; p.vx = (Math.random() - 0.5) * 6; }
      }
      if (p.life > p.max) particles.splice(i, 1);
    }
    if (particles.length > 900) particles.splice(0, particles.length - 900);
  }

  function drawParticles() {
    for (const p of particles) {
      const k = 1 - p.life / p.max;
      if (p.type === "flame") {
        const g = Math.floor(120 + 135 * k);
        ctx.fillStyle = `rgba(255,${g},${Math.floor(60 * k)},${0.85 * k})`;
      } else {
        ctx.fillStyle = `rgba(190,185,200,${0.22 * k})`;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (p.type === "flame" ? k + 0.3 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------- Drawing ---------- */
  function drawStars(t) {
    const ox = (mouse.x - 0.5) * 14;
    const oy = (mouse.y - 0.5) * 10;
    for (const s of stars) {
      const tw = reduceMotion ? 0.8 : 0.55 + 0.45 * Math.sin(t * 0.001 * s.speed + s.phase);
      let y = (s.y + starDrift * s.depth) % H;
      if (y < 0) y += H;
      ctx.fillStyle = `rgba(${s.hue},${tw * (0.4 + s.depth * 0.6)})`;
      ctx.beginPath();
      ctx.arc(s.x + ox * s.depth, y + oy * s.depth, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // occasional shooting star
    if (!reduceMotion && !shooting && Math.random() < 0.004) {
      shooting = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.4, life: 0 };
    }
    if (shooting) {
      shooting.life++;
      const len = 80;
      const x = shooting.x + shooting.life * 9;
      const y = shooting.y + shooting.life * 4;
      const grad = ctx.createLinearGradient(x - len, y - len * 0.45, x, y);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(1, "rgba(255,240,210,0.9)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - len, y - len * 0.45);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (shooting.life > 40) shooting = null;
    }
  }

  function drawMoon() {
    const x = W * 0.16, y = H * 0.55, r = Math.min(W, H) * 0.07;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
    g.addColorStop(0, "rgba(240,225,200,0.9)");
    g.addColorStop(1, "rgba(170,150,130,0.75)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y + starDrift * 0.15, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(120,100,90,0.35)";
    [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.12], [-0.05, 0.35, 0.1]].forEach(([dx, dy, rr]) => {
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r + starDrift * 0.15, rr * r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawGround() {
    const gy = groundY() + Math.max(0, starDrift * 0.6);
    if (gy > H + 10) return;
    const g = ctx.createLinearGradient(0, gy, 0, H);
    g.addColorStop(0, "#1b1424");
    g.addColorStop(1, "#0a0710");
    ctx.fillStyle = g;
    ctx.fillRect(0, gy, W, H - gy + 2);

    // launch tower
    const s = rocket.scale;
    const tx = padX() - 42 * s;
    ctx.strokeStyle = "rgba(224,168,79,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, gy);
    ctx.lineTo(tx, gy - 140 * s);
    ctx.moveTo(tx - 10 * s, gy);
    ctx.lineTo(tx - 10 * s, gy - 140 * s);
    for (let i = 0; i < 7; i++) {
      const y1 = gy - i * 20 * s;
      ctx.moveTo(tx - 10 * s, y1);
      ctx.lineTo(tx, y1 - 20 * s);
    }
    ctx.stroke();
    // blinking light on top
    const blink = Math.floor(performance.now() / 600) % 2 === 0;
    ctx.fillStyle = blink ? "#ff5c5c" : "rgba(255,92,92,0.25)";
    ctx.beginPath();
    ctx.arc(tx - 5 * s, gy - 146 * s, 3, 0, Math.PI * 2);
    ctx.fill();

    // pad
    ctx.fillStyle = "#2c2236";
    ctx.fillRect(padX() - 34 * s, gy - 4, 68 * s, 6);

    // tiny label
    ctx.fillStyle = "rgba(154,160,184,0.7)";
    ctx.font = `${Math.round(10 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = "right";
    if (W >= 560) ctx.fillText("PAD 39-AM", tx - 18 * s, gy + 16);
    ctx.textAlign = "left";
  }

  function drawRocket(t, thrusting) {
    if (!rocket.visible) return;
    const s = rocket.scale;
    ctx.save();
    ctx.translate(rocket.x, rocket.y);
    ctx.rotate(rocket.tilt);
    ctx.scale(s, s);

    // flame core (drawn under the rocket)
    if (thrusting) {
      const flick = 1 + Math.sin(t * 0.05) * 0.15 + Math.random() * 0.15;
      const g = ctx.createLinearGradient(0, 0, 0, 60 * flick);
      g.addColorStop(0, "rgba(255,250,220,0.95)");
      g.addColorStop(0.35, "rgba(255,180,60,0.9)");
      g.addColorStop(1, "rgba(255,90,40,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.quadraticCurveTo(0, 70 * flick, 10, -4);
      ctx.closePath();
      ctx.fill();
    }

    const accent = css("--accent-2") || "#ff7a3d";
    const fin = css("--tint-b") || "#5c1a2b";

    // fins
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-14, -30); ctx.lineTo(-30, -2); ctx.lineTo(-14, -8); ctx.closePath();
    ctx.moveTo(14, -30); ctx.lineTo(30, -2); ctx.lineTo(14, -8); ctx.closePath();
    ctx.fill();

    // nozzle
    ctx.fillStyle = "#3a3346";
    ctx.beginPath();
    ctx.moveTo(-9, -8); ctx.lineTo(9, -8); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.closePath();
    ctx.fill();

    // body
    const body = ctx.createLinearGradient(-14, 0, 14, 0);
    body.addColorStop(0, "#cfc6b6");
    body.addColorStop(0.45, "#fbf6ec");
    body.addColorStop(1, "#a9a091");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(-14, -82);
    ctx.quadraticCurveTo(-13, -112, 0, -128);
    ctx.quadraticCurveTo(13, -112, 14, -82);
    ctx.lineTo(14, -8);
    ctx.closePath();
    ctx.fill();

    // nose cone
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-11.5, -100);
    ctx.quadraticCurveTo(-8, -118, 0, -128);
    ctx.quadraticCurveTo(8, -118, 11.5, -100);
    ctx.closePath();
    ctx.fill();

    // stripe
    ctx.fillStyle = fin;
    ctx.fillRect(-14, -30, 28, 5);

    // window
    ctx.fillStyle = "#e0a84f";
    ctx.beginPath(); ctx.arc(0, -70, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0b0f1f";
    ctx.beginPath(); ctx.arc(0, -70, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath(); ctx.arc(-2, -72, 1.6, 0, Math.PI * 2); ctx.fill();

    // initials
    ctx.fillStyle = "#5c1a2b";
    ctx.font = "bold 8px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("AM", 0, -45);

    ctx.restore();
  }

  function drawCountdown(n, progress) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = Math.min(W, H) * 0.28 * (1.15 - progress * 0.3);
    ctx.font = `700 ${size}px Fraunces, Georgia, serif`;
    ctx.fillStyle = `rgba(224,168,79,${1 - progress * 0.85})`;
    ctx.fillText(String(n), W * 0.42, H * 0.52);
    ctx.restore();
  }

  /* ---------- Main loop ---------- */
  let raf = null;
  let running = false;

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    drawStars(now);
    drawMoon();
    drawGround();

    const elapsed = now - stateStart;
    let thrusting = false;

    if (state === "idle") {
      if (Math.random() < 0.08) emit("smoke", 1); // gentle venting
    } else if (state === "countdown") {
      const n = 3 - Math.floor(elapsed / 1000);
      if (n <= 0) {
        if (launches % 2 === 0) {
          setState("misfire", now);
          say("Ignition…?");
        } else {
          setState("ignition", now);
          say("Ignition! 🔥");
          wrap.classList.add("shake");
        }
      } else {
        drawCountdown(n, (elapsed % 1000) / 1000);
        if (n === 1) emit("smoke", 2);
      }
    } else if (state === "ignition") {
      thrusting = true;
      emit("flame", 6);
      emit("smoke", 5);
      rocket.y = groundY() + Math.sin(now * 0.1) * 0.8;
      if (elapsed > 900) {
        setState("ascent", now);
        say("Liftoff! We have liftoff. 🚀");
      }
    } else if (state === "ascent") {
      thrusting = true;
      rocket.vy = Math.min(rocket.vy + 0.12, 14);
      rocket.y -= rocket.vy;
      rocket.tilt = Math.sin(now * 0.002) * 0.03 + Math.min(0.12, elapsed / 30000);
      starDrift += rocket.vy * 0.5;
      emit("flame", 5);
      if (rocket.y > groundY() - 120) emit("smoke", 4);
      else emit("smoke", 1);
      if (elapsed > 1600) wrap.classList.remove("shake");
      if (rocket.y < -180) {
        rocket.visible = false;
        setState("done", now);
        say("Orbit achieved. Payload: one (1) undergrad. 🛰️");
        if (!hasScrolled) {
          hasScrolled = true;
          setTimeout(() => {
            const about = document.getElementById("about");
            if (about) about.scrollIntoView({ behavior: "smooth" });
          }, 1300);
        }
      }
    } else if (state === "misfire") {
      // sputter, hop, wobble, give up
      if (elapsed < 1400) {
        if (Math.random() < 0.25) { emit("flame", 3); emit("smoke", 4); }
        rocket.y = groundY() - Math.max(0, Math.sin(elapsed / 1400 * Math.PI)) * 22;
        rocket.tilt = Math.sin(elapsed * 0.02) * 0.18;
        thrusting = Math.random() < 0.3;
      } else {
        rocket.y = groundY();
        rocket.tilt *= 0.9;
        if (elapsed > 1400 && elapsed < 1450) say("Houston, we have a problem. 😬");
        if (elapsed > 3000 && elapsed < 3050) say("Update: an intern assembled this one. Try again?");
        if (elapsed > 3200) {
          rocket.tilt = 0;
          setState("idle", now);
          btn.disabled = false;
          btn.innerHTML = "<span aria-hidden='true'>🔁</span> Try again";
        }
      }
    } else if (state === "done") {
      starDrift += Math.max(0, 6 - elapsed / 300);
      if (elapsed > 2600) {
        starDrift = 0;
        resetRocket();
        setState("idle", now);
        btn.disabled = false;
        btn.innerHTML = "<span aria-hidden='true'>🚀</span> Launch again";
        say("New rocket rolled out. Budget: questionable.");
      }
    }

    updateParticles();
    drawParticles();
    drawRocket(now, thrusting);

    if (running) raf = requestAnimationFrame(draw);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    raf = requestAnimationFrame(draw);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
  }

  /* ---------- Controls ---------- */
  btn.addEventListener("click", () => {
    if (state !== "idle") return;
    launches++;
    if (reduceMotion) {
      say(launches % 2 === 0
        ? "Houston, we have a problem. (Quietly, because you prefer reduced motion.)"
        : "Launched. Very calmly. 🚀 (reduced motion is on)");
      document.getElementById("about")?.scrollIntoView();
      return;
    }
    btn.disabled = true;
    btn.textContent = "T-minus…";
    say(launches === 1 ? "All systems go. Probably." : launches % 2 === 0 ? "Rocket #" + launches + ". What could go wrong?" : "Fine, a working one this time.");
    setState("countdown", performance.now());
  });

  canvas.addEventListener("click", (e) => {
    // click the rocket itself for a little wobble
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (state === "idle" && Math.abs(x - rocket.x) < 30 * rocket.scale && y < rocket.y && y > rocket.y - 130 * rocket.scale) {
      say(["Hey! Hands off the hardware.", "That tickles.", "Please use the big button.", "Fingerprints on the heat shield. Great."][Math.floor(Math.random() * 4)]);
      let n = 0;
      const wob = setInterval(() => {
        rocket.tilt = Math.sin(n * 0.9) * 0.15 * (1 - n / 16);
        if (++n > 16) { clearInterval(wob); rocket.tilt = 0; }
      }, 30);
    }
  });

  wrap.addEventListener("pointermove", (e) => {
    const rect = wrap.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) / rect.width;
    mouse.y = (e.clientY - rect.top) / rect.height;
  });

  window.addEventListener("resize", resize);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? start() : stop()));
    }).observe(wrap);
  } else {
    start();
  }

  resize();
  resetRocket();
  if (reduceMotion) draw(0);
})();
