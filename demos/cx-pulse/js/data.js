/* Sample data for the CX Pulse concept. The company, the reviews, the customer counts and the costs
   are all invented for the demo. */
(function () {
  "use strict";

  /* customers = customers affected, value = what one customer brings in a year, in dollars,
     leave = how much more likely they are to leave, effort = 1 (easy) to 5 (hard).
     quote is the review that tells the story, note is the first draft of the reply. */
  var PROBLEMS = [
    { id: "pay", name: "Payment fails", topic: "Payments", customers: 1260, value: 310, leave: 0.18, effort: 3, team: "Payments",
      quote: "My card failed three times at checkout.", note: "Your card works at checkout again." },
    { id: "kyc", name: "Slow identity check", topic: "Identity check", customers: 720, value: 340, leave: 0.25, effort: 4, team: "Onboarding",
      quote: "I waited four days for the identity check.", note: "You now see how long the check will take." },
    { id: "fees", name: "Hidden fees", topic: "Fees", customers: 940, value: 280, leave: 0.22, effort: 1, team: "Billing",
      quote: "The transfer fee only showed up after I pressed confirm.", note: "Fees now show before you confirm." },
    { id: "support", name: "Slow support", topic: "Support", customers: 1480, value: 240, leave: 0.09, effort: 5, team: "Support",
      quote: "Support took two days to answer a simple question.", note: "You can now reach a person the same day." },
    { id: "alerts", name: "Too many alerts", topic: "Alerts", customers: 2100, value: 150, leave: 0.04, effort: 1, team: "Design",
      quote: "I get eight alerts a day about offers.", note: "You can switch off offers and keep payment alerts." }
  ];
  var TEAMS = ["Payments", "Onboarding", "Billing", "Support", "Design"];

  /* What customers wrote in the last 30 days: problem, stars out of 5, days ago, channel, text.
     Emails and chats have no stars. */
  var REVIEWS = [
    ["pay", 1, 2, "App store", "My card failed three times at checkout, then my money was held for two days."],
    ["pay", 2, 3, "Support chat", "The pay button spins forever on the last step. I had to switch to my laptop."],
    ["pay", 1, 5, "App store", "I lost my booking because the payment screen froze."],
    ["pay", 2, 8, "Survey", "Payments only work about half the time on mobile data."],
    ["fees", 2, 1, "App store", "The transfer fee only showed up after I pressed confirm. It belongs on the first screen."],
    ["fees", 1, 4, "Email", "The exchange rate markup is not explained anywhere. I felt tricked."],
    ["fees", 2, 6, "Survey", "Why is there a monthly fee? Nobody mentioned it at sign-up."],
    ["fees", 3, 9, "App store", "Fees are fine, they are just hard to find before paying."],
    ["kyc", 2, 2, "Support chat", "I waited four days for the identity check and almost went to another app."],
    ["kyc", 1, 7, "App store", "The selfie check rejected me five times and never said why."],
    ["kyc", 3, 10, "Survey", "The check worked, but I had no idea how long it would take."],
    ["support", 2, 3, "Email", "Support took two days to answer a simple question."],
    ["support", 1, 6, "Support chat", "The chat bot loops and there is no way to reach a person."],
    ["support", 3, 11, "Survey", "The agent was kind, but I had to explain everything again."],
    ["alerts", 3, 2, "App store", "I get eight alerts a day about offers. I turned them all off, including the useful ones."],
    ["alerts", 3, 12, "Survey", "Too many offers. Let me choose which alerts I get."]
  ].map(function (r) { return { problem: r[0], stars: /App store|Survey/.test(r[3]) ? r[1] : 0, days: r[2], channel: r[3], text: r[4] }; });

  /* Two reports from the demo customer, so the customer view has something to follow. */
  var MINE = [
    { problem: "fees", text: "The fee was not visible until the very last step.", state: "read" },
    { problem: "pay", text: "The payment froze on the confirm button.", state: "read" }
  ];

  var PLANS = [
    { name: "Starter", monthly: 149, limit: 2000 },
    { name: "Growth", monthly: 549, limit: 20000 },
    { name: "Scale", monthly: 2000, limit: Infinity }        // from $24,000 a year
  ];

  /* The open questions. good = the answer that supports the idea, yes and no = what each answer would mean. */
  var QUESTIONS = {
    business: { good: "no", yes: "Then they do not need CX Pulse.", no: "Then they need CX Pulse." },
    customers: { good: "yes", yes: "Then a clear reply can bring them back.", no: "Then a reply will not change much." },
    demo: { good: "yes", yes: "Then showing the status works.", no: "Then the status is not enough." },
    survey: { good: "yes", yes: "Then it can become a business.", no: "Then the price has to change." }
  };

  function money(n) { return n >= 1000 ? "$" + Math.round(n / 1000) + "k" : "$" + Math.round(n); }
  function byId(id) { return PROBLEMS.filter(function (p) { return p.id === id; })[0]; }
  function loss(p) { return Math.round(p.customers * p.value * p.leave); }

  window.CX = { PROBLEMS: PROBLEMS, TEAMS: TEAMS, REVIEWS: REVIEWS, MINE: MINE, PLANS: PLANS, QUESTIONS: QUESTIONS, FIRST: "fees", loss: loss, money: money, byId: byId };
})();
