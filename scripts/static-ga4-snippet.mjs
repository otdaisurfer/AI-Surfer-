// Static HTML pages are not the SPA, so the default page_view is sent once.
// index.html uses send_page_view: false because GaTracker reports SPA navigations.
// Load GA4 only on the canonical hosts so preview deploys do not pollute the property.
export const GA4_MEASUREMENT_ID = "G-PB5GTDQHXT";

export const staticGa4Snippet = `<link rel="preconnect" href="https://www.googletagmanager.com" crossorigin>
<script>
  (function () {
    var host = location.hostname;
    if (host !== "aisurfer.surf" && host !== "www.aisurfer.surf") return;
    var tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}";
    document.head.appendChild(tag);
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", "${GA4_MEASUREMENT_ID}");
  })();
</script>
`;
