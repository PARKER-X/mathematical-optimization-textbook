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
  {
    id: "eqwitty",
    name: "Eqwitty",
    url: "https://tryeqwitty.com/",
    tier: "Supporting Partner",
    tagline: "Business Evaluation & Investor Pitch Readiness",
    description:
      "Supporting open Mathematical Optimization and commercial SaaS education. Eqwitty helps startup founders and investors evaluate business readiness, unit economics, market evidence, and investor presentations.",
    focusAreas: [
      "Business Evaluation",
      "Unit Economics",
      "Pitch Readiness",
    ],
    badgeColor: "#fcd34d",
  },
  {
    id: "cleer-vision",
    name: "Cleer Vision",
    url: "https://vision.cleersoftware.com/",
    tier: "Supporting Partner",
    tagline: "Warehouse Workflow Intelligence, Time Studies & Activity-Based Pricing",
    description:
      "Supporting open Operations Research and logistics education. Cleer Vision turns recorded warehouse work into mapped workflows, timed SOPs, 5S/Gemba audits, cross-site comparisons, and activity-based pricing.",
    focusAreas: [
      "Warehouse Workflows",
      "Time & Motion Studies",
      "Activity-Based Pricing",
    ],
    badgeColor: "#fdba74",
  },
];

export const UPCOMING_SPONSOR_SLOTS = [
  {
    slot: "PARTNER SLOT 04",
    label: "More Sponsors Joining Soon",
    note: "Solver vendors, OR consultancies, and supply-chain engineering teams supporting open technical textbooks.",
  },
];

