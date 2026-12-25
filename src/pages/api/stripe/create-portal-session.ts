// Do not create a billing portal from a browser-supplied customer ID.
// Reopen only after server-verified account-to-customer ownership is validated.
export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  return res.status(503).json({
    error: "Billing portal temporarily unavailable. Contact support for verified account assistance.",
    supportUrl: "https://aisurfer.surf/support",
  });
}
