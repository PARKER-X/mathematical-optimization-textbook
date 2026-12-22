"use client";

import React, { useState } from "react";
import { Bars } from "@/components/kit/Bars";
import { Checkbox, Slider } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { OVERFLOW_FEE, solveFacility } from "@/lib/cases/facility";
import { number, usd } from "@/lib/format";

const START = { demandScale: 1, northLease: 50000, allowOverflow: false };

export function FacilityCase() {
  const [request, setRequest] = useState(START);
  const change = (part: Partial<typeof START>) => setRequest((old) => ({ ...old, ...part }));

  const { best, allOpen, totalDemand } = solveFacility(request);
  const { lease, freight, overflow, total, sites } = best ?? allOpen;
  const percent = Math.round(request.demandScale * 100);

  return (
    <Widget
      title="Case study 2: which warehouses should open?"
      about="Three warehouses, four customers. Renting fewer warehouses saves leases, but the freight gets dearer and the space runs short."
      result={best ? `Lowest cost ${usd(total)}` : "No plan is big enough"}
      onReset={() => setRequest(START)}
      tries={[
        "Lower the North lease to 45,000 USD. The best pair changes from South and Central to North and South.",
        "Raise the demand from 130% to 140%. No pair is big enough any more, and the third lease adds about 40,000 USD.",
        "Stay at 140% and allow overflow. Paying the fee for 150 units is cheaper than renting the third warehouse.",
      ]}
    >
      <Columns>
        <div className="space-y-4">
          <Bars
            items={sites.map(({ name, open, used, capacity }) => ({
              label: name,
              value: used,
              of: capacity,
              shown: open ? `${number(used)} of ${number(capacity)} units` : "not rented",
            }))}
          />
          {best && (
            <Facts
              items={[
                { label: "Leases", value: usd(lease) },
                { label: "Freight", value: usd(freight) },
                ...(request.allowOverflow ? [{ label: "Overflow", value: usd(overflow * OVERFLOW_FEE), note: `${number(overflow)} units` }] : []),
              ]}
            />
          )}
        </div>
        <div className="space-y-3">
          <Slider label="Demand" value={percent} shown={`${percent}% (${number(totalDemand)} units)`} min={50} max={200} step={10} onChange={(value) => change({ demandScale: value / 100 })} />
          <Slider label="North lease" value={request.northLease} shown={usd(request.northLease)} min={25000} max={85000} step={5000} onChange={(value) => change({ northLease: value })} />
          <Checkbox checked={request.allowOverflow} onChange={(checked) => change({ allowOverflow: checked })}>
            Allow overflow: an outside carrier takes what does not fit, for {OVERFLOW_FEE} USD per unit
          </Checkbox>
        </div>
      </Columns>
      <Remark>
        {!best
          ? `Even all three warehouses together hold only ${number(sites.reduce((sum, { capacity }) => sum + capacity, 0))} units, and customers want ${number(totalDemand)}. Allow overflow, or lower the demand.`
          : total < allOpen.total
            ? `Renting all three would cost ${usd(allOpen.total)}, which is ${usd(allOpen.total - total)} more.`
            : "Here it is best to rent all three warehouses."}
      </Remark>
    </Widget>
  );
}
