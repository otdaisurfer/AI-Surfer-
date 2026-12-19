import { Link } from "react-router-dom";
import ExplainerVideo from "../../components/ExplainerVideo";
import { SERVICE_OFFERS } from "./serviceOffers";
import ServiceCheckout from "./ServiceCheckout";

export default function MembersPricing({ publicView = false }: { publicView?: boolean }) {
  return (
    <main className="christmas-offers mx-auto min-h-screen max-w-6xl bg-slate-950 px-4 py-8 text-white md:px-6">
      <Link to={publicView ? "/pricing" : "/members"} className="font-bold text-cyan-200">{publicView ? "← Pricing" : "← Command Center"}</Link>
      <header className="mb-8 mt-6">
        <p className="text-xs font-black uppercase tracking-widest text-cyan-200">Ocean Tide Drop AI SURFER</p>
        <h1 className="mt-3 text-3xl font-black text-white md:text-5xl">{publicView ? "AI Services for Small Businesses" : "Members Pricing & Payments"}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-100">{publicView ? "Start with the free AI Wave Check. Paid services are separate, and optional monthly support stays collapsed until you ask for it." : "Choose a focused service or optional monthly support. Each option has its own Stripe checkout."}</p>
        {publicView && <ExplainerVideo slug="services" />}
      </header>
      {publicView && (
        <section className="mb-8 rounded-3xl border border-cyan-300/40 bg-slate-950 p-7">
          <h2 className="text-2xl font-black text-white">Free AI Wave Check — $0</h2>
          <p className="mt-3 text-slate-100">Discover your first AI opportunity before choosing a service.</p>
          <Link to="/wave-check" className="mt-4 inline-flex font-bold text-cyan-200">Start the free AI Wave Check →</Link>
        </section>
      )}
      <h2 className="mb-3 text-3xl font-black text-white">Services & Optional Support</h2>
      <p className="mb-6 leading-7 text-slate-100">Confirm the service scope with AI SURFER before purchasing. Reports and blueprints include recommendations; implementation is separate. Support starts with the separately selected subscription.</p>
      <div className="grid gap-6 xl:grid-cols-2">
        {SERVICE_OFFERS.map((offer) => <ServiceCheckout key={offer.slug} offer={offer} />)}
      </div>
      {!publicView && (
        <section className="mt-8 rounded-3xl border border-white/20 bg-slate-950/90 p-7">
          <h2 className="text-2xl font-black text-white">Free AI Wave Check — $0</h2>
          <p className="mt-3 text-slate-100">Discover your first AI opportunity before choosing a service.</p>
          <Link to="/wave-check" className="mt-4 inline-flex font-bold text-cyan-200">Start the free AI Wave Check →</Link>
        </section>
      )}
    </main>
  );
}
