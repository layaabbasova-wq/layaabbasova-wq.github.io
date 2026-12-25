/* The demo is one page with six views. The main path is Overview (choose a complaint), Workspace
   (give it to a team and answer), Reply (the customer hears back) and Customer view. */
(function () {
  "use strict";
  var CX = window.CX, draw = window.CXFaces.draw;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); };
  var KEY = "cxpulse.demo.v5";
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
    return { view: "overview", picked: CX.FIRST, value: 100, leave: 100, team: {}, draft: {}, fixed: {}, answers: {}, log: [],
      reports: CX.MINE.map(function (r) { return { problem: r.problem, text: r.text, state: r.state }; }) };
  }
  function whole(s) {
    var known = function (o, test) { return o && Object.keys(o).every(function (id) { return CX.byId(id) && test(o[id]); }); };
    var reply = function (x) { return x && x.team && x.note && x.said; };
    var answered = function (o) { return o && Object.keys(o).every(function (id) { return CX.QUESTIONS[id] && (o[id] === "yes" || o[id] === "no"); }); };
    return s && VIEWS[s.view] && CX.byId(s.picked) && s.value >= 50 && s.leave >= 50 && known(s.team, String) && known(s.draft, function (x) { return typeof x === "string"; }) &&
      known(s.fixed, reply) && answered(s.answers) && Array.isArray(s.log) && Array.isArray(s.reports) && s.reports.every(function (r) { return CX.byId(r.problem) && STEPS.indexOf(r.state) >= 0; }) &&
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
  function effort(p) { return p.effort < 2 ? "Easy to fix" : p.effort < 4 ? "Takes some work" : "Hard to fix"; }
  function pricey(p) { return loss(p) > 0.7 * Math.max.apply(null, CX.PROBLEMS.map(loss)); }
  function quick(p) { return pricey(p) && p.effort < 2; }
  function ranked() { return open().sort(function (a, b) { return quick(b) - quick(a) || loss(b) - loss(a); }); }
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
      : "CX Pulse shows banks and other large companies what each complaint costs. Choose one. The bigger the face, the higher the cost.";
    $("crowd").innerHTML = CX.PROBLEMS.map(function (p) {
      var done = !!s.fixed[p.id], on = p.id === s.picked;
      return '<li><button type="button" class="who" data-id="' + p.id + '" aria-pressed="' + on + '">' + face(p, done, on) +
        '<span class="who-label"><b>' + esc(p.name) + "</b><small>" + (done ? "Fixed" : cost(p) + " a year") + "</small></span></button></li>";
    }).join("");
    all("#crowd .who").forEach(function (b) {
      b.addEventListener("click", function () {
        s.picked = b.getAttribute("data-id"); save();
        all("#crowd .who").forEach(function (o) {
          var on = o === b, svg = o.querySelector(".face");
          o.setAttribute("aria-pressed", String(on));
          if (on) svg.setAttribute("data-active", ""); else svg.removeAttribute("data-active");
        });
        paintSay();
      });
    });
    paintSay();
  }
  var TAIL = '<svg class="say-tail" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H60L22 100Z" fill="#fff"/></svg>';
  function paintSay() {
    var p = CX.byId(s.picked), done = s.fixed[p.id];
    $("say").innerHTML = "<p>“" + esc(done ? done.note : p.quote) + '”</p><div class="say-row">' +
      (done ? (open().length ? "" : '<button type="button" class="btn" id="again">Start again</button>') + "<span>" + esc(done.team) + " team fixed it</span>"
        : '<button type="button" class="btn" id="fix-this">Fix this ' + (open().length === CX.PROBLEMS.length ? "first" : "next") + "</button><span>" + (pricey(p) ? "Costs a lot, " : "Costs less, ") + effort(p).toLowerCase() + "</span>") + "</div>" + TAIL;
    if (!done) $("fix-this").addEventListener("click", function () { toDetail = true; go("workspace"); });
    if ($("again")) $("again").addEventListener("click", startAgain);
    place($("say"));
  }
  /* The speech bubble hangs above the chosen character, and its tail reaches the character's head. */
  function place(box) {
    var svg = box.parentNode.querySelector(".who[aria-pressed=true] .face"), wide = box.offsetWidth;
    if (!svg || !wide) return;
    var area = box.parentNode.getBoundingClientRect(), head = svg.getBoundingClientRect();
    var middle = head.left + head.width / 2 - area.left, left = Math.max(0, Math.min(area.width - wide, middle - wide * 0.3));
    box.style.setProperty("--left", left + "px");
    box.style.setProperty("--tail-x", (middle - left) + "px");
    box.style.setProperty("--tail", Math.max(18, head.top - box.getBoundingClientRect().bottom + 2) + "px");
  }

  all("[data-coin]").forEach(function (el) { el.insertAdjacentHTML("beforeend", draw(CX.byId("fees"), el.getAttribute("data-coin") === "happy")); });

  /* ---------- Workspace ---------- */
  var toDetail = false;                  // on a phone, "Fix this first" and a sent report skip the list and open the problem itself
  var choice = {}, changing = null;      // the team that is marked but not confirmed yet, and the problem that is moving to another team
  function paintWorkspace() {
    var team = s.team[s.picked];
    move(s.picked, team ? "assigned" : "read", team ? { team: team } : null); save(); paintRows(); paintDetail();
  }
  function pick(id) {
    s.picked = id; changing = null; paintWorkspace();
    document.querySelector('.line[data-id="' + id + '"]').focus({ preventScroll: true });
    $("announce").textContent = CX.byId(id).name + " is open.";
    if (window.innerWidth < 900) $("detail").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" });
  }
  /* One list answers "what first?" in words. It starts with a problem that costs a lot and is easy to fix, then goes by cost. */
  function paintRows() {
    var max = Math.max.apply(null, CX.PROBLEMS.map(loss)), next = ranked(), first = next[0];
    var row = function (p) {
      var done = s.fixed[p.id], isNew = reportsOf(p.id).some(function (r) { return r.state === "sent"; });
      var state = done ? done.team + " team fixed it" : s.team[p.id] ? s.team[p.id] + " team has it" : isNew ? "New report" : effort(p);
      return '<li><button type="button" class="line' + (done ? " is-done" : "") + '" data-id="' + p.id + '" aria-pressed="' + (p.id === s.picked) + '"><span class="line-face">' + draw(p, !!done) + "</span>" +
        '<span class="line-name"><b>' + esc(p.name) + "</b><small" + (isNew ? ' class="is-new"' : "") + ">" + esc(state) + '</small></span><b class="line-cost">' + (done ? "Fixed" : cost(p)) +
        '</b><span class="line-bar" aria-hidden="true"><i style="width:' + (loss(p) / max * 100).toFixed(1) + '%"></i></span></button></li>';
    };
    var group = function (title, why, list) { return list.length ? "<section><h2>" + title + "</h2>" + (why ? "<p>" + why + "</p>" : "") + "<ul>" + list.map(row).join("") + "</ul></section>" : ""; };
    $("rows").innerHTML = group("Start here", !first ? "" : quick(first) ? "It costs a lot and is easy to fix." : next.length > 1 ? "It costs the most of the ones left." : "It is the last one.", next.slice(0, 1)) +
      group("Next", "", next.slice(1)) + group("Fixed", "", CX.PROBLEMS.filter(function (p) { return s.fixed[p.id]; }));
    all(".line").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-id")); }); });
  }
  function days(n) { return n === 1 ? "1 day ago" : n + " days ago"; }
  function paintDetail() {
    var p = CX.byId(s.picked), done = s.fixed[p.id], team = s.team[p.id], marked = choice[p.id] || team || p.team;
    var fromApp = s.reports.filter(function (r) { return r.problem === p.id && !r.review; }).reverse().map(function (r) { return { text: r.text, meta: "Orbit Pay app" + (r.fresh ? ", just now" : "") }; });
    var reviews = fromApp.filter(function (r) { return /just now/.test(r.meta); }).concat(CX.REVIEWS.filter(function (r) { return r.problem === p.id; }).map(function (r) {
      return { text: r.text, meta: r.channel + (r.stars ? ", " + r.stars + " of 5 stars, " : ", ") + days(r.days) };
    }), fromApp.filter(function (r) { return !/just now/.test(r.meta); }));
    $("detail").innerHTML =
      '<header class="detail-head">' + face(p, !!done, true) + '<div><h2 id="detail-title" tabindex="-1">' + esc(p.name) + '</h2><p class="sum"><b>' + cost(p) + "</b> a year</p><p>" +
      p.customers.toLocaleString("en-US") + " customers affected</p></div></header>" +
      '<div class="quotes-head"><h3>What customers say</h3><button type="button" class="link" id="all-quotes" aria-expanded="false" aria-controls="quotes"' + (reviews.length > 1 ? "" : " hidden") + ">Show all " + reviews.length + '</button></div><ul class="quotes" id="quotes">' +
      reviews.map(function (r, i) { return "<li" + (i > 0 ? " hidden" : "") + "><q>" + esc(r.text) + "</q><small>" + esc(r.meta) + "</small></li>"; }).join("") + "</ul>" +
      (done ? '<div class="closed"><h3>' + esc(done.team) + " team fixed it</h3><p>“" + esc(done.note) + '”</p><div class="row"><a class="btn btn--line" href="#customer" data-go="customer">Open the customer view</a></div></div>'
        : !team || changing === p.id ? '<form id="team-form"><fieldset class="pills"><legend>Which team fixes it?</legend><div>' + CX.TEAMS.map(function (t) {
          return '<label><input type="radio" name="team" value="' + t + '"' + (t === marked ? " checked" : "") + "><span>" + t + "</span></label>";
        }).join("") + '</div></fieldset><button type="submit" class="btn" id="give">Give it to ' + marked + "</button></form>"
        : '<form id="fix-form" novalidate><p class="owner" id="owner" tabindex="-1"><b>' + team + ' team has it.</b> <button type="button" class="link" id="change-team">Change team</button></p><div class="field-row"><label class="field" for="note">What will you tell the customer?</label><small id="note-left"></small></div><textarea id="note" rows="2" maxlength="90" aria-describedby="note-left note-error">' +
          esc(s.draft[p.id] == null ? p.note : s.draft[p.id]) + '</textarea><p class="error" id="note-error" role="alert"></p><div class="row"><button type="submit" class="btn">Mark as fixed and reply</button></div></form>');
    $("all-quotes").addEventListener("click", function () {
      var more = this.getAttribute("aria-expanded") !== "true";
      this.setAttribute("aria-expanded", String(more)); this.textContent = more ? "Show fewer" : "Show all " + reviews.length;
      all("#quotes li").forEach(function (li, i) { li.hidden = !more && i > 0; });
    });
    if (done) return;
    if ($("team-form")) {
      $("team-form").addEventListener("change", function (e) { choice[p.id] = e.target.value; $("give").textContent = "Give it to " + e.target.value; });
      $("team-form").addEventListener("submit", function (e) {
        e.preventDefault();
        s.team[p.id] = document.querySelector("[name=team]:checked").value; delete choice[p.id]; changing = null;
        paintWorkspace(); $("owner").focus({ preventScroll: true });
      });
      return;
    }
    $("change-team").addEventListener("click", function () { changing = p.id; paintDetail(); document.querySelector("[name=team]:checked").focus({ preventScroll: true }); });
    showLeft($("note"));
    $("note").addEventListener("input", function () { s.draft[p.id] = this.value; save(); });
    $("fix-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var text = $("note").value.trim();
      if (!required("note", text, "Write what changed so the customer can read it.")) return;
      /* The customer gets an answer to their own words. Without a report from them, a review stands in for it. */
      if (!reportsOf(p.id).length) s.reports.push({ problem: p.id, text: p.quote, state: "read", review: true });
      var said = reportsOf(p.id).pop().text;
      s.fixed[p.id] = { team: team, note: text, said: said };
      move(p.id, "fixed", { team: team, note: text });
      s.log.unshift({ said: said, did: text });
      delete s.team[p.id]; delete s.draft[p.id];
      go("reply", "Marked as fixed. About " + CX.money(lossLeft()) + " a year is still at risk.");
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
    $("phone").innerHTML = '<p class="phone-app">Orbit Pay</p><p class="phone-said">You wrote: “' + esc(done.said) + '”</p><h2 class="phone-note' + (done.note.length > 44 ? " is-long" : "") + '">' + esc(done.note) + "</h2>" +
      '<p class="phone-by">' + esc(done.team) + " team fixed it.</p>" + face(p, still.matches, true);
    $("reply-lead").textContent = "The estimated loss drops from " + CX.money(lossLeft() + loss(p)) + " to " + CX.money(lossLeft()) + " a year.";
    $("next").textContent = open().length ? "Fix the next one" : "See all five";
  }
  /* The face arrives upset, then smiles. */
  function cheer() { var svg = document.querySelector(".phone .face"); if (svg) svg.classList.add("is-happy", "jump"); }

  /* A field that stops taking letters says so: first the limit, then how many are left. */
  function showLeft(box) {
    var left = box.maxLength - box.value.length;
    $(box.id + "-left").textContent = left > 20 ? "Up to " + box.maxLength + " characters" : left ? left + (left === 1 ? " character" : " characters") + " left" : "No characters left";
    if (!left && document.activeElement === box) $("announce").textContent = "No characters left";
  }
  document.addEventListener("input", function (e) { if (e.target.tagName === "TEXTAREA" && e.target.maxLength > 0) showLeft(e.target); });
  showLeft($("report"));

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
    this.reset(); showLeft($("report")); paintCustomer(); paintFoot();
    $("report-done").hidden = false; $("report-done").focus();
  });

  /* ---------- Plans ---------- */
  /* Firefox fills a slider by itself. Other browsers read --fill. */
  function fill(r) { r.style.setProperty("--fill", (r.value - r.min) / (r.max - r.min) * 100 + "%"); }
  document.addEventListener("input", function (e) { if (e.target.type === "range") fill(e.target); });
  /* A finger that scrolls the page over a slider does not move it. The browser cancels the touch when it starts to scroll. */
  var held = null;
  document.addEventListener("pointerdown", function (e) { held = e.target.type === "range" ? e.target.value : null; }, true);
  document.addEventListener("pointercancel", function (e) {
    var r = e.target;
    if (r.type !== "range" || held === null || r.value === held) return;
    r.value = held; r.dispatchEvent(new Event("input", { bubbles: true }));
  }, true);
  /* The slider steps through round numbers. A crowd of complaints, one face for every 1,000 reviews,
     walks into the plan that has room for it. */
  var STOPS = [1000, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000];
  var MIX = "pay fees support alerts kyc fees support pay alerts fees kyc support alerts".split(" ").map(CX.byId);
  function plan() { return CX.PLANS.filter(function (p) { return STOPS[$("f-vol").value] <= p.limit; })[0]; }
  function paintPlans() {
    var fits = plan(), number = STOPS[$("f-vol").value].toLocaleString("en-US"), faces = STOPS[$("f-vol").value] / 1000, mob = $("mob");
    $("f-vol-out").textContent = number;
    $("f-vol").setAttribute("aria-valuetext", number + " reviews a month");
    all(".plan").forEach(function (el) {
      var on = el.getAttribute("data-plan") === fits.name;
      el.classList.toggle("is-open", on); el.querySelector("button").setAttribute("aria-pressed", String(on));
      if (on && !el.contains($("room"))) el.appendChild($("room"));
    });
    while (mob.children.length > faces) mob.removeChild(mob.lastChild);
    while (mob.children.length < faces) mob.insertAdjacentHTML("beforeend", draw(MIX[mob.children.length % MIX.length]));
    put("f-plan", fits.name + " fits " + number + " reviews a month.");
    paintBalance();
  }
  $("f-vol").addEventListener("input", paintPlans);
  all(".plan").forEach(function (el) {
    el.querySelector("button").addEventListener("click", function () {
      if (el.classList.contains("is-open")) return;
      $("f-vol").value = el.getAttribute("data-stop"); fill($("f-vol")); paintPlans();
    });
  });
  /* The plan's price against the time a team saves, at $45 an hour when half of the sorting goes away. The heavier side goes down, and the size of both
     follows the dollars. The clock smiles when saved time pays for the plan. */
  function paintBalance() {
    var fits = plan(), hours = +$("f-hrs").value;
    var saved = hours * 52 / 12 * 45 / 2, net = saved - fits.monthly, unit = 22200 / Math.max(saved, fits.monthly);
    var tilt = 12 * Math.tanh(3 * net / (saved + fits.monthly)), c = Math.sqrt(saved * unit / Math.PI) / 97, w = Math.sqrt(fits.monthly * unit / 13400);
    var stand = function (x, half, tall, k) { return '<g transform="translate(' + (x - half * k).toFixed(1) + " " + (316 - tall * k).toFixed(1) + ") scale(" + k.toFixed(3) + ')">'; };
    $("balance").innerHTML = '<svg viewBox="0 84 640 312"><path d="M320 326l46 66h-92z" fill="#FFCC47" stroke="#FFCC47" stroke-width="10" stroke-linejoin="round"/><g transform="rotate(' + tilt.toFixed(2) + ' 320 326)"><rect x="50" y="316" width="540" height="16" rx="8" fill="#1A1238"/>' +
      stand(160, 75, 160, w) + '<circle cx="75" cy="20" r="15" fill="none" stroke="#1A1238" stroke-width="10"/><path d="M40 36h70a8 8 0 0 1 8 6l28 106a10 10 0 0 1-10 12H14a10 10 0 0 1-10-12L32 42a8 8 0 0 1 8-6z" fill="#1A1238"/><text x="75" y="122" fill="#fff" font-size="68" font-weight="700" text-anchor="middle">$</text></g>' +
      stand(480, 110, 232, c) + window.CXFaces.clock(net >= 0) + "</g></g></svg>";
    $("f-hrs-out").textContent = hours; $("f-hrs-unit").textContent = hours === 1 ? "hour" : "hours";
    $("f-name").textContent = fits.name + " plan";
    $("f-cost").textContent = (fits.limit === Infinity ? "from " : "") + usd(fits.monthly) + " a month";
    $("f-saved").textContent = usd(saved) + " a month";
    put("f-verdict", net >= 0 ? "Yes, by " + usd(net) + " a month."
      : "Not with saved time alone. The plan costs " + usd(-net) + " a month more.");
  }
  $("f-hrs").addEventListener("input", paintBalance);
  /* Profit from one Growth customer after some months: $549 a month at an 80% margin, minus $4,500 to
     win them, when 20% of customers leave every year. */
  var KEEP = Math.pow(0.8, 1 / 12);
  function earned(m) { return 549 * 0.8 * (1 - Math.pow(KEEP, m)) / (1 - KEEP) - 4500; }
  function signed(n) { return (n < 0 ? "−" : "+") + usd(Math.abs(n)); }
  /* The ground is zero. The coin starts deep below it and climbs out when the customer is paid back. */
  function paintClimb() {
    var W = $("hill").clientWidth, H = $("hill").clientHeight, small = window.innerWidth < 900, month = +$("f-month").value;
    if (!W) return;
    var band = small ? 58 : 92, edge = parseFloat(window.getComputedStyle($("climb-title").parentNode)[small ? "paddingLeft" : "left"]);
    var L = edge + band / 2, top = small ? 108 : 132, u = (H - top - (small ? 92 : 112)) / (4500 + earned(24)), zero = top + earned(24) * u;
    var x = function (m) { return L + m / 24 * (W - 2 * L); }, y = function (v) { return zero - v * u; }, d = "", back = 0;
    for (var m = 0; m <= 24; m += 0.5) d += (m ? "L" : "M") + x(m).toFixed(1) + " " + y(earned(m)).toFixed(1);
    while (earned(back) < 0) back += 0.01;
    var road = function (side, colour, dash) { return '<g clip-path="url(#' + side + ')" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '" stroke="' + colour + '" stroke-width="' + band + '"/><path d="' + d + '" stroke="' + dash + '" stroke-width="3" stroke-dasharray="1 12"/></g>'; };
    var pole = x(back), high = small ? 74 : 92, flag = small ? 92 : 116;
    var note = function (tx, ty, text, colour, anchor) { return '<text x="' + tx + '" y="' + ty + '" fill="' + colour + '" text-anchor="' + anchor + '">' + text + "</text>"; };
    $("ground").innerHTML = '<svg width="' + W + '" height="' + H + '"><defs><clipPath id="over"><rect width="' + W + '" height="' + zero + '"/></clipPath><clipPath id="under"><rect y="' + zero + '" width="' + W + '" height="' + (H - zero) + '"/></clipPath></defs>' +
      '<rect y="' + zero + '" width="' + W + '" height="' + (H - zero) + '" fill="#1A1238"/>' + road("over", "#fff", "#1A1238") + road("under", "#43366F", "#fff") +
      '<path d="M' + pole + " " + zero + "v-" + high + '" stroke="#1A1238" stroke-width="6" stroke-linecap="round"/><path d="M' + pole + " " + (zero - high) + "h-" + flag + "l12 17-12 17h" + flag + 'z" fill="#17B26A" stroke="#17B26A" stroke-width="4" stroke-linejoin="round"/>' +
      note(pole - 10, zero - high + 23, "Paid back", "#1A1238", "end") + (month > (small ? 5 : 3) ? note(L + band * 0.72, y(-4500) + (small ? 26 : 46), signed(-4500), "#fff", "start") : "") +
      (month < (small ? 15 : 19) ? note(x(24) - band * 0.7, y(earned(24)) - band * 0.42, signed(earned(24)), "#1A1238", "end") : "") +
      (W < 380 ? [0, 6, 12, 24] : [0, 6, 12, 18, 24]).map(function (n) { return note(n === 24 ? x(n) + band / 2 : n ? x(n) : x(0) - band / 2, H - (small ? 14 : 22), n === 24 ? "24 months" : n || "Start", "#CFC8E2", n === 24 ? "end" : n ? "middle" : "start"); }).join("") + "</svg>";
    var value = earned(month), spent = value < 0, below = spent && month > (small ? 3 : 5), tag, after = "after " + month + (month === 1 ? " month" : " months");
    /* An arrow is left out where it would leave the screen or cover the flag. */
    var reach = (small ? 54 : 84) * 0.7 + 12, r = small ? 16 : 23, at = y(value);
    var onward = month < 24 && x(month) + reach + r < W, before = month > 0 && x(month) - reach - r > 0 &&
      !(Math.abs(x(month) - reach - pole + flag / 2) < flag / 2 + r && Math.abs(at - zero + high - 17) < 17 + r);
    var arrow = function (side) { return '<svg class="arrow arrow--' + side + '" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16.5" fill="#1A1238" stroke="#fff" stroke-width="3"/><path d="M15 11l7 7-7 7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
    $("climber").innerHTML = draw(CX.byId("fees"), !spent) + (before ? arrow("back") : "") + (onward ? arrow("on") : "") + "<p><b>" + signed(value) + "</b>" + (month ? after : "at the start") + "</p>";
    tag = $("climber").querySelector("p");
    $("climber").style.left = x(month) + "px"; $("climber").style.top = y(value) + "px";
    $("climber").style.setProperty("--coin", (small ? 54 : 84) + "px");
    tag.style.setProperty("--lift", below ? (small ? 38 : 60) + "px" : "calc(-100% - " + (small ? 36 : 54) + "px)");
    var half = tag.offsetWidth / 2, room = small ? 8 : 16;
    /* The amount stays beside the flag, never on it. */
    var least = !spent && month < 18 ? pole + 12 : room;
    tag.style.setProperty("--shift", Math.max(least + half - x(month), Math.min(0, W - room - half - x(month))) + "px");
    $("f-month").style.left = L - 45 + "px"; $("f-month").style.width = W - 2 * L + 90 + "px";     // the hidden knob is 90px wide and sits on the coin
    $("f-month").setAttribute("aria-valuetext", signed(value) + " " + (month ? after : "at the start"));
  }
  $("f-month").addEventListener("input", function () { $("climber").classList.remove("is-calling"); paintClimb(); });
  /* The arrows beside the coin move a few times when the hill first comes into view, so it is clear that the coin can be dragged. */
  if (window.IntersectionObserver) new IntersectionObserver(function (seen, watch) {
    if (!seen.some(function (x) { return x.isIntersecting; })) return;
    $("climber").classList.add("is-calling"); watch.disconnect();
  }, { threshold: 0.6 }).observe($("hill"));

  /* ---------- Research ---------- */
  function supports(id) { return s.answers[id] === CX.QUESTIONS[id].good; }
  function paintAsk(li) {
    var id = li.getAttribute("data-study"), q = CX.QUESTIONS[id], said = s.answers[id], svg = li.querySelector(".face");
    li.classList.toggle("is-answered", !!said);
    svg.classList.toggle("is-happy", !!said && supports(id)); svg.classList.toggle("is-upset", !!said && !supports(id));
    li.querySelector(".verdict").textContent = said ? q[said] : "";
    li.querySelector(".you-said span").textContent = said ? "You said " + said + "." : "";
  }
  function paintTally() {
    var ids = Object.keys(CX.QUESTIONS), good = ids.filter(supports).length, done = ids.every(function (id) { return s.answers[id]; });
    put("tally", !done ? "" : (good === 4 ? "All 4 of your answers support" : good === 1 ? "1 of your 4 answers supports" : (good || "None") + " of your 4 answers support") + " CX Pulse. Now I have to ask real people.");
    return done;
  }
  function paintAsks() { all("#asks li").forEach(paintAsk); paintTally(); }
  /* A class that starts a movement is taken off first, so the same movement can run again. */
  function play(el, name) { el.classList.remove("jump", "shake", "is-calling"); void el.getBoundingClientRect(); el.classList.add(name); }
  all("#asks li").forEach(function (li) {
    var id = li.getAttribute("data-study");
    li.querySelector(".how").insertAdjacentHTML("beforebegin", window.CXFaces.study(id));
    var svg = li.querySelector(".face");
    all("[data-answer]", li).forEach(function (b) {
      b.addEventListener("click", function () {
        s.answers[id] = b.getAttribute("data-answer"); save();
        paintAsk(li); play(svg, supports(id) ? "jump" : "shake"); li.querySelector(".link").focus({ preventScroll: true });
        if (paintTally()) all("#asks .face.is-happy").forEach(function (f) { play(f, "jump"); });
        paintFoot();
      });
    });
    li.querySelector(".link").addEventListener("click", function () {
      delete s.answers[id]; save(); paintAsk(li); paintTally(); paintFoot(); li.querySelector("[data-answer]").focus({ preventScroll: true });
    });
    /* The character itself can be pressed too: it hops and points at the two answers. */
    svg.addEventListener("click", function () { play(svg, "jump"); if (!s.answers[id]) play(li.querySelector(".answers"), "is-calling"); });
  });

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
  function paintFoot() { $("restart").hidden = !(s.log.length || Object.keys(s.answers).length || s.reports.length > CX.MINE.length); }
  function render() {
    document.body.setAttribute("data-view", s.view);
    document.title = VIEWS[s.view] + " — CX Pulse demo";
    all(".view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== s.view; });
    all(".nav a").forEach(function (a) {
      if (a.getAttribute("data-go") === (s.view === "reply" ? "workspace" : s.view)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    /* Only one drawing at a time may carry the moving character. */
    ["crowd", "detail", "phone"].forEach(function (id) { $(id).innerHTML = ""; });
    if (s.view === "overview") paintOverview();
    if (s.view === "workspace") { paintWorkspace(); paintLoss(); }
    if (s.view === "reply") paintReply();
    if (s.view === "customer") paintCustomer();
    if (s.view === "plans") paintClimb();
    if (s.view === "research") paintAsks();
    /* The browser bar takes the colour of the page. */
    var ground = window.getComputedStyle(document.querySelector(".bar")).backgroundColor;
    document.querySelector("meta[name=theme-color]").content = ground === "rgba(0, 0, 0, 0)" ? window.getComputedStyle(document.body).backgroundColor : ground;
    paintFoot(); fitFrame();
  }
  function go(view, message, fromHistory) {
    if (view === "overview" && s.fixed[s.picked] && open().length) s.picked = ranked()[0].id;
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
  [["a-value", "value"], ["a-leave", "leave"]].forEach(function (x) {
    var input = $(x[0]), show = function () { input.value = s[x[1]]; fill(input); $(x[0] + "-out").textContent = s[x[1]] + "%"; };
    show();
    input.addEventListener("input", function () { s[x[1]] = +input.value; save(); show(); paintCosts(); paintRows(); paintDetail(); shown = null; paintLoss(); });
  });
  function openBox(box, button) {
    var fitted = document.documentElement.classList.contains("is-fitted");
    /* In the case page on a phone, the frame is taller than the screen, so a dialog opens next to its button. */
    box.style.marginTop = fitted ? Math.max(16, button.getBoundingClientRect().top - 90) + "px" : "";
    box.style.maxHeight = fitted ? window.parent.innerHeight - 32 + "px" : "";
    box.showModal();
    if (!frame) return;
    /* The case page scrolls if a part of the dialog is outside the screen. */
    var d = box.getBoundingClientRect(), top = frame.getBoundingClientRect().top + d.top - 16, below = top + d.height + 32 - window.parent.innerHeight;
    window.parent.scrollBy({ top: top < 0 || below > top ? top : Math.max(0, below), behavior: still.matches ? "auto" : "smooth" });
  }
  $("open-costs").addEventListener("click", function () { paintCosts(); openBox($("costs"), this); });
  $("open-sums").addEventListener("click", function () { openBox($("sums"), this); });
  all("dialog").forEach(function (box) { box.addEventListener("click", function (e) { if (e.target === box) box.close(); }); });
  $("restart").addEventListener("click", startAgain);
  function startAgain() {
    s = fresh(); choice = {}; changing = null; shown = null; $("a-value").value = $("a-leave").value = 100; fill($("a-value")); fill($("a-leave")); $("a-value-out").textContent = $("a-leave-out").textContent = "100%"; $("report-done").hidden = true;
    go("overview", "The demo starts again.");
  }
  window.addEventListener("resize", function () { place($("say")); paintClimb(); fitFrame(); });
  if (window.ResizeObserver) new ResizeObserver(fitFrame).observe(document.body);
  var asked = embedded ? null : fromHash();
  if (asked && asked !== s.view && (asked !== "reply" || s.fixed[s.picked])) s.view = asked;
  all("input[type=range]").forEach(fill); paintPlans(); render();
  if (s.view === "reply") cheer();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place($("say")); paintClimb(); fitFrame(); });
})();
