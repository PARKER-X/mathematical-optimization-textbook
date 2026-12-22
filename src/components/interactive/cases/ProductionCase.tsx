"use client";

import React, { useState } from "react";
import { Bars } from "@/components/kit/Bars";
import { Slider } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { MACHINES, solveProduction } from "@/lib/cases/production";
import { number, usd } from "@/lib/format";

const START = { cncHours: 120, manifoldSetupFee: 450, valveMargin: 40 };

export function ProductionCase() {
  const [request, setRequest] = useState(START);
  const change = (part: Partial<typeof START>) => setRequest((old) => ({ ...old, ...part }));

  const { units, profit, products, used, capacity } = solveProduction(request);
  const fees = products.reduce((sum, { setupFee }, i) => sum + (units[i] ? setupFee : 0), 0);

  return (
    <Widget
      title="Case study 1: which products should run?"
      about="Three products share three machines. Each product that runs costs a setup fee and setup hours, so the best plan can leave one out."
      result={`Net profit ${usd(profit)}`}
      onReset={() => setRequest(START)}
      tries={[
        "Raise the CNC capacity to 125 hours. Profit goes up by 30 USD. Beyond that, more CNC hours are worth nothing, because assembly is full.",
        "Lower the valve margin to 25 USD. The plan does not shift a little, it switches: valves stop and manifolds start.",
        "Now raise the manifold setup fee by one step. The plan switches back. At a margin of 40 USD the same fee makes no difference.",
      ]}
    >
      <Columns>
        <div className="space-y-4">
          <Facts
            items={products.map(({ name }, i) => ({ label: name, value: `${units[i]} units`, note: units[i] ? "set up" : "not set up" }))}
          />
          <Bars items={MACHINES.map((label, i) => ({ label, value: used[i], of: capacity[i], shown: `${number(used[i])} of ${capacity[i]} h` }))} />
        </div>
        <div className="space-y-3">
          <Slider label="CNC capacity" value={request.cncHours} shown={`${request.cncHours} h`} min={60} max={180} step={5} onChange={(value) => change({ cncHours: value })} />
          <Slider label="Manifold setup fee" value={request.manifoldSetupFee} shown={usd(request.manifoldSetupFee)} min={100} max={1200} step={50} onChange={(value) => change({ manifoldSetupFee: value })} />
          <Slider label="Valve margin per unit" value={request.valveMargin} shown={usd(request.valveMargin)} min={20} max={70} step={5} onChange={(value) => change({ valveMargin: value })} />
        </div>
      </Columns>
      <Remark>
        The units earn {usd(profit + fees)} and the setups cost {usd(fees)}, which leaves {usd(profit)}.
      </Remark>
    </Widget>
  );
}
