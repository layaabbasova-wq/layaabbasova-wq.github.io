/* Sample data for the CX Pulse concept. The company, the reports, the customer counts and the
   estimates are all invented for the demo. */
(function () {
  "use strict";

  /* customers = customers affected, value = yearly value per customer in dollars,
     leave = added chance of leaving, effort = 1 (low) to 5 (high). */
  var PROBLEMS = [
    { id: "pay",     name: "Payment fails at checkout",     short: "Payments",      customers: 1260, value: 310, leave: 0.18, effort: 3 },
    { id: "kyc",     name: "Identity check takes too long", short: "ID check",       customers: 720, value: 340, leave: 0.25, effort: 4 },
    { id: "fees",    name: "Fees feel hidden",              short: "Hidden fees",   customers: 940,  value: 280, leave: 0.22, effort: 1 },
    { id: "support", name: "Support replies are slow",      short: "Support",       customers: 1480, value: 240, leave: 0.09, effort: 5 },
    { id: "notif",   name: "Too many notifications",        short: "Notifications", customers: 2100, value: 150, leave: 0.04, effort: 1 }
  ];

  var REPORTS = [
    { problem: "pay",     rating: 1, daysAgo: 2,  channel: "App store",    text: "Card payment failed three times at checkout, then my money was held for two days." },
    { problem: "pay",     rating: 2, daysAgo: 3,  channel: "Support chat", text: "The pay button spins forever on the last step. I had to switch to my laptop." },
    { problem: "pay",     rating: 1, daysAgo: 5,  channel: "App store",    text: "Lost my booking because the payment screen froze. Support said to try again later." },
    { problem: "pay",     rating: 2, daysAgo: 8,  channel: "Survey",       text: "Payments only work about half the time on mobile data." },
    { problem: "kyc",     rating: 2, daysAgo: 2,  channel: "Support chat", text: "I waited four days for the identity check and almost went to another app." },
    { problem: "kyc",     rating: 1, daysAgo: 7,  channel: "App store",    text: "The selfie check rejected me five times and never said why." },
    { problem: "kyc",     rating: 3, daysAgo: 10, channel: "Survey",       text: "The check worked, but I had no idea how long it would take." },
    { problem: "fees",    rating: 1, daysAgo: 4,  channel: "Email",        text: "The exchange fee is not shown before I confirm. I felt tricked." },
    { problem: "fees",    rating: 2, daysAgo: 6,  channel: "Survey",       text: "I saw the full cost only after the money was gone." },
    { problem: "fees",    rating: 3, daysAgo: 9,  channel: "App store",    text: "The fees are fine. They are just hard to find before paying." },
    { problem: "support", rating: 2, daysAgo: 3,  channel: "Email",        text: "Support took two days to answer a simple question." },
    { problem: "support", rating: 1, daysAgo: 6,  channel: "Support chat", text: "The chat bot loops and there is no way to reach a person." },
    { problem: "support", rating: 3, daysAgo: 11, channel: "Survey",       text: "The agent was kind, but I had to explain everything again." },
    { problem: "notif",   rating: 3, daysAgo: 2,  channel: "App store",    text: "Eight notifications a day about offers. I turned them all off, including the useful ones." },
    { problem: "notif",   rating: 3, daysAgo: 12, channel: "Survey",       text: "Too many offers. Let me choose which notifications I get." }
  ];

  var OWNERS = ["Billing team", "Payments team", "Support team", "Design team"];

  /* What the guided story starts with. */
  var STORY = {
    problem: "fees",
    topic: "Hidden fees",
    rating: 2,
    text: "The transfer fee only showed up after I pressed confirm.",
    owner: "Billing team",
    note: "Fees now show on the first screen, before you confirm."
  };

  function byId(id) {
    for (var i = 0; i < PROBLEMS.length; i++) if (PROBLEMS[i].id === id) return PROBLEMS[i];
    return null;
  }
  /* custom = optional { value, leave } set with the sliders in the team screen. */
  function loss(p, custom) {
    var c = custom || p;
    return Math.round(p.customers * c.value * c.leave);
  }
  function money(n) {
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return "$" + Math.round(n / 1e3) + "k";
    return "$" + n;
  }
  function effort(p) { return p.effort <= 2 ? "Low" : p.effort === 3 ? "Medium" : "High"; }

  window.CX = { PROBLEMS: PROBLEMS, REPORTS: REPORTS, OWNERS: OWNERS, STORY: STORY, byId: byId, loss: loss, money: money, effort: effort };
})();
