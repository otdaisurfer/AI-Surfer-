import type { Language } from "../../features/languages/Language";

const label = {
  en: "Already paid? Recover your purchase",
  fr: "Vous avez déjà payé ? Retrouvez votre achat",
  es: "¿Ya pagaste? Recupera tu compra",
  "pt-BR": "Já pagou? Recupere sua compra",
  de: "Schon bezahlt? Kauf wiederfinden",
} satisfies Record<Language, string>;

export default function PurchaseHelpLink({ language = "en" }: { language?: Language }) {
  return (
    <div>
      <a href="/support#purchase-help" rel="noreferrer"
        className="inline-flex min-h-12 items-center py-2 font-semibold text-cyan-200 underline underline-offset-4">
        {label[language]}
      </a>
    </div>
  );
}
