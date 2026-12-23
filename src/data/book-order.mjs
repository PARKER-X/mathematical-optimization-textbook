/**
 * The order of the book. This is the only place that decides it.
 *
 * Every part, chapter, equation, theorem and figure number is worked out from
 * these positions. To insert a chapter, add its ID here and give the file the
 * same `id` in its frontmatter. An ID never changes, even when the chapter moves.
 */
export const PARTS = [
  {
    key: "foundations",
    title: "Mathematical Foundations",
    chapters: ["START-01", "START-02", "FND-01", "FND-02", "FND-04", "FND-05", "FND-06"],
  },
  {
    key: "linear-programming",
    title: "Linear Programming",
    chapters: ["LP-01", "LP-03", "LP-04", "LP-05", "LP-06", "LP-08", "LP-09", "LP-10"],
  },
  {
    key: "integer-programming",
    title: "Integer and Mixed-Integer Programming",
    chapters: ["IP-01", "IP-02", "IP-03", "IP-05", "IP-06", "IP-07", "IP-08"],
  },
  {
    key: "nonlinear-programming",
    title: "Nonlinear Programming",
    chapters: ["NLP-01", "NLP-02", "NLP-03", "NLP-05", "NLP-07", "NLP-11", "NLP-09", "BIG-09"],
  },
  {
    key: "advanced-or",
    title: "Advanced Operations Research",
    chapters: ["NET-01", "APP-01", "APP-04", "UNC-02", "BIG-01", "DYN-01", "STO-01", "STO-03", "GAM-04", "BIG-06"],
  },
  {
    key: "python-solvers",
    title: "Python and Optimization Solvers",
    chapters: ["SOL-01", "SOL-02", "SOL-03", "SOL-04", "SOL-08"],
  },
  {
    key: "case-studies",
    title: "Real-World Case Studies & Projects",
    chapters: ["CASE-01", "CASE-02", "CASE-03", "CASE-04", "CASE-05"],
  },
  {
    key: "optimization-saas",
    title: "Building Optimization SaaS",
    chapters: ["PROD-03", "PROD-05", "PROD-09", "PROD-14"],
  },
];
