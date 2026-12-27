import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { checkToolkit, downloadToolkit, redeemToolkitSupportCase, toolkitLoginPath, TOOLKIT_FILENAME, type BuyerResult } from "./toolkitBuyerClient";
import { TOOLKIT_SUPPORT_MAILTO } from "./constants";

const getSession = async () => { const {data,error} = await supabase.auth.getSession(); if (error) throw error; return data.session; };

export default function ToolkitPaidDownload({file, label, className}: {
  file: "toolkit" | "bundle"; fileName: string; label: string; className: string;
}) {
  const { pathname } = useLocation();
  const [status,setStatus] = useState<BuyerResult | 'receiptHelp' | 'checking'>('checking');
  const [busy,setBusy] = useState(false);
  const [recoveryCode,setRecoveryCode] = useState("");
  const supportRecoveryEnabled = import.meta.env.VITE_TOOLKIT_SUPPORT_RECOVERY_ENABLED === "true";
  const generation = useRef(0);
  const working = useRef(false);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      const attempt = ++generation.current;
      setStatus('checking');
      void checkToolkit(getSession).then(result => { if (alive && attempt === generation.current) setStatus(result); });
    };
    refresh();
    // Do not await Supabase APIs inside its auth callback. The next task refreshes status.
    const {data:{subscription}} = supabase.auth.onAuthStateChange(() => { ++generation.current; setRecoveryCode(''); setStatus('checking'); setTimeout(() => { if (alive) refresh(); },0); });
    return () => { alive=false; ++generation.current; subscription.unsubscribe(); };
  },[file,pathname]);
  const act = async (action: 'claim' | 'download' | 'retry' | 'redeem') => {
    if (working.current) return;
    working.current=true; setBusy(true);
    const attempt=++generation.current;
    try {
      if (action === 'download') {
        const result=await downloadToolkit(getSession,file);
        if (generation.current !== attempt) return;
        if (result.status==='ready' && result.blob) {
          const url=URL.createObjectURL(result.blob);
          const anchor=document.createElement('a'); anchor.href=url; anchor.download=TOOLKIT_FILENAME;
          try { document.body.appendChild(anchor); anchor.click(); } finally { anchor.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
        }
        setStatus(result.status);
      } else if (action === 'redeem') {
        const result=await redeemToolkitSupportCase(getSession,recoveryCode.trim());
        setRecoveryCode('');
        if (generation.current === attempt) setStatus(result);
      } else {
        const result=await checkToolkit(getSession,action==='claim');
        if (generation.current === attempt) setStatus(result);
      }
    } finally { working.current=false; setBusy(false); }
  };
  return <div className="mt-6 space-y-3">
    {status==='checking' && <p role="status">Checking your secure buyer access…</p>}
    {status==='signin' && <><p>Sign in with the email used for your purchase. You do not need to buy a membership or pay again.</p><Link className={className} to={toolkitLoginPath(pathname)}>Sign in to access your purchase</Link></>}
    {status==='ready' && <button type="button" className={className} disabled={busy} onClick={()=>void act('download')}>{busy?'Checking download…':label}</button>}
    {status==='recovery' && <><p role="status">We could not confirm access yet. If you just checked out, try confirming your purchase. Otherwise use receipt recovery. Do not pay again.</p><button type="button" className={className} disabled={busy} onClick={()=>void act('claim')}>Confirm my purchase</button></>}
    {status === 'receiptHelp' && (
      <div role="status" className="space-y-2">
        <p>We couldn’t match this visit to a receipt. Do not pay again.</p>
        <a href="/support#purchase-help" rel="noreferrer" className="inline-flex min-h-12 items-center underline">
          Get help verifying your receipt
        </a>
        <button type="button" className={className} disabled={busy} onClick={() => void act('retry')}>
          Check access after support confirms
        </button>
      </div>
    )}
    {(status === 'recovery' || status === 'receiptHelp') && supportRecoveryEnabled && <form className="space-y-3" onSubmit={e=>{e.preventDefault();void act('redeem');}}>
      <label className="block" htmlFor={`toolkit-recovery-${file}`}>Support recovery code</label>
      <p className="text-sm">Use only the code issued by support after purchase verification.</p>
      <input className="block w-full max-w-sm rounded-md border bg-background p-3 text-base" id={`toolkit-recovery-${file}`} type="text" value={recoveryCode} onChange={e=>setRecoveryCode(e.target.value)} maxLength={32} autoComplete="off" autoCapitalize="none" spellCheck={false} required pattern="[a-f0-9]{32}" disabled={busy} />
      <button className={className} type="submit" disabled={busy || !/^[a-f0-9]{32}$/.test(recoveryCode)}>Restore my purchase</button>
    </form>}
    {(status==='changed'||status==='unavailable') && <><p role="status">Secure access is not available right now. Your purchase has not been changed.</p><button type="button" className={className} disabled={busy} onClick={()=>void act('retry')}>Try again</button></>}
    <p className="text-sm leading-6">Already paid or missing your checkout link? <a className="underline" href={TOOLKIT_SUPPORT_MAILTO}>Contact support for receipt recovery or your purchased workspace.</a> Never send passwords or full card details. No second payment is required.</p>
  </div>;
}
