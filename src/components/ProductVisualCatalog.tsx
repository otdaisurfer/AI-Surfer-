import ProductVisual from "./ProductVisual";
import { PRODUCT_VISUALS } from "./productVisuals";
import "./ProductVisualCatalog.css";

const detailSlugs: Record<string, string> = {
  "aeo-geo-wave-audit": "aeo-wave-audit",
  "lead-leak-finder": "ai-lead-leak-finder",
};

export default function ProductVisualCatalog() {
  return <div className="product-visual-catalog">
    {PRODUCT_VISUALS.map(product => <a key={product.slug} href={`/products/${detailSlugs[product.slug] ?? product.slug}`} className="product-visual-card">
      <ProductVisual slug={product.slug} />
      <div className="product-visual-card-copy">
        <h3>{product.slug === "lead-leak-finder" ? "Lead Leak Review" : product.name}</h3><p>{product.description}</p><span>Explore product →</span>
      </div>
    </a>)}
  </div>;
}
