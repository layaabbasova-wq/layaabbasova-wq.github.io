/* Renders the research page from js/research-data.js. */
(function () {
  "use strict";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var LABEL = { planned: ["Planned", ""], progress: ["In progress", "chip--warn"], done: ["Complete", "chip--pos"] };

  document.addEventListener("DOMContentLoaded", function () {
    var host = document.getElementById("studies");
    if (host) {
      host.innerHTML = window.CX_RESEARCH.map(function (s) {
        var l = LABEL[s.status] || LABEL.planned;
        var res = s.results && s.results.length
          ? '<div class="result-box"><b>Findings</b><ul style="margin:6px 0 0;padding-left:18px">' + s.results.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></div>"
          : '<div class="pending-box">No findings yet. Add them in <code>js/research-data.js</code> once the study is done.</div>';
        return '<article class="study"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3>' + esc(s.title) + '</h3><span class="chip ' + l[1] + '">' + l[0] + "</span></div>" +
          "<dl><dt>Method</dt><dd>" + esc(s.method) + "</dd><dt>Sample</dt><dd>" + esc(s.sample) + "</dd><dt>Answers</dt><dd>" + esc(s.answers) + "</dd></dl>" + res + "</article>";
      }).join("");
    }
    var hyp = document.getElementById("hypotheses");
    if (hyp) {
      hyp.innerHTML = window.CX_HYPOTHESES.map(function (h) {
        return "<tr><td><b>" + h.id + "</b></td><td>" + esc(h.text) + "</td><td>" + esc(h.test) + "</td><td>" + esc(h.confirm) + "</td></tr>";
      }).join("");
    }
  });
})();
