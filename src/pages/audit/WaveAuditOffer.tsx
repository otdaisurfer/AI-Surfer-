import PurchaseHelpLink from "../support/PurchaseHelpLink";
import type { Language } from "../../features/languages/Language";
import { getServiceOffer } from "../members/serviceOffers";

const audit = getServiceOffer("aeo-wave-audit");
const copy = {
  en: {
    label: "Optional AI visibility review",
    title: "Can customers find you when they ask AI?",
    benefit: "Get a score out of 100 across six areas, your three biggest visibility gaps, 10 customer questions to answer and a 30-day action plan.",
    steps: "After checkout, email your business name, website (if available) and main goal from your checkout address. We’ll verify payment and follow up with a 30-question assessment before preparing your report.",
    button: "Get my personalized AI visibility audit",
    terms: "One-time payment · Stripe opens in a new tab",
  },
  fr: {
    label: "Bilan de visibilité facultatif",
    title: "L’IA aide-t-elle vos clients à vous trouver ?",
    benefit: "Obtenez une note sur 100 dans six domaines, vos trois principales lacunes, 10 questions de clients à traiter et un plan d’action sur 30 jours.",
    steps: "Après le paiement, utilisez la même adresse e-mail pour nous envoyer le nom de votre entreprise, son site web si vous en avez un et votre objectif principal. Nous vérifierons le paiement et vous enverrons 30 questions avant de préparer le rapport.",
    button: "Obtenir mon audit personnalisé",
    terms: "Paiement unique · Stripe s’ouvre dans un nouvel onglet",
  },
  es: {
    label: "Revisión de visibilidad opcional",
    title: "¿Tus clientes te encuentran al consultar a la IA?",
    benefit: "Recibe una puntuación sobre 100 en seis áreas, tus tres principales puntos débiles, 10 preguntas de clientes que conviene responder y un plan de 30 días.",
    steps: "Después de pagar, escríbenos desde el mismo correo con el nombre del negocio, tu web si tienes una y tu objetivo principal. Verificaremos el pago y te enviaremos 30 preguntas antes de preparar el informe.",
    button: "Obtener mi auditoría personalizada",
    terms: "Pago único · Stripe se abre en otra pestaña",
  },
  "pt-BR": {
    label: "Análise opcional de visibilidade",
    title: "Quem pergunta à IA encontra sua empresa?",
    benefit: "Receba uma nota de 0 a 100 em seis áreas, os três maiores problemas de visibilidade, 10 perguntas de clientes para responder e um plano de 30 dias.",
    steps: "Após pagar, use o mesmo e-mail para enviar o nome da empresa, o site se houver e seu objetivo principal. Vamos verificar o pagamento e enviar 30 perguntas antes de preparar o relatório.",
    button: "Quero minha auditoria personalizada",
    terms: "Pagamento único · O Stripe abre em uma nova aba",
  },
  de: {
    label: "Optionaler Sichtbarkeitscheck",
    title: "Finden Kunden Sie, wenn sie eine KI fragen?",
    benefit: "Sie erhalten eine Bewertung von bis zu 100 Punkten in sechs Bereichen, Ihre drei größten Sichtbarkeitslücken, zehn Kundenfragen und einen 30-Tage-Plan.",
    steps: "Schicken Sie uns nach dem Kauf Ihren Firmennamen, Ihre Website (falls vorhanden) und Ihr Hauptziel von der beim Kauf verwendeten E-Mail-Adresse. Wir prüfen die Zahlung und senden Ihnen 30 Fragen, bevor wir den Bericht erstellen.",
    button: "Mein persönliches Audit anfordern",
    terms: "Einmalzahlung · Stripe öffnet sich in einem neuen Tab",
  },
} satisfies Record<Language, Record<string, string>>;

type Props = { language: Language; entry: "score" | "report" | "guest" };

export default function WaveAuditOffer({ language, entry }: Props) {
  if (!audit) return null;
  const t = copy[language];
  const Heading = entry === "guest" ? "h1" : "h3";
  const price = "$" + audit.price;
  return (
    <article lang={language} aria-labelledby="wave-audit-title"
      className="mt-6 min-w-0 rounded-3xl border border-teal-300/50 bg-gradient-to-br from-cyan-950 via-slate-950 to-slate-900 p-4 text-left text-white shadow-lg sm:p-7 [overflow-wrap:anywhere]">
      <div className="text-xs font-bold uppercase tracking-wider text-teal-200">{t.label}</div>
      <Heading id="wave-audit-title" className="mt-2 text-2xl font-black leading-tight sm:text-3xl">{t.title}</Heading>
      <p className="mt-4 font-bold text-cyan-200">AI Surfer Wave Audit · {price} USD</p>
      <p className="mt-2 leading-6 text-slate-100">{t.benefit}</p>
      <p className="mt-3 text-sm leading-6 text-slate-300">{t.steps}</p>
      <PurchaseHelpLink language={language} />
      <a href={audit.checkoutUrl} target="_blank" rel="noopener noreferrer nofollow"
        data-audit-entry={entry} aria-describedby="wave-audit-terms"
        className="mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl bg-teal-300 px-4 py-3 text-center font-bold leading-snug text-slate-950 hover:bg-teal-200 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white">
        {t.button} — {price}
      </a>
      <p id="wave-audit-terms" className="mt-3 text-center text-sm text-slate-300">{t.terms}</p>
    </article>
  );
}
