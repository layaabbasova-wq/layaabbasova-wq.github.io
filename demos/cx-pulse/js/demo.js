/* Business workspace demo. Everything shown is sample data; actions (assign, reply, mark fixed)
   write to the shared state, so the customer pages show the result. */
(function () {
  "use strict";
  var CX = window.CX, S = window.CXState;
  var $ = function (id) { return document.getElementById(id); };

  var sel = null;            // selected theme id (null = all)
  var statusFilter = "all";
  var openId = null;
  var drafts = {};           // typed text that survives re-render: drafts[id] = {reply, note, owner}
  var msgs = {};             // inline confirmation per review
  var TEMPLATES = [
    ["Thanks, we are on it", "Thanks for telling us. This is now with the team and we will update you here when it is fixed."],
    ["Sorry for the trouble", "Sorry about this. We have flagged it and will show you what changed as soon as it ships."],
    ["Ask for details", "Thanks for the report. Could you tell us which device and payment method you used so we can reproduce it?"]
  ];

  function ago(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 2) return "just now";
    if (m < 60) return m + " min ago";
    var h = Math.round(m / 60);
    if (h < 24) return h + " h ago";
    var d = Math.round(h / 24);
    return d + (d === 1 ? " day ago" : " days ago");
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nf(n) { return n.toLocaleString("en-US"); }

  function renderKpis(reviews, a) {
    var total = CX.THEMES.reduce(function (s, t) { return s + CX.risk(t, a); }, 0);
    var counts = { new: 0, read: 0, assigned: 0, fixed: 0 };
    reviews.forEach(function (r) { counts[S.statusOf(r).s]++; });
    $("kpis").innerHTML =
      '<div class="kpi"><span>Reviews in this sample</span><b>' + reviews.length + "</b><small>Last 30 days, 4 channels</small></div>" +
      '<div class="kpi"><span>Revenue at risk per year</span><b class="risk">' + CX.money(total) + "</b><small>Model estimate, see assumptions</small></div>" +
      '<div class="kpi"><span>Waiting for a first look</span><b>' + counts.new + "</b><small>" + counts.assigned + " assigned, " + counts.read + " read</small></div>" +
      '<div class="kpi"><span>Fixed and closed</span><b>' + counts.fixed + "</b><small>Status updates in My voice</small></div>";
  }

  function renderThemes(reviews, a) {
    var list = CX.THEMES.slice().sort(function (x, y) { return CX.risk(y, a) - CX.risk(x, a) || y.customers - x.customers; });
    var max = Math.max.apply(null, list.map(function (t) { return CX.risk(t, a); }));
    $("theme-list").innerHTML = list.map(function (t) {
      var r = CX.risk(t, a), n = reviews.filter(function (x) { return x.theme === t.id; }).length;
      var w = t.positive ? 100 : Math.max(3, Math.round(r / max * 100));
      return '<li><button class="theme-btn" type="button" data-theme="' + t.id + '" aria-pressed="' + (sel === t.id) + '">' +
        '<span class="name">' + esc(t.name) + '</span><span class="amt' + (t.positive ? " pos" : "") + '">' + (t.positive ? "Strength" : CX.money(r)) + "</span>" +
        '<span class="bar"><i class="' + (t.positive ? "pos" : "") + '" style="--w:' + w + '%"></i></span>' +
        "<small>" + nf(t.customers) + " customers mention it · " + n + (n === 1 ? " review" : " reviews") + " here</small></button></li>";
    }).join("");
    $("theme-list").querySelectorAll(".theme-btn").forEach(function (b) {
      b.addEventListener("click", function () { selectTheme(b.getAttribute("data-theme")); });
    });
    $("formula").innerHTML = "<b>Revenue at risk</b> = customers affected × yearly value per customer × added chance of leaving. " +
      "Current scaling: value ×" + a.value.toFixed(2) + ", churn ×" + a.churn.toFixed(2) + ".";
  }

  function selectTheme(id) { sel = sel === id ? null : id; openId = null; render(); }

  function renderMatrix(a) { CXViz.matrix($("matrix"), { assume: a, selected: sel, onSelect: selectTheme }); }

  function renderFilters() {
    var defs = [["all", "All"], ["new", "New"], ["progress", "In progress"], ["fixed", "Fixed"]];
    var html = defs.map(function (d) { return '<button type="button" class="filter" data-f="' + d[0] + '" aria-pressed="' + (statusFilter === d[0]) + '">' + d[1] + "</button>"; }).join("");
    if (sel) html += '<span class="chip chip--b2b">Theme: ' + esc(CX.themeById(sel).short) + '</span><button type="button" class="filter" data-clear="1">Clear theme</button>';
    $("filters").innerHTML = html;
    $("filters").querySelectorAll("[data-f]").forEach(function (b) { b.addEventListener("click", function () { statusFilter = b.getAttribute("data-f"); openId = null; render(); }); });
    var c = $("filters").querySelector("[data-clear]");
    if (c) c.addEventListener("click", function () { sel = null; render(); });
  }

  function statusChip(st) {
    if (st.s === "fixed") return '<span class="chip chip--pos">Fixed</span>';
    if (st.s === "assigned") return '<span class="chip chip--b2b">Assigned' + (st.owner ? " · " + esc(st.owner) : "") + "</span>";
    if (st.s === "read") return '<span class="chip">Read</span>';
    return '<span class="chip chip--warn">New</span>';
  }

  function detailHtml(r, st) {
    var d = drafts[r.id] || {};
    var owner = d.owner || st.owner || CX.OWNERS[0];
    var opts = CX.OWNERS.map(function (o) { return '<option' + (o === owner ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("");
    var tpl = TEMPLATES.map(function (t, i) { return '<button type="button" class="chip" data-tpl="' + i + '">' + esc(t[0]) + "</button>"; }).join("");
    var reply = d.reply != null ? d.reply : (st.reply || "");
    var note = d.note != null ? d.note : (st.note || "");
    var closed = st.s === "fixed";
    return '<div class="rv-detail">' +
      '<div class="row">' +
      '<div class="field"><label for="own-' + r.id + '">Owner</label><div class="actions"><select id="own-' + r.id + '" data-key="own" ' + (closed ? "disabled" : "") + ">" + opts + '</select>' +
      '<button type="button" class="btn btn--b2b btn--small" data-act="assign" ' + (closed ? "disabled" : "") + '>Assign</button></div></div>' +
      '<div class="field"><label for="note-' + r.id + '">What changed? <span class="hint">Shown to the customer when you close it</span></label>' +
      '<div class="actions"><input type="text" id="note-' + r.id + '" data-key="note" value="' + esc(note) + '" placeholder="e.g. Fees now show on the first screen" ' + (closed ? "disabled" : "") + ">" +
      '<button type="button" class="btn btn--ghost btn--small" data-act="fix" ' + (closed ? "disabled" : "") + ">Mark as fixed</button></div></div></div>" +
      '<div class="field"><label for="rep-' + r.id + '">Reply to the customer</label>' +
      '<div class="templates" aria-label="Reply templates">' + tpl + "</div>" +
      '<textarea id="rep-' + r.id + '" data-key="rep" placeholder="Write a short, specific reply">' + esc(reply) + "</textarea>" +
      '<div class="actions"><button type="button" class="btn btn--b2b btn--small" data-act="reply">Send reply</button>' +
      '<span class="status-line" role="status">' + esc(msgs[r.id] || "") + "</span></div></div></div>";
  }

  function renderInbox(reviews) {
    var items = reviews.filter(function (r) {
      if (sel && r.theme !== sel) return false;
      var s = S.statusOf(r).s;
      if (statusFilter === "new") return s === "new";
      if (statusFilter === "progress") return s === "read" || s === "assigned";
      if (statusFilter === "fixed") return s === "fixed";
      return true;
    }).sort(function (a, b) {
      var ta = a.created || (S.get().baseTime - a.daysAgo * 864e5), tb = b.created || (S.get().baseTime - b.daysAgo * 864e5);
      return tb - ta;
    });
    if (!items.length) { $("inbox").innerHTML = '<li class="empty">No reviews match this filter. Clear the theme or pick another status.</li>'; return; }
    $("inbox").innerHTML = items.map(function (r) {
      var st = S.statusOf(r), t = CX.themeById(r.theme), open = openId === r.id;
      var fresh = r.created && st.s === "new" && Date.now() - r.created < 36e5;
      return '<li class="rv' + (fresh ? " new-item" : "") + '"><button type="button" class="rv-head" data-id="' + r.id + '" aria-expanded="' + open + '" aria-controls="d-' + r.id + '">' +
        '<span class="stars" aria-label="' + r.rating + ' of 5 stars">' + CX.stars(r.rating) + "</span>" +
        '<span class="rv-text"><p>“' + esc(r.text) + '”</p><span class="rv-meta"><span class="chip ' + (t.positive ? "chip--pos" : "chip--risk") + '">' + esc(t.short) + "</span>" +
        "<span>" + esc(r.channel) + "</span><span>" + ago(st.t.sent) + "</span>" + (fresh ? '<span class="chip chip--b2c">Just in from My voice</span>' : "") + "</span></span>" +
        "<span>" + statusChip(st) + "</span></button>" +
        '<div id="d-' + r.id + '"' + (open ? "" : " hidden") + ">" + (open ? detailHtml(r, st) : "") + "</div></li>";
    }).join("");

    $("inbox").querySelectorAll(".rv-head").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-id");
        openId = openId === id ? null : id;
        if (openId) {
          var r = reviews.filter(function (x) { return x.id === id; })[0];
          if (S.statusOf(r).s === "new") { S.setStatus(id, { s: "read" }); return; }
        }
        render();
      });
    });
    var openEl = openId && $("d-" + openId);
    if (openEl && !openEl.hidden) wireDetail(openEl, openId, reviews);
  }

  function wireDetail(box, id, reviews) {
    var r = reviews.filter(function (x) { return x.id === id; })[0];
    var d = drafts[id] = drafts[id] || {};
    var own = box.querySelector('[data-key="own"]'), note = box.querySelector('[data-key="note"]'), rep = box.querySelector('[data-key="rep"]');
    own.addEventListener("change", function () { d.owner = own.value; });
    note.addEventListener("input", function () { d.note = note.value; });
    rep.addEventListener("input", function () { d.reply = rep.value; });
    box.querySelectorAll("[data-tpl]").forEach(function (b) {
      b.addEventListener("click", function () { rep.value = TEMPLATES[Number(b.getAttribute("data-tpl"))][1]; d.reply = rep.value; rep.focus(); });
    });
    box.querySelector('[data-act="assign"]').addEventListener("click", function () {
      msgs[id] = "Assigned to " + own.value + ". The customer sees the new status.";
      S.setStatus(id, { s: "assigned", owner: own.value });
    });
    box.querySelector('[data-act="reply"]').addEventListener("click", function () {
      var text = rep.value.trim();
      if (!text) { msgs[id] = "Write a reply first."; render(); return; }
      msgs[id] = "Reply sent.";
      S.setStatus(id, { s: S.statusOf(r).s === "new" ? "read" : S.statusOf(r).s, reply: text });
    });
    box.querySelector('[data-act="fix"]').addEventListener("click", function () {
      var text = note.value.trim();
      if (!text) { msgs[id] = "Add what changed so the customer can see it."; render(); return; }
      msgs[id] = "Closed. The customer sees what changed.";
      S.setStatus(id, { s: "fixed", note: text, owner: own.value });
    });
  }

  function render() {
    var active = document.activeElement, key = active && active.id ? active.id : null;
    var scrollY = window.scrollY;
    var a = S.get().assume, reviews = S.all();
    renderKpis(reviews, a); renderThemes(reviews, a); renderMatrix(a); renderFilters(); renderInbox(reviews);
    if (key) { var again = $(key); if (again && again.focus) again.focus({ preventScroll: true }); }
    window.scrollTo(0, scrollY);
  }

  function initAssume() {
    var a = S.get().assume;
    var v = $("a-value"), c = $("a-churn");
    v.value = a.value; c.value = a.churn;
    var paint = function () { $("a-value-out").textContent = "×" + Number(v.value).toFixed(2); $("a-churn-out").textContent = "×" + Number(c.value).toFixed(2); };
    paint();
    var go = function () { paint(); S.setAssume({ value: Number(v.value), churn: Number(c.value) }); };
    v.addEventListener("input", go); c.addEventListener("input", go);
    $("a-reset").addEventListener("click", function () { v.value = 1; c.value = 1; go(); });
  }

  function initTabs() {
    var tabs = [$("tab-matrix"), $("tab-assume")], panels = [$("panel-matrix"), $("panel-assume")];
    function show(i) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var n = (i + 1) % 2; show(n); tabs[n].focus(); }
      });
    });
    show(0);
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTabs(); initAssume();
    $("reset-demo").addEventListener("click", function () {
      sel = null; statusFilter = "all"; openId = null; drafts = {}; msgs = {};
      S.reset(); var a = S.get().assume; $("a-value").value = a.value; $("a-churn").value = a.churn;
      $("a-value-out").textContent = "×" + a.value.toFixed(2); $("a-churn-out").textContent = "×" + a.churn.toFixed(2);
      window.CXToast("Demo reset to the starting sample");
    });
    var note = $("persist-note");
    if (note && !S.persistent) note.hidden = false;
    render();
    S.onChange(render);
  });
})();
