import { BookOpen, Clapperboard, Compass, LogIn, Package, Sailboat, Sun, Waves } from "lucide-react";
import { campaignLinks, LanguagePicker, useLanguage } from "../../features/languages/Language";
import { translate } from "../../features/languages/copy";
import WaveHandlerVisual from "../../components/WaveHandlerVisual";
import { PUBLIC_LEAD_FALLBACK, submitPublicLead } from "../../features/contact/submitPublicLead";
import { formatLeadLeakSummary, readLeadLeak } from "../../features/lead-leak/readLeadLeak";
import ExplainerVideo from "../../components/ExplainerVideo";
import { sendGaEvent } from "../../lib/ga4";
import { FormEvent, useEffect, useState } from "react";
import { homepageFaqs } from "./homepageFaq";
import "./SitesLanding.css";

const STRATEGY_CALL_URL = "https://calendly.com/oceantidedrop/ai-surfer-business-ai-consultation";
const LEAD_LEAK_REVIEW_URL = "https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c";

const revenueFunnel = ["LAND", "CAPTURE", "AUDIT", "RESULTS", "SELL", "IMPLEMENT", "RETAIN"];

const customerJourney = [
  { stage: "DISCOVER", icon: "/icons/ai-surfer/discover.webp" },
  { stage: "DIAGNOSE", icon: "/icons/ai-surfer/diagnose.webp" },
  { stage: "PLAN", icon: "/icons/ai-surfer/plan.webp" },
  { stage: "IMPLEMENT", icon: "/icons/ai-surfer/implement.webp" },
  { stage: "TRANSFORM", icon: "/icons/ai-surfer/transform.webp" },
];

const leadLeakImage = "/images/lead-leak-finder-home.webp";

const products = [
  {
    stage: "Discover",
    name: "Free AI Wave Check™",
    category: "Business AI Opportunity Check",
    description:
      "Answer five quick questions to see your strongest AI opportunity, practical first move, and the implementation path that fits.",
    cta: "Start the Free Wave Check",
    href: "/wave-check",
    image: "/images/approved-ai-fin-wave-check-card.webp",
    featured: true,
  },
  {
    stage: "Diagnose",
    name: "Lead Leak Finder",
    category: "Lead Follow-Up Check",
    description:
      "See where leads are slipping away, organize the follow-up gaps, and identify the first automation worth fixing.",
    cta: "Open the Lead Leak Finder",
    href: "#lead-leak-finder",
    image: leadLeakImage,
    featured: true,
  },
];

