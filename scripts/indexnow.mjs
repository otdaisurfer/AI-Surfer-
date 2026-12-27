import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const HOST = 'aisurfer.surf';
export const BASE = 'https://' + HOST;
const KEY_PATH = new URL('../public/fe94681323be4672acd5deedb48fbb62.txt', import.meta.url);
const SECRET_PATHS = /^\/(?:api|auth|members|dashboard|toolkit-access|toolkit-download|checkout|audit\/checkout|admin|account|login|register|signup|private|downloads|uploads|webhooks|payment|payments|success|settings)(?:\/|$)/i;
export function validatePublicUrl(input) {
  const url = new URL(input);
  if (url.origin !== BASE || url.username || url.password || /[?#]/.test(input) ||
      url.href !== input || /[%\\.]/.test(url.pathname) || SECRET_PATHS.test(url.pathname)) {
    throw new Error('Not an eligible, canonical public URL: ' + input);
  }
  return url.href;
}
export function validateKey(key) {
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) throw new Error('Invalid IndexNow key');
  return key;
}
export function sitemapSet(xml) {
  if (!/<urlset\b/i.test(xml)) throw new Error('Expected a URL sitemap');
  return new Set(Array.from(xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi), m=>m[1]));
}
function attrs(tag) {
  const a = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    a[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
  }
  return a;
}
const blocksIndexing = v => /(?:^|[\s,;:])(?:noindex|none)(?:$|[\s,;])/i.test(v || '');
export function verifyHtml(html, headers, url) {
  if (!/text\/html/i.test(headers.get('content-type') || '')) throw new Error('Not HTML: ' + url);
  if (blocksIndexing(headers.get('x-robots-tag'))) throw new Error('Noindex header: ' + url);
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a=attrs(m[0]);
    if (/^(robots|bingbot)$/i.test(a.name || '') && blocksIndexing(a.content)) throw new Error('Noindex meta: ' + url);
  }
  const canonicals=Array.from(html.matchAll(/<link\b[^>]*>/gi),m=>attrs(m[0]))
    .filter(a=>/\bcanonical\b/i.test(a.rel || '')).map(a=>a.href);
  if (canonicals.length!==1 || canonicals[0]!==url) throw new Error('Missing or mismatched canonical: ' + url);
}
function changedUrls(urls) {
  const urlList=[...new Set(urls.map(validatePublicUrl))];
  if (!urlList.length || urlList.length>100) throw new Error('Provide 1–100 explicitly changed public URLs');
  return urlList;
}
export function makePayload(key, urls) {
  validateKey(key);
  const urlList=changedUrls(urls);
  return {host:HOST,key,keyLocation:BASE+'/'+key+'.txt',urlList};
}
async function checkedGet(fetcher,url) {
  const response=await fetcher(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(15000)});
  if (response.status!==200) throw new Error('Expected HTTP 200: '+url+' ('+response.status+')');
  return response;
}
export async function submitChanged({key, urls, submit=false, fetcher=fetch}) {
  const payload=makePayload(key,urls);
  if (!submit) return { status:'DRY RUN — no network request made', urls:payload.urlList };
  const keyFile=await checkedGet(fetcher,payload.keyLocation);
  if ((await keyFile.text()).trim()!==key || !/^text\/plain\b/i.test(keyFile.headers.get('content-type') || '')) {
    throw new Error('Production key file is not the required plain-text key');
  }
  const sitemap=await checkedGet(fetcher,BASE+'/sitemap.xml');
  const allowed=sitemapSet(await sitemap.text());
  for (const url of payload.urlList) {
    if (!allowed.has(url)) throw new Error('URL is not in the live sitemap: '+url);
    const response=await checkedGet(fetcher,url);
    verifyHtml(await response.text(),response.headers,url);
  }
  const response=await fetcher('https://api.indexnow.org/indexnow',{
    method:'POST',redirect:'error',headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)
  });
  if (![200,202].includes(response.status)) throw new Error('IndexNow returned HTTP '+response.status+'; no automatic retry');
  return {status:response.status===200?'RECEIVED — indexing not guaranteed':'RECEIVED — key validation pending',urls:payload.urlList,httpStatus:response.status};
}
export function parseArgs(args) {
  const flags=args.filter(a=>a.startsWith('-'));
  if (flags.length>1 || flags.some(f=>!['--submit','--dry-run'].includes(f))) {
    throw new Error('Use at most one mode flag (--dry-run or --submit)');
  }
  return {submit:flags[0]==='--submit',urls:args.filter(a=>!a.startsWith('-'))};
}
export function previewChanged(urls,xml) {
  const list=changedUrls(urls);
  const allowed=sitemapSet(xml);
  if (list.some(url=>!allowed.has(url))) throw new Error('URL missing from local sitemap');
  return {status:'DRY RUN — local sitemap only, no network request made',urls:list};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const {submit,urls}=parseArgs(process.argv.slice(2));
    if (!submit) {
      const xml=await readFile(new URL('../public/sitemap.xml',import.meta.url),'utf8');
      console.log(JSON.stringify(previewChanged(urls,xml),null,2));
    } else {
      const key=validateKey((await readFile(KEY_PATH,'utf8')).trim());
      console.log(JSON.stringify(await submitChanged({key,urls,submit}),null,2));
    }
  } catch (error) {
    console.error(error.message);process.exitCode=1;
  }
}
