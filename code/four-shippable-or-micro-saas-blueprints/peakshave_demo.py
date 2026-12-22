from peakshave_service import PeakShaveRequest, solve_peakshave

# The worked example: 4 hours, a 100 kWh / 40 kW battery that starts and ends at 20 kWh
request = PeakShaveRequest(
    load_kw=[40, 100, 120, 40],
    tou_price_usd_kwh=[0.10, 0.25, 0.30, 0.10],
    demand_charge_usd_kw=15,
    battery_kwh=100,
    max_power_kw=40,
    eta_charge=1.0,
    eta_discharge=1.0,
    soc_init_kwh=20,
    soc_end_kwh=20,
)
for name, value in solve_peakshave(request).items():
    print(f"{name}: {value}")
