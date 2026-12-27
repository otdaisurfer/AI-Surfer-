// A URL chooses the next step only. The signed-in intake API verifies ownership and payment.
export function directAuditSession(params: URLSearchParams): string {
  const ids = params.getAll("session_id");
  if (ids.length !== 1 || params.getAll("payment_link").some(value => value.trim() === "1")) return "";
  return ids[0].trim();
}

export function auditIntakeTarget(params: URLSearchParams): string | null {
  const id = directAuditSession(params);
  return id ? `/audit/intake?session_id=${encodeURIComponent(id)}` : null;
}
