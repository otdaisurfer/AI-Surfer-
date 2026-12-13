import { campaignLinks, LanguagePicker, useLanguage } from "../../features/languages/Language";
import { translate } from "../../features/languages/copy";
import { FormEvent, useState } from "react";
import "./SitesLanding.css";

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

const offers = [
  {
    name: "AEO Wave Audit",
    price: "$97",
    note: "One time",
    description:
      "A focused review of how your business shows up on Google and in AI search, with the first fixes worth making.",
    cta: "See the audit on Services",
    href: "/services",
  },
  {
    name: "Wave Starter",
    price: "$497",
    note: "One time",
    description:
      "Your first wave of setup: visibility basics plus a practical automation so new leads stop slipping away.",
    cta: "See Wave Starter on Services",
    href: "/services",
  },
  {
    name: "Wave Builder",
    price: "$1,997",
    note: "One time",
    description:
      "A bigger build for businesses ready to connect search visibility, lead capture, and follow-up into one system.",
    cta: "See Wave Builder on Services",
    href: "/services",
  },
  {
    name: "Tsunami Growth",
    price: "$3,997",
    note: "One time",
    description:
      "The full growth system: visibility, automation, and implementation support built around your business.",
    cta: "See Tsunami Growth on Pricing",
    href: "/pricing",
  },
  {
    name: "Membership",
    price: "$17",
    note: "Per month",
    description:
      "Keep riding in the members area with AI Surfer tools, product access, and step-by-step guidance.",
    cta: "See membership on Pricing",
    href: "/pricing",
  },
];

const allLinks = [
  { label: "Free AI Wave Check", href: "/wave-check", detail: "aisurfer.surf/wave-check" },
  { label: "Lead Leak Finder", href: "/#lead-leak-finder", detail: "aisurfer.surf/#lead-leak-finder" },
  { label: "Services", href: "/services", detail: "aisurfer.surf/services" },
  { label: "Pricing", href: "/pricing", detail: "aisurfer.surf/pricing" },
  { label: "Products", href: "/products", detail: "aisurfer.surf/products" },
  { label: "AI Wave Check Toolkit", href: "/toolkit", detail: "aisurfer.surf/toolkit" },
  { label: "AI Surfer Game", href: "https://aisurfergame.wordpress.com", detail: "aisurfergame.wordpress.com" },
  { label: "Christmas Edition", href: "/blog/christmas-edition/", detail: "aisurfer.surf/blog/christmas-edition" },
  { label: "Episodes", href: "/episodes/", detail: "aisurfer.surf/episodes" },
  { label: "Our Journey", href: "/blog/", detail: "aisurfer.surf/blog" },
  { label: "About", href: "/about", detail: "aisurfer.surf/about" },
  { label: "Contact", href: "/contact", detail: "aisurfer.surf/contact" },
  { label: "Members Area", href: "/members", detail: "aisurfer.surf/members" },
  { label: "Call or Text Shannon", href: "tel:+18438704590", detail: "(843) 870-4590" },
];

