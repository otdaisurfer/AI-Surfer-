// @vitest-environment jsdom
import { readFileSync, existsSync } from "node:fs";
import { describe, it, expect } from "vitest";

describe("commercial episode catalogue", () => {
  it("opens the featured episode in each campaign language and retains the Wave Check language", async () => {
    document.body.innerHTML = readFileSync("public/episodes/index.html", "utf8").split("<body>")[1].split("</body>")[0];
    history.replaceState(null, "", "/episodes/?lang=es");
    await import("../../../public/episodes/series.js");
    const picker = document.querySelector("select");
    const player = document.querySelector("video");
    for (const [lang, edition] of Object.entries({en:"Commercial",es:"ES",fr:"FR","pt-BR":"PT-BR",de:"DE"})) {
      picker.value = lang;
      picker.dispatchEvent(new Event("change"));
      expect(player.getAttribute("src")).toBe("/christmas/Winter-Wave-"+edition+".mp4");
      expect(document.querySelector("#wave")?.getAttribute("href")).toBe("/wave-check?lang="+lang);
    }
    const links = [...document.querySelectorAll("#list a")];
    expect(links.length).toBeGreaterThanOrEqual(16);
    player.scrollIntoView = () => {};
    for (const link of links) {
      history.replaceState(null,"",link.href);
      window.dispatchEvent(new Event("hashchange"));
      expect(existsSync("public"+player.getAttribute("src"))).toBe(true);
      expect(existsSync("public"+player.getAttribute("poster"))).toBe(true);
    }
  });
});
