// Zobrazí verziu aplikácie a pri novej verzii na serveri stránku automaticky obnoví.
(function () {
  const meta = document.querySelector('meta[name="app-version"]');
  const current = meta ? meta.content : "?";
  const CHECK_EVERY = 60 * 1000;
  const RELOAD_GUARD = "app-version-reloaded-to";

  const style = document.createElement("style");
  style.textContent = `
    .app-version { position: fixed; left: 8px; bottom: 22px; z-index: 1100;
      font: 11px/1 system-ui, sans-serif; color: #555; background: rgba(255,255,255,.85);
      padding: 4px 6px; border-radius: 4px; pointer-events: none; }
    .app-update { position: fixed; left: 50%; top: 12px; transform: translateX(-50%); z-index: 1200;
      font: 14px/1.3 system-ui, sans-serif; color: #fff; background: #1f6fd1;
      padding: 10px 16px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,.25); }`;
  document.head.appendChild(style);

  const badge = document.createElement("div");
  badge.className = "app-version";
  badge.textContent = "v" + current;
  document.body.appendChild(badge);

  async function latestVersion() {
    const res = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return (await res.json()).version;
  }

  function reloadTo(v) {
    // ochrana pred nekonečným obnovovaním, ak by server stále vracal starú stránku
    try {
      if (sessionStorage.getItem(RELOAD_GUARD) === v) return;
      sessionStorage.setItem(RELOAD_GUARD, v);
    } catch {}
    const note = document.createElement("div");
    note.className = "app-update";
    note.textContent = `Je dostupná nová verzia v${v}, obnovujem…`;
    document.body.appendChild(note);
    setTimeout(() => {
      const url = new URL(location.href);
      url.searchParams.set("v", v);
      location.replace(url.toString());
    }, 1500);
  }

  async function check() {
    try {
      const v = await latestVersion();
      if (v && v !== current) reloadTo(v);
    } catch (e) { /* offline alebo chyba – skúsime neskôr */ }
  }

  check();
  setInterval(check, CHECK_EVERY);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();
