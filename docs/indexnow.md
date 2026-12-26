# IndexNow: manual release notification
IndexNow is intentionally manual and dry-run by default. It never submits Cloudflare preview URLs, checkout or member pages, Toolkit download or access paths, other private URL families, query-string URLs or non-HTTPS/noncanonical URLs.

After a successful approved production release, select only newly added/updated **public** URLs from the live sitemap. Run:
```sh
node scripts/indexnow.mjs --dry-run https://aisurfer.surf/episodes/ai-visibility/
```
This offline preview checks URL format and membership in the local public/sitemap.xml, removes duplicates, and needs no key. It cannot detect which pages changed. Review the production release and approve the exact list before submitting. Unknown, repeated or conflicting mode flags are rejected. To actually submit an approved, newly changed URL, use the same command with `--submit` instead of `--dry-run`. Before POSTing, the script verifies the live plain-text ownership-key file, sitemap membership, HTTP 200 HTML, self-canonical tags and noindex signals. It does not follow redirects, retry errors or claim indexing. HTTP 200 means received; HTTP 202 means key validation pending.

Run `npm run build` and `npm run check:indexing` to validate the key and metadata in the build. Do not run live submissions from CI, pull requests or previews. Keep a release-level record of submitted URL changes to avoid repeated notifications. Handle deleted or redirected former public URLs separately after checking their prior public status. Verify receipt in Bing Webmaster Tools > IndexNow after an approved production submission.

Cloudflare's domain-wide Crawler Hints are intentionally not part of this change. Review private-route and cache behavior separately before enabling broad hints.
