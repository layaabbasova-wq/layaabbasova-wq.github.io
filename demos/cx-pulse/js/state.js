/* Demo progress. It lives in sessionStorage, so a reload keeps the visitor's place and a new
   visit starts from step 1. When storage is blocked, it lives in memory. */
(function () {
  "use strict";
  var KEY = "cxpulse.demo.v2";

  function fresh() {
    var s = window.CX.STORY;
    return { step: 1, text: s.text, rating: s.rating, owner: s.owner, note: s.note, custom: {} };
  }
  function read() {
    try {
      var s = JSON.parse(window.sessionStorage.getItem(KEY));
      if (s && s.step >= 1 && s.step <= 4 && typeof s.text === "string" && typeof s.note === "string" && s.custom) return s;
    } catch (e) { /* blocked or damaged: start fresh */ }
    return null;
  }

  /* A visitor who finished the demo and opens it again wants to see it from the start. */
  function openedAgain() {
    try { return performance.getEntriesByType("navigation")[0].type === "navigate" && !window.location.hash; } catch (e) { return false; }
  }

  var state = read();
  if (!state || (state.step === 4 && openedAgain())) state = fresh();

  function save() { try { window.sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* memory only */ } }
  save();

  /* The previous version of this demo stored its data under these names. */
  try { ["cxpulse.concept.v1", "cxpulse.theme", "cxpulse.motion"].forEach(function (k) { window.localStorage.removeItem(k); }); } catch (e) { /* blocked */ }

  window.CXState = {
    get: function () { return state; },
    set: function (patch) { Object.assign(state, patch); save(); },
    reset: function () { state = fresh(); save(); }
  };
})();
