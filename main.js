// Fotografías (Unsplash), galería de conceptos, visor a pantalla completa y contacto.
(() => {
  const $ = (s) => document.querySelector(s);
  const calm = document.documentElement.classList.contains("calm");
  const photo = (id, width = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

  /* ---------- Fotos del túnel ---------- */
  [
    "1600585154340-be6161a56a0c", "1495474472287-4d71bcdd2085", "1506905925346-21bda4d32df4",
    "1490481651871-ab68de25d43d", "1414235077428-338989a2e8c0", "1618005182384-a83a8bd57fbe",
    "1507525428034-b723cf961d3e", "1523275335684-37898b6baf30", "1459749411175-04bf5292ceea",
    "1600607687939-ce8a6c25118c", "1517836357463-d25dfeac3438", "1470071459604-3b5ec3a7fe05"
  ].forEach((id) => $(".world").append(el("img", { src: photo(id, 700), alt: "", draggable: false })));

  /* ---------- Conceptos ---------- */
  const worlds = [
    { name: "Cafetería", brand: "Niebla", title: ["Café", "sin prisa."], text: "Tueste propio y una mesa junto a la ventana.",
      photos: ["1501339847302-ac426a4a7cbb", "1495474472287-4d71bcdd2085", "1504674900247-0877df9cc836"] },
    { name: "Arquitectura", brand: "Forma", title: ["Espacios", "con calma."], text: "Interiores pensados desde la luz.",
      photos: ["1600585154340-be6161a56a0c", "1600607687939-ce8a6c25118c", "1522708323590-d24dbb6b0267"] },
    { name: "Deporte", brand: "Pulso", title: ["Entrena", "a tu ritmo."], text: "Cada día cuenta. Empieza hoy.",
      photos: ["1534438327276-14e5300c3a48", "1517836357463-d25dfeac3438", "1506905925346-21bda4d32df4"] },
    { name: "Moda", brand: "Luna", title: ["Piezas", "que brillan."], text: "Colecciones pequeñas, hechas para durar.",
      photos: ["1441986300917-64674bd600d8", "1490481651871-ab68de25d43d", "1515562141207-7a88fb7ce338"] },
    { name: "Eventos", brand: "Onda", title: ["Noches", "que se quedan."], text: "Música, luz y gente. Nos vemos dentro.",
      photos: ["1459749411175-04bf5292ceea", "1492684223066-81342ee5ff30", "1618005182384-a83a8bd57fbe"] },
    { name: "Restaurante", brand: "Brasa", title: ["Mesa", "para quedarse."], text: "Producto de temporada y fuego lento.",
      photos: ["1414235077428-338989a2e8c0", "1504674900247-0877df9cc836", "1501339847302-ac426a4a7cbb"] }
  ];

  const heading = (node, [first, second]) => node.replaceChildren(first, el("br"), el("em", { textContent: second }));
  const dialog = $("#site");
  let current = 0;

  function show(i) {
    current = (i + worlds.length) % worlds.length;
    const w = worlds[current];
    $("#site-tag").textContent = `Concepto · ${w.name}`;
    $("#site-brand").textContent = w.brand;
    heading($("#site-title"), w.title);
    $("#site-text").textContent = w.text;
    ["#site-photo", "#site-a", "#site-b"].forEach((id, n) => {
      Object.assign($(id), { src: photo(w.photos[n], n ? 1100 : 1800), alt: `${w.name}, imagen ${n + 1}` });
    });
    $(".site-scroll").scrollTop = 0;
    if (!calm) $(".site-hero").animate(
      [{ clipPath: "inset(12% 18% round 30px)", opacity: 0.3 }, { clipPath: "inset(0% 0% round 0px)", opacity: 1 }],
      { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
  }

  worlds.forEach((w, i) => {
    const card = el("button", { type: "button", className: "world-card" });
    const title = el("strong");
    heading(title, w.title);
    card.append(
      el("img", { src: photo(w.photos[0], 1300), alt: "", loading: "lazy", draggable: false }),
      el("span", { textContent: `${w.brand} — ${w.name}` }),
      title
    );
    card.addEventListener("click", () => {
      show(i);
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    });
    $(".track").append(card);
  });

  dialog.addEventListener("close", () => (document.documentElement.style.overflow = ""));
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-next]").addEventListener("click", () => show(current + 1));
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });

  /* ---------- Contacto ---------- */
  const form = $("#builder"), status = $("#status"), links = $("#links");
  const contact = window.CONTACTO || {};
  let style = "";
  const message = () => {
    const idea = new FormData(form).get("idea").trim();
    return ["¡Hola Veyrixer! Quiero una web.", style && `Estilo: ${style}`, idea && `Mi idea: ${idea}`]
      .filter(Boolean).join("\n");
  };

  // Un botón por cada dato de contacto rellenado en config.js
  const anchors = [
    contact.whatsapp && ["WhatsApp ↗", () => `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message())}`],
    contact.email && ["Email ↗", () => `mailto:${contact.email}?subject=${encodeURIComponent("Quiero una web")}&body=${encodeURIComponent(message())}`],
    contact.instagram && ["Instagram ↗", () => `https://instagram.com/${encodeURIComponent(contact.instagram)}`]
  ].filter(Boolean).map(([label, url]) => {
    const a = el("a", { className: "btn", textContent: label, target: "_blank", rel: "noopener" });
    links.append(a);
    return () => (a.href = url());
  });
  const update = () => { status.textContent = ""; anchors.forEach((refresh) => refresh()); };
  form.addEventListener("input", update);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(message());
      status.textContent = "Mensaje copiado.";
    } catch {
      status.textContent = "No se ha podido copiar el mensaje.";
    }
  });
  dialog.querySelector("[data-want]").addEventListener("click", () => {
    style = worlds[current].name;
    Object.assign($("#chosen"), { textContent: `Estilo elegido: ${style}`, hidden: false });
    update();
    dialog.close();
    // Tras cerrar el visor el navegador devuelve el foco a la tarjeta: se baja después
    requestAnimationFrame(() => $("#contacto").scrollIntoView());
  });
  update();

  /* Botón de movimiento: solo aparece si el sistema pide reducirlo */
  const motion = $("#motion");
  motion.textContent = calm ? "▶ Activar movimiento" : "❚❚ Pausar movimiento";
  motion.addEventListener("click", () => {
    try { localStorage.setItem("veyrixer-motion", calm ? "on" : "off"); } catch {}
    location.reload();
  });

  $("#year").textContent = new Date().getFullYear();
})();
