// Static HTML pages are not the SPA, so the default page_view is sent once.
// index.html uses send_page_view: false because GaTracker reports SPA navigations.
// Load gtag.js once, then configure both GA4 properties so events reach each tag.
export const staticGa4Snippet = `<link rel="preconnect" href="https://www.googletagmanager.com" crossorigin>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-GVHNNP6Q6C"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-GVHNNP6Q6C');
  gtag('config', 'G-PB5GTDQHXT');
  window.__aiSurferContactTrackingReady = true;
</script>
`;
