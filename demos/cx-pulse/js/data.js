/* Sample data for the CX Pulse concept. The company, the complaints, the customer counts and the
   costs are all invented for the demo. */
(function () {
  "use strict";

  /* customers = customers affected, value = what one customer brings in a year, in dollars,
     leave = how much more likely they are to leave. quote and note start each story. */
  var PROBLEMS = [
    { id: "pay", name: "Payment fails", customers: 1260, value: 310, leave: 0.18, effort: "Medium", team: "Payments",
      quote: "My card failed three times at checkout.", note: "Your card works at checkout again." },
    { id: "kyc", name: "Slow identity check", customers: 720, value: 340, leave: 0.25, effort: "High", team: "Security",
      quote: "I waited four days for the identity check.", note: "The identity check now takes one day." },
    { id: "fees", name: "Hidden fees", customers: 940, value: 280, leave: 0.22, effort: "Low", team: "Billing",
      quote: "The transfer fee only showed up after I pressed confirm.", note: "Fees now show before you confirm." },
    { id: "support", name: "Slow support", customers: 1480, value: 240, leave: 0.09, effort: "High", team: "Support",
      quote: "Support took two days to answer a simple question.", note: "You can now reach a person the same day." },
    { id: "alerts", name: "Too many alerts", customers: 2100, value: 150, leave: 0.04, effort: "Low", team: "Design",
      quote: "I get eight alerts a day about offers.", note: "You now choose which alerts you get." }
  ];
  var TEAMS = ["Payments", "Security", "Billing", "Support", "Design"];

  function loss(p) { return Math.round(p.customers * p.value * p.leave); }
  function money(n) { return n >= 1000 ? "$" + Math.round(n / 1000) + "k" : "$" + n; }
  function byId(id) { return PROBLEMS.filter(function (p) { return p.id === id; })[0]; }

  window.CX = { PROBLEMS: PROBLEMS, TEAMS: TEAMS, FIRST: "fees", loss: loss, money: money, byId: byId };
})();
