const organizationId = "https://aisurfer.surf/#organization";
const websiteId = "https://aisurfer.surf/#website";

export function homepageEntityJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": websiteId,
      url: "https://aisurfer.surf/",
      name: "Ocean Tide Drop AI SURFER",
      publisher: { "@id": organizationId },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": "https://aisurfer.surf/#webpage",
      url: "https://aisurfer.surf/",
      name: "Ocean Tide Drop AI SURFER | AEO for Charleston Small Businesses",
      description:
        "Ocean Tide Drop AI SURFER helps Charleston, SC small businesses get found in ChatGPT and Google AI Overviews, starting with a $97 AI Surfer Wave Audit.",
      isPartOf: { "@id": websiteId },
      about: { "@id": organizationId },
    },
  ];
}

export function homepageEntityHead() {
  return homepageEntityJsonLd()
    .map((block) => {
      const json = JSON.stringify(block, null, 2).replaceAll("<", "\\u003c");
      return `<script type="application/ld+json">\n${json}\n    </script>`;
    })
    .join("\n    ");
}
