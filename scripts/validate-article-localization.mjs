import assert from "node:assert/strict";
import test from "node:test";
import { localizedArticles } from "../public/languages/localized-articles.js";
import { frenchArticles } from "../public/languages/french-articles.js";
import { staticCopy, englishDisplay } from "../public/languages/static-copy.js";

const languages = ["es", "pt-BR", "de"];
const keys = Object.keys(frenchArticles);
const tokenPatterns = [/\$\d+(?:\.\d+)?/g, /https?:\/\/[^\s,;]+/g, /\d+/g, /\(843\) 870-4590/g];
test("all 245 previously audited article keys have three nonempty translations", () => {
  assert.equal(keys.length, 245);
  assert.deepEqual(Object.keys(localizedArticles), keys);
  for (const k of keys) {
    assert.deepEqual(Object.keys(localizedArticles[k]), languages);
    for (const language of languages) assert.ok(localizedArticles[k][language].trim());
  }
});
test("all 735 translations preserve every numeric token, exact dollar value, URL and contact number", () => {
  for (const k of keys) for (const l of languages) {
    for (const pattern of tokenPatterns) {
      assert.deepEqual((localizedArticles[k][l].match(pattern) || []).sort(), (k.match(pattern) || []).sort(), l + ": " + k);
    }
    for (const brand of ["Ocean Tide Drop AI SURFER", "Free AI Wave Check", "AI Surfer Wave Audit", "Customer Question Map", "30-Day Wave Plan", "AI Opportunity Score"]) {
      if (k.includes(brand)) assert.ok(localizedArticles[k][l].includes(brand), l + ": " + k + " / " + brand);
    }
  }
});
test("actual static-language module switches all 245 article strings and shared navigation, retains English and French", async () => {
  const all = [...keys, ...Object.keys(staticCopy)];
  const nodes = all.map(key => ({
    nodeValue: "  "+key+"  ",
    parentElement: { childNodes: [null], closest: () => null, lang: "", href: "/unchanged" },
  }));
  const skipped = { nodeValue: keys[3], parentElement: { closest: () => true } };
  nodes.push(skipped);
  const unknown = { nodeValue: "Untracked content", parentElement: { childNodes: [null], closest: () => null } };
  nodes.push(unknown);
  let current = -1;
  const callbacks = {};
  class Select {
    value = "en";
    style = {};
    setAttribute() {}
    addEventListener(event, callback) { callbacks[event] = callback; }
  }
  const picker = new Select();
  globalThis.HTMLSelectElement = Select;
  globalThis.NodeFilter = { SHOW_TEXT: 4 };
  globalThis.location = { pathname: "/blog/fixture/", href: "https://example.invalid/blog/fixture/?utm_source=ci&lang=es#faq" };
  globalThis.document = { body: {}, getElementById: () => picker, createTreeWalker: () => ({
    nextNode() { current++; return current < nodes.length; },
    get currentNode() { return nodes[current]; }
  }) };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => "de", setItem() {} } });
  globalThis.history = { replaceState(_a,_b,url) { location.href = url.href; } };
  globalThis.window = { addEventListener() {} };
  await import("../public/languages/static-language.js?fixture=blog");
  for (const lang of ["es","pt-BR","de","fr","en","es"]) {
    picker.value = lang;
    callbacks.change();
    for (const [i,k] of all.entries()) {
      let expected = lang === "en" ? englishDisplay[k] ?? k.replaceAll("AEO Wave Audit","AI Surfer Wave Audit") :
        staticCopy[k]?.[lang] ?? (lang === "fr" ? frenchArticles[k] : localizedArticles[k]?.[lang]) ?? k.replaceAll("AEO Wave Audit","AI Surfer Wave Audit");
      assert.equal(nodes[i].nodeValue, "  "+expected+"  ", lang+": "+k);
      assert.equal(nodes[i].parentElement.href, "/unchanged");
      assert.equal(nodes[i].parentElement.lang, lang === "en" ? "en" : lang);
    }
    assert.equal(new URL(location.href).searchParams.get("utm_source"), "ci");
    assert.equal(new URL(location.href).hash, "#faq");
    assert.equal(new URL(location.href).searchParams.get("lang"), lang);
    assert.equal(skipped.nodeValue, keys[3]);
    assert.equal(unknown.nodeValue, "Untracked content");
  }
});
