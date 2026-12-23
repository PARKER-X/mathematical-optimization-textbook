/** What each package adds to the first download, in MB as sent over the network, with the packages it brings along */
const SIZES: Record<string, { size: number; brings?: string[] }> = {
  python: { size: 6 },
  numpy: { size: 2.8 },
  scipy: { size: 13.2, brings: ["numpy"] },
  cvxpy: { size: 1.1, brings: ["scipy"] },
  highspy: { size: 0.8, brings: ["numpy"] },
  pulp: { size: 1.5 },
};

/** How much a listing that uses these packages downloads the first time, in MB */
export function downloadSize(packages: string[]) {
  const all = new Set(["python", ...packages]);
  for (const name of all) for (const other of SIZES[name]?.brings ?? []) all.add(other);
  return Math.round([...all].reduce((sum, name) => sum + (SIZES[name]?.size ?? 0), 0));
}
