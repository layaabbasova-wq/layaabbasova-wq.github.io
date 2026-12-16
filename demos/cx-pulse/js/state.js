/* Shared demo state. The business workspace and the customer pages read and write the same
   record, so a review written on "My voice" shows up in the workspace and a status changed
   in the workspace shows up on "My voice". Uses localStorage when it is available and falls
   back to memory (state then lives only on the current page). */
(function () {
  "use strict";
  var KEY = "cxpulse.concept.v1";
  var DAY = 864e5;
  var mem = null;
  var subs = [];

  function seed() {
    var n = Date.now();
    function d(x) { return n - x * DAY; }
    return {
      v: 1,
      added: [],
      assume: { value: 1, churn: 1 },
      status: {
        r1: { s: "assigned", owner: "Payments squad", t: { sent: d(2), read: d(2), assigned: d(1) } },
        r5: { s: "read", t: { sent: d(1), read: d(0.5) } },
        m1: { s: "fixed", owner: "Billing team", note: "Fees and the exchange rate now show on the first screen, before you confirm.",
              t: { sent: d(14), read: d(13), assigned: d(12), fixed: d(3) } },
        m2: { s: "assigned", owner: "Payments squad", t: { sent: d(6), read: d(5), assigned: d(4) } }
      },
      baseTime: n
    };
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw); if (s && s.v === 1) return s; }
    } catch (e) { /* storage blocked */ }
    return null;
  }
  function write(s) {
    mem = s;
    try { window.localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }
  function canPersist() {
    try { var k = KEY + ".t"; window.localStorage.setItem(k, "1"); window.localStorage.removeItem(k); return true; } catch (e) { return false; }
  }

  var state = read() || mem || seed();
  if (!read()) write(state);

  function get() { var s = read(); if (s) state = s; else if (mem) state = mem; return state; }
  function emit() { for (var i = 0; i < subs.length; i++) { try { subs[i](state); } catch (e) { /* keep going */ } } }
  function update(fn) { var s = get(); fn(s); state = s; write(s); emit(); return s; }
  function onChange(cb) { subs.push(cb); }
  function reset() { state = seed(); write(state); emit(); }

  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { var s = read(); if (s) { state = s; emit(); } }
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { var s = read(); if (s) { state = s; emit(); } }
  });

  function all() { return get().added.concat(window.CX.REVIEWS); }
  function sentTime(r, s) { return s.baseTime - r.daysAgo * DAY; }
  function statusOf(r) {
    var s = get();
    var rec = s.status[r.id];
    if (rec) return rec;
    var t0 = r.created || sentTime(r, s);
    return { s: "new", t: { sent: t0 } };
  }
  function setStatus(id, patch) {
    update(function (s) {
      var r = null, list = all();
      for (var i = 0; i < list.length; i++) if (list[i].id === id) r = list[i];
      var cur = s.status[id] || { s: "new", t: { sent: r ? (r.created || sentTime(r, s)) : Date.now() } };
      var order = ["new", "read", "assigned", "fixed"];
      var next = patch.s || cur.s;
      if (order.indexOf(next) < order.indexOf(cur.s)) next = cur.s;
      var t = Object.assign({}, cur.t);
      for (var k = 1; k <= order.indexOf(next); k++) { var key = order[k]; if (!t[key]) t[key] = Date.now(); }
      s.status[id] = Object.assign({}, cur, patch, { s: next, t: t });
    });
  }
  function addReview(r) { update(function (s) { s.added.unshift(r); s.status[r.id] = { s: "new", t: { sent: r.created } }; }); }
  function setAssume(a) { update(function (s) { s.assume = a; }); }

  window.CXState = {
    get: get, update: update, onChange: onChange, reset: reset, all: all,
    statusOf: statusOf, setStatus: setStatus, addReview: addReview, setAssume: setAssume,
    persistent: canPersist()
  };
})();
