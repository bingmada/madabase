export function equipmentCost(upfront: string, currentMonthly: string, proposedMonthly: string, months: string) {
  const raw = [upfront, currentMonthly, proposedMonthly, months];
  if (raw.some(value => !/^\d+(?:\.\d{1,2})?$/.test(value.trim()))) return null;
  const [cost, current, proposed, horizon] = raw.map(Number);
  if (cost > 100000 || current > 10000 || proposed > 10000 || !Number.isInteger(horizon) || horizon < 1 || horizon > 120) return null;
  const costCents = Math.round(cost * 100), savingCents = Math.round(current * 100) - Math.round(proposed * 100);
  return { saving: savingCents / 100, net: (savingCents * horizon - costCents) / 100, breakEven: savingCents > 0 ? Math.ceil(costCents / savingCents) : null };
}

export function bottleLoadPlan(count: string, pumps: boolean, route: string) {
  const bottles = Number(count);
  if (!/^\d+$/.test(count) || !Number.isInteger(bottles) || bottles < 1 || bottles > 40) return "Enter a usual batch of 1–40 bottles, then account for every detached part.";
  if (route !== "yes") return "Resolve the permitted drain route first. D8 uses an external hose; compare the tank-based Bottle Washer Pro if a hose route does not fit.";
  if (pumps) return "Use the exact pump layout and both makers' care instructions. Bottle and pump maximums cannot be added; a complete mixed-load fit remains unconfirmed.";
  if (bottles > 8) return "This exceeds the advertised eight-bottle layout. Plan split loads or compare a suitable existing dishwasher; full turnaround also includes later stages and cooling.";
  if (bottles > 4) return "Compare one permitted D8 larger-bottle layout with your complete detached parts. It may avoid a split load only if every item fits and spray paths stay clear.";
  return "A four-bottle arrangement may already meet the batch. Keep a suitable existing washer or routine; a larger headline capacity alone is not an upgrade reason.";
}
