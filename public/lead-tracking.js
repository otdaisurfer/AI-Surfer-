// AI SURFER business contact links and contact-click telemetry.
// The site has no analytics consent banner, and page views already fire without
// a consent prompt, so contact clicks are recorded once gtag is configured.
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
    "/blog/how-to-check-if-chatgpt-mentions-your-business",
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
    try {
      var url = new URL(value, window.location.href);
      if (url.protocol === "https:" && url.hostname === "wa.me" &&
          !url.username && !url.password && !url.port &&
          url.pathname === "/" + PHONE) return "whatsapp";
    } catch (_) { /* unrelated or malformed link */ }
    return "";
  }

  function trackingHost() {
    var host = window.location.hostname;
    return host === "aisurfer.surf" || host === "www.aisurfer.surf" ||
      host === "localhost" || host === "127.0.0.1" ||
      /\.pages\.dev$/.test(host);
  }

  function analyticsAllowed() {
    if (window.__aiSurferContactTrackingReady !== true) return false;
    if (window.navigator.globalPrivacyControl === true ||
        window.navigator.doNotTrack === "1" || window.doNotTrack === "1") return false;
    return trackingHost();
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
      // contact is already a GA4 key event. Send method, link, and page path to every configured tag.
      window.gtag("event", "contact", {
        method: method,
        link_url: String(link.getAttribute("href") || "").slice(0, 100),
        page_path: page,
        transport_type: "beacon"
      });
    } catch (_) { /* analytics cannot interfere with navigation */ }
  });

  function addStyles() {
    if (document.getElementById("ai-surfer-whatsapp-style")) return;
    var style = document.createElement("style");
    style.id = "ai-surfer-whatsapp-style";
    style.textContent =
      ".ai-surfer-whatsapp{display:inline-flex;box-sizing:border-box;align-items:center;justify-content:center;max-width:100%;min-height:44px;margin:8px 0;padding:8px 14px;border-radius:999px;" +
      "background:#0b3b2e;color:#fff!important;border:1px solid rgba(255,255,255,.45);font:700 14px/1.4 system-ui,sans-serif;text-decoration:none!important;white-space:normal;overflow-wrap:anywhere;vertical-align:middle}" +
      ".ai-surfer-whatsapp:hover{background:#0f513d}" +
      ".ai-surfer-whatsapp:focus-visible{outline:3px solid #67e8f9;outline-offset:3px}" +
      ".ai-surfer-whatsapp-end{box-sizing:border-box;text-align:center;margin:24px auto;padding:0 16px;max-width:100%}";
    document.head.appendChild(style);
  }

  function init() {
    addStyles();
    // React owns #root. React contact links render natively and survive route changes.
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
