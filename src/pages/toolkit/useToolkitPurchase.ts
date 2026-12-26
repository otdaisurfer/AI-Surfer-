import { useEffect } from "react";
import { initMetaPixel, trackMetaToolkitPurchase } from "../../lib/metaPixel";

export function useToolkitPurchase() {
  useEffect(() => {
    initMetaPixel();
    trackMetaToolkitPurchase();
  }, []);
}