export default function SitesLanding() {
  const locale = useLanguage();
  const { language } = locale;
  const t = (value: string) => translate(language, value);

  const [showBlackFriday, setShowBlackFriday] = useState(false);
  useEffect(() => {
    const now = Date.now();
    setShowBlackFriday(now >= Date.parse("2026-11-25T00:00:00-05:00")
      && now < Date.parse("2026-11-28T00:00:00-05:00"));
  }, []);
  const saleCheckout = import.meta.env.VITE_BLACK_FRIDAY_PAYMENT_LINK;
  const saleEmail = "mailto:admin@aisurfer.surf?subject=AUDIT%20%E2%80%94%20Black%20Friday&body=My%20service%3A%20%0AMy%20town%3A%20%0AMy%20website%3A%20";
  const [leadLeakOpen, setLeadLeakOpen] = useState(false);
  const [leadLeakComplete, setLeadLeakComplete] = useState(false);
  const [leadLeakAnswers, setLeadLeakAnswers] = useState({
    source: "",
    responseTime: "",
    owner: "",
    followUps: "",
    conversion: "",
  });
  const [leadLeakEmail, setLeadLeakEmail] = useState("");
  const [leadLeakConsent, setLeadLeakConsent] = useState(false);
  const [leadLeakEmailState, setLeadLeakEmailState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const leadLeakRead = leadLeakComplete ? readLeadLeak(leadLeakAnswers) : null;

  const updateLeadLeakAnswer = (field: keyof typeof leadLeakAnswers, value: string) => {
    setLeadLeakAnswers((current) => ({ ...current, [field]: value }));
  };

  const handleLeadLeakSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sessionStorage.setItem("ai-surfer-lead-leak-answers", JSON.stringify(leadLeakAnswers));
    setLeadLeakComplete(true);
  };

  const sendLeadLeakSummary = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!leadLeakRead || !leadLeakConsent || leadLeakEmailState === "sending") return;
    setLeadLeakEmailState("sending");
    const saved = await submitPublicLead({
      name: "Lead Leak summary",
      email: leadLeakEmail,
      business: leadLeakAnswers.owner.trim() || "Small business",
      message: formatLeadLeakSummary(leadLeakAnswers, leadLeakRead),
      source: "lead-leak-finder",
    });
    if (saved.ok) {
      sendGaEvent("generate_lead", { lead_source: "lead-leak-finder" });
      setLeadLeakEmailState("sent");
    } else {
      setLeadLeakEmailState("error");
    }
  };

  return (
    <main className="sites-landing">
      <header className="landing-header">
        <a className="landing-logo-link" href="#top" aria-label="Ocean Tide Drop AI SURFER home">
          <img
            className="landing-logo"
            src="/images/brand/ai-surfer-christmas.svg"
            width={720}
            height={720}
            alt=""
            aria-hidden="true"
            data-homepage-logo="true"
            decoding="async"
          />
        </a>
        <LanguagePicker {...locale} />
      </header>
      <style>{`
        @keyframes landingWaveFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .product-card {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
      {showBlackFriday ? (
        <section id="black-friday" className="black-friday-offer" aria-labelledby="black-friday-title">
          <div className="sale-copy">
          <p className="sale-dates">Black Friday · Through Nov 27</p>
          <h2 id="black-friday-title">AEO Wave Audit</h2>
          <p>Which service do you want your town to find? We’ll review how your business appears in AI search and identify what to improve first.</p>
          <p className="sale-price"><strong>$67</strong> <s aria-label="Regular price 97 dollars">$97</s> <span>Save $30 · One time</span></p>
          <a className="button button-primary" href={saleCheckout || saleEmail}>
            {saleCheckout ? "Get my $67 audit" : "Email Shannon for the $67 audit"}
          </a>
          </div>
          <img className="sale-fin" src="/images/ai-fin-ocean-wave-intelligence.jpg" alt="AI Fin framed by a glowing ocean wave" width="480" height="480" />
        </section>
      ) : (
      <div className="announcement">
        <span lang={language}>❄ {t("Christmas with AI Fin")}</span>
        <strong lang={language}>{t("Free AI Wave Check")}</strong>
        <a href={campaignLinks[language].wave}>{t("Take the Free AI Wave Check")} →</a>
      </div>
      )}

      <nav className="nav-shell beach-nav" aria-label="Main navigation">
        <div className="beach-nav-grid" lang={language}>
          <a className="beach-nav-button beach-nav-primary" data-tone="sea" href={campaignLinks[language].wave} data-funnel-cta="nav-wave-check">
            <Waves aria-hidden="true" /><span>{t("Free Wave Check")}</span>
          </a>
          <a className="beach-nav-button" data-tone="coral" href="/products">
            <Package aria-hidden="true" /><span>{t("Products")}</span>
          </a>
          <a className="beach-nav-button" data-tone="sand" href="/toolkit">
            <Sailboat aria-hidden="true" /><span>{t("Toolkit")}</span>
          </a>
          <a className="beach-nav-button" data-tone="sunset" href="/pricing">
            <Sun aria-hidden="true" /><span>{t("Pricing")}</span>
          </a>
          <a className="beach-nav-button" data-tone="sand" href="/blog/">
            <BookOpen aria-hidden="true" /><span>{t("Blog")}</span>
          </a>
          <a className="beach-nav-button" data-tone="coral" href={campaignLinks[language].episodes}>
            <Clapperboard aria-hidden="true" /><span>{t("Episodes")}</span>
          </a>
          <a className="beach-nav-button" data-tone="sea" href="/members" aria-label={`${t("Surf HQ")} — ${t("Members")}`}>
            <Compass aria-hidden="true" /><span>{t("Surf HQ")}</span>
          </a>
          <a className="beach-nav-button" data-tone="sand" href="/login">
            <LogIn aria-hidden="true" /><span>{t("Sign in")}</span>
          </a>
        </div>
        <div className="nav-links beach-nav-utility" lang={language}>
          <a href="#wave-check-steps">{t("How It Works")}</a>
          <a href="/blog/">{t("Our Journey")}</a>
          <a href="/contact">{t("Contact")}</a>
          <a href="tel:8438704590">{t("Call/Text (843) 870-4590")}</a>
        </div>
      </nav>

      <section className="wave-check-hero" id="top">
        <div className="wave-check-hero-glow wave-check-hero-glow-one" />
        <div className="wave-check-hero-glow wave-check-hero-glow-two" />
        <div className="wave-check-hero-inner">
          <p className="eyebrow">{t("Free AI Wave Check")}</p>
          <h1 lang={language}>{t("Stop losing customers to slow follow-up and missed AI searches.")}</h1>
          <p className="wave-check-hero-lead" lang={language}>{t("Free 5-question AI Wave Check for small businesses. See where leads slip away and the one fix to make first. Takes about 2 minutes.")}</p>
          <ExplainerVideo slug="homepage" heading={t("See how it works (45 sec)").replace("45", "31")} />
          <div className="hero-actions">
            <a
              className="button button-primary wave-check-hero-cta"
              href={campaignLinks[language].wave}
              data-funnel-cta="hero-wave-check"
            >
              {t("Get My Free AI Wave Check →")}
            </a>
            <a
              className="button button-secondary"
              href={STRATEGY_CALL_URL}
              data-funnel-cta="strategy-call"
              onClick={() => sendGaEvent("strategy_call_click", { offer_name: "Free 15-minute call", link_url: STRATEGY_CALL_URL })}
            >
              {t("Book a Free 15-Minute Call")}
            </a>
          </div>
          <p className="wave-check-hero-footnote">{t("No credit card. Results on screen right away.")}</p>
          <p className="trust-line">{t("Charleston, SC · Call or text (843) 870-4590")}</p>
          <p className="founder-note" lang={language}>{t("Shannon founded AI SURFER in Charleston, SC to help small businesses across the United States get started with AI.")}</p>
        </div>
      </section>

      <div className="homepage-top-artwork">
          <a
            className="wave-check-hero-media-link"
            href={campaignLinks[language].wave}
            aria-label={t("Take the Free AI Wave Check")}
            data-funnel-cta="hero-wave-check-image"
          >
            <figure className="wave-check-hero-media">
              <img
                className="wave-check-hero-image"
                src="/images/christmas/wave-check-1240.webp"
                width={1240}
                height={1240}
                alt={t("A customer asks a coastal gift shop whether it is open on Christmas Eve.")}
                fetchPriority="high"
                decoding="async"
              />
              <figcaption>{t("Take the Free AI Wave Check")} →</figcaption>
            </figure>
          </a>
      </div>

      <section className="wave-check-steps" id="wave-check-steps" aria-labelledby="wave-check-steps-title">
        <div className="section-heading">
          <p className="eyebrow">START WITH THE RIGHT WAVE</p>
          <h2 id="wave-check-steps-title">How the Wave Check works</h2>
          <p>
            Get a practical read on where AI can create the most value in your business
            before you spend money building the wrong thing.
          </p>
        </div>
        <div className="wave-check-step-grid">
          <article className="wave-check-step-card">
            <span>01</span>
            <h3>Check the business signals</h3>
            <p>
              We look at visibility, repetitive work, lead follow-up, customer support,
              and automation opportunities.
            </p>
          </article>
          <article className="wave-check-step-card">
            <span>02</span>
            <h3>See your strongest AI opportunity</h3>
            <p>
              Your result highlights the gap or workflow where AI can make the clearest
              business impact.
            </p>
          </article>
          <article className="wave-check-step-card">
            <span>03</span>
            <h3>Get a clear next step</h3>
            <p>
              We connect the result to the AI SURFER product, service, or implementation
              path that fits the opportunity.
            </p>
          </article>
        </div>
      </section>

      <section className="lead-leak-finder" id="lead-leak-finder" aria-labelledby="lead-leak-title">
        <div className="lead-leak-visual">
          <img
            src={leadLeakImage}
            alt="Lead Leak Finder for spotting follow-up gaps and lost opportunities"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="lead-leak-content">
          <p className="eyebrow">DIAGNOSE · CLIENT-READY SKILL</p>
          <h2 id="lead-leak-title">Lead Leak Finder</h2>
          <p className="lead-leak-question">
            How many potential customers are disappearing because follow-up is too slow—or never happens?
          </p>
          <p className="lead-leak-description">
            AI SURFER traces the path from first inquiry to sale, spots where prospects drift away,
            and identifies the first follow-up automation worth building.
          </p>
          <ExplainerVideo slug="lead-leak-finder" heading={t("See how it works (45 sec)")} />
          <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
            {!leadLeakOpen && (
              <button className="button button-primary lead-leak-cta" type="button" onClick={() => setLeadLeakOpen(true)}>
                Open My Lead Leak Finder →
              </button>
            )}
            {!leadLeakComplete && (
            <div>
              <p className="lead-leak-description">
                Want a hands-on review? Get written findings and a 30-minute video consultation for a one-time $197.
              </p>
              <a
                className="button button-secondary lead-leak-cta"
                href={LEAD_LEAK_REVIEW_URL}
                data-funnel-cta="lead-leak-paid-review"
              >
                Get My $197 Lead Leak Review →
              </a>
            </div>
            )}
          </div>
        </div>

        {leadLeakOpen && !leadLeakComplete && (
          <form className="lead-leak-form" onSubmit={handleLeadLeakSubmit}>
            <label>
              1. Where do most new leads come from?
              <input required value={leadLeakAnswers.source} onChange={(event) => updateLeadLeakAnswer("source", event.target.value)} placeholder="Website, phone, Facebook, referrals…" />
            </label>
            <label>
              2. How quickly do you usually respond?
              <select required value={leadLeakAnswers.responseTime} onChange={(event) => updateLeadLeakAnswer("responseTime", event.target.value)}>
                <option value="">Choose a response time</option>
                <option>Under 5 minutes</option>
                <option>Within 1 hour</option>
                <option>Same business day</option>
                <option>Next day or later</option>
                <option>It varies</option>
              </select>
            </label>
            <label>
              3. Who is responsible for following up?
              <input required value={leadLeakAnswers.owner} onChange={(event) => updateLeadLeakAnswer("owner", event.target.value)} placeholder="Owner, salesperson, office team…" />
            </label>
            <label>
              4. How many follow-ups happen before you stop?
              <select required value={leadLeakAnswers.followUps} onChange={(event) => updateLeadLeakAnswer("followUps", event.target.value)}>
                <option value="">Choose the closest answer</option>
                <option>None</option>
                <option>One</option>
                <option>Two or three</option>
                <option>Four or more</option>
                <option>No consistent process</option>
              </select>
            </label>
            <label>
              5. What counts as a successful conversion?
              <input required value={leadLeakAnswers.conversion} onChange={(event) => updateLeadLeakAnswer("conversion", event.target.value)} placeholder="Booked call, estimate, appointment, purchase…" />
            </label>
            <button className="button button-primary lead-leak-cta" type="submit">
              Show My Lead Leak Read →
            </button>
          </form>
        )}

        {leadLeakComplete && leadLeakRead && (
          <div className="lead-leak-result" role="status">
            <span aria-hidden="true">🌊</span>
            <div>
              <h3>{leadLeakRead.headline}</h3>
              <p>{leadLeakRead.summary}</p>
              <ul>
                {leadLeakRead.suggestions.map((suggestion) => <li key={suggestion}>{suggestion}</li>)}
              </ul>
            </div>
            <a className="button button-primary" href={campaignLinks[language].wave} data-funnel-cta="lead-leak-full-wave-check">Get My Free Full Wave Check →</a>
            <a className="button button-secondary" href={LEAD_LEAK_REVIEW_URL} data-funnel-cta="lead-leak-paid-review">Get My $197 Lead Leak Review →</a>
            {leadLeakEmailState === "sent" ? (
              <p>Your Lead Leak summary is on its way.</p>
            ) : (
              <form className="lead-leak-email" onSubmit={sendLeadLeakSummary}>
                <label>
                  Email me my Lead Leak summary
                  <input type="email" required autoComplete="email" value={leadLeakEmail} onChange={(event) => setLeadLeakEmail(event.target.value)} placeholder="you@yourbusiness.com" />
                </label>
                <label className="lead-leak-consent">
                  <input type="checkbox" checked={leadLeakConsent} onChange={(event) => setLeadLeakConsent(event.target.checked)} />
                  <span>I agree to let Ocean Tide Drop AI SURFER email me this summary.</span>
                </label>
                <button className="button button-secondary" type="submit" disabled={leadLeakEmailState === "sending" || !leadLeakConsent}>
                  {leadLeakEmailState === "sending" ? "Sending…" : "Email me my Lead Leak summary"}
                </button>
                {leadLeakEmailState === "error" && <p role="alert">{PUBLIC_LEAD_FALLBACK}</p>}
              </form>
            )}
          </div>
        )}

        <div className="lead-leak-journey" aria-label="AI Surfer customer journey">
          {customerJourney.map(({ stage, icon }) => (
            <span className={stage === "DIAGNOSE" ? "active" : ""} key={stage}>
              <img src={icon} width={28} height={28} alt="" aria-hidden="true" loading="lazy" />
              {stage}
            </span>
          ))}
        </div>
      </section>

      <section className="revenue-funnel" aria-label="AI Surfer revenue funnel">
        <p className="eyebrow">YOUR COMPLETE AI SALES MACHINE</p>
        <div className="revenue-funnel-track">
          {revenueFunnel.map((stage, index) => (
            <div className="revenue-funnel-step" key={stage}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{stage}</strong>
            </div>
          ))}
        </div>
        <p className="revenue-funnel-caption">
          Attract the right visitor, turn interest into action, and keep the relationship growing.
        </p>
      </section>

      <section className="product-section" id="product-wave" aria-labelledby="products-title">
        <div className="section-heading">
          <p className="eyebrow">THE AI SURFER PRODUCT WAVE</p>
          <h2 id="products-title">Start with the two clearest next steps.</h2>
          <p>
            Begin with the Free AI Wave Check or open the Lead Leak Finder when follow-up
            is the problem you already know needs attention.
          </p>
        </div>

        <WaveHandlerVisual />

        <div className="product-grid">
          {products.map((product, index) => (
            <article
              className={`product-card product-card--${product.stage.toLowerCase()} ${product.featured ? "product-card-featured" : ""}`}
              key={product.name}
            >
              <div className="product-card-art">
                {product.image ? (
                  <img src={product.image} alt="" loading="lazy" decoding="async" />
                ) : (
                  <div className="product-card-monogram" aria-hidden="true">
                    {product.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}
                  </div>
                )}
                <span className="product-card-index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="product-card-content">
                <div className="product-topline">
                  <span className={`stage stage-${product.stage.toLowerCase()}`}>
                    {product.stage}
                  </span>
                  <span className="product-card-rule" aria-hidden="true" />
                </div>
                <p className="product-category">{product.category}</p>
                <h3>{product.name}</h3>
                <p className="product-description">{product.description}</p>
                <a
                  className="product-card-cta"
                  href={product.href === "/wave-check" ? campaignLinks[language].wave : product.href}
                  data-funnel-cta="product"
                >
                  {product.cta} <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="implementation-path" aria-labelledby="implementation-path-title">
        <div>
          <p className="eyebrow">FROM RECOMMENDATION TO REAL WORK</p>
          <h2 id="implementation-path-title">Turn the recommendation into action.</h2>
          <p>
            AI SURFER can help move from diagnosis into practical setup with focused
            agents, automations, visibility work, and service packages built around the
            business problem you found first.
          </p>
        </div>
        <a className="button button-secondary" href="/pricing">
          See Implementation Options →
        </a>
      </section>

      <section className="homepage-faq" id="faq" aria-labelledby="homepage-faq-title">
        <div className="section-heading">
          <p className="eyebrow">COMMON QUESTIONS</p>
          <h2 id="homepage-faq-title">Questions small businesses ask</h2>
        </div>
        <div className="homepage-faq-list">
          {homepageFaqs.map((item) => (
            <article key={item.question}>
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
              {item.links?.length ? (
                <p className="homepage-faq-guide-links">
                  {item.links.map((link) => (
                    <a key={link.href} href={link.href}>{link.label}</a>
                  ))}
                </p>
              ) : null}
            </article>
          ))}
        </div>
        <p className="homepage-faq-links">
          <a href="/wave-check">Start the free AI Wave Check</a>
          <a href="/services#aeo-wave-audit">See the $97 AEO Wave Audit</a>
          <a href="/blog/charleston-small-business-chatgpt-google-ai-overviews/">Charleston ChatGPT and AI Overviews</a>
          <a href="/blog/what-does-an-aeo-audit-include-and-cost/">AEO audit cost</a>
          <a href="/blog/how-to-get-ai-help-for-your-small-business/">Get AI help</a>
          <a href="/charleston-ai-automation/">Charleston AI automation</a>
        </p>
      </section>

      <section className="founder-journey" id="our-journey" aria-labelledby="founder-journey-title">
        <div className="founder-journey-art">
          <img
            src="/images/journey/christmas-420.webp"
            width={420}
            height={525}
            alt="AI Fin in a red scarf surfing past Christmas lights on the Charleston waterfront"
            loading="lazy"
            decoding="async"
          />
          <a className="text-link" href="/blog/christmas-edition/#christmas-video">
            Watch the Christmas video →
          </a>
        </div>
        <div className="founder-journey-copy">
          <p className="eyebrow">OUR JOURNEY · CHRISTMAS EDITION</p>
          <h2 id="founder-journey-title">There&apos;s a life behind the logo.</h2>
          <p>
            This Christmas, I&apos;m looking back at what it took to bring Ocean Tide Drop AI SURFER
            to life, from imagining a dolphin on a surfboard to building a place where small business
            owners can find their first step with AI.
          </p>
          <a className="button button-primary" href="/blog/christmas-edition/">
            Read the Christmas Edition →
          </a>
          <p className="founder-journey-note"><a className="text-link" href="/blog/">See all Journey posts →</a></p>
        </div>
      </section>

      <section className="membership">
        <div className="membership-copy">
          <p className="eyebrow">YOUR AI COMMAND CENTER</p>
          <h2>Build smarter. Move faster. Keep riding.</h2>
          <p>
            Explore your AI Surfer products, launch your Wave Audit, and turn business
            challenges into clear, revenue-ready next steps.
          </p>
        </div>
        <div className="membership-actions">
          <a className="button button-primary" href="/members" data-funnel-cta="members">
            Enter the Members Area
          </a>
          <a className="text-link" href="/pricing">
            Go to Pricing →
          </a>
        </div>
      </section>

      <footer>
        <div className="footer-brand">
          <div>
            <strong>Ocean Tide Drop AI SURFER</strong>
            <span>Ride the Wave 🌊 Grow with AI.</span>
          </div>
        </div>
        <div className="footer-links">
          <a href={campaignLinks[language].wave}>{t("Free AI Wave Check")}</a>
          <a href="/toolkit">AI Wave Check Toolkit</a>
          <a href="/pricing">Pricing</a>
          <a href="/blog/">{t("Our Journey")}</a>
          <a href="/blog/">{t("Blog")}</a>
          <a href="/episodes/">{t("Episodes")}</a>
          <a href="/blog/how-to-get-ai-help-for-your-small-business/">Get AI help</a>
          <a href="/charleston-ai-automation/">Charleston AI automation</a>
          <a href="/blog/how-to-check-if-chatgpt-mentions-your-business/">Check ChatGPT mentions</a>
          <a href="/blog/what-is-an-aeo-check/">What is an AEO check?</a>
          <a href="/blog/charleston-small-business-chatgpt-google-ai-overviews/">Charleston ChatGPT and AI Overviews</a>
          <a href="/blog/what-does-an-aeo-audit-include-and-cost/">AEO audit cost</a>
          <a href="/contact">{t("Contact")}</a>
          <a href="/support">{t("Support")}</a>
          <a href="/members" data-funnel-cta="members">{t("Members")}</a>
          <a href="tel:8438704590">{t("Call/Text (843) 870-4590")}</a>
        </div>
        <p>© 2026 Ocean Tide Drop AI SURFER. Built for the next wave.</p>
      </footer>
    </main>
  );
}
