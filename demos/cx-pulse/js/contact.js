/* Contact form. The site is static, so the form builds a ready-to-send draft instead of posting anywhere. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var EMAIL = "layaabbasova@gmail.com";

  function setErr(id, msg) {
    var f = $(id), e = $(id + "-err");
    e.textContent = msg || "";
    if (msg) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid");
    return !msg;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = $("contact-form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("c-name").value.trim(), mail = $("c-email").value.trim(), msg = $("c-msg").value.trim();
      var ok1 = setErr("c-name", name ? "" : "Add your name so Laya knows who to reply to.");
      var ok2 = setErr("c-email", /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) ? "" : "Enter an email address like name@company.com.");
      var ok3 = setErr("c-msg", msg.length >= 10 ? "" : "Write at least a sentence about what you would like to discuss.");
      if (!(ok1 && ok2 && ok3)) { (!ok1 ? $("c-name") : !ok2 ? $("c-email") : $("c-msg")).focus(); return; }

      var subject = "CX Pulse concept: message from " + name;
      var body = msg + "\n\n" + name + "\n" + mail;
      $("draft-text").textContent = "To: " + EMAIL + "\nSubject: " + subject + "\n\n" + body;
      $("draft-copy").setAttribute("data-copy", "To: " + EMAIL + "\nSubject: " + subject + "\n\n" + body);
      $("draft-mailto").setAttribute("href", "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body));
      $("draft").hidden = false;
      $("draft-h").focus();
    });
    ["c-name", "c-email", "c-msg"].forEach(function (id) {
      $(id).addEventListener("input", function () { if ($(id).getAttribute("aria-invalid")) setErr(id, ""); });
    });
    /* copy buttons added after load */
    $("draft-copy").addEventListener("click", function () {
      var text = $("draft-copy").getAttribute("data-copy") || "";
      var done = function () { window.CXToast("Draft copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { window.CXToast("Select the text above and copy it"); });
      else window.CXToast("Select the text above and copy it");
    });
  });
})();
