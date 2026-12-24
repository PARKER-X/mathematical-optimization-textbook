"use client";

import React from "react";
import { TWELVE_LESSONS } from "@/data/optSaasProject";
import { type CourseText, LessonCourse } from "./LessonCourse";

const TEXT: CourseText = {
  id: "tutorial-course",
  kicker: "07 / INTERACTIVE ZERO-TO-SAAS TUTORIAL",
  title: "The 12-lesson first-principles course",
  intro:
    "Step-by-step engineering course from factory-floor bottleneck modeling and hand-worked calculations to verified Python optimization solvers, asynchronous FastAPI workers, and reproducible PostgreSQL audit trails.",
  brief: {
    title: "Master Problem Statement: Building the “Apex Precision” Optimization SaaS",
    note: "12 END-TO-END ENGINEERING MODULES",
    left: [
      "Mathematical Formulation & Hand Verification",
      "Start with concrete factory bottlenecks (100 Machining hr, 80 Assembly hr; 40 USD Valves vs. 50 USD Pumps). Work every calculation by hand—finding feasible corners, dual shadow prices, integer lattices, fixed warehouse leases, and risk covariance—before writing solver code.",
    ],
    right: [
      "Decoupled Solver Architecture & Production SaaS",
      "Encapsulate pure optimization kernels (`production_lp.py`, `facility_milp.py`, `portfolio_qp.py`) behind Pydantic v2 validation, `1e-6` solution verification guards, `202 Accepted` async job queues, tenant scoping (`X-API-Key`), `Idempotency-Key`, and automated Strong Duality tests.",
    ],
  },
  tabs: { math: "1. Problem & Hand Math", code: "2. Code & Step Guide", verify: "3. Simulate, Quiz & SaaS" },
  run: { button: "Simulate Run in Browser", again: "Re-run Simulation", shown: "SIMULATED TERMINAL OUTPUT", passed: "✓ CHECKPOINT PASSED" },
  folder: "opt_saas",
  storage: { done: "math-opt-12lesson-course-v1", details: "math-opt-12lesson-details-v1" },
};

export function TwelveLessonCourse({ embedded = false }: { embedded?: boolean }) {
  return <LessonCourse text={TEXT} lessons={TWELVE_LESSONS} embedded={embedded} />;
}
