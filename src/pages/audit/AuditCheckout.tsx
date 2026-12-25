import { useLanguage } from "../../features/languages/Language";
import WaveAuditOffer from "./WaveAuditOffer";

export default function AuditCheckout() {
  const { language } = useLanguage();
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-xl">
        <p className="font-bold tracking-wide text-cyan-200">Ocean Tide Drop AI SURFER</p>
        <WaveAuditOffer entry="guest" language={language} />
      </div>
    </main>
  );
}
