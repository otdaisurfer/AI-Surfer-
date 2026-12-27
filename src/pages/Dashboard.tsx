import FeatureGate from "../components/FeatureGate";
import HeadquartersBridge from "../components/members/HeadquartersBridge";

// 1. Clean Premium Subscription Wall
function PremiumSubscriptionLock() {
  return (
    <div className="p-8 rounded-xl border border-slate-800 bg-[#111625] text-center max-w-2xl mx-auto shadow-2xl">
      <div className="text-3xl mb-3">🌊</div>
      <h3 className="text-2xl font-bold mb-2 text-white">Member workspace access</h3>
      <p className="text-slate-400 mb-6 text-sm leading-relaxed">
        Workspace access depends on your assigned tier. Contact AI SURFER if you need help with existing access.
      </p>
      <a href="/services" className="font-bold text-cyan-300">View current services &amp; optional support</a>
    </div>
  );
}

// 2. Updated Router View
export default function MainView({ view }: { view: string }) {
  if (view === "tools") {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-extrabold tracking-wide text-white">AI Tools Suite</h2>
        </div>
        
        {/* FeatureGate now falls back directly to the existing access information */}
        <FeatureGate fallback={<PremiumSubscriptionLock />}>
          <HeadquartersBridge />
        </FeatureGate>
      </div>
    );
  }

  if (view === "billing") {
    return (
      <div className="bg-[#111625] border border-slate-800 p-6 rounded-xl max-w-xl">
        <h2 className="text-xl font-bold text-white mb-2">💳 Membership & Billing</h2>
        <p className="text-slate-400 text-sm mb-4">
          Manage your recurring subscription plan, update credit card profiles, or review past workspace invoices securely.
        </p>
        <button className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-4 py-2 rounded-lg text-sm transition">
          Launch Stripe Billing Portal
        </button>
      </div>
    );
  }

  if (view === "profile") {
    return (
      <div className="bg-[#111625] border border-slate-800 p-6 rounded-xl max-w-xl">
        <h2 className="text-xl font-bold text-white mb-2">👤 Profile Configurations</h2>
        <p className="text-slate-400 text-sm">Review your live deployment settings, metadata sync states, and user access parameters.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-3xl font-black text-white tracking-wide">Welcome to the Lineup</h2>
      <p className="text-slate-400 max-w-xl text-sm leading-relaxed">
        This is your central control dashboard. Use the side navigation tree to coordinate developer components or track your database configurations.
      </p>
    </div>
  );
}
