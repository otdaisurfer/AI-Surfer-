import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Contact from "./Contact";

vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false, loginWithGoogle: vi.fn(), logout: vi.fn() }),
}));
vi.mock("../../components/AIAssistant", () => ({ default: () => null }));
vi.mock("../../components/SparklesOverlay", () => ({ default: () => null }));

describe("contact form", () => {
  let container: HTMLDivElement;
  let root: Root;
  const gtag = vi.fn();

  beforeEach(async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.gtag = gtag;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(<MemoryRouter><Contact /></MemoryRouter>));
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    gtag.mockReset();
    vi.unstubAllGlobals();
    delete window.gtag;
  });

  function setField(selector: string, value: string) {
    const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
    expect(field).toBeTruthy();
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(field, value);
    field!.dispatchEvent(new Event("input", { bubbles: true }));
  }

  it("saves a consented message and records a contact lead", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "saved" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await act(async () => {
      setField("input[autocomplete='name']", "Ava Shore");
      setField("input[type='email']", "ava@shore.example");
      setField("input[type='tel']", "8435550100");
      setField("input[autocomplete='organization']", "Shore Goods");
      setField("textarea", "Calls pile up after lunch.");
      container.querySelector<HTMLInputElement>("input[type='checkbox']")!.click();
    });

    await act(async () => container.querySelector("form")!.requestSubmit());

    expect(fetchMock).toHaveBeenCalledWith("/api/contact", expect.objectContaining({ method: "POST" }));
    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(body).toMatchObject({
      name: "Ava Shore",
      email: "ava@shore.example",
      business: "Shore Goods",
      source: "contact",
      consent: true,
    });
    expect(container.textContent).toContain("Thanks! Shannon will reply within 1 business day.");
    expect(gtag).toHaveBeenCalledWith("event", "generate_lead", expect.objectContaining({ lead_source: "contact" }));
  });

  it("shows the phone and email fallback when saving fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 502 })));
    await act(async () => {
      setField("input[autocomplete='name']", "Ava Shore");
      setField("input[type='email']", "ava@shore.example");
      setField("input[autocomplete='organization']", "Shore Goods");
      setField("textarea", "Calls pile up after lunch.");
      container.querySelector<HTMLInputElement>("input[type='checkbox']")!.click();
    });

    await act(async () => container.querySelector("form")!.requestSubmit());

    expect(container.textContent).toContain("(843) 870-4590");
    expect(container.textContent).toContain("oceantidedropservice@gmail.com");
    expect(gtag).not.toHaveBeenCalledWith("event", "generate_lead", expect.anything());
  });
});
