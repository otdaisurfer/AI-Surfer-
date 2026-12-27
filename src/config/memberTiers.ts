export type Tier = "free" | "bronze" | "wave" | "tsunami" | "enterprise" | "owner";

export const tierLabels: Record<Tier, string> = {
  free: "Base Access",
  bronze: "Builder Access",
  wave: "Advanced Access",
  tsunami: "Transformation Access",
  enterprise: "Enterprise Access",
  owner: "Owner",
};

export function tierLabelFor(tier: string): string {
  return Object.hasOwnProperty.call(tierLabels, tier) ? tierLabels[tier as Tier] : tier;
}
