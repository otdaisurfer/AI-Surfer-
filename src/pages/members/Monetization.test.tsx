import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import Monetization from "./Monetization";

const write = vi.hoisted(() => vi.fn());
vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "test-account" }, userData: { tier: "free" } }),
}));
vi.mock("../../components/PageWrapper", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("motion/react", () => ({
  motion: { div: ({ children }: { children: ReactNode }) => <div>{children}</div> },
}));
vi.mock("../../lib/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({ doc: vi.fn(), setDoc: write }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([
  [503, { url: "https://checkout.stripe.com/test" }],
  [200, {}],
  [200, { url: "https://example.invalid/" }],
] as const)("leaves membership unchanged when checkout returns %i %j", async (status, body) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const confirm = vi.fn(() => true);
  const alert = vi.fn();
  const request = vi.fn().mockResolvedValueOnce({ json: async () => [] })
    .mockResolvedValueOnce({ ok: status === 200, json: async () => body });
  vi.stubGlobal("confirm", confirm);
  vi.stubGlobal("alert", alert);
  vi.stubGlobal("fetch", request);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => { root.render(<Monetization />); });
    const button = Array.from(host.querySelectorAll("button")).find(el => el.textContent?.includes("Synchronize"));
    if (!button) throw new Error("Missing checkout button");
    await act(async () => { button.click(); });
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenLastCalledWith("/api/stripe/create-checkout-session", expect.objectContaining({ method: "POST" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(expect.stringContaining("membership has not changed"));
    expect(button.disabled).toBe(false);
  } finally {
    await act(async () => { root.unmount(); });
  }
});
