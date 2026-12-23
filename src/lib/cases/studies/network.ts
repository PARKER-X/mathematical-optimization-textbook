import { number, usd } from "../../format.ts";
import type { Study } from "../study.ts";

/** Cables, with what they can carry in gigabits per second and what a gigabit costs */
const CABLES = [
  { key: "sa", name: "S to A", carries: ["x"] },
  { key: "sb", name: "S to B", carries: ["x"] },
  { key: "at", name: "A to T", carries: ["x", "y"] },
  { key: "ab", name: "A to B", carries: ["x", "y"] },
  { key: "bt", name: "B to T", carries: ["x", "y"] },
];
const DATA = { capacity: [8, 8, 9, 3, 8], cost: [2, 5, 2, 2, 3], video: 8, office: 6 };
type Data = typeof DATA;

export const network: Study<Data> = {
  title: "Which way should the traffic go?",
  message: {
    from: "Jules, network planner at a regional carrier",
    parts: [
      { text: "Two customers send data to our exchange T, and for each of them I have to say how much goes over which cable.", role: "decision", why: "One amount for each customer and each cable that can help them." },
      { text: "The video company sends 8 gigabits per second from S, and the office park sends 6 from A.", role: "limit", why: "The numbers are data. That all of it has to arrive is a limit." },
      { text: "The cables carry at most 8 from S to A, 8 from S to B, 9 from A to T, 3 from A to B and 8 from B to T.", role: "limit", why: "Each cable has one limit, and both customers share it. That is what makes this more than two shortest paths." },
      { text: "A gigabit costs us 2 USD on S to A, 5 on S to B, 2 on A to T, 2 on A to B and 3 on B to T.", role: "data", why: "Known numbers, per gigabit and cable." },
      { text: "Traffic can be split over several ways.", role: "data", why: "It says that the amounts may be parts. If a customer had to use one way only, each way would need a yes or no." },
      { text: "The office park complained last year, and it was not our fault.", role: "aside", why: "Unless Jules wants to treat them better than others, and then it would be a rule with a number in it." },
      { text: "Get everything to T at the lowest cost.", role: "goal", why: "The cost of all traffic on all cables." },
    ],
  },
  names: [
    { text: "xsa, xsb, xat, xab, xbt: video traffic on each cable", role: "variable", why: "Five amounts in gigabits per second." },
    { text: "yat, yab, ybt: office traffic on each cable", role: "variable", why: "Only three. The office park starts at A, and no cable leads from A back to S." },
    { text: "The total traffic on each cable", role: "derived", why: "It is x plus y. As the only variable it would lose who is who: the model could send the office data to the video company and nobody would notice." },
    { text: "The share of video traffic that goes through A", role: "derived", why: "It is xsa divided by 8." },
    { text: "What the cable from A to T can carry", role: "data", why: "Given. If Jules could build a larger cable, the size would be a decision with a cost." },
    { text: "Congestion", role: "vague", why: "It can be measured, for example as delay, but then the model has curves. Here a cable is either within its limit or not." },
  ],
  labels: Object.fromEntries(CABLES.flatMap(({ key, name, carries }) => carries.map((who) => [`${who}${key}`, `${who === "x" ? "video" : "office"} ${name}`]))),
  data: DATA,
  value: { label: "Cost", show: usd, goal: "min" },
  model: ({ capacity, cost, video, office }) => ({
    goal: `min ${["x", "y"].flatMap((who) => CABLES.flatMap(({ key, carries }, i) => (carries.includes(who) ? [`${cost[i]}${who}${key}`] : []))).join(" + ")}`,
    rules: [
      {
        name: "All traffic gets on its way",
        hint: "Everything that starts at S leaves S. For the office park, everything that starts at A leaves A.",
        lines: [`video starts: xsa + xsb = ${video}`, `office starts: yat + yab = ${office}`],
        broken: (plan, line) => (line.startsWith("video") ? `${number(plan.xsa + plan.xsb)} of ${video} gigabits of video leave S.` : `${number(plan.yat + plan.yab)} of ${office} gigabits of the office park leave A.`),
      },
      {
        name: "Nothing gets lost on the way",
        hint: "At A and at B, what comes in goes out again, for each customer separately.",
        lines: ["video at A: xsa = xat + xab", "video at B: xsb + xab = xbt", "office at B: yab = ybt"],
        broken: (plan, line) => {
          const [inside, outside] = { "video at A": [plan.xsa, plan.xat + plan.xab], "video at B": [plan.xsb + plan.xab, plan.xbt], "office at B": [plan.yab, plan.ybt] }[line]!;
          return `${line[0].toUpperCase()}${line.slice(1)}: ${number(inside)} gigabits come in and ${number(outside)} go out.`;
        },
      },
      {
        name: "What the cables carry",
        hint: "One line for each cable. Both customers count.",
        lines: CABLES.map(({ key, name, carries }, i) => `${name}: ${carries.map((who) => `${who}${key}`).join(" + ")} <= ${capacity[i]}`),
        unit: "gigabits",
        bar: true,
      },
    ],
    kinds: [],
  }),
  hand: {
    about: "Split the traffic of each customer over the possible ways. The rest of the traffic takes the last way.",
    knobs: ({ video, office }) => [
      { name: "sat", label: "Video over A", max: video, step: 1, unit: "Gb/s", start: 8 },
      { name: "sabt", label: "Video over A and B", max: video, step: 1, unit: "Gb/s" },
      { name: "at", label: "Office directly to T", max: office, step: 1, unit: "Gb/s", start: 6 },
    ],
    complete: ({ sat, sabt, at }, { video, office }) => {
      const sbt = video - sat - sabt;
      return { xsa: sat + sabt, xsb: sbt, xat: sat, xab: sabt, xbt: sabt + sbt, yat: at, yab: office - at, ybt: office - at };
    },
    settings: ({ xat, xab, yat }) => ({ sat: xat, sabt: xab, at: yat }),
    watch: (plan) => [
      { label: "Video over B", value: `${number(plan.xsb)} Gb/s`, note: plan.xsb < 0 ? "more is sent than there is" : "8 USD per gigabit" },
      { label: "Office over B", value: `${number(plan.yab)} Gb/s`, note: "5 USD per gigabit" },
    ],
    tries: [
      "The figure opens with everybody on the cheapest way. The cable from A to T would need 14 gigabits and has 9.",
      "Bring the video over A down to 3. Then find a way for the other 5.",
      "Send the office park over B instead, and leave more video on A to T. The cost is the same, so the best plan is not the only one.",
    ],
  },
  challenges: [
    {
      name: "More video",
      news: "“The video company grows. In summer it will send 10 gigabits, not 8.”",
      change: { video: 10 },
      why: (before, after) => `The cost goes up by ${usd(after.value! - before.value!)} for 2 gigabits. They cannot use the cheap ways any more, because A to T and A to B are full. So each one costs the 8 USD of the way over B, and not the average of ${usd(Number((before.value! / 14).toFixed(2)))}.`,
    },
    {
      name: "A larger cable",
      news: "“We could upgrade A to T from 9 to 10. What would one more gigabit save?”",
      change: { capacity: [8, 8, 10, 3, 8] },
      why: (before, after) => `${usd(before.value! - after.value!)} for each hour that this price refers to. One gigabit of video leaves the way over B for 8 USD and takes the way over A for 4. This number, the shadow price, is what an upgrade has to beat.`,
    },
    {
      name: "A cable fails",
      news: "“An excavator cut the cable from A to B. Does everything still arrive?”",
      change: { capacity: [8, 8, 9, 0, 8] },
      why: (before, after) => `Yes, for ${usd(after.value! - before.value!)} more. The way over A and B is gone, so 3 gigabits more go over S to B. Run this once for each cable, and you know which one the network cannot do without.`,
    },
    {
      name: "The main cable fails",
      news: "“And if it had been A to T?”",
      change: { capacity: [8, 8, 0, 3, 8] },
      why: () => "Then it does not work. The office park has only the 3 gigabits from A to B left and sends 6. All together, 14 gigabits have to reach T, and B to T carries 8. The network needs another cable before that happens, not a better plan.",
    },
  ],
};
