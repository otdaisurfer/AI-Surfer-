/** Browser contract for the isolated authenticated Toolkit routes. No secrets or receipt IDs. */
export type BuyerSession = { access_token: string; user: { id: string } };
export type GetSession = () => Promise<BuyerSession | null>;
export type BuyerResult = 'ready' | 'signin' | 'recovery' | 'unavailable' | 'changed';
export const TOOLKIT_FILENAME = 'AI-Wave-Check-Toolkit-and-Visibility-Report.pdf';
const MAX_BYTES = 5 * 1024 * 1024;
export function toolkitLoginPath(path: string) {
  const complete = path === '/toolkit-access' || path === '/toolkit-access/';
  return '/login?returnTo=' + encodeURIComponent(complete ? '/toolkit-access' : '/toolkit-download');
}
function headers(session: BuyerSession, accept: string) {
  return { Authorization: `Bearer ${session.access_token}`, Accept: accept };
}
async function sameSession(getSession: GetSession, original: BuyerSession) {
  const now = await getSession();
  return !!now && now.user.id === original.user.id && now.access_token === original.access_token;
}
export async function checkToolkit(getSession: GetSession, claim = false, request: typeof fetch = fetch): Promise<BuyerResult | 'receiptHelp'> {
  try {
    const session = await getSession();
    if (!session) return 'signin';
    const response = await request('/api/toolkit-session', { method: claim ? 'POST' : 'GET', headers: headers(session, 'application/json'), credentials: 'same-origin', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' });
    const body = await response.json().catch(() => ({}));
    if (!await sameSession(getSession, session)) return 'changed';
    if (response.ok && body?.verified === true) return 'ready';
    if (response.status === 401) return 'signin';
    if ([403,409].includes(response.status) && body?.code === 'receipt_recovery_required') {
      // A failed claim needs verified help. Repeating the same request cannot supply a missing receipt.
      return claim ? 'receiptHelp' : 'recovery';
    }
    return 'unavailable';
  } catch { return 'unavailable'; }
}
export async function downloadToolkit(getSession: GetSession, file: 'toolkit' | 'bundle', request: typeof fetch = fetch): Promise<{status: BuyerResult; blob?: Blob}> {
  try {
    const session = await getSession();
    if (!session) return {status:'signin'};
    if (file !== 'toolkit' && file !== 'bundle') return {status:'unavailable'};
    const response = await request('/api/toolkit-pdf?file=' + file, { method:'GET', headers:headers(session,'application/pdf'), credentials:'same-origin', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer' });
    if (!await sameSession(getSession, session)) return {status:'changed'};
    if (response.status === 401) return {status:'signin'};
    if (response.status === 403) return {status:'recovery'};
    if (!response.ok || response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/pdf') return {status:'unavailable'};
    const declaredLength = response.headers.get('Content-Length');
    if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) < 5 || Number(declaredLength) > MAX_BYTES)) return {status:'unavailable'};
    const reader = response.body?.getReader();
    if (!reader) return {status:'unavailable'};
    const chunks: Uint8Array<ArrayBuffer>[] = []; let size = 0;
    try { while (true) { const {done,value} = await reader.read(); if (done) break; size += value.byteLength; if (size > MAX_BYTES) { await reader.cancel(); return {status:'unavailable'}; } chunks.push(new Uint8Array(value)); } } finally { reader.releaseLock(); }
    if (declaredLength !== null && size !== Number(declaredLength)) return {status:'unavailable'};
    const blob = new Blob(chunks, {type:'application/pdf'});
    if (blob.size < 5 || await blob.slice(0,5).text() !== '%PDF-') return {status:'unavailable'};
    if (!await sameSession(getSession, session)) return {status:'changed'};
    return {status:'ready',blob};
  } catch { return {status:'unavailable'}; }
}

// Only an owner-issued opaque code is accepted. No receipt IDs or account selectors.
export async function redeemToolkitSupportCase(getSession:GetSession,caseId:string,request:typeof fetch = fetch):Promise<BuyerResult> {
  try {
    const session=await getSession();
    if (!session) return 'signin';
    if (!/^[a-f0-9]{32}$/.test(caseId)) return 'recovery';
    const response=await request('/api/toolkit-support-redeem',{
      method:'POST',headers:{...headers(session,'application/json'),'Content-Type':'application/json'},
      body:JSON.stringify({caseId}),credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
    });
    const body=await response.json().catch(()=>({}));
    if (!await sameSession(getSession,session)) return 'changed';
    if (response.ok && body?.verified===true) return 'ready';
    if (response.status===401) return 'signin';
    if (response.status===403 || response.status===400) return 'recovery';
    return 'unavailable';
  } catch { return 'unavailable'; }
}
