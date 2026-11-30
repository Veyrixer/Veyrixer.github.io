// Textos legales y aviso de cookies.
(() => {
  const dialog = document.getElementById("legal");
  const notice = document.getElementById("cookie");
  const tabs = dialog.querySelectorAll("[data-tab]");

  function show(name) {
    tabs.forEach((t) => t.setAttribute("aria-pressed", t.dataset.tab === name));
    dialog.querySelectorAll("article").forEach((a) => (a.hidden = a.id !== `legal-${name}`));
    dialog.querySelector(".legal-body").scrollTop = 0;
    if (!dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    }
  }
  document.querySelectorAll("[data-legal]").forEach((b) => b.addEventListener("click", () => show(b.dataset.legal)));
  tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.tab)));
  dialog.querySelector("[data-legal-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => (document.documentElement.style.overflow = ""));

  // El aviso se muestra hasta que se acepta; solo se guarda ese "visto" en el navegador
  const KEY = "veyrixer-aviso";
  let seen = false;
  try { seen = localStorage.getItem(KEY) === "1"; } catch {}
  notice.hidden = seen;
  document.getElementById("cookie-ok").addEventListener("click", () => {
    notice.hidden = true;
    try { localStorage.setItem(KEY, "1"); } catch {}
  });
})();
