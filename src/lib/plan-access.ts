export function effectivePlan(row: { plan?: string | null; plan_expires_at?: string | null } | null | undefined, now=Date.now()) {
  if (row?.plan_expires_at && (!Number.isFinite(Date.parse(row.plan_expires_at)) || Date.parse(row.plan_expires_at)<=now)) return "free";
  return row?.plan === "pro" || row?.plan === "starter" ? row.plan : "free";
}
