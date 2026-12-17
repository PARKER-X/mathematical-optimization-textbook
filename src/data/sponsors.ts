export interface SponsorEntry {
  id: string;
  name: string;
  url: string;
  tier: string;
  tagline: string;
  description: string;
  focusAreas: string[];
  badgeColor: string;
}

export const SPONSORS: SponsorEntry[] = [
  {
    id: "gagan-labs",
    name: "Gagan Labs",
    url: "https://www.gaganlabs.co.in/",
    tier: "Founding Sponsor",
    tagline: "Sales Forecasting, Inventory Optimization & Stock Planning",
    description:
      "Supporting practical Operations Research education and open technical textbooks. Gagan Labs builds mathematical forecasting, warehouse replenishment, and inventory planning pipelines for manufacturing, agri-food, and retail teams.",
    focusAreas: [
      "Demand Forecasting",
      "Inventory Optimization",
      "Stock & Supply Planning",
    ],
    badgeColor: "#5eead4",
  },
];

export const UPCOMING_SPONSOR_SLOTS = [
  {
    slot: "PARTNER SLOT 02",
    label: "More Sponsors Joining Soon",
    note: "Supporting open-access Linear, Integer, MILP & Nonlinear Optimization education.",
  },
  {
    slot: "PARTNER SLOT 03",
    label: "Open Industry & Academic Cohort",
    note: "Solver vendors, OR consultancies, and supply-chain engineering teams welcome.",
  },
];

