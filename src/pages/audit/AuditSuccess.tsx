import { Link, useSearchParams } from "react-router-dom";

const AUDIT_SUPPORT_EMAIL = "oceantidedropservice@gmail.com";
const AUDIT_SUPPORT_SUBJECT = "AI Surfer Wave Audit intake";
const AUDIT_SUPPORT_BODY = "Business name:\nWebsite (if available):\nMain goal for the audit:\n";
const AUDIT_SUPPORT_LINK = `mailto:${AUDIT_SUPPORT_EMAIL}?subject=${encodeURIComponent(AUDIT_SUPPORT_SUBJECT)}&body=${encodeURIComponent(AUDIT_SUPPORT_BODY)}`;

const GMAIL_COMPOSE_LINK = `https://mail.google.com/mail/?${new URLSearchParams({
  view: "cm",
  fs: "1",
  to: AUDIT_SUPPORT_EMAIL,
  su: AUDIT_SUPPORT_SUBJECT,
  body: AUDIT_SUPPORT_BODY,
})}`;

export default function AuditSuccess() {
  const [params] = useSearchParams();
  // The return URL selects instructions only. Buyer verification stays in protected intake.
  const sessions = params.getAll("session_id");
  const sessionId = sessions.length === 1 ? sessions[0].trim() : "";
  const useOnlineIntake = Boolean(sessionId) && !params.getAll("payment_link").includes("1");
  const intakeTarget = `/audit/intake?session_id=${encodeURIComponent(sessionId)}`;

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <section className="mx-auto max-w-2xl rounded-[2rem] border border-cyan-300/25 bg-slate-900/80 p-8 text-center shadow-2xl">
        <div className="text-5xl" aria-hidden="true">🌊</div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.2em] text-cyan-300">AI Surfer Wave Audit</p>
        <h1 className="mt-3 text-4xl font-black">Start your audit</h1>
        {useOnlineIntake ? (
          <>
            <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">Sign in to verify your Stripe payment and share your business details for the audit.</p>
            <Link to={intakeTarget} className="mt-8 inline-flex rounded-full bg-gradient-to-r from-cyan-300 to-teal-300 px-7 py-4 font-black text-slate-950">Continue to My Audit Intake</Link>
          </>
        ) : (
          <>
            <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">If you completed checkout, email us from the address you used at Stripe. Include your business name, website if you have one, and your main goal for the audit.</p>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">We’ll verify your payment in Stripe before starting your audit. Keep your Stripe receipt for your records. Do not pay again.</p>
            <p className="mt-3 text-sm leading-6 text-slate-300">The button opens a draft. Fill in your details and press Send in your email app.</p>
            <a href={AUDIT_SUPPORT_LINK} className="mt-8 inline-flex rounded-full bg-gradient-to-r from-cyan-300 to-teal-300 px-7 py-4 font-black text-slate-950">Email My Audit Details</a>
            <p className="mt-4 text-sm text-slate-300">If no draft opens, <a href={GMAIL_COMPOSE_LINK} target="_blank" rel="noopener noreferrer" className="text-cyan-200 underline">open Gmail</a> or write to <a href={`mailto:${AUDIT_SUPPORT_EMAIL}`} className="break-all text-cyan-200 underline">{AUDIT_SUPPORT_EMAIL}</a>.</p>
          </>
        )}
      </section>
    </main>
  );
}
