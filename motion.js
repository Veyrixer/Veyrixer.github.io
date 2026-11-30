// Movimiento e interacción: titular, cursor, imanes, tiras de fotos, arrastre y estela.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const photo = (id, width) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=70`;
  const onScreen = (node) => {
    const r = node.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  };

  /* ---------- Titular letra a letra ---------- */
  const title = $("h1");
  title.setAttribute("aria-label", "Entra en tu próxima web.");
  let n = 0;
  (function split(node) {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType !== 3) {
        if (child.tagName !== "BR") split(child);
        return;
      }
      const pieces = child.textContent.split(/(\s+)/).filter(Boolean).map((piece) => {
        if (!piece.trim()) return " ";
        const word = Object.assign(document.createElement("span"), { className: "wd" });
        word.setAttribute("aria-hidden", "true");
        [...piece].forEach((letter) => {
          const span = Object.assign(document.createElement("span"), { className: "ch", textContent: letter });
          span.style.setProperty("--i", n++);
          word.append(span);
        });
        return word;
      });
      child.replaceWith(...pieces);
    });
  })(title);

  /* ---------- Cursor y botones magnéticos ---------- */
  if (fine) {
    const cursor = $(".cursor"), label = cursor.firstElementChild;
    let x = 0, y = 0, cx = 0, cy = 0;
    addEventListener("pointermove", (e) => {
      x = e.clientX;
      y = e.clientY;
      const view = !!e.target.closest(".world-card, .strip-row button");
      cursor.classList.toggle("on", !e.target.closest(".lens, textarea, dialog"));
      cursor.classList.toggle("view", view);
      cursor.classList.toggle("hover", !view && !!e.target.closest("a, button, canvas"));
      label.textContent = view ? "Ver ↗" : "";
    });
    document.documentElement.addEventListener("pointerleave", () => cursor.classList.remove("on"));
    addEventListener("scroll", () => { cursor.classList.remove("view"); label.textContent = ""; }, { passive: true });
    (function follow() {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(follow);
    })();

    $$(".btn, .down span, #shape").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.28}px ${(e.clientY - r.top - r.height / 2) * 0.4}px`;
      });
      el.addEventListener("pointerleave", () => (el.style.translate = ""));
    });
  }

  /* ---------- Tiras de fotos: se mueven solas, aceleran con el scroll y se arrastran ---------- */
  // Cada foto abre el concepto indicado por el número
  const sets = [
    [["1501339847302-ac426a4a7cbb", 0], ["1600585154340-be6161a56a0c", 1], ["1517836357463-d25dfeac3438", 2], ["1490481651871-ab68de25d43d", 3], ["1459749411175-04bf5292ceea", 4], ["1414235077428-338989a2e8c0", 5]],
    [["1504674900247-0877df9cc836", 5], ["1492684223066-81342ee5ff30", 4], ["1515562141207-7a88fb7ce338", 3], ["1534438327276-14e5300c3a48", 2], ["1522708323590-d24dbb6b0267", 1], ["1495474472287-4d71bcdd2085", 0]]
  ];
  const rows = [...$$(".strip-row")].map((node, r) => {
    const row = { node, dir: r ? 1 : -1, offset: 0, push: 0, grab: null, start: 0, moved: false, hover: false };
    // La serie se repite para que la cinta no tenga fin
    [0, 1, 2].forEach((copy) => sets[r].forEach(([id, concept]) => {
      const button = Object.assign(document.createElement("button"), { type: "button" });
      button.setAttribute("aria-label", "Abrir concepto");
      if (copy) { button.tabIndex = -1; button.setAttribute("aria-hidden", "true"); }
      button.append(Object.assign(document.createElement("img"), { src: photo(id, 700), alt: "", draggable: false }));
      button.addEventListener("click", () => { if (!row.moved) $$(".world-card")[concept].click(); });
      node.append(button);
    }));
    node.addEventListener("pointerenter", () => (row.hover = true));
    node.addEventListener("pointerleave", () => (row.hover = false));
    node.addEventListener("pointerdown", (e) => {
      Object.assign(row, { grab: e.clientX, start: e.clientX, moved: false, push: 0 });
    });
    addEventListener("pointermove", (e) => {
      if (row.grab === null) return;
      row.push = e.clientX - row.grab;
      row.offset += row.push;
      row.grab = e.clientX;
      if (Math.abs(e.clientX - row.start) > 6) row.moved = true;
    });
    ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, () => (row.grab = null)));
    return row;
  });

  /* ---------- Arrastrar la galería de mundos ---------- */
  const track = $(".track");
  let from = null, dragged = false;
  track.addEventListener("pointerdown", (e) => { from = { x: e.clientX, start: e.clientX }; dragged = false; });
  addEventListener("pointermove", (e) => {
    if (!from) return;
    if (Math.abs(e.clientX - from.start) > 6) { dragged = true; track.classList.add("dragging"); }
    scrollBy({ top: (from.x - e.clientX) * 1.4, behavior: "instant" });
    from.x = e.clientX;
  });
  ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, () => { from = null; track.classList.remove("dragging"); }));
  // Un arrastre no debe abrir la tarjeta
  track.addEventListener("click", (e) => {
    if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; }
  }, true);

  /* ---------- Estela de fotos ---------- */
  const trail = $(".trail");
  const pool = [
    "1506905925346-21bda4d32df4", "1618005182384-a83a8bd57fbe", "1507525428034-b723cf961d3e", "1600607687939-ce8a6c25118c",
    "1523275335684-37898b6baf30", "1470071459604-3b5ec3a7fe05", "1490481651871-ab68de25d43d", "1495474472287-4d71bcdd2085"
  ].map((id) => photo(id, 500));
  let next = 0, last = { x: 0, y: 0 }, touched = 0;
  function drop(x, y) {
    const img = Object.assign(document.createElement("img"), { src: pool[next++ % pool.length], alt: "" });
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    trail.append(img);
    const tilt = Math.random() * 24 - 12;
    img.animate([
      { opacity: 0, scale: 0.4, rotate: `${tilt * 2}deg`, transform: "translateY(0)" },
      { opacity: 1, scale: 1, rotate: `${tilt}deg`, offset: 0.18 },
      { opacity: 1, scale: 1, rotate: `${tilt}deg`, offset: 0.65 },
      { opacity: 0, scale: 0.7, rotate: `${tilt / 2}deg`, transform: "translateY(90px)" }
    ], { duration: 1500, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }).finished.then(() => img.remove());
  }
  ["pointermove", "pointerdown"].forEach((type) => trail.addEventListener(type, (e) => {
    const r = trail.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (type === "pointermove" && Math.hypot(x - last.x, y - last.y) < 90) return;
    last = { x, y };
    touched = performance.now();
    drop(x, y);
  }));
  // Sin interacción, las fotos aparecen solas
  setInterval(() => {
    if (document.hidden || !onScreen(trail) || performance.now() - touched < 1600) return;
    const t = performance.now() / 900;
    drop(trail.clientWidth * (0.5 + Math.sin(t) * 0.34), trail.clientHeight * (0.5 + Math.cos(t * 1.4) * 0.28));
  }, 520);

  /* ---------- Lenguajes en órbita 3D alrededor de Instagram ---------- */
  const orbit = $(".orbit"), skills = [...$$(".skills li")];
  let turn = 0, spin = 0, held = null;
  orbit.addEventListener("pointerdown", (e) => { held = e.clientX; });
  addEventListener("pointermove", (e) => {
    if (held === null) return;
    spin = (e.clientX - held) * 0.008;
    turn += spin;
    held = e.clientX;
  });
  ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, () => (held = null)));
  function drawOrbit() {
    if (held === null) {
      spin *= 0.95;
      const slow = skills.some((s) => s.matches(":hover"));
      turn += (slow ? 0 : 0.007) + spin;
    }
    const rx = Math.min(390, orbit.clientWidth / 2 - 50), ry = 150;
    skills.forEach((skill, i) => {
      const a = turn + (i / skills.length) * Math.PI * 2;
      const depth = (Math.sin(a) + 1) / 2; // 0 al fondo, 1 delante
      skill.style.transform = `translate(${Math.cos(a) * rx}px, ${Math.sin(a) * ry}px) scale(${0.72 + depth * 0.42})`;
      skill.style.opacity = 0.5 + depth * 0.5;
      skill.style.zIndex = depth > 0.5 ? 8 : 1; // por delante o por detrás del logo
    });
  }

  /* ---------- Bucle: barra de progreso y tiras ---------- */
  const progress = $(".progress"), strips = $(".strips");
  let previous = scrollY, velocity = 0;
  (function loop() {
    velocity += (scrollY - previous - velocity) * 0.12;
    previous = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.scale = `${max > 0 ? scrollY / max : 0} 1`;
    if (onScreen(orbit)) drawOrbit();
    if (onScreen(strips)) rows.forEach((row) => {
      if (row.grab === null) {
        row.push *= 0.94;
        const speed = (row.hover ? 0.25 : 1.1) + Math.min(28, Math.abs(velocity) * 0.5);
        row.offset += row.dir * speed + row.push * 0.6;
      }
      const loopWidth = row.node.scrollWidth / 3;
      if (loopWidth) row.offset = (((row.offset % loopWidth) + loopWidth) % loopWidth) - loopWidth;
      const skew = Math.max(-9, Math.min(9, velocity * 0.12 * row.dir));
      row.node.style.transform = `translateX(${row.offset}px) skewX(${skew}deg)`;
    });
    requestAnimationFrame(loop);
  })();
})();
