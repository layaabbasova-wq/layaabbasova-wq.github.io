/* Sample data for the CX Pulse concept. Everything here is invented for the demo:
   the company, the reviews, the customer counts and the churn assumptions.
   Replace with real figures only when a real study produced them. */
(function () {
  "use strict";

  var THEMES = [
    { id: "pay",     name: "Payment fails at checkout",       short: "Payments",      customers: 1260, value: 310, uplift: 0.18, effort: 3 },
    { id: "kyc",     name: "Identity check takes too long",   short: "ID check",      customers: 720,  value: 340, uplift: 0.25, effort: 4 },
    { id: "fees",    name: "Fees feel hidden",                short: "Hidden fees",   customers: 940,  value: 280, uplift: 0.22, effort: 1 },
    { id: "support", name: "Support replies are slow",        short: "Support",       customers: 1480, value: 240, uplift: 0.09, effort: 5 },
    { id: "notif",   name: "Too many notifications",          short: "Notifications", customers: 2100, value: 150, uplift: 0.04, effort: 1 },
    { id: "speed",   name: "Transfers feel instant",          short: "Fast transfers", customers: 3200, value: 260, uplift: 0,   effort: 0, positive: true }
  ];

  var REVIEWS = [
    { id: "r1",  theme: "pay",     rating: 1, daysAgo: 2,  channel: "App store",    text: "Card payment failed three times at checkout, then my money was held for two days." },
    { id: "r2",  theme: "pay",     rating: 2, daysAgo: 3,  channel: "Support chat", text: "The pay button spins forever on the last step. I had to switch to my laptop." },
    { id: "r3",  theme: "pay",     rating: 1, daysAgo: 5,  channel: "App store",    text: "Lost my booking because the payment screen froze. Support said to try again later." },
    { id: "r4",  theme: "pay",     rating: 2, daysAgo: 8,  channel: "Survey",       text: "Payments only work about half the time on mobile data." },
    { id: "r5",  theme: "fees",    rating: 2, daysAgo: 1,  channel: "App store",    text: "The transfer fee only showed up after I pressed confirm. It belongs on the first screen." },
    { id: "r6",  theme: "fees",    rating: 1, daysAgo: 4,  channel: "Email",        text: "The exchange rate markup is not explained anywhere. I felt tricked." },
    { id: "r7",  theme: "fees",    rating: 2, daysAgo: 6,  channel: "Survey",       text: "Why is there a monthly fee? Nobody mentioned it at sign-up." },
    { id: "r8",  theme: "fees",    rating: 3, daysAgo: 9,  channel: "App store",    text: "Fees are fine, they are just hard to find before paying." },
    { id: "r9",  theme: "kyc",     rating: 2, daysAgo: 2,  channel: "Support chat", text: "I waited four days for ID verification and almost went to another app." },
    { id: "r10", theme: "kyc",     rating: 1, daysAgo: 7,  channel: "App store",    text: "The selfie check rejected me five times and never said why." },
    { id: "r11", theme: "kyc",     rating: 3, daysAgo: 10, channel: "Survey",       text: "Verification worked, but I had no idea how long it would take." },
    { id: "r12", theme: "support", rating: 2, daysAgo: 3,  channel: "Email",        text: "Support took two days to answer a simple question." },
    { id: "r13", theme: "support", rating: 1, daysAgo: 6,  channel: "Support chat", text: "The chat bot loops and there is no way to reach a person." },
    { id: "r14", theme: "support", rating: 3, daysAgo: 11, channel: "Survey",       text: "The agent was kind, but I had to explain everything again." },
    { id: "r15", theme: "notif",   rating: 3, daysAgo: 2,  channel: "App store",    text: "Eight notifications a day about offers. I turned them all off, including the useful ones." },
    { id: "r16", theme: "notif",   rating: 3, daysAgo: 12, channel: "Survey",       text: "Too many promo pushes. Let me choose which ones I get." },
    { id: "r17", theme: "speed",   rating: 5, daysAgo: 1,  channel: "App store",    text: "Transfers arrive in seconds. Best part of the app." },
    { id: "r18", theme: "speed",   rating: 5, daysAgo: 5,  channel: "Survey",       text: "Sent money abroad in under a minute." },
    /* Two reviews that belong to the demo customer, so "My voice" is not empty on first open. */
    { id: "m1",  theme: "fees",    rating: 2, daysAgo: 14, channel: "Orbit Pay app", mine: true, text: "The fee was not visible until the very last step." },
    { id: "m2",  theme: "pay",     rating: 1, daysAgo: 6,  channel: "Orbit Pay app", mine: true, text: "The payment froze on the confirm button." }
  ];

  var OWNERS = ["Payments squad", "Billing team", "Onboarding team", "Support lead", "Design"];

  var CHANGELOG = [
    { theme: "fees",    said: "Fees are only visible at the last step.",         did: "Fees and exchange rate now show on the first screen, before you confirm.", daysAgo: 3 },
    { theme: "notif",   said: "Too many promo notifications.",                    did: "You can now switch off offers and keep payment alerts.",                    daysAgo: 21 },
    { theme: "kyc",     said: "I never know how long ID checks take.",            did: "The check now shows a live status and an estimated wait.",                   daysAgo: 38 }
  ];

  function risk(t, a) {
    a = a || { value: 1, churn: 1 };
    return Math.round(t.customers * t.value * a.value * t.uplift * a.churn);
  }
  function money(n) {
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return "$" + Math.round(n / 1e3) + "k";
    return "$" + n;
  }
  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return null;
  }
  function stars(n) {
    var out = "";
    for (var i = 1; i <= 5; i++) out += i <= n ? "★" : "☆";
    return out;
  }

  window.CX = {
    company: "Orbit Pay",
    THEMES: THEMES, REVIEWS: REVIEWS, OWNERS: OWNERS, CHANGELOG: CHANGELOG,
    risk: risk, money: money, themeById: themeById, stars: stars
  };
})();
