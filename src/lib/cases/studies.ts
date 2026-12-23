import type { Study } from "./study.ts";
import { advertising } from "./studies/advertising.ts";
import { energy } from "./studies/energy.ts";
import { facility } from "./studies/facility.ts";
import { inventory } from "./studies/inventory.ts";
import { network } from "./studies/network.ts";
import { portfolio } from "./studies/portfolio.ts";
import { production } from "./studies/production.ts";
import { projects } from "./studies/projects.ts";
import { routes } from "./studies/routes.ts";
import { shifts } from "./studies/shifts.ts";

/** The ten case studies, by the name that the chapters use for them */
export const STUDIES = { production, facility, routes, inventory, shifts, energy, portfolio, network, advertising, projects } satisfies Record<string, Study>;
export type StudyName = keyof typeof STUDIES;
export const studyOf = (name: string): Study => {
  if (!Object.hasOwn(STUDIES, name)) throw new Error(`There is no case called "${name}". There are ${Object.keys(STUDIES).join(", ")}.`);
  return STUDIES[name as StudyName];
};
