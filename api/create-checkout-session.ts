// Legacy handler intentionally unavailable pending verified account and price mapping.
export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  return res.status(410).json({
    error: "This legacy checkout is unavailable. Choose an approved offer.",
    pricingUrl: "https://aisurfer.surf/pricing",
  });
}
