/* Research status and results.
   Every study starts as "planned". When a study is done, change status to "done" and fill
   `results` with real findings (short strings). The page shows a result box only when
   results exist, so nothing here is invented. */
window.CX_RESEARCH = [
  {
    id: "audit", title: "Competitor audit", status: "planned",
    method: "Feature and pricing review of Qualtrics, Medallia, Thematic and Chattermill",
    sample: "4 to 5 platforms", answers: "Where mid-market teams are underserved",
    results: []
  },
  {
    id: "b2b", title: "Business interviews", status: "planned",
    method: "Semi-structured interviews, 35 minutes, about past behaviour",
    sample: "6 to 8 CX, product and support managers", answers: "How reviews become decisions today, and what blocks them",
    results: []
  },
  {
    id: "b2c", title: "Customer interviews", status: "planned",
    method: "Semi-structured interviews, 30 minutes",
    sample: "8 to 10 people who reviewed or complained in the last 6 months", answers: "Why people write feedback, and why they stop",
    results: []
  },
  {
    id: "survey", title: "Survey", status: "planned",
    method: "10-question customer survey and a 4-question business price survey",
    sample: "60 to 100 customers, as many business answers as possible", answers: "Trust that feedback is read, intent to write again, acceptable price range",
    results: []
  },
  {
    id: "test", title: "Prototype test", status: "planned",
    method: "Moderated task test on both sides, SUS questionnaire",
    sample: "5 business users and 5 customers", answers: "Whether people complete the core tasks and understand the status flow",
    results: []
  },
  {
    id: "analytics", title: "Analytics layer", status: "planned",
    method: "KPI tree and event model for the two-sided product",
    sample: "Not applicable", answers: "How value is measured on both sides",
    results: []
  }
];

window.CX_HYPOTHESES = [
  { id: "H1", text: "Customers stop writing feedback because they never see a response.", test: "Survey Q3, Q4 and Q6; customer interviews", confirm: "A clear majority report no response and cite it as a reason for not writing." },
  { id: "H2", text: "Showing the status of a review raises the intent to write again.", test: "Survey Q7 and Q8; prototype test", confirm: "Intent score is clearly higher in the 'a change was made' scenario than the baseline." },
  { id: "H3", text: "Business teams cannot link feedback to revenue, so reviews rarely reach a decision.", test: "Business interviews Q1, Q4 and Q5", confirm: "Most interviewees describe a recent case where feedback was collected but not acted on." },
  { id: "H4", text: "Mid-market teams will pay for a faster, more transparent alternative.", test: "Business price survey (Van Westendorp); interviews Q8", confirm: "The planned Growth price sits inside the acceptable range." }
];
