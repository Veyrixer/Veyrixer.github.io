// Efectos de sonido "woosh" generados en el navegador (sin archivos de audio).
(() => {
  const $ = (s) => document.querySelector(s);
  const toggle = $("#sound");
  const KEY = "veyrixer-sonido";
  let on = true;
  try { on = localStorage.getItem(KEY) !== "off"; } catch {}
  let ctx = null, noise = null, lastPlay = 0;

  // Ruido suave que sirve de base a todos los efectos
  function makeNoise(audio) {
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = buffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      smooth = smooth * 0.55 + (Math.random() * 2 - 1) * 0.45;
      data[i] = smooth;
    }
    return buffer;
  }

  // Un filtro que barre de grave a agudo (o al revés) con entrada y salida suaves
  function whoosh({ from = 300, to = 2400, time = 0.45, volume = 0.22, pan = 0 } = {}) {
    const start = ctx.currentTime;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const side = ctx.createStereoPanner();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + time);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + time * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + time);
    side.pan.setValueAtTime(-pan, start);
    side.pan.linearRampToValueAtTime(pan, start + time);
    source.connect(filter).connect(gain).connect(side).connect(ctx.destination);
    source.start(start);
    source.stop(start + time + 0.05);
  }

  const SOUNDS = {
    hover: { from: 1800, to: 3600, time: 0.14, volume: 0.05 },
    click: { from: 500, to: 3000, time: 0.3, volume: 0.2 },
    open:  { from: 180, to: 2600, time: 0.65, volume: 0.32, pan: 0.5 },
    close: { from: 2400, to: 220, time: 0.45, volume: 0.22, pan: -0.5 },
    shape: { from: 120, to: 1900, time: 0.9, volume: 0.34, pan: 0.7 },
    pass:  { from: 260, to: 1300, time: 0.7, volume: 0.15, pan: -0.6 }
  };

  function play(name) {
    // Hasta que el visitante no interactúa, el navegador no permite sonar
    if (!on || !ctx || ctx.state !== "running") return;
    const now = performance.now();
    if ((name === "hover" || name === "pass") && now - lastPlay < 180) return;
    lastPlay = now;
    whoosh(SOUNDS[name]);
  }

  function unlock() {
    if (!ctx) {
      ctx = new AudioContext();
      noise = makeNoise(ctx);
    }
    if (ctx.state === "suspended") ctx.resume();
  }
  ["pointerdown", "keydown", "touchend"].forEach((t) => addEventListener(t, unlock, { capture: true, passive: true }));

  /* ---------- Botón para silenciar ---------- */
  function paint() {
    toggle.setAttribute("aria-pressed", on);
    toggle.setAttribute("aria-label", on ? "Silenciar sonidos" : "Activar sonidos");
  }
  toggle.addEventListener("click", () => {
    on = !on;
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
    paint();
    unlock();
    // Espera a que el audio arranque la primera vez
    setTimeout(() => play("open"), 60);
  });
  paint();

  /* ---------- Cuándo suena ---------- */
  const INTERACTIVE = "a, button, .skills li, .roles li, .ch";
  document.addEventListener("pointerover", (e) => {
    const target = e.target.closest?.(INTERACTIVE);
    if (target && !target.contains(e.relatedTarget) && e.pointerType === "mouse") play("hover");
  });

  document.addEventListener("click", (e) => {
    const target = e.target.closest?.("a, button");
    if (!target || target === toggle) return;
    const name = target.matches(".world-card, .strip-row button, [data-legal], [data-next], .insta, .handle") ? "open"
      : target.matches("[data-close], [data-legal-close], #cookie-ok") ? "close"
      : target.matches("#shape") ? "shape"
      : "click";
    // En el primer toque el audio puede tardar unos milisegundos en activarse
    if (ctx?.state === "running") play(name);
    else setTimeout(() => play(name), 60);
  }, true);
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("cancel", () => play("close")));

  // Clic en la figura 3D (sin arrastrar)
  let down = null;
  const scene = $("#scene");
  scene.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  scene.addEventListener("pointerup", (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) play("shape");
    else if (down) play("pass");
    down = null;
  });

  // Al cambiar de palabra en el túnel y al llegar a cada sección
  const tunnel = $(".tunnel");
  let step = 0;
  addEventListener("scroll", () => {
    const r = tunnel.getBoundingClientRect();
    if (r.top > 0 || r.bottom < innerHeight) return;
    const next = Math.min(2, Math.floor((-r.top / (r.height - innerHeight)) * 3));
    if (next !== step) { step = next; play("pass"); }
  }, { passive: true });
  const seen = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) play("pass");
  }, { rootMargin: "-45% 0px -45% 0px" });
  document.querySelectorAll(".tunnel, .strips, .worlds, .lens, .trail, #contacto").forEach((s) => seen.observe(s));
})();
