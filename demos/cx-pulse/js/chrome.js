/* Shared page chrome: theme toggle, pause motion, mobile nav, copy buttons, toast. */
(function () {
  "use strict";
  var root = document.documentElement;
  var LS = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  /* Motion preferences. data-reduced = OS setting, data-motion = the visitor's Pause motion switch. */
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function syncReduced() { if (mq && mq.matches) root.setAttribute("data-reduced", "1"); else root.removeAttribute("data-reduced"); }
  syncReduced();
  if (mq && mq.addEventListener) mq.addEventListener("change", syncReduced);
  if (LS.get("cxpulse.motion") === "paused") root.setAttribute("data-motion", "paused");

  var savedTheme = LS.get("cxpulse.theme");
  if (savedTheme === "dark" || savedTheme === "light") root.setAttribute("data-theme", savedTheme);

  window.CXMotion = {
    allowed: function () { return !root.hasAttribute("data-reduced") && root.getAttribute("data-motion") !== "paused"; },
    listeners: [],
    onChange: function (cb) { this.listeners.push(cb); }
  };
  function notifyMotion() { window.CXMotion.listeners.forEach(function (cb) { cb(window.CXMotion.allowed()); }); }
  if (mq && mq.addEventListener) mq.addEventListener("change", notifyMotion);

  window.CXToast = function (msg) {
    var old = document.querySelector(".toast"); if (old) old.remove();
    var t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  };

  function isDark() {
    var a = root.getAttribute("data-theme");
    if (a) return a === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      var paint = function () { themeBtn.setAttribute("aria-pressed", isDark() ? "true" : "false"); };
      paint();
      themeBtn.addEventListener("click", function () {
        var next = isDark() ? "light" : "dark";
        root.setAttribute("data-theme", next); LS.set("cxpulse.theme", next); paint();
      });
    }

    var pauseBtn = document.getElementById("pause-motion");
    if (pauseBtn) {
      var paintP = function () {
        var p = root.getAttribute("data-motion") === "paused";
        pauseBtn.textContent = p ? "Play motion" : "Pause motion";
        pauseBtn.setAttribute("aria-pressed", p ? "true" : "false");
      };
      paintP();
      pauseBtn.addEventListener("click", function () {
        var p = root.getAttribute("data-motion") === "paused";
        if (p) { root.removeAttribute("data-motion"); LS.set("cxpulse.motion", "playing"); }
        else { root.setAttribute("data-motion", "paused"); LS.set("cxpulse.motion", "paused"); }
        paintP(); notifyMotion();
      });
    }

    var navBtn = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    if (navBtn && nav) {
      navBtn.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        navBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        var done = function () { window.CXToast("Copied"); };
        var fallback = function () {
          var ta = document.createElement("textarea");
          ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); done(); } catch (e) { window.CXToast(text); }
          ta.remove();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
        else fallback();
      });
    });
  });
})();
