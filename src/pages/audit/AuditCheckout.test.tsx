// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import AuditCheckout from "./AuditCheckout";
import { supabase } from "../../lib/supabase";

vi.mock("../../lib/supabase", () => ({ supabase: { rpc: vi.fn(() => ({
  abortSignal: async () => ({ error: "unavailable" })
})) } }));
vi.mock("../../lib/funnelAnalytics", () => ({ trackCheckout: vi.fn() }));

it.each([
  ["starter", "$497", "https://buy.stripe.com/aFa8wP7JN3500Uy1tt4gg0b"],
  ["audit", "$97", "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a"],
  ["toolkit", "$67", "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z"],
] as const)("keeps opt-in optional and offers a direct checkout when storage fails (%s)", async (product, amount, link) => {
  vi.clearAllMocks();
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(async () => root.render(<AuditCheckout product={product}/>));
  expect(host.textContent).toContain(amount);
  const box = host.querySelector<HTMLInputElement>("input[type=checkbox]")!;
  expect(box.checked).toBe(false);
  expect(box.required).toBe(false);
  expect(supabase.rpc).not.toHaveBeenCalled();
  host.querySelector<HTMLInputElement>("input[type=email]")!.value = "guest@example.com";
  box.checked = true;
  await act(async () => host.querySelector("form")!.requestSubmit());
  expect(supabase.rpc).toHaveBeenCalledWith(`request_${product}_reminder`, { p_email:"guest@example.com", p_consent:true });
  expect(host.querySelector("[role=alert]")).toBeTruthy();
  expect(host.querySelector("a")?.href).toBe(link);
  await act(async () => root.unmount());
});
