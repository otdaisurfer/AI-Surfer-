// AI SURFER business contact links and consent-gated contact-click telemetry.
// No contact URL, recipient, message, or referrer is sent by this handler.
(function () {
  "use strict";
  if (window.__aiSurferLeadTracking) return;
  window.__aiSurferLeadTracking = true;

  var WHATSAPP_URL = "https://wa.me/18438704590";
  var PHONE = "18438704590";
  var EMAIL = "oceantidedropservice@gmail.com";
  var publicPages = new Set([
    "/", "/contact", "/support", "/pricing", "/products", "/about",
    "/aeo-wave-audit", "/services", "/toolkit", "/wave-check", "/wave-audit",
    "/blog", "/blog/our-story", "/blog/christmas-edition",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-1",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-2",
    "/blog/building-ai-surfer-one-wave-at-a-time-episode-3",
    "/blog/charleston-small-business-chatgpt-google-ai-overviews",
    "/blog/what-does-an-aeo-audit-include-and-cost", "/blog/what-is-an-aeo-check",
    "/episodes", "/episodes/ai-fin-cartoon", "/episodes/ai-fin-on-the-job",
    "/episodes/ai-visibility", "/episodes/big-kahuna", "/episodes/black-friday",
    "/episodes/bot-menu-kite", "/episodes/business-owner", "/episodes/busy-shop",
    "/episodes/christmas-lead-leak-finder", "/episodes/christmas-short",
    "/episodes/christmas-wave", "/episodes/day-15", "/episodes/holiday-dms",
    "/episodes/holiday-wave-check", "/episodes/lead-leaks-nov", "/episodes/lead-leaks",
    "/episodes/ocean-tide-drop", "/episodes/offer-ladder", "/episodes/product-ladder",
    "/episodes/starter-kit", "/episodes/wave-check", "/episodes/winter-wave"
  ]);

  function publicPage() {
    var path = window.location.pathname.replace(/\/+$/, "") || "/";
    return publicPages.has(path) ? path : "";
  }

  function normalPhone(value) {
    var digits = String(value || "").replace(/[\s()+.-]/g, "");
    return digits.length === 10 ? "1" + digits : digits;
  }

  function contactMethod(href) {
    var value = String(href || "").trim();
    if (/^tel:/i.test(value)) return normalPhone(value.slice(4)) === PHONE ? "phone" : "";
    if (/^mailto:/i.test(value)) {
      return value.slice(7).split("?")[0].toLowerCase() === EMAIL ? "email" : "";
    }
    // Only the owner's confirmed direct-chat address, not group invites or share URLs.
    try {
      var url = new URL(value);
      if (url.protocol === "https:" && url.hostname === "wa.me" &&
          !url.username && !url.password && !url.port &&
          url.pathname === "/" + PHONE) return "whatsapp";
    } catch (_) { /* unrelated or malformed link */ }
    return "";
  }

  function analyticsAllowed() {
    // Deliberate release interlock. Enable only after the consent integration
    // and GA4 enhanced-measurement outbound-click setting have been verified.
    if (window.__aiSurferContactTrackingReady !== true) return false;
    if (window.aiSurferAnalyticsConsent && !window.aiSurferAnalyticsConsent.allowed()) return false;
    if (window.navigator.globalPrivacyControl === true ||
        window.navigator.doNotTrack === "1" || window.doNotTrack === "1") return false;
    if (window.location.origin !== "https://aisurfer.surf") return false;
    var queue = window.dataLayer;
    if (!Array.isArray(queue)) return false;
    // An explicit, current consent UPDATE is required. A default grant, gtag
    // existence, form consent, or an unknown setting is not analytics consent.
    var granted = false;
    for (var i = 0; i < queue.length; i++) {
      var entry = queue[i];
      if (!entry || entry[0] !== "consent" || !entry[2] ||
          !Object.prototype.hasOwnProperty.call(entry[2], "analytics_storage")) continue;
      if (entry[1] === "update") granted = entry[2].analytics_storage === "granted";
      else if (entry[1] === "default" && entry[2].analytics_storage !== "granted") granted = false;
    }
    return granted;
  }

  document.addEventListener("click", function (event) {
    if (!event.isTrusted || event.defaultPrevented || event.button !== 0) return;
    var target = event.target;
    var link = target && typeof target.closest === "function" && target.closest("a[href]");
    if (!link) return;
    var method = contactMethod(link.getAttribute("href"));
    var page = publicPage();
    if (!method || !page || !analyticsAllowed() || typeof window.gtag !== "function") return;
    try {
      // Intent only. Never generate_lead or a purchase conversion.
      // Override the custom event's page context with an allowlisted path only.
      window.gtag("event", "contact_click", {
        method: method,
        page_path: page,
        page_location: "https://aisurfer.surf" + page,
        page_referrer: "",
        transport_type: "beacon",
        send_to: "G-GVHNNP6Q6C"
      });
    } catch (_) { /* analytics cannot interfere with navigation */ }
  });

  function addStyles() {
    if (document.getElementById("ai-surfer-whatsapp-style")) return;
    var style = document.createElement("style");
    style.id = "ai-surfer-whatsapp-style";
    style.textContent =
      ".ai-surfer-whatsapp{display:inline-flex;box-sizing:border-box;align-items:center;justify-content:center;max-width:100%;min-height:44px;padding:8px 14px;border-radius:999px;" +
      "background:#0b3b2e;color:#fff!important;border:1px solid rgba(255,255,255,.45);font:700 14px/1.4 system-ui,sans-serif;text-decoration:none!important;white-space:normal;overflow-wrap:anywhere;vertical-align:middle}" +
      ".ai-surfer-whatsapp:hover{background:#0f513d}" +
      ".ai-surfer-whatsapp:focus-visible{outline:3px solid #67e8f9;outline-offset:3px}" +
      ".ai-surfer-whatsapp-end{box-sizing:border-box;text-align:center;margin:24px auto;padding:0 16px;max-width:100%}";
    document.head.appendChild(style);
  }

  function init() {
    addStyles();
    // React owns #root. React contact links render natively and survive route
    // changes/hydration. No global mutation observer or injected SPA siblings.
    if (document.getElementById("root")) return;
    var page = publicPage();
    if (!/^\/(blog|episodes)(\/|$)/.test(page)) return;
    var anchors = document.querySelectorAll("a[href]");
    for (var i = 0; i < anchors.length; i++) {
      if (contactMethod(anchors[i].getAttribute("href")) === "whatsapp") return;
    }
    var main = document.querySelector("main");
    if (!main || document.querySelector(".ai-surfer-whatsapp-end")) return;
    var wrap = document.createElement("div");
    wrap.className = "ai-surfer-whatsapp-end";
    var link = document.createElement("a");
    link.href = WHATSAPP_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "ai-surfer-whatsapp";
    link.textContent = "Chat on WhatsApp";
    link.setAttribute("aria-label", "Chat with Ocean Tide Drop AI SURFER on WhatsApp (opens a new tab)");
    wrap.appendChild(link);
    main.insertAdjacentElement("afterend", wrap);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
