export const NOT_FOUND_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found | Ocean Tide Drop AI SURFER</title>
  <meta name="robots" content="noindex">
  <meta name="aisurfer-path" content="404">
  <style>
    body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #040814; color: #f5fbff; font-family: Georgia, serif; text-align: center; }
    header { width: 100%; padding: 24px 16px 0; }
    header nav { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
    header a { padding: 8px 14px; font-size: .9rem; }
    main { padding: 64px 24px; }
    p:first-child { color: #18eef1; font-weight: 700; letter-spacing: .16em; }
    h1 { margin: 8px 0 18px; font-size: clamp(2rem, 6vw, 4rem); }
    a { color: #041018; background: #18eef1; text-decoration: none; font-weight: 700; border-radius: 999px; padding: 12px 22px; display: inline-block; }
  </style>
<link rel="preconnect" href="https://www.googletagmanager.com" crossorigin>
<script>
  (function () {
    var host = location.hostname;
    if (host !== "aisurfer.surf" && host !== "www.aisurfer.surf") return;
    var tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=G-PB5GTDQHXT";
    document.head.appendChild(tag);
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", "G-PB5GTDQHXT");
  })();
</script>
</head>
<body>
  <header>
    <nav aria-label="Main">
      <a href="/">Ocean Tide Drop AI SURFER</a>
      <a href="/blog/">Our Journey</a>
      <a href="/episodes/">Episodes</a>
    </nav>
  </header>
  <main>
    <p>404</p>
    <h1>That wave drifted out to sea.</h1>
    <p>The page you requested does not exist. Head back to shore and catch the next wave.</p>
    <p><a href="/">Return home</a></p>
  </main>
</body>
</html>
`;

export function notFoundResponse(): Response {
  return new Response(NOT_FOUND_HTML, {
    status: 404,
    statusText: "Not Found",
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
