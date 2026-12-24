/** From a few facts about a project to a language, an engine and the reasons for both. */

export interface Project {
  model: "straight" | "whole" | "bowl" | "valleys" | "jobs" | "routes";
  size: "usual" | "large";
  use: "study" | "sell";
  pay: "no" | "yes";
}

export interface Tools {
  /** The library in which you write the model */
  language: string;
  /** The program that solves it */
  engine: string;
  why: string[];
  /** What to do when this is not enough */
  next: string;
  license: string;
}

export function chooseTools({ model, size, use, pay }: Project): Tools {
  const why: string[] = [];
  const strong = pay === "yes" && (model === "whole" || model === "straight" || model === "bowl");
  let language: string;
  let engine: string;
  let next: string;

  if (model === "jobs" || model === "routes") {
    language = "OR-Tools";
    engine = model === "jobs" ? "CP-SAT" : "OR-Tools routing";
    why.push(model === "jobs" ? "“These two jobs must not overlap” is one line here. In a linear model it needs a yes-no variable for each pair." : "First plans, small changes and ways out of a valley are built in, with loads and time windows.");
    why.push(model === "jobs" ? "It comes with a proof or a bound. All numbers must be whole, so count in minutes or cents." : "It gives a good plan without a bound.");
    next = model === "jobs" ? "Split the horizon, or fix a part of the plan and improve the rest." : "Write your own “take out, put back” search for the rules that do not fit.";
  } else if (model === "valleys") {
    language = size === "large" ? "Pyomo" : "SciPy";
    engine = size === "large" ? "IPOPT" : "SLSQP or trust-constr";
    why.push("These engines walk downhill and stop at the nearest resting place. So start them from many points.");
    why.push(size === "large" ? "Pyomo hands over exact derivatives, which matters with many variables." : "With few variables, SciPy is enough, and nothing else must be installed.");
    next = "If you need a proof, use SCIP. It splits the space, and that can take long.";
  } else if (model === "bowl") {
    language = "CVXPY";
    engine = strong ? "a commercial solver" : "Clarabel";
    why.push("CVXPY checks by rules that the model is a bowl. So the answer is the best one, and not only a resting place.");
    next = "If the same model is solved again and again with new numbers, use parameters.";
  } else {
    language = size === "large" ? "arrays and highspy" : "PuLP or Pyomo";
    engine = strong ? "a commercial solver" : "HiGHS";
    why.push(size === "large" ? "With very many rows, building formulas in Python can take longer than solving. Arrays skip that." : "Names and formulas look like the model on paper. That is easier to read and to check.");
    next = model === "whole" ? "Improve the model first: tighter limits, fewer equal plans. Then test a commercial solver on your own data." : "Look at the time for building and the time for solving, one by one.";
  }
  if (strong) why.push("You can pay, so test it. Buy only if it wins clearly on your own models.");
  if (use === "sell" && !strong) why.push("All parts have licenses that allow use in a product. Read them anyway, and keep their notes.");
  const license = strong
    ? use === "sell" ? "Ask for a price for use inside a product. It is another contract than for your own desk." : "A paid license. Ask whether there is a free one for study."
    : engine === "IPOPT" ? "EPL 2.0. If you change IPOPT itself and pass it on, you must publish the change." : "MIT, BSD or Apache 2.0. Keep the license text.";
  return { language, engine, why, next, license };
}
