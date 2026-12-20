import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import ExplainerVideo from "../../components/ExplainerVideo";
import PageWrapper from "../../components/PageWrapper";
import { PUBLIC_LEAD_FALLBACK, submitPublicLead } from "../../features/contact/submitPublicLead";
import { sendGaEvent } from "../../lib/ga4";
import { Mail, Phone, MapPin } from "lucide-react";

const EMPTY = { name: "", email: "", phone: "", business: "", message: "", consent: false };

export default function Contact() {
  const [fields, setFields] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  const update = (key: keyof typeof EMPTY, value: string | boolean) => {
    setFields((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fields.consent || status === "sending") return;
    setStatus("sending");
    setError("");
    const saved = await submitPublicLead({
      name: fields.name,
      email: fields.email,
      phone: fields.phone,
      business: fields.business,
      message: fields.message,
      source: "contact",
    });
    if (saved.ok) {
      sendGaEvent("generate_lead", { lead_source: "contact" });
      setStatus("sent");
      setFields(EMPTY);
      return;
    }
    setStatus("error");
    setError(saved.error || PUBLIC_LEAD_FALLBACK);
  };

  return (
    <PageWrapper maxWidth="max-w-3xl" showHero={false} showLargeLogo={false}>
      <section className="rounded-3xl border border-white/15 bg-[#07111c] px-5 py-8 text-white md:px-10 md:py-12">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200">Ocean Tide Drop AI SURFER</p>
        <h1 className="mt-3 text-4xl font-black leading-tight text-white md:text-5xl">Talk to Shannon About Your Business</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-100">
          Tell us what&apos;s slowing your business down. We&apos;ll reply within 1 business day, or call/text <a className="font-bold text-cyan-200 underline" href="tel:8438704590">(843) 870-4590</a>.
        </p>
        <ExplainerVideo slug="contact" />

        {status === "sent" ? (
          <p role="status" className="mt-8 rounded-2xl border border-emerald-300/40 bg-emerald-400/10 px-5 py-4 text-lg font-semibold text-emerald-100">
            Thanks! Shannon will reply within 1 business day.
          </p>
        ) : (
          <form className="mt-8 grid gap-4" onSubmit={submit}>
            <label className="grid gap-2 text-sm font-bold text-slate-100">
              Name
              <input required autoComplete="name" value={fields.name} onChange={(event) => update("name", event.target.value)} className="rounded-xl border border-white/20 bg-slate-950 px-4 py-3 text-base font-medium text-white" />
            </label>
            <label className="grid gap-2 text-sm font-bold text-slate-100">
              Email
              <input required type="email" autoComplete="email" value={fields.email} onChange={(event) => update("email", event.target.value)} className="rounded-xl border border-white/20 bg-slate-950 px-4 py-3 text-base font-medium text-white" />
            </label>
            <label className="grid gap-2 text-sm font-bold text-slate-100">
              Phone <span className="font-medium text-slate-300">(optional)</span>
              <input type="tel" autoComplete="tel" value={fields.phone} onChange={(event) => update("phone", event.target.value)} className="rounded-xl border border-white/20 bg-slate-950 px-4 py-3 text-base font-medium text-white" />
            </label>
            <label className="grid gap-2 text-sm font-bold text-slate-100">
              Business
              <input required autoComplete="organization" value={fields.business} onChange={(event) => update("business", event.target.value)} className="rounded-xl border border-white/20 bg-slate-950 px-4 py-3 text-base font-medium text-white" />
            </label>
            <label className="grid gap-2 text-sm font-bold text-slate-100">
              What do you want help with?
              <textarea required value={fields.message} onChange={(event) => update("message", event.target.value)} className="min-h-36 rounded-xl border border-white/20 bg-slate-950 px-4 py-3 text-base font-medium text-white" />
            </label>
            <label className="flex items-start gap-3 text-sm leading-6 text-slate-100">
              <input className="mt-1" type="checkbox" checked={fields.consent} onChange={(event) => update("consent", event.target.checked)} />
              <span>I agree to let Ocean Tide Drop AI SURFER save these details and contact me about my request.</span>
            </label>
            <button type="submit" disabled={status === "sending" || !fields.consent} className="justify-self-start rounded-full bg-cyan-300 px-6 py-3 text-sm font-black text-slate-950 disabled:opacity-50">
              {status === "sending" ? "Sending…" : "Send My Message"}
            </button>
            {status === "error" && <p role="alert" className="rounded-2xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-sm font-semibold text-amber-50">{error}</p>}
          </form>
        )}

        <div className="mt-10 grid gap-4 text-slate-100 md:grid-cols-2">
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-cyan-200" /> Charleston, South Carolina</p>
          <a className="flex items-center gap-2 break-all hover:text-white" href="mailto:oceantidedropservice@gmail.com"><Mail className="h-4 w-4 text-cyan-200" /> oceantidedropservice@gmail.com</a>
          <a className="flex items-center gap-2 hover:text-white" href="tel:8438704590"><Phone className="h-4 w-4 text-cyan-200" /> Call/Text (843) 870-4590</a>
          <Link className="font-bold text-cyan-200" to="/pricing">See pricing</Link>
        </div>

        <div className="mt-12 grid gap-4 text-left">
          <h2 className="text-2xl font-black text-white">Questions people ask first</h2>
          <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="font-bold text-cyan-200">How soon will I hear back?</h3>
            <p className="mt-2 text-sm leading-6 text-slate-100">Shannon replies within 1 business day. If it is faster to talk, call or text (843) 870-4590.</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="font-bold text-cyan-200">Do you provide ongoing maintenance?</h3>
            <p className="mt-2 text-sm leading-6 text-slate-100">Optional monthly support is separate from one-time services. Reports include recommendations, and implementation is a separate step.</p>
          </article>
        </div>
      </section>
    </PageWrapper>
  );
}