export default function SitesLanding() {
  const locale = useLanguage();
  const { language } = locale;
  const t = (value: string) => translate(language, value);

  const [leadLeakOpen, setLeadLeakOpen] = useState(false);
  const [leadLeakComplete, setLeadLeakComplete] = useState(false);
  const [leadLeakAnswers, setLeadLeakAnswers] = useState({
    source: "",
    responseTime: "",
    owner: "",
    followUps: "",
    conversion: "",
  });

  const updateLeadLeakAnswer = (field: keyof typeof leadLeakAnswers, value: string) => {
    setLeadLeakAnswers((current) => ({ ...current, [field]: value }));
  };

  const handleLeadLeakSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sessionStorage.setItem("ai-surfer-lead-leak-answers", JSON.stringify(leadLeakAnswers));
    setLeadLeakComplete(true);
  };

  return (
    <main className="sites-landing">
      <header className="hub-topbar">
        <a className="landing-logo-link" href="#top" aria-label="Ocean Tide Drop AI SURFER home">
          <img
            className="landing-logo"
            src="/images/brand/ai-surfer-wide.webp"
            srcSet="/images/brand/ai-surfer-wide-280.webp 280w, /images/brand/ai-surfer-wide-560.webp 560w"
            sizes="(max-width: 720px) 170px, 230px"
            width={1536}
            height={838}
            alt=""
            aria-hidden="true"
            data-homepage-logo="true"
            decoding="async"
          />
        </a>
        <div className="hub-topbar-actions">
          <LanguagePicker {...locale} />
          <a className="hub-call-pill" href="tel:+18438704590">
            Call (843) 870-4590
          </a>
        </div>
      </header>

      <section className="hub-hero" id="top">
        <div className="christmas-lights" aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
        <div className="hub-hero-copy">
          <p className="christmas-greeting">🎄 Merry Christmas from Charleston, South Carolina ❄</p>
          <p className="eyebrow">{language === "en" ? "START HERE: FREE AI WAVE CHECK" : t("Free AI Wave Check")}</p>
          <h1 lang={language}>
            {language === "en" ? (
              <>
                Find your business&apos;s <span>biggest AI opportunity.</span>
              </>
            ) : (
              t("Find your biggest AI opportunity.")
            )}
          </h1>
          <p className="hub-hero-lead" lang={language}>
            Ocean Tide Drop AI Surfer helps Charleston-area local service businesses get found on
            Google and in AI search — then catch every lead that comes in.
          </p>
          <div className="hero-actions">
            <a
              className="button button-primary hub-hero-cta"
              href={campaignLinks[language].wave}
              data-funnel-cta="hero-wave-check"
            >
              {language === "en" ? "Start My Free AI Wave Check™" : t("Take the Free AI Wave Check")}
            </a>
            <a className="button button-call" href="tel:+18438704590">
              Call (843) 870-4590
            </a>
          </div>
          <a className="hub-hero-secondary" href="#lead-leak-finder" data-funnel-cta="hero-lead-leak">
            Already know follow-up is the problem? Try the Lead Leak Finder →
          </a>
          <p className="hub-hero-footnote">
            Free to start. Clear next step. No giant AI project required.
          </p>
        </div>
        <figure className="hub-hero-media">
          <img
            src="/images/wave-handler/wave-check.webp"
            srcSet="/images/wave-handler/wave-check-480.webp 480w, /images/wave-handler/wave-check-mobile.webp 768w, /images/wave-handler/wave-check.webp 1229w"
            sizes="(max-width: 720px) calc(100vw - 36px), 480px"
            width={1229}
            height={1536}
            alt="Wave Handler and AI Fin working together on a surfboard laptop to find leads, automate follow-ups, and turn opportunities into sales."
            fetchPriority="high"
            decoding="async"
          />
        </figure>
      </section>

      <nav className="hub-pills" aria-label="Quick links">
        {language === "en" ? (
          <a href="/wave-check">Free Wave Check</a>
        ) : (
          <a href={campaignLinks[language].wave}>{t("Free AI Wave Check")}</a>
        )}
        <a href="#lead-leak-finder">Lead Leak Finder</a>
        <a href="#offers">Offers</a>
        <a href="/services">Services</a>
        <a href="/pricing">Pricing</a>
        <a href="/products">Products</a>
        <a href="#game">AI Surfer Game</a>
        <a href={campaignLinks[language].episodes}>{t("Episodes")}</a>
        <a href="/blog/">{t("Our Journey")}</a>
        <a href="/members">{t("Members")}</a>
      </nav>

      <section className="product-section" id="product-wave" aria-labelledby="products-title">
        <div className="section-heading">
          <p className="eyebrow">THE AI SURFER PRODUCT WAVE</p>
          <h2 id="products-title">Start free, with the two clearest next steps.</h2>
          <p>
            Begin with the Free AI Wave Check or open the Lead Leak Finder when follow-up
            is the problem you already know needs attention.
          </p>
        </div>

        <div className="product-grid">
          {products.map((product, index) => (
            <article
              className={`product-card product-card--${product.stage.toLowerCase()} ${product.featured ? "product-card-featured" : ""}`}
              key={product.name}
            >
              <div className="product-card-art">
                <img src={product.image} alt="" loading="lazy" decoding="async" />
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

      <section className="wave-check-steps" aria-labelledby="wave-check-steps-title">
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
          <div className="lead-leak-actions">
            {!leadLeakOpen && (
              <button className="button button-primary lead-leak-cta" type="button" onClick={() => setLeadLeakOpen(true)}>
                Open My Lead Leak Finder →
              </button>
            )}
            <div>
              <p className="lead-leak-description">
                Want a hands-on review? Get written findings and a 30-minute video consultation for a one-time $197.
              </p>
              <a
                className="button button-secondary lead-leak-cta"
                href="https://buy.stripe.com/cNi4gz1lp9to46K2xx4gg0c"
                data-funnel-cta="lead-leak-paid-review"
              >
                Get My $197 Lead Leak Review →
              </a>
            </div>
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

        {leadLeakComplete && (
          <div className="lead-leak-result" role="status">
            <span aria-hidden="true">🌊</span>
            <div>
              <h3>Your Lead Leak Finder has started.</h3>
              <p>
                Your answers are saved for this visit. Continue to the free AI Wave Check to connect
                your response time, follow-up ownership, and conversion goal to the clearest automation opportunity.
              </p>
            </div>
            <a className="button button-primary" href={campaignLinks[language].wave}>Continue to My AI Wave Check →</a>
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

      <section className="hub-offers" id="offers" aria-labelledby="offers-title">
        <div className="section-heading">
          <p className="eyebrow">THE OFFER LINEUP</p>
          <h2 id="offers-title">Pick your wave.</h2>
          <p>
            Start with an audit, build step by step, or ride the full system.
            Every offer starts with knowing where you stand — the Wave Check is free.
          </p>
        </div>
        <div className="offer-grid">
          {offers.map((offer) => (
            <article className="offer-card" key={offer.name}>
              <p className="offer-price">
                {offer.price}
                <span>{offer.note}</span>
              </p>
              <h3>{offer.name}</h3>
              <p className="offer-description">{offer.description}</p>
              <a className="offer-cta" href={offer.href}>
                {offer.cta} <span aria-hidden="true">→</span>
              </a>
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

      <section className="christmas-band" aria-labelledby="christmas-band-title">
        <img
          src="/images/journey/christmas-420.webp"
          srcSet="/images/journey/christmas-420.webp 420w, /images/journey/christmas-840.webp 840w"
          sizes="(max-width: 720px) 240px, 300px"
          width={420}
          height={525}
          alt="AI Fin in a red scarf surfing past Christmas lights on the Charleston waterfront"
          loading="lazy"
          decoding="async"
        />
        <div className="christmas-band-copy">
          <p className="eyebrow">OUR JOURNEY · CHRISTMAS EDITION 🎄</p>
          <h2 id="christmas-band-title">There&apos;s a life behind the logo.</h2>
          <p>
            This Christmas, I&apos;m looking back at what it took to bring Ocean Tide Drop AI SURFER
            to life — and wishing every small business owner a season of full inboxes,
            answered leads, and time with the people who matter most.
          </p>
          <a className="button button-secondary" href="/blog/christmas-edition/">
            Read the Christmas Edition →
          </a>
        </div>
      </section>

      <section className="hub-game" id="game" aria-labelledby="game-title">
        <div className="hub-game-copy">
          <p className="eyebrow">LEARN AI BY PLAYING</p>
          <h2 id="game-title">AI Surfer, the game.</h2>
          <p>
            A Survivor-style game where your tribe takes on challenges together — and every
            challenge teaches one real AI skill you can use in your business. Form alliances,
            level up as a tribe, and learn what AI can actually do for you, one wave at a time.
          </p>
          <p>
            The first days are free with sign-up. Keep playing in the members area when you
            are ready to go further.
          </p>
          <a className="button button-primary" href="https://aisurfergame.wordpress.com">
            Play AI Surfer →
          </a>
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

      <section className="hub-links" aria-labelledby="all-links-title">
        <div className="section-heading">
          <p className="eyebrow">ALL THE LINKS</p>
          <h2 id="all-links-title">Everything, in one place.</h2>
        </div>
        <ul className="hub-link-list">
          {allLinks.map((link) => (
            <li key={link.label}>
              <a href={link.href}>
                <span className="hub-link-label">{link.label}</span>
                <span className="hub-link-detail">{link.detail}</span>
                <span aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <footer>
        <div className="footer-brand">
          <div>
            <strong>Ocean Tide Drop AI SURFER</strong>
            <span>Ride the Wave 🌊 Grow with AI.</span>
            <span>Charleston, South Carolina</span>
            <span className="footer-greeting">🎄 Merry Christmas — thank you for riding with us. ❄</span>
          </div>
        </div>
        <div className="footer-links">
          <a href={campaignLinks[language].wave}>{t("Free AI Wave Check")}</a>
          <a href="/services">Services</a>
          <a href="/pricing">Pricing</a>
          <a href="/toolkit">AI Wave Check Toolkit</a>
          <a href="/blog/">{t("Our Journey")}</a>
          <a href="/members">{t("Members")}</a>
          <a href="tel:+18438704590">Call/Text (843) 870-4590</a>
        </div>
        <p>© 2026 Ocean Tide Drop AI SURFER. Built for the next wave.</p>
      </footer>
    </main>
  );
}
