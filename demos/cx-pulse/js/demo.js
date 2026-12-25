/* The demo has three screens: choose a complaint, fix it, and see the reply on the customer's
   phone. It then returns to the first screen, where the fixed complaint smiles. */
(function () {
  "use strict";
  var CX = window.CX, draw = window.CXFaces.draw;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "cxpulse.demo.v3";
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var frame = null;                      // set when the case page shows the demo inside itself
  try { frame = window.frameElement; } catch (e) { /* embedded by another site */ }
  if (window.self !== window.top) document.documentElement.classList.add("is-embedded");

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- State ---------- */
  function fresh() { return { screen: "choose", picked: CX.FIRST, team: null, note: null, fixed: {} }; }
  /* A full-page visit keeps its place after a reload. If storage is blocked, it lives in memory. */
  function read() {
    if (frame) return null;
    try {
      var s = JSON.parse(window.sessionStorage.getItem(KEY));
      var whole = s && CX.byId(s.picked) && s.fixed && Object.keys(s.fixed).every(function (id) { return CX.byId(id) && s.fixed[id].note && s.fixed[id].team; });
      if (whole && (s.screen === "choose" || (s.screen === "fix" && s.team && !s.fixed[s.picked]) || (s.screen === "reply" && s.fixed[s.picked]))) return s;
    } catch (e) { /* blocked or damaged: start fresh */ }
    return null;
  }
  var s = read() || fresh();
  function save() { if (!frame) try { window.sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* memory only */ } }

  function open() { return CX.PROBLEMS.filter(function (p) { return !s.fixed[p.id]; }); }
  function lossLeft() { return open().reduce(function (sum, p) { return sum + CX.loss(p); }, 0); }

  /* ---------- Screens ---------- */
  function face(p, happy, active) { return draw(p, happy).replace("<svg ", active ? '<svg data-active ' : "<svg "); }

  function chooseHtml() {
    return '<div class="choose"><ul class="crowd">' + CX.PROBLEMS.map(function (p) {
      var done = !!s.fixed[p.id], on = p.id === s.picked;
      return '<li><button type="button" class="who" data-id="' + p.id + '" aria-pressed="' + on + '">' + face(p, done, on) +
        '<span class="who-label"><b>' + esc(p.name) + "</b><small>" + (done ? "Fixed" : CX.money(CX.loss(p)) + " a year") + "</small></span></button></li>";
    }).join("") + '</ul><div class="say" id="say" aria-live="polite"></div></div>';
  }
  function sayHtml() {
    var p = CX.byId(s.picked), done = s.fixed[p.id];
    var tail = '<svg class="say-tail" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H60L22 100Z" fill="#fff"/></svg>';
    if (done) return "<p>“" + esc(done.note) + '”</p><div class="say-row"><span>' + esc(done.team) + " team fixed it</span></div>" + tail;
    return "<p>“" + esc(p.quote) + '”</p><div class="say-row"><button type="button" class="btn" id="fix-this">Fix this ' + (open().length === CX.PROBLEMS.length ? "first" : "next") +
      "</button><span>" + p.effort + " effort</span></div>" + tail;
  }
  function fixHtml() {
    var p = CX.byId(s.picked);
    return '<div class="fix"><div class="fix-who"><blockquote class="quote">“' + esc(p.quote) + "”</blockquote>" + face(p, false, true) + "</div>" +
      '<form class="panel" id="fix-form" novalidate>' +
      '<fieldset class="teams"><legend>Which team fixes it?</legend><div>' + CX.TEAMS.map(function (t) {
        return '<label><input type="radio" name="team" value="' + t + '"' + (t === s.team ? " checked" : "") + "><span>" + t + "</span></label>";
      }).join("") + "</div></fieldset>" +
      '<label class="field" for="note">What will you tell the customer?</label>' +
      '<textarea id="note" rows="2" maxlength="90" aria-describedby="note-error">' + esc(s.note) + "</textarea>" +
      '<p class="error" id="note-error" role="alert"></p>' +
      '<div class="panel-row"><button type="submit" class="btn">Send the reply</button><button type="button" class="link" id="other">Choose another one</button></div></form></div>';
  }
  function replyHtml() {
    var p = CX.byId(s.picked), done = s.fixed[p.id], left = open().length;
    return '<div class="reply"><div class="phone"><p class="phone-app">Orbit Pay</p>' +
      '<p class="phone-said">You wrote: “' + esc(p.quote) + "”</p>" +
      '<h2 class="phone-note' + (done.note.length > 52 ? " is-long" : "") + '">' + esc(done.note) + "</h2>" +
      '<p class="phone-by">' + esc(done.team) + " team fixed it.</p>" + face(p, still.matches, true) + "</div>" +
      '<div class="reply-row"><button type="button" class="btn" id="next">' + (left ? "Fix the next one" : "See everyone") + "</button>" +
      '<a class="btn btn--line only-page" href="../../research-cx-pulse.html">Read the case study</a></div></div>';
  }

  function words() {
    var left = open().length;
    if (s.screen === "fix") return ["Fix it, then say what changed.", "The customer who complained will read your reply."];
    if (s.screen === "reply") return ["The customer gets your reply.", "The same person who complained now knows what changed."];
    if (!left) return ["Every complaint got a reply.", "Five problems fixed, and the customers know what changed."];
    if (left < CX.PROBLEMS.length) return ["Which one is next?", (left === 1 ? "One complaint is" : ["", "", "Two", "Three", "Four"][left] + " complaints are") + " still waiting."];
    return ["Which complaint do you fix first?", "Each face is a complaint. The bigger it is, the more it costs."];
  }

  /* ---------- Drawing and wiring ---------- */
  function render() {
    document.body.setAttribute("data-screen", s.screen);
    var w = words();
    $("title").textContent = w[0];
    $("lead").textContent = w[1];
    $("restart").hidden = open().length === CX.PROBLEMS.length && s.screen === "choose";
    $("screen").innerHTML = s.screen === "choose" ? chooseHtml() : s.screen === "fix" ? fixHtml() : replyHtml();
    if (s.screen === "choose") { paintSay(); wireChoose(); }
    if (s.screen === "fix") wireFix();
    if (s.screen === "reply") $("next").addEventListener("click", function () {
      var next = open().sort(function (a, b) { return CX.loss(b) - CX.loss(a); })[0];
      if (next) s.picked = next.id;
      go("choose", "");
    });
    fitFrame();
  }
  function wireChoose() {
    document.querySelectorAll(".who").forEach(function (b) {
      b.addEventListener("click", function () {
        s.picked = b.getAttribute("data-id"); save();
        document.querySelectorAll(".who").forEach(function (o) {
          var on = o === b, svg = o.querySelector(".face");
          o.setAttribute("aria-pressed", String(on));
          if (on) svg.setAttribute("data-active", ""); else svg.removeAttribute("data-active");
        });
        b.classList.remove("hop"); void b.offsetWidth; b.classList.add("hop");
        paintSay(); fitFrame();
      });
    });
  }
  /* The speech bubble hangs above the chosen character, and its tail reaches the character's head. */
  function paintSay() {
    var box = $("say");
    box.innerHTML = sayHtml();
    var start = $("fix-this");
    if (start) start.addEventListener("click", function () {
      var p = CX.byId(s.picked);
      s.team = p.team; s.note = p.note;
      go("fix", "");
    });
    placeSay();
  }
  function placeSay() {
    var box = $("say"), svg = document.querySelector(".who[aria-pressed=true] .face");
    if (!box || !svg) return;
    var area = box.parentNode.getBoundingClientRect(), head = svg.getBoundingClientRect(), wide = box.offsetWidth;
    var middle = head.left + head.width / 2 - area.left;
    var left = Math.max(0, Math.min(area.width - wide, middle - wide * 0.3));
    box.style.setProperty("--left", left + "px");
    box.style.setProperty("--tail-x", (middle - left) + "px");
    box.style.setProperty("--tail", Math.max(18, head.top - box.getBoundingClientRect().bottom + 2) + "px");
  }
  function wireFix() {
    $("fix-form").addEventListener("change", function (e) { if (e.target.name === "team") { s.team = e.target.value; save(); } });
    $("note").addEventListener("input", function () { s.note = this.value; save(); });
    $("other").addEventListener("click", function () { go("choose", ""); });
    $("fix-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var note = $("note"), text = note.value.trim();
      $("note-error").textContent = text ? "" : "Write what changed so the customer can read it.";
      if (!text) { note.setAttribute("aria-invalid", "true"); note.focus(); return; }
      s.fixed[s.picked] = { team: s.team, note: text };
      go("reply", "Reply sent. The estimated loss is now about " + CX.money(lossLeft()) + " a year.");
    });
  }

  /* The number counts down, because the visitor's own choice changed it. */
  var shown = null;
  function paintLoss() {
    var from = shown, to = lossLeft(), start = performance.now();
    shown = to;
    if (from === null || from === to || still.matches) { $("loss").textContent = CX.money(to); return; }
    (function tick(now) {
      if (shown !== to) return;
      var t = Math.min(1, Math.max(0, (now - start) / 700));
      $("loss").textContent = CX.money(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  }

  /* In the reply the face arrives upset, then smiles. */
  function cheer() {
    var svg = document.querySelector(".phone .face");
    if (svg) svg.classList.add("is-happy", "jump");
    paintLoss();
  }

  /* On a phone, the frame in the case page grows with the demo, so nothing scrolls inside it. */
  function fitFrame() {
    if (!frame) return;
    var small = window.innerWidth < 900;
    document.documentElement.classList.toggle("is-fitted", small);
    frame.style.height = small ? Math.ceil(document.body.getBoundingClientRect().height) + "px" : "";
  }

  function go(screen, message) {
    s.screen = screen; save();
    var update = function () {
      render();
      $("title").focus({ preventScroll: true });
      if (frame) { if (frame.getBoundingClientRect().top < 0) frame.scrollIntoView({ block: "start" }); }
      else window.scrollTo({ top: 0, behavior: "instant" });
      if (message) $("announce").textContent = message;
    };
    var after = function () { if (s.screen === "reply") cheer(); else paintLoss(); };
    if (!document.startViewTransition || still.matches) { update(); after(); return; }
    /* The chosen character moves to its place on the next screen. The browser may skip the
       animation, for example when the phone is turned. The screen still changes. */
    var move = document.startViewTransition(update);
    move.ready.catch(function () {});
    move.finished.then(after, after);
  }

  /* ---------- Start ---------- */
  $("restart").addEventListener("click", function () { s = fresh(); go("choose", "The demo starts again."); });
  $("costs-rows").innerHTML = CX.PROBLEMS.map(function (p) {
    return '<tr><th scope="row">' + esc(p.name) + "</th><td>" + p.customers.toLocaleString("en-US") + "</td><td>$" + p.value + "</td><td>+" + Math.round(p.leave * 100) + "%</td><td>" + CX.money(CX.loss(p)) + "</td></tr>";
  }).join("");
  $("open-costs").addEventListener("click", function () { $("costs").showModal(); });
  $("costs").addEventListener("click", function (e) { if (e.target === this) this.close(); });
  window.addEventListener("resize", function () { placeSay(); fitFrame(); });
  render();
  if (s.screen === "reply") cheer(); else paintLoss();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeSay(); fitFrame(); });
})();
