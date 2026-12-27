import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import FeatureGate from "./FeatureGate";

const profile = vi.hoisted(() => ({ auth_id: "member", status: "active", tier: "wave" }));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "member" }, userData: profile, loading: false }),
}));

it.each([
  ["member", "active", "wave", "tools"],
  ["member", "active", "free", "locked"],
  ["member", "active", "unknown", "locked"],
  ["other", "active", "wave", "locked"],
  ["member", "paused", "wave", "locked"],
])("checks the assigned profile %s, status %s and tier %s", (auth_id, status, tier, expected) => {
  Object.assign(profile, { auth_id, status, tier });
  expect(renderToStaticMarkup(<FeatureGate fallback="locked">tools</FeatureGate>)).toBe(expected);
});
