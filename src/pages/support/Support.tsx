import WhatsAppContactLink from "../../components/WhatsAppContactLink";
import { Link } from "react-router-dom";

const SUPPORT_EMAIL = "oceantidedropservice@gmail.com";
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=AI%20Surfer%20support`;
const SUPPORT_PHONE_DISPLAY = "(843) 870-4590";
const SUPPORT_PHONE_HREF = "tel:8438704590";

const sectionClass = "rounded-3xl border border-white/10 bg-white/[0.04] p-6";

const NEXT_STEPS = [
  { href: "/wave-check", label: "Free AI Wave Check", text: "Five questions to find the clearest first opportunity." },
  { href: "/pricing", label: "Pricing", text: "AEO Wave Audit, Wave Starter, and the larger implementation waves." },
  { href: "/products", label: "Products", text: "The full AI SURFER product lineup and what each one is for." },
  { href: "/services", label: "Services", text: "One-time services and optional monthly support." },
  { href: "/toolkit", label: "AI Wave Check Toolkit", text: "The one-time $67 toolkit with the 20-page PDF and Notion workspace." },
  { href: "/contact", label: "Contact", text: "Start a project or ask a question before you buy." },
] as const;

export default function Support() {
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <article className="mx-auto max-w-4xl space-y-6">
        <header>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Ocean Tide Drop AI SURFER</p>
          <h1 className="mt-3 text-5xl font-black">Support</h1>
          <p className="mt-4 max-w-3xl leading-8 text-slate-300">
            Help with a purchase, a download, a refund, or what to do after checkout. Ocean Tide Drop AI SURFER is based in Charleston, South Carolina.
          </p>
        </header>

        <section className={sectionClass} aria-labelledby="support-contact-title">
          <h2 id="support-contact-title" className="text-2xl font-black">Contact</h2>
          <p className="mt-3 leading-7 text-slate-300">
            Email is the fastest way to reach us about billing, checkout, and delivery. Include the email you used at Stripe and, if you have it, your Stripe receipt.
          </p>
          <ul className="mt-4 space-y-2 leading-7 text-slate-200">
            <li>
              Email{" "}
              <a href={SUPPORT_MAILTO} className="font-bold text-cyan-300">
                {SUPPORT_EMAIL}
              </a>
            </li>
            <li>
              Phone{" "}
              <a href={SUPPORT_PHONE_HREF} className="font-bold text-cyan-300">
                {SUPPORT_PHONE_DISPLAY}
              </a>
            </li>
            <li><WhatsAppContactLink /></li>
            <li>Charleston, South Carolina</li>
          </ul>
        </section>

        <section className={sectionClass} aria-labelledby="support-refunds-title">
          <h2 id="support-refunds-title" className="text-2xl font-black">Refunds and billing help</h2>
          <p className="mt-3 leading-7 text-slate-300">
            Payments are processed by Stripe. Because a service may include reserved time, analysis, setup, or custom work, refund eligibility depends on the specific offer, the work already performed, and any written terms for that purchase.
          </p>
          <p className="mt-3 leading-7 text-slate-300">
            If you need to cancel, think a charge was made in error, or can’t find what you bought, email {SUPPORT_EMAIL} promptly and attach your Stripe receipt. We’ll look up the payment and reply with the next step.
          </p>
          <p className="mt-4">
            <Link to="/terms" className="font-bold text-cyan-300">Read the refund and cancellation terms</Link>
          </p>
        </section>

        <section className={sectionClass} aria-labelledby="support-checkout-title">
          <h2 id="support-checkout-title" className="text-2xl font-black">After checkout</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 leading-7 text-slate-300">
            <li>Keep the receipt Stripe sends. That receipt is the record of your payment.</li>
            <li>The AI Wave Check Toolkit download is on the thank-you page Stripe returns you to after a toolkit purchase.</li>
            <li>Wave Starter buyers land on the Wave Starter thank-you page and can send kickoff details from there.</li>
            <li>If a page asks you to pay again and you already have a receipt, don’t submit a second payment. Email us first.</li>
          </ul>
        </section>

        <section className={sectionClass} aria-labelledby="support-products-title">
          <h2 id="support-products-title" className="text-2xl font-black">Products and next steps</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {NEXT_STEPS.map((step) => (
              <li key={step.href} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <Link to={step.href} className="font-black text-cyan-300">{step.label}</Link>
                <p className="mt-2 text-sm leading-6 text-slate-300">{step.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </main>
  );
}
