"use client";

import React, { useState } from "react";
import { Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { BLUE, Dot, Note } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { branchAndBound } from "@/lib/or/branch-and-bound";
import { linearProgram, simplex } from "@/lib/or/simplex";

/** min 50 z + 2 x with x >= 8, x <= M z and z <= 1. In the real problem z is 0 or 1. */
const model = (bigM: number) => linearProgram("min", [50, 2], [[[0, 1], ">=", 8], [[-bigM, 1], "<=", 0], [[1, 0], "<=", 1]], ["z", "x"]);

export function BigMRelaxationGapViz() {
  const [bigM, setBigM] = useState(100);

  const problem = model(bigM);
  const relaxed = simplex(problem);
  const whole = branchAndBound(problem, { whole: [true, false] });
  const [z, best, bound] = [relaxed.x![0], whole.value!, relaxed.value!].map((value) => value.toNumber());
  const gap = ((best - bound) / best) * 100;

  return (
    <Widget
      title="Why a large M weakens the relaxation"
      about="Minimize 50z + 2x with x ≥ 8, x ≤ M·z and z either 0 or 1. The relaxation allows every z between them. Change M and watch the bound."
      result={`Gap ${gap.toFixed(1)}%`}
      onReset={() => setBigM(100)}
      tries={[
        "Drag M down to 8, the smallest value that is still valid. The relaxation now gives z = 1 by itself and the gap is gone.",
        "Drag M up to 1,000. The relaxation pays for less than a hundredth of the fixed cost of 50, so its bound says almost nothing about that cost.",
      ]}
    >
      <Columns>
        <LpPicture
          problem={problem}
          view={[1.15, 16]}
          lines={[null, "x = M·z", null]}
          label={`Region of the relaxation for M = ${bigM}. Its best point is z = ${z.toFixed(3)}, x = 8. The best real plan is z = 1, x = 8.`}
        >
          {(scale) => (
            <>
              <line x1={scale.x(1)} x2={scale.x(1)} y1={scale.y(8)} y2={scale.y(16)} strokeWidth={5} className={BLUE} />
              <Note scale={scale} at={[0.35, 7.2]}>x = 8</Note>
              <Dot scale={scale} at={[1, 8]} label="best real plan" open below />
              <PlanDot scale={scale} at={relaxed.x!} label="relaxation" />
            </>
          )}
        </LpPicture>
        <div className="space-y-3">
          <Slider label="Big-M" value={bigM} shown={`M = ${bigM}`} min={8} max={1000} step={4} onChange={setBigM} />
          <Facts
            items={[
              { label: "z in the relaxation", value: z.toFixed(4), note: "1 in the real problem" },
              { label: "Bound of the relaxation", value: bound.toFixed(2), note: `Real optimum ${best.toFixed(2)}` },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        {gap === 0
          ? "The bound equals the real optimum, so the solver is finished after one LP. The two dots lie on top of each other."
          : `The real plans are the thick line at z = 1. The relaxation may use z = ${z.toFixed(4)} and so pays only ${(50 * z).toFixed(2)} of the fixed cost of 50. The solver has to branch to find that out.`}
      </Remark>
    </Widget>
  );
}
