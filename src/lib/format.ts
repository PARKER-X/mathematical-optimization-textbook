/** 1234.5 as "1,234.5" */
export function number(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function usd(value: number) {
  return `${number(value)} USD`;
}

/** A fixed number of decimals, with a real minus sign and never "−0.00" */
export function fixed(value: number, digits: number) {
  const text = value.toFixed(digits);
  return Number(text) === 0 ? text.replace("-", "") : text.replace("-", "−");
}

/** What something adds or costs: "+10 USD", "−6.67 USD" or "0 USD" */
export function usdChange(value: number) {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${usd(Math.abs(value))}`;
}
