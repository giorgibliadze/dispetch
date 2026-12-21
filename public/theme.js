/* Theme only: existing order/document/profile storage keys stay untouched. */
(function () {
  "use strict";
  const root = document.documentElement;
  const key = "gatdispech-appearance";
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const valid = (v) => ["light", "dark", "auto"].includes(v);
  let mode = "auto";
  try {
    const stored = localStorage.getItem(key);
    if (valid(stored)) mode = stored;
  } catch {}
  function apply() {
    const effective =
      mode === "auto" ? (media.matches ? "dark" : "light") : mode;
    root.dataset.theme = effective;
    root.dataset.themeMode = mode;
    root.style.colorScheme = effective;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", effective === "dark" ? "#101827" : "#f2f5f9");
    const select = document.getElementById("themeMode");
    if (select) select.value = mode;
  }
  apply();
  function systemChanged() {
    if (mode === "auto") apply();
  }
  if (media.addEventListener) media.addEventListener("change", systemChanged);
  else if (media.addListener) media.addListener(systemChanged);
  (function () {
    apply();
    const select = document.getElementById("themeMode");
    if (select)
      select.addEventListener("change", () => {
        if (!valid(select.value)) return;
        mode = select.value;
        try {
          localStorage.setItem(key, mode);
        } catch {}
        apply();
      });
  })();
  window.addEventListener("storage", (e) => {
    if (e.key === key) {
      mode = valid(e.newValue) ? e.newValue : "auto";
      apply();
    }
  });
})();
