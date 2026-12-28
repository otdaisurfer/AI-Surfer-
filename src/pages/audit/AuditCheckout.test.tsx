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

it.each([false, true])("keeps opt-in optional and offers a direct checkout when storage fails (toolkit=%s)", async (toolkit) => {
  vi.clearAllMocks();
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(async () => root.render(<AuditCheckout toolkit={toolkit}/>));
  const box = host.querySelector<HTMLInputElement>("input[type=checkbox]")!;
  expect(box.checked).toBe(false);
  expect(box.required).toBe(false);
  expect(supabase.rpc).not.toHaveBeenCalled();
  host.querySelector<HTMLInputElement>("input[type=email]")!.value = "guest@example.com";
  box.checked = true;
  await act(async () => host.querySelector("form")!.requestSubmit());
  expect(supabase.rpc).toHaveBeenCalledWith(toolkit ? "request_toolkit_reminder" : "request_audit_reminder", { p_email:"guest@example.com", p_consent:true });
  expect(host.querySelector("[role=alert]")).toBeTruthy();
  expect(host.querySelector("a")?.href).toBe(toolkit ? "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z" : "https://buy.stripe.com/eVq4gzaVZ350cDg5JJ4gg0a");
  await act(async () => root.unmount());
});
