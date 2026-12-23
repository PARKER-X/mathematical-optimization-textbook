import { number, usd } from "../../format.ts";
import { minCostFlow } from "../../or/min-cost-flow.ts";
import type { Study } from "../study.ts";

const SITES = [
  { key: "n", name: "North" },
  { key: "s", name: "South" },
  { key: "c", name: "Central" },
];
const CUSTOMERS = [1, 2, 3, 4];

const DATA = {
  lease: [50000, 42000, 48000],
  capacity: [1200, 1000, 1100],
  freight: [
    [40, 60, 90, 70],
    [80, 50, 30, 60],
    [50, 40, 50, 40],
  ],
  demand: [400, 550, 350, 450],
  /** Price of a pallet that an outside carrier delivers, or null if there is none */
  outside: null as number | null,
  /** Site and customer that may not be paired */
  banned: [] as [number, number][],
};
type Data = typeof DATA;

export const facility: Study<Data> = {
  title: "Which warehouses should we rent?",
  message: {
    from: "Robin, head of logistics at a beverage wholesaler",
    parts: [
      { text: "Our leases end in spring, and three sites are on offer: North, South and Central.", role: "data", why: "The list of choices. It becomes an index in the model, and the decision comes in the next sentence." },
      { text: "We have to choose which of them to rent and from which site each customer gets its pallets.", role: "decision", why: "Two decisions of different kinds: yes or no for each site, and an amount for each pair of site and customer." },
      { text: "A quarter costs 50,000 USD in North, 42,000 in South and 48,000 in Central, full or empty.", role: "data", why: "Known numbers. “Full or empty” says that the cost comes once per site, like a setup." },
      { text: "North can handle 1,200 pallets a quarter, South 1,000 and Central 1,100.", role: "limit", why: "A site that is rented has room for this many. A site that is not rented has room for none, and the message does not say so because it seems obvious to Robin." },
      { text: "Our four big customers take 400, 550, 350 and 450 pallets a quarter, and we have never failed to deliver.", role: "limit", why: "The numbers are data, but the sentence is a promise: every customer gets everything. The model needs that as a limit." },
      { text: "The freight per pallet is in the table I attached.", role: "data", why: "Twelve known numbers, one for each pair of site and customer." },
      { text: "Our founder started in North 40 years ago, and many people here feel at home there.", role: "aside", why: "It is not a rule. But write it down: if North is closed, somebody will need to talk about it, and then it helps to know what keeping it would cost." },
      { text: "I need the setup with the lowest cost per quarter, leases and freight together.", role: "goal", why: "One number for each plan. “Together” matters, because fewer sites save leases and add freight." },
    ],
  },
  names: [
    { text: "on, os, oc: 1 if the site is rented, 0 if not", role: "variable", why: "A lease is paid in full or not at all, so it needs a yes or no." },
    { text: "n1 to n4, s1 to s4, c1 to c4: pallets from a site to a customer in a quarter", role: "variable", why: "Twelve amounts. They may be parts of a pallet here: with hundreds of pallets it changes nothing, and it keeps the model easy." },
    { text: "The number of warehouses", role: "derived", why: "It is on + os + oc. As the only variable it would not say which ones, and they differ in cost, size and place." },
    { text: "The site that serves customer 2", role: "vague", why: "It assumes that each customer has exactly one site. The message does not say that, and the best plan splits customer 2. If Robin wants it, it is an extra rule." },
    { text: "The pallets that customer 1 takes", role: "data", why: "The customer decides that, not Robin." },
    { text: "How full a warehouse is", role: "derived", why: "It follows from the pallets that leave it." },
  ],
  labels: {
    on: "rent North", os: "rent South", oc: "rent Central",
    ...Object.fromEntries(SITES.flatMap(({ key, name }) => CUSTOMERS.map((j) => [`${key}${j}`, `${name} to customer ${j}`]))),
    ...Object.fromEntries(CUSTOMERS.map((j) => [`x${j}`, `outside carrier to customer ${j}`])),
  },
  data: DATA,
  value: { label: "Cost per quarter", show: usd, goal: "min" },
  longGoal: true,
  model: ({ lease, capacity, freight, demand, outside, banned }) => {
    const pairs = SITES.flatMap(({ key }, i) => CUSTOMERS.map((j) => ({ name: `${key}${j}`, cost: freight[i][j - 1] })));
    const extra = outside === null ? [] : CUSTOMERS.map((j) => ({ name: `x${j}`, cost: outside }));
    return {
      goal: `min ${lease.map((value, i) => `${value}o${SITES[i].key}`).join(" + ")} + ${[...pairs, ...extra].map(({ name, cost }) => `${cost}${name}`).join(" + ")}`,
      rules: [
        {
          name: "Every customer gets everything",
          hint: "Add up what a customer receives from all sites. It has to equal what the customer takes.",
          lines: CUSTOMERS.map((j) => `customer ${j}: ${SITES.map(({ key }) => `${key}${j}`).join(" + ")}${outside === null ? "" : ` + x${j}`} = ${demand[j - 1]}`),
          unit: "pallets",
          broken: (plan, line) => {
            const j = Number(line.slice(-1));
            return `Customer ${j} gets ${number(SITES.reduce((total, { key }) => total + plan[`${key}${j}`], 0))} pallets and wants ${demand[j - 1]}.`;
          },
        },
        {
          name: "Room in the rented sites",
          hint: "A rented site has its full room, and a site that is not rented has none. The yes or no can switch the room on and off.",
          lines: SITES.map(({ key, name }, i) => `${name}: ${CUSTOMERS.map((j) => `${key}${j}`).join(" + ")} <= ${capacity[i]}o${key}`),
          broken: (plan, line) => {
            const i = SITES.findIndex(({ name }) => name === line);
            const { key, name } = SITES[i];
            const used = number(CUSTOMERS.reduce((total, j) => total + plan[`${key}${j}`], 0));
            return plan[`o${key}`] > 0.999 ? `${name} ships ${used} pallets and has room for ${number(capacity[i])}.` : `${name} ships ${used} pallets although it is not fully rented.`;
          },
        },
        ...(banned.length ? [{ name: "Forbidden pairs", hint: "", lines: banned.map(([i, j]) => `no ${SITES[i].name} for customer ${j + 1}: ${SITES[i].key}${j + 1} <= 0`) }] : []),
      ],
      kinds: ["yesno on, os, oc"],
    };
  },
  hand: {
    about: "Choose the sites. The pallets are then spread over them in the cheapest way, which is a flow problem of its own.",
    knobs: ({ lease }) => SITES.map(({ key, name }, i) => ({ name: `o${key}`, label: `Rent ${name} for ${usd(lease[i])}`, max: 1, yesNo: true, start: 1 })),
    complete: (open, { capacity, freight, demand }) => {
      const sites = SITES.map((site, i) => ({ ...site, i })).filter(({ key }) => open[`o${key}`]);
      const total = demand.reduce((a, b) => a + b);
      const { flow } = minCostFlow(
        [
          ...sites.map(({ name, i }) => ({ from: "Supplier", to: name, cost: 0, capacity: capacity[i] })),
          ...sites.flatMap(({ name, i }) => CUSTOMERS.map((j) => ({ from: name, to: `Customer ${j}`, cost: freight[i][j - 1] }))),
        ],
        { Supplier: total, ...Object.fromEntries(CUSTOMERS.map((j) => [`Customer ${j}`, -demand[j - 1]])) }
      );
      return {
        ...Object.fromEntries(SITES.map(({ key }) => [`o${key}`, open[`o${key}`]])),
        ...Object.fromEntries(SITES.flatMap(({ key }) => CUSTOMERS.map((j) => [`${key}${j}`, 0]))),
        ...Object.fromEntries(sites.flatMap(({ key }, s) => CUSTOMERS.map((j) => [`${key}${j}`, flow[sites.length + 4 * s + j - 1]]))),
      };
    },
    watch: (plan, { lease, freight, capacity }) => [
      { label: "Leases", value: usd(SITES.reduce((total, { key }, i) => total + lease[i] * plan[`o${key}`], 0)) },
      { label: "Freight", value: usd(SITES.reduce((total, { key }, i) => total + CUSTOMERS.reduce((all, j) => all + freight[i][j - 1] * plan[`${key}${j}`], 0), 0)) },
      ...SITES.map(({ key, name }, i) => ({ label: name, value: plan[`o${key}`] ? `${number(CUSTOMERS.reduce((all, j) => all + plan[`${key}${j}`], 0))} pallets` : "not rented", note: `room for ${number(capacity[i])}` })),
    ],
    tries: [
      "Start with all three and close one of them. The freight goes up, and the leases go down by more. That holds for each of the three.",
      "Rent only one site. No single one is big enough, whatever it costs.",
      "Keep North, for the founder. The best plan with North costs 13,000 USD more per quarter.",
    ],
  },
  challenges: [
    {
      name: "30% more demand",
      news: "“Business is good. Plan for 30% more pallets from every customer.”",
      change: { demand: [520, 715, 455, 585] },
      why: (before, after) => `Customers now want 2,275 pallets, and South and Central together hold only 2,100. North and Central hold 2,300. So South goes and North comes back, although nobody changed a lease. Costs go up by ${usd(after.value! - before.value!)}.`,
    },
    {
      name: "North gets cheaper",
      news: "“The landlord in North would go down to 45,000 USD. Do we take it?”",
      change: { lease: [45000, 42000, 48000] },
      why: () => "Nothing changes. With North the best plan costs 13,000 USD more than without it, so 5,000 USD less is not enough. Below 37,000 USD North would come in. That number is what Robin can take into the negotiation.",
    },
    {
      name: "A truck ban",
      news: "“Customer 1 may not be served from Central any more. The road is closed to trucks.”",
      change: { banned: [[2, 0]] },
      why: (before, after) => `Customer 1 now gets its pallets from South at 80 USD each, and customer 2 moves to Central to make room. The same two sites stay, at ${usd(after.value! - before.value!)} more. Opening North for customer 1 would cost more than that.`,
    },
    {
      name: "An outside carrier",
      news: "“Demand is up 40%. All three sites would do it, but a carrier offers to deliver any pallet for 150 USD.”",
      change: { demand: [560, 770, 490, 630], outside: 150 },
      why: (_, after) => `The carrier takes ${number(CUSTOMERS.reduce((all, j) => all + after.x![`x${j}`], 0))} pallets, and two sites are enough. Without the carrier the third site would have to be rented for the last few pallets, and the quarter would cost 236,100 USD instead of ${usd(after.value!)}.`,
    },
  ],
};
