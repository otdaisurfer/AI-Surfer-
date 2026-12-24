import { staticCopy, englishDisplay } from "./static-copy.js";

import { frenchArticles } from "./french-articles.js";
import { localizedArticles } from "./localized-articles.js";

const isBlog = location.pathname.startsWith("/blog");
const names = { en: "English", fr: "Français", es: "Español", "pt-BR": "Português (Brasil)", de: "Deutsch" };
const key = "ai-surfer-language";
const valid = value => Object.hasOwn(names, value);
const existing = document.getElementById("language");
const picker = existing instanceof HTMLSelectElement ? existing : document.createElement("select");
if (!existing) {
  const label = document.createElement("label");
  label.style.cssText = "display:inline-flex;align-items:center;gap:8px;max-width:100%;flex-wrap:wrap;padding:4px 8px;color:#fff;background:#07353c;border-radius:12px";
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "🌐";
  for (const [code, name] of Object.entries(names)) {
    const option = document.createElement("option");
    option.value = code;
    option.lang = code;
    option.textContent = name;
    picker.append(option);
  }
  label.append(icon, picker);
  document.querySelector("header")?.append(label);
}
picker.setAttribute("aria-label", "Language / Langue / Idioma / Português / Sprache");
Object.assign(picker.style, { minHeight: "44px", maxWidth: "100%", minWidth: "0", font: "inherit", color: "#fff", background: "#07353c" });
let saved;
try { saved = localStorage.getItem(key); } catch {}
const query = new URL(location.href).searchParams.get("lang");
picker.value = valid(query) ? query : valid(saved) ? saved : "en";

// Only translate exact, audited visible text. Don't modify hrefs, prices, video
// sources, script tags, form values, metadata, or the existing episode player.
const originals = new Map();
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const parent = node.parentElement;
  if (!parent || parent.closest("script, style, select, #list, #series, #title, #number, #edition, #wave")) continue;
  const value = node.nodeValue.trim().replace(/\s+/g, " ");
  if (Object.hasOwn(staticCopy, value) || (isBlog && (Object.hasOwn(frenchArticles, value) || Object.hasOwn(localizedArticles, value)))) originals.set(node, { value, source: node.nodeValue });
}
function render() {
  const language = valid(picker.value) ? picker.value : "en";
  try { localStorage.setItem(key, language); } catch {}
  for (const [node, {value, source}] of originals) {
    const article = isBlog ? (language === "fr" ? frenchArticles[value] : localizedArticles[value]?.[language]) : undefined;
    const approved = value.replaceAll("AEO Wave Audit", "AI Surfer Wave Audit");
    const translated = language === "en"
      ? englishDisplay[value] ?? (approved !== value ? approved : undefined)
      : staticCopy[value]?.[language] ?? article ?? (approved !== value ? approved : undefined);
    node.nodeValue = translated === undefined ? source : source.replace(source.trim(), () => translated);
    // Scope language tags to translated text on otherwise English articles.
    const parent = node.parentElement;
    if (parent && parent.childNodes.length === 1) parent.lang = language !== "en" && (staticCopy[value]?.[language] || article) ? language : "en";
  }
}
picker.addEventListener("change", () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", picker.value);
  history.replaceState(history.state, "", url);
  render();
});
window.addEventListener("popstate", () => {
  const language = new URL(location.href).searchParams.get("lang");
  if (valid(language)) picker.value = language;
  render();
});
render();
