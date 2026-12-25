/* The demo is one page with six views. The main path is Overview (choose a complaint), Workspace
   (give it to a team and answer), Reply (the customer hears back) and Customer view. */
(function () {
  "use strict";
  var CX = window.CX, draw = window.CXFaces.draw;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); };
  var KEY = "cxpulse.demo.v4";
  var VIEWS = { overview: "Overview", workspace: "Workspace", reply: "Reply", customer: "Customer view", plans: "Plans", research: "Research", contact: "Contact" };
  var STEPS = ["sent", "read", "assigned", "fixed"];
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var embedded = window.self !== window.top, frame = null;   // frame: set when the case page shows the demo
  try { frame = window.frameElement; } catch (e) { /* embedded by another site */ }
  if (embedded) document.documentElement.classList.add("is-embedded");

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* Status lines are read aloud when they change, so an unchanged text is left alone. */
  function put(id, text) { if ($(id).textContent !== text) $(id).textContent = text; }
  function usd(n) { return "$" + Math.round(n).toLocaleString("en-US"); }

  /* ---------- State ---------- */
  function fresh() {
    return { view: "overview", picked: CX.FIRST, sort: "cost", value: 100, leave: 100, team: {}, draft: {}, fixed: {}, log: [],
      reports: CX.MINE.map(function (r) { return { problem: r.problem, text: r.text, state: r.state }; }) };
  }
  function whole(s) {
    var known = function (o, test) { return o && Object.keys(o).every(function (id) { return CX.byId(id) && test(o[id]); }); };
    var reply = function (x) { return x && x.team && x.note; };
    return s && VIEWS[s.view] && CX.byId(s.picked) && s.value >= 50 && s.leave >= 50 && known(s.team, String) && known(s.draft, function (x) { return typeof x === "string"; }) &&
      known(s.fixed, reply) && Array.isArray(s.log) && Array.isArray(s.reports) && s.reports.every(function (r) { return CX.byId(r.problem) && STEPS.indexOf(r.state) >= 0; }) &&
      (s.view !== "reply" || s.fixed[s.picked]);
  }
  /* A full-page visit keeps its place after a reload. If storage is blocked, it lives in memory. */
  function read() {
    if (embedded) return null;
    try { var s = JSON.parse(window.sessionStorage.getItem(KEY)); return whole(s) ? s : null; } catch (e) { return null; }
  }
  var s = read() || fresh();
  function save() { if (!embedded) try { window.sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* memory only */ } }

  function loss(p) { return CX.loss(p) * s.value / 100 * s.leave / 100; }
  function cost(p) { return CX.money(loss(p)); }
  function open() { return CX.PROBLEMS.filter(function (p) { return !s.fixed[p.id]; }); }
  function lossLeft() { return open().reduce(function (sum, p) { return sum + loss(p); }, 0); }
  function effort(p) { return p.effort < 2 ? "Low effort" : p.effort < 4 ? "Medium effort" : "High effort"; }
  function reportsOf(id) { return s.reports.filter(function (r) { return r.problem === id && r.state !== "fixed"; }); }
  function move(id, state, extra) {
    reportsOf(id).forEach(function (r) {
      if (STEPS.indexOf(state) > STEPS.indexOf(r.state) || state === r.state) { r.state = state; Object.keys(extra || {}).forEach(function (k) { r[k] = extra[k]; }); }
    });
  }
  function face(p, happy, active) { return active ? draw(p, happy).replace("<svg ", "<svg data-active ") : draw(p, happy); }

  /* ---------- Overview ---------- */
  function paintOverview() {
    var left = open().length;
    $("scene-title").textContent = !left ? "Every complaint got a reply." : left < CX.PROBLEMS.length ? "Which one is next?" : "Which complaint do you fix first?";
    $("scene-lead").textContent = !left ? "Five problems fixed, and the customers know what changed."
      : left < CX.PROBLEMS.length ? "The problems that are still open cost about " + CX.money(lossLeft()) + " a year."
      : "CX Pulse shows banks and other large companies what each complaint costs. The bigger the face, the higher the cost.";
    $("crowd").innerHTML = CX.PROBLEMS.map(function (p) {
      var done = !!s.fixed[p.id], on = p.id === s.picked;
      return '<li><button type="button" class="who" data-id="' + p.id + '" aria-pressed="' + on + '">' + face(p, done, on) +
        '<span class="who-label"><b>' + esc(p.name) + "</b><small>" + (done ? "Fixed" : cost(p) + " a year") + "</small></span></button></li>";
    }).join("");
    all(".who").forEach(function (b) {
      b.addEventListener("click", function () {
        s.picked = b.getAttribute("data-id"); save();
        all(".who").forEach(function (o) {
          var on = o === b, svg = o.querySelector(".face");
          o.setAttribute("aria-pressed", String(on));
          if (on) svg.setAttribute("data-active", ""); else svg.removeAttribute("data-active");
        });
        paintSay();
      });
    });
    paintSay();
  }
  /* The speech bubble hangs above the chosen character, and its tail reaches the character's head. */
  function paintSay() {
    var p = CX.byId(s.picked), done = s.fixed[p.id];
    $("say").innerHTML = "<p>“" + esc(done ? done.note : p.quote) + '”</p><div class="say-row">' +
      (done ? "<span>" + esc(done.team) + " team fixed it</span>"
        : '<button type="button" class="btn" id="fix-this">Fix this ' + (open().length === CX.PROBLEMS.length ? "first" : "next") + "</button><span>" + effort(p) + "</span>") +
      '</div><svg class="say-tail" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H60L22 100Z" fill="#fff"/></svg>';
    if (!done) $("fix-this").addEventListener("click", function () { toDetail = true; go("workspace"); });
    placeSay();
  }
  function placeSay() {
    var box = $("say"), svg = document.querySelector(".who[aria-pressed=true] .face");
    if (!svg || s.view !== "overview") return;
    var area = box.parentNode.getBoundingClientRect(), head = svg.getBoundingClientRect(), wide = box.offsetWidth;
    var middle = head.left + head.width / 2 - area.left, left = Math.max(0, Math.min(area.width - wide, middle - wide * 0.3));
    box.style.setProperty("--left", left + "px");
    box.style.setProperty("--tail-x", (middle - left) + "px");
    box.style.setProperty("--tail", Math.max(18, head.top - box.getBoundingClientRect().bottom + 2) + "px");
  }

  /* ---------- Workspace ---------- */
  var toDetail = false;                  // on a phone, "Fix this first" and a sent report skip the list and open the problem itself
  function paintWorkspace() { move(s.picked, "read"); save(); paintRows(); paintMap(); paintDetail(); }
  function pick(id, from) {
    s.picked = id; paintWorkspace();
    document.querySelector(from + '[data-id="' + id + '"]').focus({ preventScroll: true });
    $("announce").textContent = CX.byId(id).name + " is open.";
    if (window.innerWidth < 900) $("detail").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" });
  }
  function paintRows() {
    var max = Math.max.apply(null, CX.PROBLEMS.map(loss));
    var order = CX.PROBLEMS.slice().sort(function (a, b) {
      return (!!s.fixed[a.id] - !!s.fixed[b.id]) || (s.sort === "easy" ? a.effort - b.effort : 0) || loss(b) - loss(a);
    });
    $("rows").innerHTML = order.map(function (p) {
      var done = s.fixed[p.id], isNew = reportsOf(p.id).some(function (r) { return r.state === "sent"; });
      var state = done ? done.team + " team fixed it" : s.team[p.id] ? s.team[p.id] + " team has it" : isNew ? "New report" : "Not started";
      return '<li><button type="button" class="line' + (done ? " is-done" : "") + '" data-id="' + p.id + '" aria-pressed="' + (p.id === s.picked) + '"><span class="line-face">' + draw(p, !!done) + "</span>" +
        '<span class="line-name"><b>' + esc(p.name) + "</b><small>" + effort(p) + '</small></span><span class="line-cost"><b>' + (done ? "Fixed" : cost(p)) + "</b><small" + (isNew ? ' class="is-new"' : "") + ">" + esc(state) +
        '</small></span><span class="line-bar" aria-hidden="true"><i style="width:' + (loss(p) / max * 100).toFixed(1) + '%"></i></span></button></li>';
    }).join("");
    all(".line").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-id"), ".line"); }); });
  }
  /* The map answers "what first?" at a glance: higher costs more, further right is harder to fix. */
  function paintMap() {
    var max = Math.max.apply(null, CX.PROBLEMS.map(loss));
    $("plot").innerHTML = '<span class="plot-start">Start here</span>' + CX.PROBLEMS.map(function (p) {
      var done = !!s.fixed[p.id];
      return '<button type="button" class="dot" data-id="' + p.id + '" aria-pressed="' + (p.id === s.picked) + '" aria-label="' + esc(p.topic) + ", " + cost(p) + " a year, " + effort(p).toLowerCase() + (done ? ", fixed" : "") +
        '" style="left:' + (13 + (p.effort - 1) * 18.5) + "%;bottom:" + (7 + loss(p) / max * 70).toFixed(1) + '%">' + draw(p, done) + "<span>" + esc(p.topic) + "</span></button>";
    }).join("");
    all(".dot").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-id"), ".dot"); }); });
  }
  function days(n) { return n === 1 ? "1 day ago" : n + " days ago"; }
  function paintDetail() {
    var p = CX.byId(s.picked), done = s.fixed[p.id];
    var fromApp = s.reports.filter(function (r) { return r.problem === p.id; }).reverse().map(function (r) { return { text: r.text, meta: "Orbit Pay app" + (r.fresh ? ", just now" : "") }; });
    var reviews = fromApp.filter(function (r) { return /just now/.test(r.meta); }).concat(CX.REVIEWS.filter(function (r) { return r.problem === p.id; }).map(function (r) {
      return { text: r.text, meta: r.channel + ", " + r.stars + " of 5 stars, " + days(r.days) };
    }), fromApp.filter(function (r) { return !/just now/.test(r.meta); }));
    $("detail").innerHTML =
      '<header class="detail-head">' + face(p, !!done, true) + '<div><h2 id="detail-title" tabindex="-1">' + esc(p.name) + '</h2><p class="sum"><b>' + cost(p) + "</b> a year</p><p>" +
      p.customers.toLocaleString("en-US") + " customers × " + usd(p.value * s.value / 100) + " a year × " + Math.round(p.leave * s.leave) + "% more likely to leave</p></div></header>" +
      '<div class="quotes-head"><h3>What customers say</h3><button type="button" class="link" id="all-quotes" aria-expanded="false" aria-controls="quotes"' + (reviews.length > 2 ? "" : " hidden") + ">Show all " + reviews.length + '</button></div><ul class="quotes" id="quotes">' +
      reviews.map(function (r, i) { return "<li" + (i > 1 ? " hidden" : "") + "><q>" + esc(r.text) + "</q><small>" + esc(r.meta) + "</small></li>"; }).join("") + "</ul>" +
      (done ? '<div class="closed"><h3>' + esc(done.team) + " team fixed it</h3><p>“" + esc(done.note) + '”</p><div class="row"><a class="btn btn--line" href="#customer" data-go="customer">Open the customer view</a></div></div>'
        : '<form id="fix-form" novalidate><fieldset class="pills"><legend>Which team fixes it?</legend><div>' + CX.TEAMS.map(function (t) {
          return '<label><input type="radio" name="team" value="' + t + '"' + (t === (s.team[p.id] || p.team) ? " checked" : "") + "><span>" + t + "</span></label>";
        }).join("") + '</div></fieldset><label class="field" for="note">What will you tell the customer?</label><textarea id="note" rows="2" maxlength="90" aria-describedby="note-error">' +
          esc(s.draft[p.id] == null ? p.note : s.draft[p.id]) + '</textarea><p class="error" id="note-error" role="alert"></p><div class="row"><button type="submit" class="btn">Send the reply</button></div></form>');
    $("all-quotes").addEventListener("click", function () {
      var more = this.getAttribute("aria-expanded") !== "true";
      this.setAttribute("aria-expanded", String(more)); this.textContent = more ? "Show fewer" : "Show all " + reviews.length;
      all("#quotes li").forEach(function (li, i) { li.hidden = !more && i > 1; });
    });
    if (done) return;
    $("fix-form").addEventListener("change", function (e) {
      if (e.target.name !== "team") return;
      s.team[p.id] = e.target.value; move(p.id, "assigned", { team: e.target.value }); save(); paintRows();
    });
    $("note").addEventListener("input", function () { s.draft[p.id] = this.value; save(); });
    $("fix-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var text = $("note").value.trim(), team = document.querySelector("[name=team]:checked").value;
      if (!required("note", text, "Write what changed so the customer can read it.")) return;
      s.fixed[p.id] = { team: team, note: text };
      move(p.id, "fixed", { team: team, note: text });
      s.log.unshift({ said: p.quote, did: text });
      delete s.team[p.id]; delete s.draft[p.id];
      go("reply", "Reply sent. About " + CX.money(lossLeft()) + " a year is still at risk.");
    });
  }
  function required(id, ok, message) {
    var field = $(id);
    $(id + "-error").textContent = ok ? "" : message;
    if (ok) field.removeAttribute("aria-invalid"); else { field.setAttribute("aria-invalid", "true"); field.focus(); }
    return !!ok;
  }
  /* The number counts down, because the visitor's own choice changed it. */
  var shown = null;
  function paintLoss() {
    var from = shown, to = lossLeft(), start = performance.now();
    shown = to;
    if (from === null || Math.abs(from - to) < 1 || still.matches) { $("loss").textContent = CX.money(to); return; }
    (function tick(now) {
      if (shown !== to) return;
      var t = Math.min(1, Math.max(0, (now - start) / 700));
      $("loss").textContent = CX.money(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  }
  function paintCosts() {
    $("costs-rows").innerHTML = CX.PROBLEMS.map(function (p) {
      return '<tr><th scope="row">' + esc(p.name) + "</th><td>" + p.customers.toLocaleString("en-US") + "</td><td>" + usd(p.value * s.value / 100) + "</td><td>+" + Math.round(p.leave * s.leave) + "%</td><td>" + cost(p) + "</td></tr>";
    }).join("");
  }

  /* ---------- Reply ---------- */
  function paintReply() {
    var p = CX.byId(s.picked), done = s.fixed[p.id];
    $("phone").innerHTML = '<p class="phone-app">Orbit Pay</p><p class="phone-said">You wrote: “' + esc(p.quote) + '”</p><h2 class="phone-note' + (done.note.length > 44 ? " is-long" : "") + '">' + esc(done.note) + "</h2>" +
      '<p class="phone-by">' + esc(done.team) + " team fixed it.</p>" + face(p, still.matches, true);
    $("reply-lead").textContent = "Everyone who reported this problem now knows what changed. The estimated loss drops from " + CX.money(lossLeft() + loss(p)) + " to " + CX.money(lossLeft()) + " a year.";
    $("next").textContent = open().length ? "Fix the next one" : "See all five";
  }
  /* The face arrives upset, then smiles. */
  function cheer() { var svg = document.querySelector(".phone .face"); if (svg) svg.classList.add("is-happy", "jump"); }

  /* ---------- Customer view ---------- */
  function paintCustomer() {
    $("reports").innerHTML = s.reports.slice().reverse().map(function (r) {
      var at = STEPS.indexOf(r.state), names = ["Sent", "Read", "Assigned", "Fixed"];
      return '<li><p class="report-text">“' + esc(r.text) + '”</p><ol class="steps" aria-label="Status">' + names.map(function (n, i) {
        return '<li class="' + (i <= at ? "is-done" : "") + '"' + (i === at ? ' aria-current="step"' : "") + ">" + n + (i <= at ? '<span class="sr-only">, done</span>' : "") + "</li>";
      }).join("") + "</ol>" + (r.state === "fixed" ? '<p class="answer-text"><b>' + esc(r.team) + " team:</b> " + esc(r.note) + "</p>" : r.team ? "<p>" + esc(r.team) + " team is working on it.</p>" : "") + "</li>";
    }).join("");
    $("log").innerHTML = s.log.concat([{ said: "Transfers took a day to arrive.", did: "Transfers now arrive in seconds." }]).map(function (x) {
      return "<li><p><b>You said</b> " + esc(x.said) + "</p><p><b>We did</b> " + esc(x.did) + "</p></li>";
    }).join("");
  }
  $("topics").innerHTML = CX.PROBLEMS.map(function (p) { return '<label><input type="radio" name="topic" value="' + p.id + '"><span>' + esc(p.topic) + "</span></label>"; }).join("");
  $("report-form").addEventListener("change", function () { $("topic-error").textContent = ""; });
  $("report-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var topic = document.querySelector("[name=topic]:checked"), text = $("report").value.trim();
    $("report-done").hidden = true;
    if (!topic) { $("topic-error").textContent = "Choose what it is about."; document.querySelector("[name=topic]").focus(); return; }
    if (!required("report", text.length >= 10, "Add a few more words so the team can act on it.")) return;
    /* A new report opens a fixed problem again. */
    delete s.fixed[topic.value];
    s.reports.push({ problem: topic.value, text: text, state: "sent", fresh: true });
    s.picked = topic.value; save();
    this.reset(); paintCustomer(); paintFoot();
    $("report-done").hidden = false; $("report-done").focus();
  });

  /* ---------- Plans ---------- */
  function paintFinder() {
    var vol = +$("f-vol").value, hours = +$("f-hrs").value, rate = +$("f-rate").value, cut = +$("f-cut").value;
    var plan = CX.PLANS.filter(function (p) { return vol <= p.limit; })[0], saved = hours * 52 / 12 * rate * cut / 100, net = saved - plan.monthly;
    $("f-vol-out").textContent = vol.toLocaleString("en-US");
    $("f-hrs-out").textContent = hours; $("f-rate-out").textContent = usd(rate); $("f-cut-out").textContent = cut + "%";
    $("f-plan").textContent = plan.name + " fits";
    $("f-cost").textContent = (plan.limit === Infinity ? "from " : "") + usd(plan.monthly) + " a month";
    $("f-saved").textContent = usd(saved) + " a month";
    $("f-net").textContent = (net < 0 ? "−" : "+") + usd(Math.abs(net)) + " a month";
    put("f-verdict", net >= 0 ? "The time your team saves pays for the plan."
      : "Saved time alone does not pay for the plan. The rest has to come from customers who stay because the right problem was fixed.");
  }
  /* Profit from one Growth customer after some months: $549 a month at an 80% margin, minus $4,500 to
     win them, when 20% of customers leave every year. */
  var KEEP = Math.pow(0.8, 1 / 12);
  function earned(m) { return 549 * 0.8 * (1 - Math.pow(KEEP, m)) / (1 - KEEP) - 4500; }
  function signed(n) { return (n < 0 ? "−" : "+") + usd(Math.abs(n)); }
  function paintCurve() {
    var box = $("curve"), W = box.clientWidth, H = 250, L = 46, R = 12, T = 12, B = 30, month = +$("f-month").value, small = W < 460;
    if (!W) return;
    var x = function (m) { return L + m / 24 * (W - L - R); }, y = function (v) { return T + (5000 - v) / 10000 * (H - T - B); };
    var d = "", back = 0;
    for (var m = 0; m <= 24; m += 0.5) d += (m ? "L" : "M") + x(m).toFixed(1) + " " + y(earned(m)).toFixed(1);
    while (earned(back) < 0) back += 0.05;
    box.innerHTML = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="Profit from one Growth customer over 24 months. It starts at minus $4,500, reaches zero after about ' + Math.round(back) + " months and ends at " + signed(earned(24)) + '.">' +
      [[5000, "$5k"], [0, "$0"], [-5000, "−$5k"]].map(function (g) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g[0]) + '" y2="' + y(g[0]) + '" class="' + (g[0] ? "grid" : "zero") + '"/><text x="' + (L - 10) + '" y="' + (y(g[0]) + 5) + '" text-anchor="end">' + g[1] + "</text>"; }).join("") +
      (small ? [0, 12, 24] : [0, 6, 12, 18, 24]).map(function (n) { return '<text x="' + x(n) + '" y="' + (H - 6) + '" text-anchor="' + (n === 24 ? "end" : "middle") + '">' + (n === 24 ? "24 months" : n) + "</text>"; }).join("") +
      '<line class="cross" x1="' + x(month) + '" x2="' + x(month) + '" y1="' + T + '" y2="' + (H - B) + '"/><path d="' + d + '" class="curve-line"/>' +
      '<circle cx="' + x(back) + '" cy="' + y(0) + '" r="6" class="curve-back"/><text class="curve-note" x="' + (x(back) + 12) + '" y="' + (y(0) + 24) + '">' + (small ? "Month " : "Paid back in month ") + Math.round(back) + '</text><circle cx="' + x(month) + '" cy="' + y(earned(month)) + '" r="7" class="curve-now"/></svg>';
    $("f-month-label").textContent = "After " + month + (month === 1 ? " month" : " months");
    $("f-month-out").textContent = signed(earned(month));
  }
  $("f-month").addEventListener("input", paintCurve);
  $("curve").addEventListener("pointermove", function (e) {
    var box = this.getBoundingClientRect(), m = Math.round((e.clientX - box.left - 46) / (box.width - 58) * 24);
    if (m >= 0 && m <= 24) { $("f-month").value = m; paintCurve(); }
  });
  ["f-vol", "f-hrs", "f-rate", "f-cut"].forEach(function (id) { $(id).addEventListener("input", paintFinder); });

  /* ---------- Contact ---------- */
  $("contact-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("c-name").value.trim(), text = $("c-text").value.trim();
    var named = required("c-name", name, "Add your name so I know who to answer."), written = required("c-text", text.length >= 10, "Write at least one sentence.");
    if (!named) $("c-name").focus();
    $("c-done").hidden = !(named && written);
    if (!(named && written)) return;
    $("c-open").href = "mailto:layaabbasova@gmail.com?subject=" + encodeURIComponent("CX Pulse: message from " + name) + "&body=" + encodeURIComponent(text + "\n\n" + name);
    $("c-done").focus();
  });

  $("copy-email").addEventListener("click", function () {
    var button = this, say = function (text) { button.textContent = text; $("announce").textContent = text === "Copied" ? "Email address copied." : text; };
    var failed = function () { say("Select the address to copy it"); };
    if (window.navigator.clipboard) window.navigator.clipboard.writeText("layaabbasova@gmail.com").then(function () { say("Copied"); }, failed); else failed();
  });

  /* ---------- Moving between views ---------- */
  function paintFoot() { $("restart").hidden = !(s.log.length || s.reports.length > CX.MINE.length); }
  function render() {
    document.body.setAttribute("data-view", s.view);
    document.title = VIEWS[s.view] + " — CX Pulse demo";
    all(".view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== s.view; });
    all(".nav a").forEach(function (a) {
      if (a.getAttribute("data-go") === (s.view === "reply" ? "workspace" : s.view)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    /* Only one drawing at a time may carry the moving character. */
    ["crowd", "detail", "plot", "phone"].forEach(function (id) { $(id).innerHTML = ""; });
    if (s.view === "overview") paintOverview();
    if (s.view === "workspace") { paintWorkspace(); paintLoss(); }
    if (s.view === "reply") paintReply();
    if (s.view === "customer") paintCustomer();
    if (s.view === "plans") paintCurve();
    paintFoot(); fitFrame();
  }
  function go(view, message, fromHistory) {
    if (view === "overview" && s.fixed[s.picked] && open().length) s.picked = open().sort(function (a, b) { return loss(b) - loss(a); })[0].id;
    if (view === "reply" && !s.fixed[s.picked]) view = "workspace";
    s.view = view; save(); closeMenu();
    if (!embedded && !fromHistory) try { window.history.pushState({ view: view }, "", "#" + view); } catch (e) { /* opened from a file */ }
    var update = function () {
      render();
      var direct = toDetail && view === "workspace" && window.innerWidth < 900;
      toDetail = false;
      (direct ? $("detail-title") : document.querySelector('.view[data-view="' + view + '"] h1')).focus({ preventScroll: true });
      if (direct) $("detail").scrollIntoView({ block: "start", behavior: "instant" });
      else {
        window.scrollTo({ top: 0, behavior: "instant" });
        if (frame && frame.getBoundingClientRect().top < 0) frame.scrollIntoView({ block: "start" });
      }
      $("announce").textContent = message || "";
    };
    var after = function () { if (s.view === "reply") cheer(); };
    if (!document.startViewTransition || still.matches) { update(); after(); return; }
    /* The chosen character moves to its place in the next view. The browser may skip the animation,
       for example when the phone is turned. The view still changes. */
    var moving = document.startViewTransition(update);
    moving.ready.catch(function () {});
    moving.finished.then(after, after);
  }
  /* Links with data-go work inside a frame and from a file, where the address can't change. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-go]");
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); toDetail = a.hasAttribute("data-detail"); go(a.getAttribute("data-go"));
  });
  function fromHash() { var v = window.location.hash.slice(1); return VIEWS[v] ? v : null; }
  window.addEventListener("popstate", function () { var v = fromHash(); if (v || !window.location.hash) go(v || "overview", "", true); });

  function closeMenu() { $("menu").setAttribute("aria-expanded", "false"); fitFrame(); }
  $("menu").addEventListener("click", function () { this.setAttribute("aria-expanded", String(this.getAttribute("aria-expanded") !== "true")); fitFrame(); });
  $("nav").addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); $("menu").focus(); } });
  $("next").addEventListener("click", function () { go("overview"); });

  /* On a phone, the frame in the case page grows with the demo, so nothing scrolls inside it. */
  function fitFrame() {
    if (!frame) return;
    var small = window.innerWidth < 900;
    document.documentElement.classList.toggle("is-fitted", small);
    frame.style.height = small ? Math.ceil(document.body.getBoundingClientRect().height) + "px" : "";
  }

  /* ---------- Start ---------- */
  all("[name=sort]").forEach(function (r) { r.checked = r.value === s.sort; r.addEventListener("change", function () { s.sort = r.value; save(); paintRows(); }); });
  [["a-value", "value"], ["a-leave", "leave"]].forEach(function (x) {
    var input = $(x[0]), show = function () { input.value = s[x[1]]; $(x[0] + "-out").textContent = s[x[1]] + "%"; };
    show();
    input.addEventListener("input", function () { s[x[1]] = +input.value; save(); show(); paintCosts(); paintRows(); paintMap(); paintDetail(); shown = null; paintLoss(); });
  });
  $("open-costs").addEventListener("click", function () {
    var box = $("costs"), fitted = document.documentElement.classList.contains("is-fitted");
    /* In the case page on a phone, the frame is taller than the screen, so the dialog opens next to its button. */
    box.style.marginTop = fitted ? Math.max(16, this.getBoundingClientRect().top - 90) + "px" : "";
    box.style.maxHeight = fitted ? window.parent.innerHeight - 32 + "px" : "";
    paintCosts(); box.showModal();
    if (!frame) return;
    /* The case page scrolls if a part of the dialog is outside the screen. */
    var d = box.getBoundingClientRect(), top = frame.getBoundingClientRect().top + d.top - 16, below = top + d.height + 32 - window.parent.innerHeight;
    window.parent.scrollBy({ top: top < 0 || below > top ? top : Math.max(0, below), behavior: still.matches ? "auto" : "smooth" });
  });
  $("costs").addEventListener("click", function (e) { if (e.target === this) this.close(); });
  $("restart").addEventListener("click", function () {
    s = fresh(); shown = null; $("a-value").value = $("a-leave").value = 100; $("a-value-out").textContent = $("a-leave-out").textContent = "100%"; $("report-done").hidden = true;
    all("[name=sort]").forEach(function (r) { r.checked = r.value === s.sort; });
    go("overview", "The demo starts again.");
  });
  window.addEventListener("resize", function () { placeSay(); if (s.view === "plans") paintCurve(); fitFrame(); });
  /* On a phone the tables turn into lists, and every value brings its column name along. */
  all(".wide").forEach(function (t) { var names = all("thead th", t).map(function (th) { return th.textContent; }); all("tbody tr", t).forEach(function (tr) { all("td", tr).forEach(function (td, i) { td.setAttribute("data-label", names[i + 1]); }); }); });
  if (window.ResizeObserver) new ResizeObserver(fitFrame).observe(document.body);
  var asked = embedded ? null : fromHash();
  if (asked && asked !== s.view && (asked !== "reply" || s.fixed[s.picked])) s.view = asked;
  paintFinder(); render();
  if (s.view === "reply") cheer();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeSay(); fitFrame(); });
})();
