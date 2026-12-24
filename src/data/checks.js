// The five "Before you start" questions, shared by the library build and the live agent.
export const CHECKS = [
  { key: "cost", q: "Do you need a paid plan or pay fees?" },
  { key: "test_limits", q: "Is the app limited until it is approved?" },
  { key: "admin", q: "Can a customer's admin block or need to approve it?" },
  { key: "token_expiry", q: "Do tokens expire (so the agent must refresh)?" },
  { key: "review_prep", q: "Do you need to prepare anything to go live?" },
];
export const ANSWERS = ["yes", "no", "not stated"];
