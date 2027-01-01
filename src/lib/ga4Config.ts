// Main GA4 property for https://aisurfer.surf (property 473915987).
export const GA4_MEASUREMENT_ID = "G-PB5GTDQHXT";

export const GA4_HOSTS = ["aisurfer.surf", "www.aisurfer.surf"] as const;

export function isGa4Host(hostname = typeof window === "undefined" ? "" : window.location.hostname): boolean {
  return (GA4_HOSTS as readonly string[]).includes(hostname);
}
