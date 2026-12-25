/* The five characters. Each problem has a shape from its own world: a bank card, an ID badge, a
   coin, a speech bubble and a bell. The body's area follows the estimated yearly loss. */
(function () {
  "use strict";
  var INK = "#1A1238";

  function line(d, w) { return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + (w || 8) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  /* An eye looks at the pointer. low is how far up it can look, so a pupil never hides behind a
     brow or an eyelid. */
  function eye(x, y, dx, dy, r, low) {
    r = r || 15;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"/><g class="pupil" data-low="' + (low == null ? -7 : low) + '" transform="translate(' + dx + " " + dy + ')"><circle cx="' + x + '" cy="' + y + '" r="' + r / 2 + '" fill="' + INK + '"/></g>';
  }
  function legs(a, b, y, h) { return line("M" + a + " " + y + "v" + h + "h-12M" + b + " " + y + "v" + h + "h12", 7); }
  function smile(ax, bx, y, mx, my, r) {
    return line("M" + (ax - 13) + " " + y + "q13-17 26 0M" + (bx - 13) + " " + y + "q13-17 26 0", 8) +
      '<path d="M' + (mx - r) + " " + my + "h" + 2 * r + "a" + r + " " + r + " 0 0 1-" + 2 * r + ' 0z" fill="' + INK + '"/>' +
      '<ellipse cx="' + mx + '" cy="' + (my + r * 0.74) + '" rx="' + r * 0.5 + '" ry="' + r * 0.22 + '" fill="#FF7F4F"/>';
  }

  /* w, h = drawing size, area = area of the body, used to scale it. */
  var FACES = {
    pay: { w: 220, h: 176, area: 216 * 146,
      body: legs(76, 144, 148, 22) + '<rect x="2" y="6" width="216" height="146" rx="22" fill="currentColor"/><rect x="2" y="28" width="216" height="24" fill="' + INK + '"/>',
      sad: eye(82, 90, 5, 3, 15, 1) + eye(138, 90, -5, 3, 15, 1) + line("M60 68l34 13M160 68l-34 13") + line("M80 132q30-26 60 0"),
      happy: smile(78, 142, 88, 110, 98, 32) },
    kyc: { w: 150, h: 218, area: 142 * 188,
      body: legs(54, 96, 190, 22) + '<rect x="4" y="6" width="142" height="188" rx="22" fill="currentColor"/><rect x="52" y="20" width="46" height="12" rx="6" fill="' + INK + '"/>' + line("M34 168h82", 5),
      sad: eye(50, 88, 0, 6, 15, 5) + eye(100, 88, 0, 6, 15, 5) + '<path d="M33 88a17 17 0 0 1 34 0zM83 88a17 17 0 0 1 34 0z" fill="currentColor"/>' + line("M34 88h32M84 88h32", 6) + line("M56 138h38"),
      happy: smile(48, 102, 88, 75, 106, 30) },
    fees: { w: 200, h: 220, area: Math.PI * 97 * 97,
      body: legs(74, 126, 192, 22) + '<circle cx="100" cy="100" r="97" fill="currentColor"/><circle cx="100" cy="100" r="80" fill="none" stroke="' + INK + '" stroke-width="5" stroke-dasharray="2 12.36" stroke-linecap="round"/>',
      sad: eye(70, 86, 8, 0, 18) + eye(130, 86, 8, 0, 18) + line("M50 60l34-4M150 66l-34-14") + line("M74 138q22-14 52-2"),
      happy: smile(68, 132, 86, 100, 106, 40) },
    support: { w: 200, h: 186, area: 196 * 140 + 600,
      body: legs(88, 136, 148, 30) + '<path d="M26 6h148a24 24 0 0 1 24 24v92a24 24 0 0 1-24 24H70l-38 32v-32h-6a24 24 0 0 1-24-24V30A24 24 0 0 1 26 6z" fill="currentColor"/>',
      sad: eye(70, 64, 0, -6) + eye(130, 64, 0, -6) + '<circle cx="74" cy="112" r="6" fill="' + INK + '"/><circle cx="100" cy="112" r="6" fill="' + INK + '"/><circle cx="126" cy="112" r="6" fill="' + INK + '"/>',
      happy: smile(68, 132, 62, 100, 82, 38) },
    alerts: { w: 190, h: 206, area: Math.PI * 70 * 78,
      body: legs(74, 116, 176, 24) + '<circle cx="95" cy="16" r="13" fill="currentColor"/><path d="M95 16c44 0 64 32 64 72 0 38 8 56 26 72 5 5 2 14-6 14H11c-8 0-11-9-6-14 18-16 26-34 26-72 0-40 20-72 64-72z" fill="currentColor"/>',
      sad: eye(72, 84, 3, 0) + eye(118, 84, -3, 0) + '<ellipse cx="95" cy="134" rx="17" ry="20" fill="' + INK + '"/>' + line("M12 60q-8 24 0 48M178 60q8 24 0 48", 6),
      happy: smile(68, 122, 84, 95, 104, 32) }
  };

  /* One unit is the size of the Hidden fees coin at 200 wide. */
  var perDollar = FACES.fees.area / window.CX.loss(window.CX.byId("fees"));
  function scale(p) { return Math.sqrt(window.CX.loss(p) * perDollar / FACES[p.id].area); }

  function draw(p, happy) {
    var f = FACES[p.id], s = scale(p);
    return '<svg class="face face--' + p.id + (happy ? " is-happy" : "") + '" viewBox="0 0 ' + f.w + " " + f.h + '" style="--w:' + (f.w * s).toFixed(1) + '" aria-hidden="true" focusable="false">' +
      f.body + '<g class="sad">' + f.sad + '</g><g class="happy">' + f.happy + "</g></svg>";
  }

  /* Eyes follow the pointer, or the control that has keyboard focus. */
  var still = window.matchMedia("(prefers-reduced-motion: reduce)"), target = null, waiting = false;
  function look() {
    waiting = false;
    if (!target) return;
    document.querySelectorAll(".choose .face:not(.is-happy), .detail .face:not(.is-happy)").forEach(function (svg) {
      var box = svg.getBoundingClientRect(), dx = target[0] - box.left - box.width / 2, dy = target[1] - box.top - box.height * 0.42;
      var far = Math.hypot(dx, dy) || 1, reach = Math.min(1, far / 160) * 7;
      svg.querySelectorAll(".pupil").forEach(function (p) { p.setAttribute("transform", "translate(" + (dx / far * reach).toFixed(1) + " " + Math.max(Number(p.getAttribute("data-low")), dy / far * reach).toFixed(1) + ")"); });
    });
  }
  function aim(x, y) { if (still.matches) return; target = [x, y]; if (!waiting) { waiting = true; requestAnimationFrame(look); } }
  window.addEventListener("pointermove", function (e) { aim(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener("focusin", function (e) {
    if (!e.target.matches || !e.target.matches(":focus-visible")) return;
    var r = e.target.getBoundingClientRect(); aim(r.left + r.width / 2, r.top + r.height / 2);
  });

  window.CXFaces = { draw: draw };
})();
