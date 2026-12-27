// GA4 basic consent mode: the Google script and measurement queue stay dormant
// unless the visitor affirmatively opts in. No form consent authorizes analytics.
(function () {
  "use strict";
  if (window.aiSurferAnalyticsConsent) return;
  const ID = "G-GVHNNP6Q6C";
  const SITE = "https://aisurfer.surf";
  const KEY = "ai-surfer:analytics-consent:v1";
  const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  const DISABLE = "ga-disable-" + ID;
  const pages = new Set([
"/",
    "/about",
    "/aeo-wave-audit",
    "/audit/checkout",
    "/blog",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-1",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-2",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-3",
    "/blog/charleston-small-business-chatgpt-google-ai-overviews",
    "/blog/christmas-edition",
    "/blog/our-story",
    "/blog/what-does-an-aeo-audit-include-and-cost",
    "/blog/what-is-an-aeo-check",
    "/contact",
    "/episodes",
    "/episodes/ai-fin-cartoon",
    "/episodes/ai-fin-on-the-job",
    "/episodes/ai-visibility",
    "/episodes/big-kahuna",
    "/episodes/black-friday",
    "/episodes/bot-menu-kite",
    "/episodes/business-owner",
    "/episodes/busy-shop",
    "/episodes/christmas-lead-leak-finder",
    "/episodes/christmas-short",
    "/episodes/christmas-wave",
    "/episodes/day-15",
    "/episodes/holiday-dms",
    "/episodes/holiday-wave-check",
    "/episodes/lead-leaks",
    "/episodes/lead-leaks-nov",
    "/episodes/ocean-tide-drop",
    "/episodes/offer-ladder",
    "/episodes/product-ladder",
    "/episodes/starter-kit",
    "/episodes/wave-check",
    "/episodes/winter-wave",
    "/pricing",
    "/privacy",
    "/products",
    "/products/aeo-blueprint",
    "/products/aeo-wave-audit",
    "/products/ai-lead-leak-finder",
    "/products/ai-opportunity-report",
    "/products/automation-architect",
    "/products/automation-blueprint",
    "/products/big-kahuna",
    "/products/business-starter-kit",
    "/products/content-creator",
    "/products/customer-care-cove",
    "/products/free-ai-wave-check",
    "/products/lead-leak-review-workbook",
    "/products/prompt-architect",
    "/products/sales-rider",
    "/products/small-business-prompt-pack",
    "/products/tsunami-growth",
    "/products/wave-builder",
    "/products/wave-check-toolkit",
    "/products/wave-scout",
    "/products/wave-starter",
    "/services",
    "/support",
    "/terms",
    "/toolkit",
    "/wave-audit",
    "/wave-check"
  ]);
  const languages = new Set(["en", "es", "fr", "pt-BR", "de"]);
  const campaigns = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]);
  const pathOf = url => url.pathname.replace(/\/+$/, "") || "/";
  const privacySignal = () => navigator.globalPrivacyControl === true || ["1", "yes"].includes(navigator.doNotTrack) || window.doNotTrack === "1";
  function safeURL(value) {
    try {
      const url = new URL(value, location.href);
      if (url.origin !== SITE || url.username || url.password || !pages.has(pathOf(url))) return null;
      if (url.hash && !/^#[a-z][a-z-]{0,39}$/i.test(url.hash)) return null;
      // Allow language selection and narrowly bounded campaign codes. Unknown
      // keys, duplicates, free-text values and possible IDs/tokens fail closed.
      const seen = new Set();
      for (const [key, val] of url.searchParams) {
        if (seen.has(key)) return null;
        seen.add(key);
        if (key === "lang" && languages.has(val)) continue;
        if (!campaigns.has(key) || !/^[a-z][a-z0-9_-]{0,59}$/i.test(val) || /\d{7,}/.test(val)) return null;
      }
      return url;
    } catch (_) { return null; }
  }
  // If a private URL appears in this document or its same-origin referrer,
  // never re-enable measurement in that document, even on a later public route.
  let privateDocument = !safeURL(location.href) || document.querySelector('meta[name="aisurfer-path"][content="404"]') !== null;
  try {
    if (document.referrer && new URL(document.referrer).origin === SITE && !safeURL(document.referrer)) privateDocument = true;
  } catch (_) { privateDocument = true; }
  let choice = readChoice();
  let loaded = false;
  let lastPage = "";
  let promptOpen = choice === null;
  const adsDenied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  const consent = granted => ({ ...adsDenied, analytics_storage: granted ? "granted" : "denied" });
  window[DISABLE] = true;
  window.__aiSurferContactTrackingReady = false;
  window.dataLayer = window.dataLayer || [];
  // Google documents this queue shape. Only private controller commands use raw.
  function raw() { window.dataLayer.push(arguments); }
  raw("consent", "default", consent(false));
  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && typeof saved.at === "number" && saved.at <= Date.now() && Date.now()-saved.at <= MAX_AGE &&
          (saved.value === "granted" || saved.value === "denied")) return saved.value;
    } catch (_) { /* unavailable/invalid storage: use no consent */ }
    return null;
  }
  function allowed() {
    return choice === "granted" && !privacySignal() && !privateDocument && !!safeURL(location.href);
  }
  function context() {
    const url = safeURL(location.href);
    if (!url) return null;
    const clean = new URL(SITE + pathOf(url));
    for (const [key,val] of url.searchParams) if (campaigns.has(key)) clean.searchParams.set(key,val);
    return { page_location: clean.href, page_path: pathOf(url), page_referrer: "" };
  }
  // Discard events before opt-in, not replay them upon a later grant. Caller
  // values cannot override the sanitized page context or expose URLs.
  window.gtag = function (command, name, params) {
    if (command !== "event" || typeof name !== "string" || !allowed() || !loaded) return;
    const ctx = context();
    if (!ctx) return;
    if (name === "page_view") {
      if (lastPage === ctx.page_location) return;
      lastPage = ctx.page_location;
    }
    const clean = { ...(params || {}), ...ctx };
    if (name === "contact_click") clean.page_location = SITE + ctx.page_path;
    // A generic link event retains its stable CTA ID, but not destination data.
    delete clean.link_url;
    delete clean.link_domain;
    delete clean.link_text;
    delete clean.page_title;
    raw("event", name, clean);
  };
  function start() {
    if (!allowed()) return;
    window[DISABLE] = false;
    raw("consent", "update", consent(true));
    if (!loaded) {
      loaded = true;
      raw("js", new Date());
      raw("config", ID, { ...context(), send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
      document.head.appendChild(script);
    }
    window.gtag("event", "page_view");
  }
  function stop() {
    window[DISABLE] = true;
    raw("consent", "update", consent(false));
    lastPage = "";
  }
  function protect(value) {
    if (!safeURL(value)) {
      privateDocument = true;
      stop();
    }
  }
  for (const method of ["pushState", "replaceState"]) {
    const original = history[method];
    history[method] = function (...args) {
      if (args[2] != null) protect(args[2]);
      const result = original.apply(this, args);
      if (allowed() && loaded) raw("set", context());
      return result;
    };
  }
  for (const name of ["popstate", "hashchange"]) window.addEventListener(name, () => protect(location.href));
  window.addEventListener("pageshow", () => {
    if (privacySignal() || (choice === "granted" && readChoice() !== "granted")) { choice = "denied"; stop(); render(); }
  });
  window.addEventListener("storage", event => {
    if (event.key !== KEY && event.key !== null) return;
    choice = readChoice();
    if (!allowed()) stop(); else start();
    promptOpen = choice === null;
    render();
  });
  function clearAnalyticsCookies() {
    // Remove only GA's first-party cookies, not auth/checkout state.
    try {
    for (const part of document.cookie.split(";")) {
      const name = part.split("=")[0].trim();
      if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
      document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      document.cookie = name + "=; Max-Age=0; Path=/; Domain=aisurfer.surf; Secure; SameSite=Lax";
    }
    } catch (_) { /* cookies unavailable: the GA disable interlock remains active */ }
  }
  function select(value) {
    choice = value === "granted" && !privacySignal() ? "granted" : "denied";
    try { localStorage.setItem(KEY, JSON.stringify({ value: choice, at: Date.now() })); } catch (_) { /* in-memory choice */ }
    if (allowed()) start(); else { stop(); clearAnalyticsCookies(); }
    promptOpen = false;
    render();
    document.getElementById("ai-surfer-analytics-settings")?.focus({preventScroll:true});
  }
  // Explicit public API for the contact handler. The separate release interlock
  // stays OFF until approved hosted consent/network and native Android checks.
  window.aiSurferAnalyticsConsent = Object.freeze({ allowed });
  const messages = {
    en:["Analytics preferences","Allow optional Google Analytics to measure site visits and interactions? It is not required to use the site.","Allow analytics","Decline analytics","Analytics settings","Privacy policy","Your browser privacy preference blocks analytics."],
    es:["Preferencias de análisis","¿Permitir Google Analytics opcional para medir visitas e interacciones? No es necesario para usar el sitio.","Permitir análisis","Rechazar análisis","Configuración de análisis","Política de privacidad","La preferencia de privacidad de tu navegador bloquea el análisis."],
    fr:["Préférences d’analyse","Autoriser Google Analytics facultatif pour mesurer les visites et interactions ? Le site fonctionne sans cette option.","Autoriser l’analyse","Refuser l’analyse","Paramètres d’analyse","Politique de confidentialité","La préférence de confidentialité du navigateur bloque l’analyse."],
    "pt-BR":["Preferências de análise","Permitir o Google Analytics opcional para medir visitas e interações? Não é necessário para usar o site.","Permitir análise","Recusar análise","Configurações de análise","Política de privacidade","A preferência de privacidade do navegador bloqueia a análise."],
    de:["Analyse-Einstellungen","Optional Google Analytics für Besuche und Interaktionen erlauben? Die Website funktioniert auch ohne diese Option.","Analyse erlauben","Analyse ablehnen","Analyse-Einstellungen","Datenschutzrichtlinie","Die Datenschutzeinstellung deines Browsers blockiert die Analyse."]
  };
  function locale() {
    try {
      const url = new URL(location.href);
      const value = url.searchParams.get("lang") || localStorage.getItem("ai-surfer-language");
      if (languages.has(value)) return value;
    } catch (_) {}
    const lang = document.documentElement.lang || navigator.language || "en";
    return languages.has(lang) ? lang : languages.has(lang.split("-")[0]) ? lang.split("-")[0] : "en";
  }
  function render() {
    if (!document.body) return;
    let box = document.getElementById("ai-surfer-analytics");
    if (!box) {
      box = document.createElement("section");
      box.id = "ai-surfer-analytics";
      box.style.cssText = "box-sizing:border-box;width:100%;background:#07353c;color:#fff;padding:10px 16px;font:14px/1.45 system-ui,sans-serif;text-align:center";
    }
    const lang = locale(), m = messages[lang];
    box.lang = lang;
    box.setAttribute("aria-label", m[0]);
    box.replaceChildren();
    function button(label, action, id) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = label; if (id) b.id = id;
      b.style.cssText = "font:inherit;font-weight:700;color:#fff;background:#0b3b2e;border:1px solid #a5f3fc;border-radius:8px;padding:8px 14px;min-height:44px;margin:4px;cursor:pointer";
      b.addEventListener("click", action);
      return b;
    }
    if (promptOpen) {
      const p = document.createElement("p");
      p.style.margin = "0 auto 4px";
      p.textContent = privacySignal() ? m[6] : m[1];
      box.append(p);
      if (!privacySignal()) box.append(button(m[2], () => select("granted"), "ai-surfer-analytics-allow"));
      box.append(button(m[3], () => select("denied"), "ai-surfer-analytics-decline"));
      const a = document.createElement("a");
      a.href = "/privacy"; a.textContent = m[5]; a.style.cssText = "color:#a5f3fc;display:inline-block;padding:8px;text-decoration:underline";
      box.append(a);
      document.body.prepend(box);
    } else {
      box.append(button(m[4], () => { promptOpen = true; render(); box.scrollIntoView({block:"start"}); box.querySelector("button")?.focus(); }, "ai-surfer-analytics-settings"));
      document.body.append(box);
    }
  }
  if (allowed()) start();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render, {once:true});
  else render();
  // Update the panel on in-page language changes without moving the app root.
  document.addEventListener("change", event => { if (event.target?.matches("select")) render(); });
})();
