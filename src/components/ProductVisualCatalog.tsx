import { productDetailsPath } from "../pages/products/publicOffers";
import ProductVisual from "./ProductVisual";
import { PRODUCT_VISUALS } from "./productVisuals";
import "./ProductVisualCatalog.css";

export default function ProductVisualCatalog() {
  return <div className="product-visual-catalog">
    {PRODUCT_VISUALS.map(product => <a key={product.slug} href={productDetailsPath(product.slug === "aeo-geo-wave-audit" ? "aeo-wave-audit" : product.slug === "lead-leak-finder" ? "ai-lead-leak-finder" : product.slug)} className="product-visual-card">
      <ProductVisual slug={product.slug} />
      <div className="product-visual-card-copy">
        <h3>{product.name}</h3><p>{product.description}</p><span>Explore product →</span>
      </div>
    </a>)}
  </div>;
}
