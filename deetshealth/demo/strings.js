/* DeetsHealth demo page — UI copy (DeetsHealth repo: docs/ops/PUBLIC-DEMO.md §11).

   Every user-facing string on the demo page lives here; demo.js holds no copy.
   Aditya writes the words. State of his pass: DONE — the drafts approved as written after his
   visual pass ("let's remove the [ph]s", chat, 2026-12-02). Anything added from here carries "[ph]".

   The console inside the frame is the real DeetsHealth UI and keeps its own words. */
window.DHD_STRINGS = {
  /* approved by Aditya in chat, 2026-12-02: the page */
  title:      "DeetsHealth demo",
  github:     "GitHub",
  lede:       "The real DeetsHealth console, running in your browser with made-up patients and staff. Nothing you do here leaves this browser.",
  ledeCalls:  "Chat › Demo plays recorded calls. Chat › Test plays a kept script: pick one in the box beside Start, then press Enter to send each caller line.",
  roleLabel:  "Signed in as",
  reset:      "Start over",
  resetAsk:   "Start the demo over? Your saved versions, people, calls and audit rows here go back to the start.",
  frameTitle: "The DeetsHealth console",

  /* The console's own role names (DeetsHealth ehr/src/access.rs), by id: its words, not this
     page's. Kept here so demo.js holds no text. */
  roles: {
    deets:          "Deets",
    director:       "Director",
    manager:        "Manager",
    senior_analyst: "Senior Analyst",
    junior_analyst: "Junior Analyst",
    clinician:      "Clinician",
    compliance:     "Compliance",
    engineer:       "Engineer",
    intern:         "Intern",
  },
};
