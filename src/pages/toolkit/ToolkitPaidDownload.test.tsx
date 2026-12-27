import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ToolkitPaidDownload from "./ToolkitPaidDownload";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("ToolkitPaidDownload", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it("keeps the checkout session for the download check after the address bar drops it", async () => {
    window.history.replaceState({}, "", "/toolkit-download?session_id=cs_live_buyer");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true, verified: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={["/toolkit-download?session_id=cs_live_buyer"]}>
          <ToolkitPaidDownload
            file="toolkit"
            fileName="AI-Wave-Check-Toolkit.pdf"
            label="Download the toolkit PDF"
            className="download"
          />
        </MemoryRouter>,
      );
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/toolkit-session?session_id=cs_live_buyer",
      expect.objectContaining({ headers: { Accept: "application/json" } }),
    );
    expect(window.location.search).not.toContain("session_id");
    expect(host.querySelector("a")?.getAttribute("href")).toBe(
      "/api/toolkit-pdf?session_id=cs_live_buyer&file=toolkit",
    );

    await act(async () => root.unmount());
  });
});
