/* Landing page: the scroll-driven "signal" hero, the sticky product loop, the customer status
   stepper and the payback chart. All animation respects the OS setting and the Pause motion switch. */
(function () {
  "use strict";
  var CX = window.CX;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(c1, c2, t) { return "rgb(" + Math.round(lerp(c1[0], c2[0], t)) + "," + Math.round(lerp(c1[1], c2[1], t)) + "," + Math.round(lerp(c1[2], c2[2], t)) + ")"; }

  /* ---------- Hero ---------- */
  function initHero() {
    var hero = document.getElementById("hero");
    var cv = document.getElementById("signal");
    if (!hero || !cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var stages = hero.querySelectorAll(".hero-stages li");
    var themes = CX.THEMES;
    var colors = { pay: "#FB923C", kyc: "#F97066", fees: "#FDB022", support: "#4FD1C5", notif: "#9DB4B4", speed: "#47CD89" };
    var counts = { pay: 34, kyc: 22, fees: 30, support: 34, notif: 38, speed: 36 };
    var shortNarrow = { pay: "Pay", kyc: "ID", fees: "Fees", support: "Help", notif: "Alerts", speed: "Speed" };
    var grey = hex("#5B7C80");
    var W = 0, H = 0, dpr = 1, parts = [], lay = null, visible = true, raf = 0;

    function seedParts() {
      var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      parts = [];
      themes.forEach(function (t, i) {
        for (var j = 0; j < counts[t.id]; j++) {
          parts.push({ i: i, j: j, id: t.id, sx: rnd(), sy: rnd(), w0: 14 + rnd() * 30, ph: rnd() * 6.28, rgb: hex(colors[t.id]), k: 0.78 + rnd() * 0.22 });
        }
      });
    }
    function layout() {
      var wide = W > 820;
      var x0 = wide ? W * 0.47 : W * 0.06, x1 = wide ? W * 0.97 : W * 0.94;
      var y0 = wide ? H * 0.16 : H * 0.42, y1 = wide ? H * 0.8 : H * 0.76;
      var n = themes.length, colW = (x1 - x0) / n;
      var cw = Math.min(colW * 0.84, 54), ch = wide ? 9 : 6, gap = wide ? 4 : 3;
      lay = { wide: wide, x0: x0, y0: y0, y1: y1, colW: colW, cw: cw, ch: ch, gap: gap };
    }
    function resize() {
      var r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout();
      draw(performance.now(), progress());
    }
    function progress() {
      if (!CXMotion.allowed()) return 0.86;
      var r = hero.getBoundingClientRect();
      var span = Math.max(1, r.height - (cv.parentElement.getBoundingClientRect().height));
      return clamp(-r.top / span, 0, 1);
    }
    function setStage(p) {
      var s = p < 0.22 ? 0 : p < 0.66 ? 1 : 2;
      for (var i = 0; i < stages.length; i++) stages[i].classList.toggle("on", i === s);
      hero.setAttribute("data-stage", String(s));
    }
    function draw(t, p) {
      if (!lay) return;
      setStage(p);
      ctx.clearRect(0, 0, W, H);
      var e = ease(clamp((p - 0.18) / 0.5, 0, 1));
      var tint = ease(clamp((p - 0.3) / 0.35, 0, 1));
      var lab = clamp((p - 0.66) / 0.18, 0, 1);
      var drift = CXMotion.allowed();

      /* baseline under the stacks */
      ctx.globalAlpha = e * 0.9;
      ctx.fillStyle = "#1E3236";
      ctx.fillRect(lay.x0 - 4, lay.y1 + 8, lay.colW * themes.length, 1);

      for (var k = 0; k < parts.length; k++) {
        var q = parts[k];
        var row = Math.floor(q.j / 2), col = q.j % 2;
        var tw = lay.cw * 0.46 * q.k;
        var tx = lay.x0 + lay.colW * (q.i + 0.5) + (col ? 1 : -1) * (lay.cw * 0.25 + 1) - tw / 2;
        var ty = lay.y1 - row * (lay.ch + lay.gap);
        var dx = drift ? Math.sin(t * 0.0004 + q.ph) * 14 * (1 - e) : 0;
        var dy = drift ? Math.cos(t * 0.00033 + q.ph) * 10 * (1 - e) : 0;
        var x = lerp(q.sx * W, tx, e) + dx, y = lerp(q.sy * H, ty, e) + dy;
        var w = lerp(q.w0, tw, e);
        ctx.globalAlpha = lerp(lay.wide ? 0.55 : 0.4, 0.95, e);
        ctx.fillStyle = mix(grey, q.rgb, tint);
        var hh = lay.ch, rr = hh / 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, hh, rr); else ctx.rect(x, y, w, hh);
        ctx.fill();
      }

      if (lab > 0) {
        ctx.globalAlpha = lab;
        ctx.textAlign = "center";
        themes.forEach(function (th, i) {
          var cx = lay.x0 + lay.colW * (i + 0.5);
          var rows = Math.ceil(counts[th.id] / 2);
          var top = lay.y1 - (rows - 1) * (lay.ch + lay.gap) - 12;
          var money = th.positive ? "Strength" : CX.money(CX.risk(th));
          ctx.fillStyle = th.positive ? "#47CD89" : "#EAF3F2";
          ctx.font = "700 " + (lay.wide ? 17 : 12) + 'px "Bricolage Grotesque", system-ui, sans-serif';
          ctx.fillText(money, cx, top - (lay.wide ? 20 : 15));
          ctx.fillStyle = "#9DB4B4";
          ctx.font = "500 " + (lay.wide ? 12 : 10) + 'px "Instrument Sans", system-ui, sans-serif';
          ctx.fillText(lay.wide ? th.short : shortNarrow[th.id], cx, top - 4);
        });
      }
      ctx.globalAlpha = 1;
    }
    function frame(t) {
      raf = 0;
      draw(t, progress());
      if (visible && CXMotion.allowed()) raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && CXMotion.allowed()) raf = requestAnimationFrame(frame); }

    seedParts();
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(cv); else window.addEventListener("resize", resize);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(hero);
    }
    CXMotion.onChange(function () { draw(performance.now(), progress()); start(); });
    start();
  }

  /* ---------- Counter ---------- */
  function initCounter() {
    var out = document.getElementById("count-reviews");
    if (!out || !window.IntersectionObserver) return;
    var done = false;
    new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting || done) return;
      done = true;
      if (!CXMotion.allowed()) return;
      var t0 = performance.now(), dur = 1500;
      (function tick(now) {
        var k = clamp((now - t0) / dur, 0, 1);
        out.textContent = Math.round(10000 * ease(k)).toLocaleString("en-US");
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: 0.6 }).observe(out);
  }

  /* ---------- Sticky product loop ---------- */
  function mockRows(host) {
    var list = CX.THEMES.filter(function (t) { return !t.positive; }).map(function (t) { return { t: t, r: CX.risk(t) }; })
      .sort(function (a, b) { return b.r - a.r; });
    var max = list[0].r, html = '<div class="mk-title"><span>Revenue at risk by theme</span><span class="chip">Sample data</span></div><div class="mk-rows">';
    list.forEach(function (x) {
      html += '<div class="mk-row"><span>' + x.t.name + '</span><i style="--w:' + Math.round(x.r / max * 100) + '%"></i><b>' + CX.money(x.r) + "</b></div>";
    });
    host.innerHTML = html + "</div>";
  }
  function mockQuotes(host) {
    var pick = ["r5", "r1", "r9"], html = '<div class="mk-title"><span>Evidence behind each theme</span><span class="chip">Verbatim</span></div><div class="mk-quotes">';
    pick.forEach(function (id) {
      var r = CX.REVIEWS.filter(function (x) { return x.id === id; })[0], t = CX.themeById(r.theme);
      html += '<div class="mk-quote"><span>“' + r.text + '”</span><span><span class="chip chip--risk">' + t.short + '</span> <span class="muted">' + r.channel + "</span></span></div>";
    });
    host.innerHTML = html + "</div>";
  }
  function initLoop() {
    var screens = document.querySelectorAll("#loop-screens .screen");
    var steps = document.querySelectorAll(".loop-step");
    var title = document.getElementById("loop-title");
    if (!screens.length || !steps.length) return;
    mockRows(screens[0]); mockQuotes(screens[1]);
    var mx = document.createElement("div");
    mx.innerHTML = '<div class="mk-title"><span>What to fix first</span><span class="chip">Impact x effort</span></div>';
    var mh = document.createElement("div"); mx.appendChild(mh); screens[2].appendChild(mx);
    CXViz.matrix(mh, { compact: true });
    var names = ["workspace / revenue-at-risk", "workspace / evidence", "workspace / priorities"];
    function show(i) {
      screens.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      steps.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      if (title) title.textContent = names[i];
    }
    show(0);
    if (!window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) show(Number(x.target.getAttribute("data-i"))); });
    }, { rootMargin: "-42% 0px -42% 0px" });
    steps.forEach(function (s) { io.observe(s); });
  }

  /* ---------- Phone stepper ---------- */
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  function initPhone() {
    var host = document.getElementById("phone-steps");
    if (!host) return;
    var items = [
      ["Sent", "You told us the fee was hidden"],
      ["Read", "A teammate opened your review"],
      ["Assigned", "Billing team owns the fix"],
      ["Fixed", "Fees now show on the first screen"]
    ];
    host.innerHTML = items.map(function (it) {
      return '<li><span class="dot">' + CHECK + "</span><div><b>" + it[0] + "</b><small>" + it[1] + "</small></div></li>";
    }).join("");
    var lis = host.querySelectorAll("li");
    function paint(n) { lis.forEach(function (li, i) { li.classList.toggle("done", i < n); li.classList.toggle("now", i === n); }); }
    paint(items.length);
    var timer = null, n = 0, vis = false;
    function loop() {
      clearTimeout(timer);
      if (!vis || !CXMotion.allowed()) { paint(items.length); return; }
      paint(n);
      n = n >= items.length ? 0 : n + 1;
      timer = setTimeout(loop, n === 0 ? 2600 : 1100);
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis) { n = 0; } loop(); }, { threshold: 0.4 }).observe(host);
    }
    CXMotion.onChange(function () { loop(); });
  }

  /* ---------- Payback chart ---------- */
  function initChart() {
    var host = document.getElementById("payback");
    if (!host) return;
    var res = CXViz.payback(host);
    var go = function () { res.paths.forEach(function (p) { p.classList.add("go"); }); };
    if (!CXMotion.allowed() || !window.IntersectionObserver) { go(); return; }
    new IntersectionObserver(function (en, io) { if (en[0].isIntersecting) { go(); io.disconnect(); } }, { threshold: 0.35 }).observe(host);
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHero(); initCounter(); initLoop(); initPhone(); initChart();
  });
})();
