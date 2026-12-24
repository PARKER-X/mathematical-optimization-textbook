/** From the features of a decision to a class of model, a method, and what the method can promise. */

export interface Features {
  decide: "amounts" | "choices" | "both";
  shape: "straight" | "bowl" | "valleys" | "simulation";
  chance: "known" | "once" | "again";
  size: "small" | "large" | "huge";
  need: "proof" | "soon";
}

export interface Advice {
  model: string;
  method: string;
  /** What you may write under the plan */
  promise: string;
  /** One reason for each feature that shaped the answer */
  why: string[];
  /** What to try before, or instead */
  first: string;
  /** Chapter ids */
  read: string[];
}

export function advise({ decide, shape, chance, size, need }: Features): Advice {
  const whole = decide !== "amounts";
  const why: string[] = [];
  const read: string[] = [];

  if (shape === "simulation") {
    why.push("Nobody can write the effect of a plan as a formula. So a program must play the plan through, and a search changes the plan.");
    if (chance !== "known") why.push("With chance in it, each plan needs many runs, and small differences between plans mean nothing.");
    why.push(size === "small" ? "There are few sensible plans. So try them all, and leave none out." : "There are too many plans to try. So a search has to decide which one comes next.");
    return {
      model: "Simulation",
      method: size === "small" ? "Play through every sensible plan" : "A search around the simulation",
      promise: size === "small" ? "The best of the plans that were tried, up to chance" : "A good plan. There is no bound.",
      why,
      first: "Look for a formula. For many waiting lines there is one, and it answers at once.",
      read: ["STO-03", "CASE-05", "BIG-06"],
    };
  }

  if (chance === "again") {
    why.push("You decide, chance answers, and you decide again. So the answer is no plan. It is a rule that says what to do in each situation.");
    why.push(size === "small" ? "There are few situations, so each of them can get its exact value." : "There are too many situations to list. So choose a form for the rule, and tune it by playing it through.");
    if (shape === "valleys") why.push("Curves do no harm here, as long as the situations can be listed.");
    return {
      model: "Decisions in stages",
      method: size === "small" ? "Dynamic programming" : "A simple rule, tuned by simulation",
      promise: size === "small" ? "The best rule, if the chances are right" : "A rule better than today's. There is no bound.",
      why,
      first: "Ask whether a simple rule is already used, such as “order up to 40”. Often only its number is wrong.",
      read: ["DYN-01", "STO-01", "APP-01"],
    };
  }

  const kind = { straight: "linear program", bowl: "convex program", valleys: "nonconvex program" }[shape];
  const name = decide === "choices" && shape === "straight" ? "integer program" : `${whole ? "mixed-integer " : ""}${kind}`;
  why.push(whole ? "Yes or no, or whole numbers: half a truck is no answer. That needs a search." : "Amounts may have decimals. That keeps the easy classes open.");
  if (shape === "straight") {
    why.push("Every effect grows in proportion, so all formulas are straight.");
    read.push(whole ? "IP-02" : "LP-01");
  } else if (shape === "bowl") {
    why.push("The formulas bend the friendly way, so a resting place is the best place.");
    read.push("NLP-07");
  } else {
    why.push("There are several valleys, so a resting place may be a bad one.");
    read.push("NLP-11");
  }
  if (chance === "once") {
    why.push("You decide before you know. So put several futures into the model, not only their average.");
    read.push("UNC-02");
  }
  const hard = whole || shape === "valleys";
  let [method, promise] = ["", ""];
  if (!hard) {
    method = shape === "straight" ? "Simplex or interior point" : "A solver for cones, or interior point";
    promise = "The best plan, with a proof";
    if (size === "huge") {
      method += ", split into parts if it does not fit";
      why.push("Its size alone is no reason for a weaker method. First try to solve it in one piece.");
      read.push("BIG-01");
    }
  } else if (size === "huge" || (size === "large" && shape === "valleys")) {
    if (need === "proof") {
      method = whole ? "Split into parts, and let prices or cuts connect them" : "Many starts, and a relaxation for the bound";
      promise = "A plan, and how far it can be from the best";
      why.push("At this size, the last percent is out of reach. A bound is not.");
      read.push("BIG-01");
    } else {
      method = whole ? "Build a good plan, and improve it" : "A local solver from many starts";
      promise = "A good plan, soon. There is no bound.";
      why.push("At this size and with little time, a good plan now is worth more than a proof tomorrow.");
      read.push(whole ? "BIG-06" : "NLP-09");
    }
  } else if (need === "soon" && size === "large") {
    method = "Branch and bound with a time limit";
    promise = "A plan, and how far it can be from the best";
    why.push("A solver finds good plans early and spends the rest on the proof. So stop it when the gap is small enough.");
    read.push("IP-06");
  } else {
    method = shape === "valleys" ? "Spatial branch and bound" : "Branch and bound";
    promise = "The best plan, with a proof";
    read.push(shape === "valleys" ? "NLP-11" : "IP-06");
  }

  const first = shape === "valleys"
    ? "Try to write it another way. Ratios, products and roots often hide a friendly shape."
    : chance === "once"
      ? "Solve it with the average first, and play the plan through with ten different futures. Perhaps it holds."
      : whole
        ? "Solve it without the whole numbers. The answer is a bound, and often it is nearly whole."
        : shape === "bowl"
          ? "Draw the curve by a few straight pieces. Perhaps a linear program is good enough."
          : "Try a rule of thumb, and compare. If the difference is small, keep the rule.";
  return {
    model: `${chance === "once" ? "Stochastic " : ""}${name}`.replace(/^./, (letter) => letter.toUpperCase()),
    method,
    promise,
    why,
    first,
    read: [...new Set(read)],
  };
}
