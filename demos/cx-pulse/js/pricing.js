/* Plan finder. Every input is an editable assumption; nothing here is a measured result. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var PLANS = [
    { id: "starter", name: "Starter", monthly: 149, cap: 2000 },
    { id: "growth", name: "Growth", monthly: 549, cap: 20000 },
    { id: "scale", name: "Scale", monthly: 2000, cap: Infinity }   // 24,000 per year and up
  ];
  function usd(n) { return "$" + Math.round(n).toLocaleString("en-US"); }

  function calc() {
    var vol = Number($("f-vol").value), hrs = Number($("f-hrs").value), rate = Number($("f-rate").value), cut = Number($("f-cut").value) / 100;
    $("f-vol-out").textContent = vol.toLocaleString("en-US") + " reviews";
    $("f-hrs-out").textContent = hrs + " h";
    $("f-rate-out").textContent = usd(rate) + " / h";
    $("f-cut-out").textContent = Math.round(cut * 100) + "%";
    var plan = PLANS.filter(function (p) { return vol <= p.cap; })[0];
    var cost = plan.monthly;
    var saved = hrs * 52 / 12 * rate * cut;
    var net = saved - cost;
    $("f-plan").textContent = plan.name;
    $("f-cost").textContent = usd(cost) + (plan.id === "scale" ? " per month (from $24,000 per year)" : " per month");
    $("f-saved").textContent = usd(saved);
    var netEl = $("f-net");
    netEl.textContent = (net >= 0 ? "+" : "-") + usd(Math.abs(net));
    netEl.style.color = net >= 0 ? "var(--pos)" : "var(--risk)";
    $("f-verdict").textContent = net >= 0
      ? "At these assumptions, the time your team stops spending on manual sorting covers the plan."
      : "At these assumptions, time saved alone does not cover the plan. The case then rests on the revenue you keep by fixing the right issue first.";
  }

  document.addEventListener("DOMContentLoaded", function () {
    ["f-vol", "f-hrs", "f-rate", "f-cut"].forEach(function (id) { $(id).addEventListener("input", calc); });
    calc();
  });
})();
