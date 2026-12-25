/* The guided demo: one report travels from the customer's phone to the team's screen and back.
   Step 1 Report, 2 Decide, 3 Fix, 4 See the result. "#explore" opens the full team screen. */
(function () {
  "use strict";
  var CX = window.CX, S = window.CXState;
  var $ = function (id) { return document.getElementById(id); };
  var story = CX.STORY, storyProblem = CX.byId(story.problem);

  var STEPS = {
    1: { side: "customer", title: "A customer reports a problem", text: "The form is filled in. Change it or just send it." },
    2: { side: "team", title: "The team chooses what to fix first", text: "The new report is now on the team’s screen." },
    3: { side: "team", title: "The team fixes it and says what changed", text: "The customer will read this note." },
    4: { side: "customer", title: "The customer sees what changed", text: "Same report, now with an answer." }
  };
  var TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function count(n) { return n.toLocaleString("en-US"); }
  function percent(x) { return Math.round(x * 100) + "%"; }
  function byLoss(custom) {
    return CX.PROBLEMS.slice().sort(function (a, b) { return CX.loss(b, custom[b.id]) - CX.loss(a, custom[a.id]); });
  }
  function formula(p, c) {
    c = c || p;
    return count(p.customers) + " customers affected × $" + c.value + " a year each × " + percent(c.leave) +
      " added chance of leaving = about " + CX.money(CX.loss(p, c)) + " a year.";
  }

  /* ---------- The customer's phone ---------- */
  function formHtml(s) {
    var rating = [1, 2, 3, 4, 5].map(function (n) {
      return '<label><input type="radio" name="rating" value="' + n + '"' + (s.rating === n ? " checked" : "") + "><span>" + n + "</span></label>";
    }).join("");
    return '<h3 class="app-title">Report a problem</h3>' +
      '<form id="report-form" novalidate>' +
      '<p class="fact"><span>Topic</span><b>' + esc(story.topic) + "</b></p>" +
      '<fieldset class="rating"><legend>How was it? <small>1 is poor, 5 is great</small></legend><div>' + rating + "</div></fieldset>" +
      '<div class="field"><label for="report-text">What happened?</label>' +
      '<textarea id="report-text" class="fly-report" rows="4" maxlength="160" aria-describedby="report-error">' + esc(s.text) + "</textarea>" +
      '<p class="error" id="report-error" role="alert"></p></div>' +
      '<button type="submit" class="btn btn--side">Send report</button></form>';
  }
  function statusHtml(s) {
    var done = s.step;          // step 2: sent and read, step 3: and assigned, step 4: and fixed
    var rows = [
      ["Sent", "You sent this report"],
      ["Read", "The team opened it"],
      ["Assigned", s.owner + " is working on it"],
      ["Fixed", "Read what changed below"]
    ];
    if (s.step === 4) rows[2][1] = s.owner + " fixed it";
    return '<ol class="status" aria-label="Status of the report">' + rows.map(function (r, i) {
      var on = i < done;
      return '<li class="' + (on ? "is-done" : "") + (i === 3 && on ? " is-fixed" : "") + (i === done - 1 ? " is-latest" : "") + '">' +
        '<span class="status-mark">' + (on ? TICK : "") + "</span><span><b>" + r[0] + "</b><small>" + esc(on ? r[1] : "Not yet") + "</small></span></li>";
    }).join("") + "</ol>";
  }
  function phoneHtml(s) {
    var top = '<p class="app-bar">Orbit Pay</p>';
    if (s.step === 1) return top + formHtml(s);
    return top + '<h3 class="app-title">Your report</h3>' +
      '<blockquote class="quote">“' + esc(s.text) + "”</blockquote>" + statusHtml(s) +
      (s.step === 4 ? '<div class="answer fly-note"><b>What changed</b><p>' + esc(s.note) + "</p></div>" : "");
  }

  /* ---------- The team's screen ---------- */
  function rowHtml(p, s, most) {
    var isStory = p.id === story.problem, fixed = isStory && s.step === 4, picked = isStory && s.step === 2;
    var loss = CX.loss(p);
    return '<li class="row' + (picked ? " is-picked" : "") + (fixed ? " is-fixed" : "") + '"><div class="row-top">' +
      '<div class="row-name"><h4>' + esc(p.name) + "</h4><p>" + count(p.customers) + " customers affected</p></div>" +
      (fixed ? '<p class="done-tag">' + TICK + "Fixed</p>"
        : '<div class="row-loss"><b>' + CX.money(loss) + '</b><i style="--w:' + Math.round(loss / most * 100) + '%"></i></div><p class="row-effort">' + CX.effort(p) + " effort</p>") +
      "</div>" + (picked ? pickedHtml(s) : "") + "</li>";
  }
  function pickedHtml(s) {
    return '<div class="picked"><div class="new-report fly-report"><b>New report</b><p>“' + esc(s.text) + "”</p></div>" +
      '<div class="advice"><p>Close to the top in cost, and the quickest to fix.</p>' +
      '<button type="button" class="btn btn--side" id="fix-first">Fix this first</button></div>' + estimateHtml() + "</div>";
  }
  function estimateHtml() {
    return '<details class="more"><summary>How is this estimated?</summary><p>' + formula(storyProblem) + " This is an estimate from sample data.</p></details>";
  }
  function listHtml(s) {
    var top = byLoss({}).slice(0, 3), most = CX.loss(top[0]);
    return '<div class="window-head"><h3>Problems by estimated yearly loss</h3><p>Top 3, sample data</p></div>' +
      '<ul class="rows">' + top.map(function (p) { return rowHtml(p, s, most); }).join("") + "</ul>";
  }
  function fixHtml(s) {
    var owners = CX.OWNERS.map(function (o) { return "<option" + (o === s.owner ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("");
    return '<div class="window-head"><h3>' + esc(storyProblem.name) + "</h3><p>Sample data</p></div>" +
      '<div class="fix"><div class="fix-why"><div class="new-report fly-report"><b>Customer’s words</b><p>“' + esc(s.text) + "”</p></div>" +
      '<dl class="figures"><div><dt>Estimated yearly loss</dt><dd>' + CX.money(CX.loss(storyProblem)) + "</dd></div><div><dt>Effort to fix</dt><dd>" + CX.effort(storyProblem) + "</dd></div></dl>" + estimateHtml() + "</div>" +
      '<form id="fix-form" novalidate><div class="field"><label for="owner">Owner</label><select id="owner">' + owners + "</select></div>" +
      '<div class="field"><label for="note">What changed? <small>The customer reads this</small></label>' +
      '<textarea id="note" class="fly-note" rows="3" maxlength="160" aria-describedby="note-error">' + esc(s.note) + "</textarea>" +
      '<p class="error" id="note-error" role="alert"></p></div>' +
      '<button type="submit" class="btn btn--side">Mark as fixed</button></form></div>';
  }

  /* ---------- Wiring ---------- */
  function required(field, error, message) {
    var ok = field.value.trim().length > 0;
    error.textContent = ok ? "" : message;
    if (ok) field.removeAttribute("aria-invalid"); else { field.setAttribute("aria-invalid", "true"); field.focus(); }
    return ok;
  }
  function wire() {
    var report = $("report-form"), fix = $("fix-form"), first = $("fix-first");
    if (report) {
      report.addEventListener("change", function (e) { if (e.target.name === "rating") S.set({ rating: Number(e.target.value) }); });
      $("report-text").addEventListener("input", function () { S.set({ text: this.value }); });
      report.addEventListener("submit", function (e) {
        e.preventDefault();
        if (required($("report-text"), $("report-error"), "Write a few words so the team can help.")) go(2, "Report sent. The team opened it.");
      });
    }
    if (first) first.addEventListener("click", function () { go(3, "Assigned to the " + S.get().owner + ". The customer sees the new status."); });
    if (fix) {
      $("owner").addEventListener("change", function () { S.set({ owner: this.value }); $("phone").innerHTML = phoneHtml(S.get()); });
      $("note").addEventListener("input", function () { S.set({ note: this.value }); });
      fix.addEventListener("submit", function (e) {
        e.preventDefault();
        if (required($("note"), $("note-error"), "Write what changed so the customer can read it.")) go(4, "Marked as fixed. The customer sees what changed.");
      });
    }
  }

  function heading(title, text) { $("step-title").textContent = title; $("step-text").textContent = text; }

  function render() {
    var s = S.get(), exploring = window.location.hash === "#explore", info = STEPS[s.step];
    document.body.setAttribute("data-step", exploring ? "explore" : String(s.step));
    $("stage").hidden = exploring;
    $("explore-view").hidden = !exploring;
    $("end").hidden = exploring || s.step !== 4;
    $("steps").querySelectorAll("li").forEach(function (li, i) {
      li.classList.toggle("is-past", i + 1 < s.step || (exploring && i + 1 === s.step));
      if (!exploring && i + 1 === s.step) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    if (exploring) {
      heading("The team screen", "Choose a problem to see its estimate and its reports. All numbers are sample data.");
      renderExplore();
      return;
    }
    heading(info.title, info.text);
    $("phone").innerHTML = phoneHtml(s);
    $("team").innerHTML = s.step === 3 ? fixHtml(s) : listHtml(s);
    ["customer", "team"].forEach(function (side) {
      var box = $("side-" + side), active = info.side === side;
      box.classList.toggle("is-active", active);
      box.inert = !active;
    });
    wire();
  }

  /* Change the screen. Where the browser supports it, the report and the note move from one
     screen to the other, which is the point of the demo. */
  function show(announce) {
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var update = function () {
      render();
      window.scrollTo({ top: 0, behavior: "instant" });
      $("step-title").focus({ preventScroll: true });
      $("announce").textContent = announce || "";
    };
    if (!document.startViewTransition || still) { update(); return; }
    /* The browser may skip the animation, for example when the phone is turned. The step still changes. */
    var move = document.startViewTransition(update), skipped = function () {};
    move.ready.catch(skipped);
    move.finished.catch(skipped);
  }
  function go(step, announce) { S.set({ step: step }); show(announce); }
  function restart() {
    S.reset(); picked = null;
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    show("The demo starts again.");
  }

  /* ---------- Explore: the full team screen ---------- */
  var picked = null;

  function reportsFor(id, s) {
    var list = CX.REPORTS.filter(function (r) { return r.problem === id; });
    if (id === story.problem && s.step > 1) list = [{ rating: s.rating, daysAgo: 0, channel: "Sent in this demo", text: s.text }].concat(list);
    return list;
  }
  function renderExplore() {
    var s = S.get();
    if (!picked) picked = story.problem;
    $("explore-view").innerHTML =
      '<div class="window"><div class="explore-grid">' +
      '<section aria-labelledby="x-list"><h2 id="x-list">Problems by estimated yearly loss</h2><ul class="rows rows--pick" id="x-rows"></ul></section>' +
      '<section aria-labelledby="x-chart"><h2 id="x-chart">Cost against effort</h2><p class="hint">A bigger circle means more customers affected.</p><div id="chart"></div></section>' +
      '<section class="x-detail" aria-labelledby="x-name"><h2 id="x-name"></h2><div id="x-answer"></div><ul class="reports" id="x-reports"></ul>' +
      '<details class="more" id="x-custom"><summary>Change the estimate</summary><p id="x-formula"></p><div class="sliders">' +
      '<label class="slider">Yearly value per customer <output id="x-value-out" for="x-value"></output><input type="range" id="x-value" min="50" max="600" step="10"></label>' +
      '<label class="slider">Added chance of leaving <output id="x-leave-out" for="x-leave"></output><input type="range" id="x-leave" min="0" max="50" step="1"></label></div>' +
      '<button type="button" class="btn btn--line" id="x-reset">Use the original numbers</button></details></section>' +
      "</div></div>" +
      '<p class="explore-back"><a class="btn btn--ink" href="#">Back to step ' + s.step + "</a></p>";

    $("x-value").addEventListener("input", slide);
    $("x-leave").addEventListener("input", slide);
    $("x-reset").addEventListener("click", function () { var c = Object.assign({}, S.get().custom); delete c[picked]; S.set({ custom: c }); paintExplore(true); });
    paintExplore(true);
  }
  function slide() {
    var c = Object.assign({}, S.get().custom);
    c[picked] = { value: Number($("x-value").value), leave: Number($("x-leave").value) / 100 };
    S.set({ custom: c });
    paintExplore(false);
  }
  function pick(id) {
    var inChart = document.activeElement && document.activeElement.closest("#chart");
    picked = id; paintExplore(true);
    var next = document.querySelector((inChart ? "#chart" : "#x-rows") + ' [data-id="' + id + '"]');
    if (next) next.focus({ preventScroll: true });
  }
  function paintExplore(syncSliders) {
    var s = S.get(), p = CX.byId(picked), c = s.custom[picked] || p;
    var fixedId = s.step === 4 ? story.problem : null, fixed = fixedId === picked;
    var list = byLoss(s.custom), most = Math.max(1, CX.loss(list[0], s.custom[list[0].id]));

    $("x-rows").innerHTML = list.map(function (q) {
      var loss = CX.loss(q, s.custom[q.id]);
      return '<li class="row' + (q.id === fixedId ? " is-fixed" : "") + '"><button type="button" class="row-top" data-id="' + q.id + '" aria-pressed="' + (q.id === picked) + '">' +
        '<span class="row-name"><b>' + esc(q.name) + "</b><small>" + count(q.customers) + " customers affected</small></span>" +
        (q.id === fixedId ? '<span class="done-tag">' + TICK + "Fixed</span>"
          : '<span class="row-loss"><b>' + CX.money(loss) + '</b><i style="--w:' + Math.round(loss / most * 100) + '%"></i></span><span class="row-effort">' + CX.effort(q) + " effort</span>") +
        "</button></li>";
    }).join("");
    $("x-rows").querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-id")); }); });

    window.CXViz.chart($("chart"), { selected: picked, custom: s.custom, fixed: fixedId, onSelect: pick });

    var reports = reportsFor(picked, s);
    $("x-name").textContent = p.name + ": " + reports.length + (reports.length === 1 ? " report" : " reports") + (fixed ? ", fixed" : "");
    $("x-answer").innerHTML = fixed ? '<div class="answer"><b>What changed</b><p>' + esc(s.note) + "</p></div>" : "";
    $("x-reports").innerHTML = reports.map(function (r) {
      return "<li><p>“" + esc(r.text) + "”</p><small>" + r.rating + " of 5 · " + esc(r.channel) + (r.daysAgo ? " · " + r.daysAgo + " days ago" : "") + "</small></li>";
    }).join("");

    $("x-formula").textContent = formula(p, c);
    $("x-value-out").textContent = "$" + c.value;
    $("x-leave-out").textContent = percent(c.leave);
    if (syncSliders) { $("x-value").value = c.value; $("x-leave").value = Math.round(c.leave * 100); }
  }

  /* ---------- Start ---------- */
  $("restart").addEventListener("click", restart);
  $("end-restart").addEventListener("click", restart);
  window.addEventListener("hashchange", function () { show(""); });
  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { if (!$("explore-view").hidden) paintExplore(false); }, 120);
  });
  render();
})();
