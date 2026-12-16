/* Charts drawn to scale with SVG: the impact x effort matrix and the payback curve. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  /* Matrix: x = effort to fix (1 low .. 5 high), y = yearly revenue at risk, bubble area = customers affected. */
  function matrix(host, opts) {
    opts = opts || {};
    var themes = window.CX.THEMES.filter(function (t) { return !t.positive; });
    var a = opts.assume || { value: 1, churn: 1 };
    var W = 560, H = opts.compact ? 300 : 360, L = 58, R = 18, T = 14, B = 46;
    var maxRisk = Math.max.apply(null, themes.map(function (t) { return window.CX.risk(t, a); }));
    var step = 20000, yMax = Math.max(80000, Math.ceil(maxRisk / step) * step);
    var xs = function (e) { return L + (e - 0.5) / 5 * (W - L - R); };
    var ys = function (v) { return H - B - v / yMax * (H - B - T); };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, "class": "mx", role: "group", "aria-label": "Priority matrix: yearly revenue at risk against effort to fix" });

    for (var v = 0; v <= yMax; v += step) {
      svg.appendChild(el("line", { x1: L, x2: W - R, y1: ys(v), y2: ys(v), "class": v === 0 ? "axis" : "grid" }));
      svg.appendChild(el("text", { x: L - 8, y: ys(v) + 4, "text-anchor": "end" }, window.CX.money(v)));
    }
    ["Low", "", "Medium", "", "High"].forEach(function (lab, i) {
      if (lab) svg.appendChild(el("text", { x: xs(i + 1), y: H - B + 18, "text-anchor": "middle" }, lab));
    });
    svg.appendChild(el("text", { x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle" }, "Effort to fix"));
    var yl = el("text", { x: 14, y: (T + H - B) / 2, "text-anchor": "middle", transform: "rotate(-90 14 " + ((T + H - B) / 2) + ")" }, "Revenue at risk per year");
    svg.appendChild(yl);
    svg.appendChild(el("line", { x1: xs(3), x2: xs(3), y1: T, y2: H - B, "class": "mid" }));
    svg.appendChild(el("line", { x1: L, x2: W - R, y1: ys(yMax / 2), y2: ys(yMax / 2), "class": "mid" }));
    svg.appendChild(el("text", { x: L + 8, y: T + 14, "class": "quad" }, "Quick wins"));
    svg.appendChild(el("text", { x: W - R - 8, y: T + 14, "text-anchor": "end", "class": "quad" }, "Big bets"));
    svg.appendChild(el("text", { x: L + 8, y: H - B - 8, "class": "quad" }, "Fill-ins"));
    svg.appendChild(el("text", { x: W - R - 8, y: H - B - 8, "text-anchor": "end", "class": "quad" }, "Reconsider"));

    var maxC = Math.max.apply(null, themes.map(function (t) { return t.customers; }));
    themes.forEach(function (t) {
      var cx = xs(t.effort), cy = ys(window.CX.risk(t, a));
      var r = 9 + 17 * Math.sqrt(t.customers / maxC);
      var g = el("g", { role: "button", tabindex: opts.onSelect ? "0" : "-1", "data-id": t.id,
        "aria-label": t.name + ": " + window.CX.money(window.CX.risk(t, a)) + " at risk, " + t.customers + " customers, effort " + t.effort + " of 5" });
      if (opts.selected === t.id) g.setAttribute("class", "sel");
      g.appendChild(el("circle", { cx: cx, cy: cy, r: r, "class": "bubble" }));
      var left = t.effort >= 4;
      g.appendChild(el("text", { x: left ? cx - r - 6 : cx + r + 6, y: cy + 4, "text-anchor": left ? "end" : "start", "class": "blabel" }, t.short));
      if (opts.onSelect) {
        g.addEventListener("click", function () { opts.onSelect(t.id); });
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); opts.onSelect(t.id); } });
      }
      svg.appendChild(g);
    });
    host.textContent = "";
    host.appendChild(svg);
  }

  /* Payback: cumulative gross profit per account minus acquisition cost, with and without churn. */
  function payback(host, p) {
    p = p || { arpa: 549, margin: 0.8, cac: 4500, annualChurn: 0.2, months: 24 };
    var gp = p.arpa * p.margin;
    var r = Math.pow(1 - p.annualChurn, 1 / 12);
    function plain(m) { return gp * m - p.cac; }
    function churn(m) { return gp * (1 - Math.pow(r, m)) / (1 - r) - p.cac; }
    function cross(f) { for (var m = 0; m <= 60; m += 0.01) if (f(m) >= 0) return m; return null; }
    var c1 = cross(plain), c2 = cross(churn);

    var W = 640, H = 320, L = 54, R = 120, T = 16, B = 42, M = p.months;
    var lo = -5000, hi = 7000;
    var xs = function (m) { return L + m / M * (W - L - R); };
    var ys = function (v) { return H - B - (v - lo) / (hi - lo) * (H - B - T); };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, "class": "chart-svg", role: "img",
      "aria-label": "Payback curve. Without churn an account pays back its acquisition cost in about " + c1.toFixed(1) + " months, with 20 percent annual churn in about " + c2.toFixed(1) + " months." });
    [-5000, 0, 5000].forEach(function (v) {
      svg.appendChild(el("line", { x1: L, x2: W - R, y1: ys(v), y2: ys(v), "class": v === 0 ? "axis" : "grid" }));
      svg.appendChild(el("text", { x: L - 8, y: ys(v) + 4, "text-anchor": "end" }, (v < 0 ? "-$" : "$") + Math.abs(v / 1000) + "k"));
    });
    [0, 6, 12, 18, 24].forEach(function (m) {
      svg.appendChild(el("text", { x: xs(m), y: H - B + 18, "text-anchor": "middle" }, String(m)));
    });
    svg.appendChild(el("text", { x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle" }, "Months since the account was won"));

    function path(f, cls) {
      var d = "";
      for (var m = 0; m <= M; m += 0.5) d += (m === 0 ? "M" : "L") + xs(m).toFixed(1) + " " + ys(f(m)).toFixed(1);
      var pth = el("path", { d: d, "class": cls + " draw", pathLength: "1" });
      svg.appendChild(pth);
      return pth;
    }
    var pa = path(plain, "l1"), pb = path(churn, "l2");

    svg.appendChild(el("circle", { cx: xs(c1), cy: ys(0), r: 5, "class": "pt1" }));
    svg.appendChild(el("circle", { cx: xs(c2), cy: ys(0), r: 5, "class": "pt2" }));
    svg.appendChild(el("text", { x: xs(c1) - 8, y: ys(0) - 12, "text-anchor": "end", "class": "strong" }, "≈ " + c1.toFixed(1) + " months"));
    svg.appendChild(el("text", { x: xs(c2) + 4, y: ys(0) + 22, "class": "strong" }, "≈ " + c2.toFixed(1) + " months"));
    svg.appendChild(el("text", { x: xs(M) + 8, y: ys(plain(M)) + 4, "class": "strong" }, "No churn"));
    svg.appendChild(el("text", { x: xs(M) + 8, y: ys(churn(M)) + 4, "class": "strong" }, "20% yearly churn"));
    svg.appendChild(el("text", { x: L + 6, y: ys(-p.cac) - 8 }, "Start: -$" + p.cac.toLocaleString("en-US") + " acquisition cost"));
    host.textContent = "";
    host.appendChild(svg);
    return { paths: [pa, pb], plainMonths: c1, churnMonths: c2 };
  }

  window.CXViz = { matrix: matrix, payback: payback };
})();
