import { withWeaverse } from "@weaverse/hydrogen/react-router";
import { TooltipProvider } from "~/components/tooltip";
import { useJudgemeStore } from "~/sections/judgeme-reviews/store";
import { ProductProvider } from "~/components/product/product-form";
import { CollectionBrowseProvider } from "~/components/product-grid/collection-browse";
import { CartProvider } from "~/components/cart/cart-store";
import { WeaverseContent } from "~/weaverse";
import { components } from "~/weaverse/components";

/** The page inside the providers `root.tsx` gives it. */
const Page = withWeaverse(WeaverseContent);

/** One bundle, so the page and its providers share the same contexts. */
export {
  CartProvider,
  CollectionBrowseProvider,
  components,
  ProductProvider,
  TooltipProvider,
  useJudgemeStore,
  Page,
};
