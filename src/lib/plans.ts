// Initial pricing assumptions (not market-validated). Admin-configurable later.
export const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    perks: ["Basic listing & menu", "2 promotions per month", "Catering enquiries"],
  },
  {
    id: "pro",
    name: "Business Pro",
    price: 999,
    perks: ["Unlimited promotions", "Promotion analytics", "Lead management", "Priority in catering requests"],
  },
  {
    id: "premium",
    name: "Business Premium",
    price: 2499,
    perks: ["Everything in Pro", "Featured placement (labelled Sponsored)", "Multiple branches", "Quotation templates"],
  },
] as const;

// Bank details shown on the subscribe screen. Replace with the real account.
export const bankDetails = {
  bank: "Meezan Bank (placeholder)",
  title: "FOODGRID (placeholder)",
  account: "To be provided",
  iban: "To be provided",
};
