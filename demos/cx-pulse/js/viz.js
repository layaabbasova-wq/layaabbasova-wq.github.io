/* The cost-against-effort chart. It is drawn at the width of its container, so its text stays
   readable on a phone. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, text) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  /* opts: selected id, custom estimates by id, fixed id, onSelect(id) */
  function chart(host, opts) {
    var CX = window.CX;
    var W = Math.max(280, Math.round(host.clientWidth)), H = 330, L = 52, R = 10, T = 12, B = 52;
    var lossOf = function (p) { return CX.loss(p, opts.custom[p.id]); };
    var top = Math.max.apply(null, CX.PROBLEMS.map(lossOf));
    var tick = 20000;
    while (top / tick > 5) tick *= 2;
    var yMax = Math.max(4 * tick, Math.ceil(top * 1.08 / tick) * tick);
    var xs = function (e) { return L + (e - 0.5) / 5 * (W - L - R); };
    var ys = function (v) { return H - B - v / yMax * (H - B - T); };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "class": "chart", role: "group", "aria-label": "Chart: estimated yearly loss against effort to fix" });

    for (var v = 0; v <= yMax; v += tick) {
      svg.appendChild(el("line", { x1: L, x2: W - R, y1: ys(v), y2: ys(v), "class": v ? "grid" : "axis" }));
      svg.appendChild(el("text", { x: L - 8, y: ys(v) + 5, "text-anchor": "end" }, CX.money(v)));
    }
    [[1, "Low"], [3, "Medium"], [5, "High"]].forEach(function (t) {
      svg.appendChild(el("text", { x: xs(t[0]), y: H - B + 20, "text-anchor": "middle" }, t[1]));
    });
    svg.appendChild(el("text", { x: (L + W - R) / 2, y: H - 8, "text-anchor": "middle" }, "Effort to fix"));

    var most = Math.max.apply(null, CX.PROBLEMS.map(function (p) { return p.customers; }));
    var labels = [], taken = [];
    CX.PROBLEMS.forEach(function (p) {
      var cx = xs(p.effort), cy = ys(lossOf(p)), r = 8 + 13 * Math.sqrt(p.customers / most);
      var g = el("g", { role: "button", tabindex: "0", "data-id": p.id, "aria-pressed": String(opts.selected === p.id),
        "aria-label": p.name + ", " + CX.money(lossOf(p)) + " a year, " + CX.effort(p).toLowerCase() + " effort" });
      if (opts.fixed === p.id) g.setAttribute("class", "is-fixed");
      g.appendChild(el("circle", { cx: cx, cy: cy, r: 24, "class": "hit" }));
      g.appendChild(el("circle", { cx: cx, cy: cy, r: r, "class": "dot" }));
      var label = g.appendChild(el("text", { "class": "name" }, p.short));
      labels.push({ node: label, cx: cx, cy: cy, r: r, first: opts.selected === p.id });
      taken.push({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r });
      g.addEventListener("click", function () { opts.onSelect(p.id); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); opts.onSelect(p.id); } });
      svg.appendChild(g);
    });
    host.textContent = "";
    host.appendChild(svg);

    /* Put each name in the first free place around its circle, so names never overlap when the
       estimate moves the circles close together. The selected problem goes first. If a name has no
       free place on a small screen, it stays hidden until its circle is selected. */
    var names = [];
    var overlap = function (c, w, h, t) {
      var ox = Math.min(c[0] + w + 3, t.x + t.w) - Math.max(c[0] - 3, t.x), oy = Math.min(c[1] + h, t.y + t.h) - Math.max(c[1], t.y);
      return ox > 0 && oy > 0 ? ox * oy : 0;
    };
    labels.sort(function (a, b) { return b.first - a.first; }).forEach(function (l) {
      var w = l.node.getComputedTextLength(), h = 18, best = null;
      [0, 14].forEach(function (far) {
        [[l.cx + l.r + 6, l.cy - 9], [l.cx - w / 2, l.cy + l.r + 3 + far], [l.cx - w / 2, l.cy - l.r - 3 - h - far], [l.cx - l.r - 6 - w, l.cy - 9],
          [l.cx + l.r - 4, l.cy - l.r - 8 - far], [l.cx - l.r + 4 - w, l.cy - l.r - 8 - far]].forEach(function (c) {
          if (c[0] < L + 2 || c[0] + w > W - 2 || c[1] < 0 || c[1] + h > H - B + 2) return;
          var hit = taken.reduce(function (sum, t) { return sum + overlap(c, w, h, t); }, 0);
          if (!best || hit < best.hit) best = { x: c[0], y: c[1], hit: hit };
        });
      });
      if (!best) best = { x: l.cx - w / 2, y: l.cy - l.r - 3 - h };
      l.node.setAttribute("x", best.x);
      l.node.setAttribute("y", best.y + 14);
      if (names.some(function (t) { return overlap([best.x, best.y], w, h, t) > 0; })) { l.node.setAttribute("visibility", "hidden"); return; }
      var box = { x: best.x, y: best.y, w: w, h: h };
      taken.push(box);
      names.push(box);
    });
  }

  window.CXViz = { chart: chart };
})();
