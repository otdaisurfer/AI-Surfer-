import { Link } from "react-router-dom";

export default function SiteLogoHeader() {
  return (
    <header
      aria-label="Ocean Tide Drop AI Surfer brand"
      style={styles.header}
    >
      <Link to="/" aria-label="Ocean Tide Drop AI Surfer home" style={styles.link}>
        <img
          src="/images/brand/ai-surfer-christmas.svg"
          alt="Ocean Tide Drop AI Surfer"
          width={160}
          height={64}
          data-site-emblem="true"
          style={styles.emblem}
        />
      </Link>
      <nav aria-label="Contact" style={styles.nav}>
        <Link to="/pricing" style={styles.navLink}>Pricing</Link>
        <Link to="/contact" style={styles.navLink}>Contact</Link>
        <a href="tel:8438704590" style={styles.navLink}>Call/Text (843) 870-4590</a>
      </nav>
    </header>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    position: "relative",
    zIndex: 60,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    width: "100%",
    padding: "8px 16px",
    boxSizing: "border-box",
    background: "var(--christmas-header, #020305)",
    borderBottom: "1px solid rgba(103, 232, 249, .22)",
  },
  link: {
    display: "block",
    width: 120,
    lineHeight: 0,
  },
  emblem: {
    display: "block",
    width: "100%",
    maxHeight: 56,
    height: "auto",
    objectFit: "contain",
  },
  nav: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px 16px",
    alignItems: "center",
  },
  navLink: {
    color: "#e0f2fe",
    fontSize: 14,
    fontWeight: 700,
    textDecoration: "none",
  },
};
