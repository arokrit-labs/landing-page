(() => {
  const root = document.documentElement;
  const storageKey = "arokrit-theme";
  let savedTheme;

  try {
    savedTheme = localStorage.getItem(storageKey);
  } catch {
    // The switch still works when browser storage is unavailable.
  }
  if (savedTheme !== "light" && savedTheme !== "dark") savedTheme = null;

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#151515" : "#FDFBFB";
    const button = document.querySelector(".theme-toggle");
    if (button) {
      const label = `Switch to ${theme === "dark" ? "light" : "dark"} mode`;
      button.setAttribute("aria-label", label);
      button.title = label;
    }
  };

  // Run before the stylesheet is rendered to avoid a light-theme flash.
  applyTheme(savedTheme || "light");

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".theme-toggle");
    if (!button) return;
    button.innerHTML = '<svg class="theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/></svg><svg class="theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>';
    applyTheme(root.dataset.theme);
    button.hidden = false;
    button.addEventListener("click", () => {
      savedTheme = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(savedTheme);
      try {
        localStorage.setItem(storageKey, savedTheme);
      } catch {
        // Keep the selected theme for this page even without persistence.
      }
    });
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    savedTheme = event.newValue === "light" || event.newValue === "dark" ? event.newValue : null;
    applyTheme(savedTheme || "light");
  });
})();
