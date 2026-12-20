// struq-ui kit: theme-boot.js
// Implements D-022 (a new app follows the OS theme until the user picks one), D-062 (a coarse pointer forces touch
// density), D-094 (theme and density are decided before first paint), D-189 (phones and coarse pointers are touch) and
// D-253 (a fine pointer starts in compact until the user picks a density; a stored choice always wins).
// See references/platforms.md section 2.
//
// Put the contents of this file inline in <head>, before any stylesheet that paints. It must stay synchronous and
// dependency free. With no data-theme attribute, generated/tokens.css follows prefers-color-scheme by itself, so a
// user who never picked a theme needs nothing from this script.
//
// Storage keys: struq-theme "light" | "dark" (absent means follow the OS), struq-density "compact" | "comfortable" |
// "touch", struq-motion "reduced".
(function () {
  try {
    var d = document.documentElement;
    var s = window.localStorage;

    var theme = s.getItem("struq-theme");
    if (theme === "light" || theme === "dark") d.setAttribute("data-theme", theme);

    // D-253: nothing stored on a fine pointer means compact. Comfortable is a choice, never the starting point.
    var density = s.getItem("struq-density");
    if (density !== "compact" && density !== "comfortable" && density !== "touch") density = "compact";
    if (window.matchMedia("(pointer: coarse)").matches) density = "touch";
    d.setAttribute("data-density", density);

    if (s.getItem("struq-motion") === "reduced") d.setAttribute("data-motion", "reduced");
  } catch (e) {
    /* storage blocked: the defaults in tokens.css apply */
  }
})();
