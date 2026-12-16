/* Customer side: share feedback in three steps, then follow it on "My voice".
   Reviews go into the shared state, so they appear in the business workspace. */
(function () {
  "use strict";
  var CX = window.CX, S = window.CXState;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

  var form = { theme: "", rating: 0, text: "" };
  var step = 1;

  function when(ts) {
    var d = new Date(ts), now = new Date();
    var days = Math.round((now - d) / 864e5);
    if (days <= 0) return "Today, " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    if (days === 1) return "Yesterday";
    return days + " days ago";
  }

  /* ---------- Share feedback wizard ---------- */
  function topics() {
    return CX.THEMES.filter(function (t) { return !t.positive; }).map(function (t) { return { id: t.id, label: t.name }; })
      .concat([{ id: "speed", label: "Something that worked well" }]);
  }
  function renderWizard() {
    var host = $("wizard");
    var bars = '<div class="wiz-steps" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= step ? "on" : "") + '"></i>'; }).join("") + "</div>";
    var html = bars + '<div class="wiz" data-step="' + step + '">';
    if (step === 1) {
      html += '<h2 id="wiz-h" tabindex="-1">What happened?</h2><p class="muted">Pick the closest topic and rate your experience.</p>' +
        '<fieldset style="border:0;padding:0;margin:0"><legend class="sr-only" style="position:absolute;left:-999px">Topic</legend><div class="choice-grid">' +
        topics().map(function (t) {
          return '<label class="choice"><input type="radio" name="topic" value="' + t.id + '"' + (form.theme === t.id ? " checked" : "") + "><span>" + esc(t.label) + "</span></label>";
        }).join("") + "</div></fieldset>" +
        '<fieldset style="border:0;padding:0;margin:0"><legend class="field" style="margin-bottom:6px">How was it overall?</legend><div class="rating">' +
        [1, 2, 3, 4, 5].map(function (n) { return '<label><input type="radio" name="rating" value="' + n + '"' + (form.rating === n ? " checked" : "") + '><span aria-label="' + n + ' out of 5">' + n + "</span></label>"; }).join("") +
        '</div><div class="rating-legend"><span>Poor</span><span>Great</span></div></fieldset>' +
        '<p class="status-line" id="wiz-err" role="alert" style="color:var(--risk)"></p>' +
        '<div class="wiz-nav"><button type="button" class="btn btn--b2c" id="wiz-next">Continue</button></div>';
    } else if (step === 2) {
      html += '<h2 id="wiz-h" tabindex="-1">Tell us more</h2><p class="muted">One or two sentences is enough. What did you expect, and what happened instead?</p>' +
        '<div class="field" style="margin-top:14px"><label for="wiz-text">Your feedback</label>' +
        '<textarea id="wiz-text" maxlength="400" placeholder="For example: the fee only appeared after I pressed confirm.">' + esc(form.text) + '</textarea>' +
        '<span class="hint" id="wiz-count">' + form.text.length + ' / 400, at least 10 characters</span><span class="err" id="wiz-err" role="alert"></span></div>' +
        '<div class="wiz-nav"><button type="button" class="btn btn--ghost" id="wiz-back">Back</button><button type="button" class="btn btn--b2c" id="wiz-next">Continue</button></div>';
    } else {
      var t = CX.themeById(form.theme);
      html += '<h2 id="wiz-h" tabindex="-1">Check and send</h2><p class="muted">You will be able to follow this on My voice.</p>' +
        '<div class="summary"><div><b>Topic</b><br>' + esc(t.name) + "</div><div><b>Rating</b><br>" + form.rating + " out of 5</div><div><b>Your words</b><br>“" + esc(form.text) + "”</div></div>" +
        '<div class="wiz-nav"><button type="button" class="btn btn--ghost" id="wiz-back">Back</button><button type="button" class="btn btn--b2c" id="wiz-send">Send feedback</button></div>';
    }
    host.innerHTML = html + "</div>";
    var h = $("wiz-h"); if (h && wizFocus) h.focus();
    wizFocus = true;

    var next = $("wiz-next"), back = $("wiz-back"), send = $("wiz-send");
    host.querySelectorAll('input[name="topic"]').forEach(function (i) { i.addEventListener("change", function () { form.theme = i.value; }); });
    host.querySelectorAll('input[name="rating"]').forEach(function (i) { i.addEventListener("change", function () { form.rating = Number(i.value); }); });
    var ta = $("wiz-text");
    if (ta) ta.addEventListener("input", function () { form.text = ta.value; $("wiz-count").textContent = ta.value.length + " / 400, at least 10 characters"; });
    if (back) back.addEventListener("click", function () { step--; renderWizard(); });
    if (next) next.addEventListener("click", function () {
      var err = $("wiz-err");
      if (step === 1) {
        if (!form.theme || !form.rating) { err.textContent = !form.theme ? "Pick a topic to continue." : "Choose a rating to continue."; return; }
      } else if (form.text.trim().length < 10) {
        err.textContent = "Add a few more words so the team can act on it."; ta.setAttribute("aria-invalid", "true"); ta.focus(); return;
      }
      step++; renderWizard();
    });
    if (send) send.addEventListener("click", submit);
  }
  var wizFocus = false;

  function submit() {
    var now = Date.now();
    S.addReview({ id: "u" + now, theme: form.theme, rating: form.rating, daysAgo: 0, created: now, channel: "Orbit Pay app", mine: true, text: form.text.trim() });
    form = { theme: "", rating: 0, text: "" }; step = 1;
    $("wizard").innerHTML = '<div class="sent"><h2 id="sent-h" tabindex="-1">Thank you. Feedback sent.</h2>' +
      "<p>Your review is now in the sample workspace, where a teammate can read it, assign it and close it. Every step shows up on My voice.</p>" +
      '<div class="wiz-nav"><a class="btn btn--b2c" href="#mine" id="go-mine">Follow it on My voice</a><a class="btn btn--ghost" href="demo.html" target="_blank" rel="noopener">Open the workspace in a new tab</a>' +
      '<button type="button" class="btn btn--ghost" id="again">Share another</button></div>' +
      (S.persistent ? "" : '<p class="muted" style="font-size:var(--t-xs)">Your browser blocks storage here, so the workspace page will not see this review.</p>') + "</div>";
    $("sent-h").focus();
    $("again").addEventListener("click", function () { wizFocus = false; renderWizard(); });
    $("go-mine").addEventListener("click", function () { route("mine"); });
  }

  /* ---------- My voice ---------- */
  function stepper(st) {
    var order = ["new", "read", "assigned", "fixed"], idx = order.indexOf(st.s);
    var labels = [
      ["Sent", "You shared this"],
      ["Read", "A teammate opened it"],
      ["Assigned", st.owner ? st.owner + " owns it" : "A team owns it"],
      ["Fixed", st.note ? "Done" : "Closed"]
    ];
    var keys = ["sent", "read", "assigned", "fixed"];
    return '<ol class="stepper" aria-label="Status">' + labels.map(function (l, i) {
      var cls = i <= idx ? "done" : (i === idx + 1 ? "now" : "");
      var ts = st.t && st.t[keys[i]];
      return '<li class="' + cls + '"' + (i === idx ? ' aria-current="step"' : "") + '><span class="dot">' + CHECK + "</span><div><b>" + l[0] + "</b><small>" + l[1] + (ts && i <= idx ? " · " + when(ts) : "") + "</small></div></li>";
    }).join("") + "</ol>";
  }
  function renderMine() {
    var mine = S.all().filter(function (r) { return r.mine; }).sort(function (a, b) {
      var base = S.get().baseTime;
      return (b.created || base - b.daysAgo * 864e5) - (a.created || base - a.daysAgo * 864e5);
    });
    $("mine-list").innerHTML = mine.length ? mine.map(function (r) {
      var st = S.statusOf(r), t = CX.themeById(r.theme);
      return '<article class="my-card"><div class="rv-meta"><span class="chip chip--b2c">' + esc(t.short) + '</span><span class="stars" aria-label="' + r.rating + ' of 5">' + CX.stars(r.rating) + "</span></div>" +
        "<blockquote>“" + esc(r.text) + "”</blockquote>" + stepper(st) +
        (st.reply ? '<div class="we-did"><b>Reply from the team</b><br>' + esc(st.reply) + "</div>" : "") +
        (st.s === "fixed" && st.note ? '<div class="we-did"><b>We did</b><br>' + esc(st.note) + "</div>" : "") + "</article>";
    }).join("") : '<div class="empty">You have not shared anything yet. Share feedback and follow what happens next.</div>';

    var done = S.all().filter(function (r) { return r.mine && S.statusOf(r).s === "fixed" && S.statusOf(r).note; }).map(function (r) {
      return { said: r.text, did: S.statusOf(r).note, when: when(S.statusOf(r).t.fixed), yours: true };
    });
    var sample = CX.CHANGELOG.map(function (c) { return { said: c.said, did: c.did, when: c.daysAgo + " days ago", yours: false }; });
    $("feed").innerHTML = done.concat(sample).map(function (x) {
      return "<li><span class=\"muted\" style=\"font-size:var(--t-xs)\">" + (x.yours ? "From your feedback" : "From other customers") + " · " + esc(x.when) + "</span>" +
        "<span><b>You said:</b> " + esc(x.said) + "</span><span><b>We did:</b> " + esc(x.did) + "</span></li>";
    }).join("");
  }

  /* ---------- Tabs by hash (#share, #mine) ---------- */
  function route(name) {
    if (name !== "mine") name = "share";
    $("view-share").hidden = name !== "share"; $("view-mine").hidden = name !== "mine";
    $("tab-share").setAttribute("aria-selected", name === "share" ? "true" : "false");
    $("tab-mine").setAttribute("aria-selected", name === "mine" ? "true" : "false");
    if (location.hash.replace("#", "") !== name) { try { history.replaceState(null, "", "#" + name); } catch (e) { location.hash = name; } }
    if (name === "mine") renderMine();
  }

  document.addEventListener("DOMContentLoaded", function () {
    wizFocus = false;
    renderWizard();
    renderMine();
    $("tab-share").addEventListener("click", function () { route("share"); });
    $("tab-mine").addEventListener("click", function () { route("mine"); });
    window.addEventListener("hashchange", function () { route(location.hash.replace("#", "")); });
    route(location.hash.replace("#", ""));
    S.onChange(renderMine);
    var note = $("persist-note"); if (note && !S.persistent) note.hidden = false;
  });
})();
