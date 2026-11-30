// Efectos: túnel 3D, galería horizontal, lupa de color y nombre en partículas.
(() => {
  const calm = document.documentElement.classList.contains("calm");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const progress = (section) => {
    const r = section.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };

  /* ---------- Túnel de fotos ---------- */
  const tunnel = document.querySelector(".tunnel");
  const world = tunnel.querySelector(".world");
  const photos = [...world.children];
  const words = tunnel.querySelectorAll(".word");
  const depth = tunnel.querySelector(".depth");
  // Posición lateral y vertical de cada foto (en % de la pantalla), alrededor del centro
  const spots = [[-27, -16], [27, 12], [-23, 22], [25, -22], [-31, 3], [30, 4], [-16, -26], [18, 24], [-29, 18], [24, -12], [-24, -18], [26, 18]];
  const GAP = 520;

  /* ---------- Galería horizontal ---------- */
  const gallery = document.querySelector(".worlds");
  const track = gallery.querySelector(".track");
  const cards = [...track.children];
  let travel = 0;
  function measure() {
    if (calm) return;
    travel = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    gallery.style.height = `${travel + innerHeight}px`;
  }

  let target = 0, shown = 0;
  function drawTunnel(p) {
    const move = p * (photos.length * GAP + 300);
    photos.forEach((img, i) => {
      const z = move - i * GAP - 250;
      const [x, y] = spots[i % spots.length];
      const opacity = clamp((z + 3600) / 1600) * clamp((720 - z) / 420);
      img.style.opacity = opacity;
      img.style.visibility = opacity ? "visible" : "hidden";
      img.style.transform = `translate(-50%, -50%) translate3d(${x}vw, ${y}vh, ${z}px) rotateY(${-x * 0.35}deg)`;
    });
    words.forEach((word, i) => {
      const local = (p - i / words.length) * words.length; // 0..1 mientras le toca
      const visible = local >= 0 && local <= 1;
      const fadeIn = i === 0 ? 1 : clamp(local * 4);
      const fadeOut = i === words.length - 1 ? 1 : clamp((1 - local) * 4);
      word.style.opacity = visible ? fadeIn * fadeOut : 0;
      word.style.scale = 0.85 + clamp(local) * 0.3;
    });
    depth.style.scale = `${p} 1`;
  }

  function drawGallery() {
    const p = progress(gallery);
    track.style.transform = `translate3d(${-p * travel}px, 0, 0)`;
    const middle = innerWidth / 2;
    cards.forEach((card) => {
      const r = card.getBoundingClientRect();
      const off = Math.max(-1.4, Math.min(1.4, (r.left + r.width / 2 - middle) / innerWidth));
      card.firstElementChild.style.transform = `translateX(${off * -7}%) scale(1.18)`;
      card.style.transform = `perspective(1400px) rotateY(${off * -14}deg)`;
    });
  }

  if (!calm) {
    // El avance se suaviza para que el recorrido se sienta fluido
    (function frame() {
      target = progress(tunnel);
      const r = tunnel.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        shown += (target - shown) * 0.09;
        drawTunnel(shown);
      } else shown = target;
      const g = gallery.getBoundingClientRect();
      if (g.bottom > 0 && g.top < innerHeight) drawGallery();
      requestAnimationFrame(frame);
    })();
    new ResizeObserver(measure).observe(track);
    addEventListener("resize", measure);
    measure();
    // Con teclado: desplazar la página hasta la tarjeta enfocada
    cards.forEach((card, i) => card.addEventListener("focus", () => {
      if (!card.matches(":focus-visible")) return;
      scrollTo({ top: gallery.offsetTop + (i / (cards.length - 1)) * travel, behavior: "instant" });
    }));
  }

  if (fine && !calm) {
    const tag = document.querySelector(".cursor-tag");
    addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      world.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
      tag.style.translate = `${e.clientX}px ${e.clientY}px`;
      tag.classList.toggle("on", !!e.target.closest(".world-card"));
    });
    addEventListener("scroll", () => tag.classList.remove("on"), { passive: true });
    track.addEventListener("click", () => tag.classList.remove("on"));
  }

  /* ---------- Lupa de color ---------- */
  const lens = document.querySelector(".lens");
  let used = false;
  const aim = (x, y) => {
    lens.style.setProperty("--x", `${x}px`);
    lens.style.setProperty("--y", `${y}px`);
  };
  ["pointermove", "pointerdown"].forEach((type) => lens.addEventListener(type, (e) => {
    used = true;
    const r = lens.getBoundingClientRect();
    aim(e.clientX - r.left, e.clientY - r.top);
  }));
  lens.addEventListener("pointerleave", () => (used = false));
  if (!calm) (function drift(time = 0) {
    // Sin cursor encima, la lupa se pasea sola
    if (!used) aim(lens.clientWidth * (0.5 + Math.sin(time / 1700) * 0.28), lens.clientHeight * (0.5 + Math.cos(time / 1300) * 0.2));
    requestAnimationFrame(drift);
  })();

  /* ---------- Nombre hecho de partículas ---------- */
  const canvas = document.getElementById("wordmark");
  const ctx = canvas.getContext("2d");
  const pointer = { x: -9999, y: -9999 };
  let dots = [], width = 0, height = 0, raf = 0, visible = false;

  function build() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;

    // Se dibuja el nombre fuera de pantalla y se toma un punto cada pocos píxeles
    const off = document.createElement("canvas");
    off.width = width;
    off.height = height;
    const o = off.getContext("2d", { willReadFrequently: true });
    const parts = [
      ["Veyri", "800 100px Manrope", "#ffffff"],
      ["x", "italic 600 108px 'Playfair Display'", "#d8ff55"],
      ["er", "800 100px Manrope", "#ffffff"]
    ];
    const total = parts.reduce((sum, [text, font]) => { o.font = font; return sum + o.measureText(text).width + 3; }, 0);
    const scale = Math.min((width * 0.96) / total, height / 135);
    o.setTransform(scale, 0, 0, scale, (width - total * scale) / 2, height / 2 + 24 * scale);
    let x = 0;
    parts.forEach(([text, font, color]) => {
      o.font = font;
      o.fillStyle = color;
      o.fillText(text, x, 0);
      x += o.measureText(text).width + 3;
    });

    const data = o.getImageData(0, 0, width, height).data;
    const step = width < 600 ? 2 : 5;
    dots = [];
    for (let py = 0; py < height; py += step) {
      for (let px = 0; px < width; px += step) {
        const i = (py * width + px) * 4;
        if (data[i + 3] < 140) continue;
        dots.push({
          tx: px, ty: py, z: Math.random(),
          x: calm ? px : Math.random() * width, y: calm ? py : Math.random() * height,
          vx: 0, vy: 0, size: step * 0.66,
          color: data[i + 2] < 160 ? "#d8ff55" : "#ffffff"
        });
      }
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint(0);
  }

  function paint(time) {
    ctx.clearRect(0, 0, width, height);
    for (const d of dots) {
      let size = d.size;
      if (!calm) {
        const dx = d.x - pointer.x, dy = d.y - pointer.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < 110) {
          const push = (1 - dist / 110) * (3 + d.z * 4);
          d.vx += (dx / dist) * push;
          d.vy += (dy / dist) * push;
        }
        d.vx = (d.vx + (d.tx - d.x) * 0.035) * 0.84;
        d.vy = (d.vy + (d.ty + Math.sin(time * 0.002 + d.tx * 0.018) * 3 - d.y) * 0.035) * 0.84;
        d.x += d.vx;
        d.y += d.vy;
        // Las partículas desplazadas crecen: sensación de profundidad
        size = d.size * (1 + Math.min(1.6, Math.hypot(d.x - d.tx, d.y - d.ty) / 45) * d.z);
      }
      ctx.fillStyle = d.color;
      ctx.fillRect(d.x - size / 2, d.y - size / 2, size, size);
    }
  }

  function loop(time) {
    paint(time);
    raf = visible && !calm ? requestAnimationFrame(loop) : 0;
  }

  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  };
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", (e) => {
    move(e);
    if (!calm) for (const d of dots) { d.vx += (Math.random() - 0.5) * 38; d.vy += (Math.random() - 0.5) * 38; }
  });
  ["pointerleave", "pointercancel"].forEach((t) => canvas.addEventListener(t, () => (pointer.x = pointer.y = -9999)));

  Promise.all([
    document.fonts.load("800 100px Manrope"),
    document.fonts.load("italic 600 100px 'Playfair Display'")
  ]).catch(() => {}).then(() => {
    new ResizeObserver(build).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }).observe(canvas);
  });
})();
