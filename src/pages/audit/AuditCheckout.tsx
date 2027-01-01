import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { trackCheckout } from "../../lib/funnelAnalytics";

import { TOOLKIT_STRIPE_URL } from "../toolkit/constants";

import { AUDIT_STRIPE, STARTER_STRIPE } from "../../lib/checkoutLinks";

const offers = {
  audit: { stripe: AUDIT_STRIPE, offer: "Wave Audit", amount: "$97" },
  toolkit: { stripe: TOOLKIT_STRIPE_URL, offer: "AI Wave Check Toolkit", amount: "$67" },
  starter: { stripe: STARTER_STRIPE, offer: "Wave Starter", amount: "$497" },
};
const button = "mt-6 block w-full rounded-full bg-cyan-300 px-5 py-3 font-bold text-slate-950 disabled:opacity-60";

export default function AuditCheckout({ product = "audit" }: { product?: keyof typeof offers }) {
  const { stripe, offer, amount } = offers[product];
  const key = product;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stopped, setStopped] = useState(false);
  const stop = typeof window === "undefined" ? null : new URLSearchParams(window.location.hash.slice(1)).get("stop");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const url = new URL(stripe);
      const email = String(fields.get("email") || "").trim();
      if (email) url.searchParams.set("prefilled_email", email);
      if (fields.has("reminder")) {
        const { data, error } = await supabase.rpc(`request_${key}_reminder`,
          { p_email: email, p_consent: true }).abortSignal(AbortSignal.timeout(7000));
        if (error || !data) throw new Error();
        url.searchParams.set("client_reference_id", key + "_" + data);
      }
      try { trackCheckout(stripe, () => {}); } catch { /* analytics is optional */ }
      window.location.assign(url.href);
    } catch {
      setBusy(false);
      setError("We couldn't set up a reminder. Try again or continue directly to Stripe below.");
    }
  }

  async function unsubscribe() {
    setBusy(true);
    try {
      const { error } = await supabase.rpc(`stop_${key}_reminders`, { p_id: stop });
      if (error) throw new Error();
      setError("");
      setStopped(true);
    } catch {
      setError("Please try again or reply STOP to your reminder.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
    <section className="mx-auto max-w-lg rounded-3xl border border-cyan-300/25 bg-slate-900 p-8">
      <p className="font-bold tracking-widest text-cyan-300">AI SURFER</p>
      {stop ? <>
        <h1 className="mt-4 text-2xl font-bold">{offer} reminders</h1>
        {stopped ? <p role="status">You're unsubscribed.</p> :
          <button className={button} disabled={busy} onClick={unsubscribe}>Stop checkout reminders</button>}
      </> : <>
        <h1 className="mt-4 text-3xl font-bold">{product === "audit" ? "AEO Wave Audit" : offer} · {amount}</h1>
        <p className="mt-3 text-slate-300">One-time payment. Enter your email to fill it in at Stripe. We save it here only if you request a reminder.</p>
        <form onSubmit={submit}>
          <label className="mt-6 block" htmlFor="audit-email">Email address</label>
          <input id="audit-email" className="mt-2 w-full rounded-xl bg-white p-3 text-slate-950" name="email" autoComplete="email" type="email" required maxLength={254}/>
          <label className="mt-5 flex items-start gap-3">
            <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" name="reminder"/>
            Email me one reminder from AI SURFER if my {amount} {offer} checkout expires unpaid.
          </label>
          <p className="mt-2 text-sm text-slate-300">Optional. No newsletter. Unsubscribe in the email or reply STOP.</p>
          <button className={button} disabled={busy}>{busy ? "Connecting…" : "Continue to Stripe"}</button>
        </form>
        <a href={stripe} className="mt-5 block text-center text-cyan-200 underline">Skip this step and pay on Stripe</a>
      </>}
      {error && <p role="alert" className="mt-4 text-amber-200">{error}</p>}
    </section>
  </main>;
}
