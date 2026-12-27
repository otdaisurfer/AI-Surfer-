import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import AuditIntake from "./AuditIntake";

const auth = vi.hoisted(() => ({ session: { user: { id: "buyer-a" }, access_token: "test-token" } }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("../../lib/supabase", () => ({ supabaseUrl: "https://example.invalid", supabaseAnonKey: "fixture" }));

describe("AuditIntake", () => {
  it("renders the paid AEO audit intake shell", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/audit/intake?session_id=cs_test_123"]}>
        <AuditIntake />
      </MemoryRouter>,
    );
    expect(html).toContain("Paid AI Surfer Wave Audit Intake");
    expect(html).toContain("Verifying your paid audit");
  });
});

describe("Audit verification after a return or account change", () => {
  it.each([false, "false", "true"])("requires an explicit boolean approval, received %j", async (ok) => {
    const host = document.createElement("div");
    const root = createRoot(host);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok, business_name: "Hidden" })));
    try {
      await act(async () => {
        root.render(<MemoryRouter initialEntries={["/audit/intake?session_id=cs_test_denied"]}>
          <AuditIntake />
        </MemoryRouter>);
      });
      expect(host.querySelector("form")).toBeNull();
      expect(host.textContent).not.toContain("Hidden");
      expect(host.querySelector('a[href="/support#purchase-help"]')).not.toBeNull();
    } finally {
      await act(async () => { root.unmount(); });
      vi.unstubAllGlobals();
    }
  });

  it.each(["account", "checkout", "ambiguous", "guest"])("clears the prior form on %s change", async (change) => {
    const host = document.createElement("div");
    const root = createRoot(host);
    const api = vi.fn().mockResolvedValueOnce(Response.json({
      ok: true, business_name: "Fixture A", order_id: "order-a",
    })).mockImplementation(() => new Promise<Response>(() => {}));
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("fetch", api);
    let navigate!: ReturnType<typeof useNavigate>;
    function Page() {
      navigate = useNavigate();
      return <AuditIntake />;
    }
    const path = "/audit/intake?session_id=cs_test_A";
    const page = () => <MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>;
    try {
      await act(async () => { root.render(page()); });
      expect(host.querySelector("form")).not.toBeNull();
      expect(host.textContent).toContain("Fixture A");
      expect(api).toHaveBeenCalledTimes(1);
      expect(JSON.parse(api.mock.calls[0][1].body)).toEqual({ action: "verify", stripe_session_id: "cs_test_A" });

      await act(async () => {
        if (change === "account") {
          auth.session = { user: { id: "buyer-b" }, access_token: "test-token-b" };
          root.render(page());
        } else {
          await navigate(change === "checkout" ? "/audit/intake?session_id=cs_test_B"
            : path + (change === "guest" ? "&payment_link=1" : "&session_id=cs_test_B"));
        }
      });
      expect(host.querySelector("form")).toBeNull();
      expect(host.textContent).not.toContain("Fixture A");
      if (change === "guest" || change === "ambiguous") {
        expect(api).toHaveBeenCalledTimes(1);
        expect(host.querySelector('a[href="/support#purchase-help"]')).not.toBeNull();
        expect(host.textContent).toContain("Do not pay again");
      } else {
        expect(api).toHaveBeenCalledTimes(2);
        expect(host.textContent).toContain("Verifying your paid audit");
        expect(JSON.parse(api.mock.calls[1][1].body).stripe_session_id).toBe(change === "checkout" ? "cs_test_B" : "cs_test_A");
        expect(api.mock.calls[1][1].headers.Authorization).toBe(change === "account" ? "Bearer test-token-b" : "Bearer test-token");
      }
    } finally {
      await act(async () => { root.unmount(); });
      auth.session = { user: { id: "buyer-a" }, access_token: "test-token" };
      vi.unstubAllGlobals();
    }
  });
});

describe("Returning Wave Audit buyers", () => {
  it.each([
    ["ready", "order-a", true],
    ["delivered", "order-b", true],
    ["delivered", "", false],
    ["ready", "../checkout", false],
  ] as const)("recovers %s with order %s", async (audit_status, order_id, valid) => {
    const host = document.createElement("div");
    const root = createRoot(host);
    const api = vi.fn().mockResolvedValue(Response.json({ ok: true, audit_status, order_id }));
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("fetch", api);
    try {
      await act(async () => {
        root.render(<MemoryRouter initialEntries={["/audit/intake?session_id=cs_test_return&order_id=wrong"]}>
          <AuditIntake />
        </MemoryRouter>);
      });
      expect(api).toHaveBeenCalledTimes(1);
      expect(JSON.parse(api.mock.calls[0][1].body)).toEqual({ action: "verify", stripe_session_id: "cs_test_return" });
      expect(host.querySelector("form")).toBeNull();
      expect(Array.from(host.querySelectorAll("a"), a => a.getAttribute("href"))).toEqual([
        valid ? `/audit/report/${order_id}` : "/support#purchase-help",
      ]);
      expect(host.textContent).toContain(valid ? "Open my report" : "Do not pay again");
    } finally {
      await act(async () => { root.unmount(); });
      vi.unstubAllGlobals();
    }
  });
});
