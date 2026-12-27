// Lead contact tracking for aisurfer.surf.
// One small script shared by the React app (index.html) and every static page
// (blog, episodes, 404). It listens for clicks on phone, email and WhatsApp links
// and sends a GA4 "contact" event with a "method" parameter (phone, email or whatsapp).
// It also adds a WhatsApp chat link next to each phone link (or at the end of pages
// that have no phone link), linking to https://wa.me/18438704590.
// It never calls preventDefault, so existing links and buttons keep working.
(function () {
  "use strict";
  if (window.__aiSurferLeadTracking) return;
  window.__aiSurferLeadTracking = true;

  var WHATSAPP_URL = "https://wa.me/18438704590";

  function contactMethod(href) {
    var value = String(href || "").trim().toLowerCase();
    if (value.indexOf("tel:") === 0) return "phone";
    if (value.indexOf("mailto:") === 0) {
      // "mailto:?subject=..." share links have no recipient, so they are not a contact.
      var recipient = value.slice(7).split("?")[0];
      return recipient ? "email" : "";
    }
    if (/^(https?:\/\/)?(www\.)?(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|chat\.whatsapp\.com)\//.test(value)) return "whatsapp";
    if (value.indexOf("whatsapp://") === 0) return "whatsapp";
    return "";
  }

  function sendContact(method, link) {
    if (typeof window.gtag !== "function") return;
    var params = {
      method: method,
      link_url: String(link.getAttribute("href") || "").slice(0, 100),
      page_path: window.location.pathname,
      transport_type: "beacon"
    };
    if (link.hasAttribute("data-whatsapp-chat")) {
      params.link_location = link.getAttribute("data-whatsapp-chat") || "whatsapp_link";
    }
    try {
      window.gtag("event", "contact", params);
    } catch (error) {
      // Tracking must never break the page.
    }
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;
    var link = target.closest("a[href]");
    if (!link) return;
    var method = contactMethod(link.getAttribute("href"));
    if (method) sendContact(method, link);
  }, true);

  // WhatsApp links sit in the normal page flow (never floating), so they can't cover
  // content on mobile. Each phone link gets a WhatsApp link beside it. Pages with no
  // phone link (single episode pages, the 404 page) get one line at the end of the page.
  function makeWhatsAppLink(location) {
    var link = document.createElement("a");
    link.href = WHATSAPP_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "ai-surfer-whatsapp";
    link.setAttribute("data-whatsapp-chat", location);
    link.setAttribute("aria-label", "Chat with Ocean Tide Drop AI SURFER on WhatsApp at (843) 870-4590 (opens WhatsApp)");
    link.innerHTML =
      '<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">' +
      '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>' +
      "</svg><span>WhatsApp</span>";
    return link;
  }

  function placeWhatsAppLinks() {
    if (!document.body) return;
    var phoneLinks = document.querySelectorAll('a[href^="tel:" i]');
    for (var i = 0; i < phoneLinks.length; i++) {
      var phone = phoneLinks[i];
      if (phone.hasAttribute("data-whatsapp-paired")) continue;
      var parent = phone.parentNode;
      if (!parent) continue;
      phone.setAttribute("data-whatsapp-paired", "");
      var link = makeWhatsAppLink("next_to_phone");
      link.className += " ai-surfer-whatsapp-inline";
      if (phone.nextSibling) parent.insertBefore(link, phone.nextSibling);
      else parent.appendChild(link);
    }
    var endWrap = document.querySelector(".ai-surfer-whatsapp-end");
    if (phoneLinks.length === 0) {
      if (!endWrap) {
        var wrap = document.createElement("p");
        wrap.className = "ai-surfer-whatsapp-end";
        wrap.appendChild(makeWhatsAppLink("page_end"));
        var main = document.querySelector("main");
        (main || document.body).appendChild(wrap);
      }
    } else if (endWrap) {
      endWrap.parentNode.removeChild(endWrap);
    }
  }

  function addStyles() {
    if (document.getElementById("ai-surfer-whatsapp-style")) return;
    var style = document.createElement("style");
    style.id = "ai-surfer-whatsapp-style";
    style.textContent =
      ".ai-surfer-whatsapp{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 12px;border-radius:999px;" +
      "background:#0b3b2e;color:#ffffff!important;border:1px solid rgba(255,255,255,.45);" +
      "font:700 14px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-decoration:none!important;vertical-align:middle;white-space:nowrap;width:fit-content;justify-self:start;align-self:center}" +
      ".ai-surfer-whatsapp-inline{margin-left:8px}" +
      ".ai-surfer-whatsapp:hover{background:#0f513d}" +
      ".ai-surfer-whatsapp:focus-visible{outline:3px solid #67e8f9;outline-offset:3px}" +
      ".ai-surfer-whatsapp svg{flex:none;color:#25d366}" +
      ".ai-surfer-whatsapp-end{text-align:center;margin:24px 16px 32px}";
    (document.head || document.documentElement).appendChild(style);
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(function () {
      scheduled = false;
      try { placeWhatsAppLinks(); } catch (error) { /* never break the page */ }
    }, 50);
  }

  function init() {
    addStyles();
    schedule();
    // The React app renders after this script runs and swaps content on route
    // changes, so keep the WhatsApp links in place as the page changes.
    if (typeof MutationObserver === "function") {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
