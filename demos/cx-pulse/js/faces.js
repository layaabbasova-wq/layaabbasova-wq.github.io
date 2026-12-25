/* The characters. Each problem has a shape from its own world: a bank card, an ID badge, a coin, a
   speech bubble and a bell. The body's area follows the estimated yearly loss. The four on the
   research page stand for the ways to answer a question: violet at first, then green or orange. */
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

  /* The alarm clock on the plans page stands for the time a team saves. Its radius is 97, like the coin's. */
  var CLOCK = { w: 220, h: 238,
    body: '<path d="M-29 0a29 29 0 0 1 58 0z" transform="translate(41 32) rotate(-40)" fill="' + INK + '"/><path d="M-29 0a29 29 0 0 1 58 0z" transform="translate(179 32) rotate(40)" fill="' + INK + '"/>' + line("M110 22V4M97 4h26", 8) + legs(84, 136, 208, 24) +
      '<circle cx="110" cy="118" r="97" fill="currentColor"/>' + line("M110 34v12M194 118h-12M110 202v-10M26 118h12", 7),
    sad: eye(80, 106, -8, 0, 18) + eye(140, 106, -8, 0, 18) + line("M64 82l30-10M156 82l-30-10") + line("M84 162q26-20 52 0"),
    happy: smile(78, 142, 106, 110, 128, 36) };
  function clock(happy) { return '<g class="face face--time' + (happy ? " is-happy" : "") + '">' + CLOCK.body + '<g class="sad">' + CLOCK.sad + '</g><g class="happy">' + CLOCK.happy + "</g></g>"; }

  /* ---------- Research: a briefcase, a microphone, a browser window and a clipboard ---------- */
  /* pop = what appears when the answer supports the idea, marks = the clipboard's boxes, ticks and crosses. */
  function eyes(f) { return eye(f.at[0], f.at[2], 0, -4, f.at[5]) + eye(f.at[1], f.at[2], 0, -4, f.at[5]); }
  function calm(f) { return eyes(f) + line("M" + (f.at[3] - 13) + " " + f.at[4] + "q13 11 26 0", 7); }
  function upset(f) {
    var a = f.at[0], b = f.at[1], y = f.at[2] - 15;
    return eyes(f) + line("M" + (a - 18) + " " + y + "l24-8M" + (b + 18) + " " + y + "l-24-8", 7) + line("M" + (f.at[3] - 15) + " " + (f.at[4] + 6) + "q15-15 30 0", 7);
  }
  var STUDIES = {
    business: { w: 196, h: 196, at: [68, 128, 114, 98, 146], smile: [134, 25],
      back: line("M68 44V26a14 14 0 0 1 14-14h32a14 14 0 0 1 14 14v18", 10),
      pop: '<rect x="50" y="-4" width="96" height="80" rx="9" fill="#fff" stroke="' + INK + '" stroke-width="6"/>' + line("M74 30V20M98 30V8M122 30V15", 9),
      body: legs(66, 130, 166, 26) + '<rect x="4" y="40" width="188" height="130" rx="20" fill="currentColor"/>' + line("M8 80h66M122 80h66", 5) + '<rect x="78" y="68" width="40" height="22" rx="7" fill="' + INK + '"/>' },
    customers: { w: 150, h: 214, at: [54, 96, 84, 75, 118, 14], smile: [108, 22],
      back: line("M12 86v14a63 63 0 0 0 126 0V86", 8), pop: line("M11 30q-10 20 0 40M-7 20q-15 30 0 60M139 30q10 20 0 40M157 20q15 30 0 60", 6),
      body: legs(56, 94, 158, 50) + '<rect x="24" y="4" width="102" height="150" rx="51" fill="currentColor"/>' + line("M54 28h42M44 46h62", 5) },
    survey: { w: 156, h: 214, at: [52, 104, 72, 78, 104], smile: [96, 23], back: "", pop: "",
      body: legs(54, 102, 184, 26) + '<rect x="4" y="16" width="148" height="172" rx="20" fill="currentColor"/><rect x="46" y="4" width="64" height="26" rx="9" fill="' + INK + '"/>' + line("M64 140h62M64 166h42", 5),
      marks: [line("M29 133h14v14h-14zM29 159h14v14h-14z", 4), line("M28 138l7 8 13-15M28 164l7 8 13-15", 6), line("M29 133l14 14M43 133l-14 14M29 159l14 14M43 159l-14 14", 6)] },
    demo: { w: 206, h: 192, at: [68, 126, 84, 97, 118], smile: [106, 26], back: "", pop: "",
      body: legs(66, 126, 148, 36) + '<rect x="4" y="6" width="188" height="146" rx="20" fill="currentColor"/>' + line("M8 40h180", 5) + '<g fill="' + INK + '"><circle cx="27" cy="24" r="5"/><circle cx="45" cy="24" r="5"/><circle cx="63" cy="24" r="5"/></g>',
      front: '<g class="happy">' + line("M150 100l-5-13M167 99l6-13M180 111l13-6", 6) + '</g><path class="hand" d="M156 112v62l15-13 10 24 14-6-10-23 20-2z" fill="#fff" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>' }
  };
  function study(id) {
    var f = STUDIES[id], m = f.marks || ["", "", ""], pop = '<g class="happy pop">' + f.pop + "</g>";
    return '<svg class="face study study--' + id + '" viewBox="0 0 ' + f.w + " " + f.h + '" style="--w:' + (f.w * 0.84).toFixed(1) + '" aria-hidden="true" focusable="false">' +
      f.back + pop + f.body + '<g class="calm">' + calm(f) + m[0] + '</g><g class="happy">' + smile(f.at[0], f.at[1], f.at[2] + 2, f.at[3], f.smile[0], f.smile[1]) + m[1] + '</g><g class="upset">' + upset(f) + m[2] + "</g>" + (f.front || "") + "</svg>";
  }

  /* Eyes follow the pointer, or the control that has keyboard focus. */
  var still = window.matchMedia("(prefers-reduced-motion: reduce)"), target = null, waiting = false;
  function look() {
    waiting = false;
    if (!target) return;
    document.querySelectorAll(".choose .face:not(.is-happy), .asks .face:not(.is-happy), .detail .face:not(.is-happy)").forEach(function (svg) {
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

  window.CXFaces = { draw: draw, clock: clock, study: study };
})();
