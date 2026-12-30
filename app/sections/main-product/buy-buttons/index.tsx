import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { useLoaderData } from "react-router";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { ProductShopPayButton } from "~/components/product/shop-pay-button";
import { useSelectedVariant } from "~/components/product/product-form";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { elementAttributes } from "~/utils/element-attributes";
import { useProductQuantity } from "../product-quantity-selector";
import { StickyATCBar } from "./sticky-atc-bar";
import { useATCVisibilityStore } from "./store";

interface ProductATCButtonsProps extends WeaverseComponentProps {
  ref: React.Ref<HTMLDivElement>;
  addToCartText: string;
  addBundleToCartText: string;
  soldOutText: string;
  showShopPayButton: boolean;
  textCasing: "none" | "uppercase" | "lowercase" | "capitalize";
  showStickyBar: boolean;
  stickyBarWidth: "full" | "narrow";
  showStickyBarImage: boolean;
  showBuyNowButton: boolean;
  buyNowText: string;
}

export default function ProductATCButtons(props: ProductATCButtonsProps) {
  const {
    ref: weaverseRef,
    addToCartText,
    addBundleToCartText,
    soldOutText,
    showShopPayButton,
    textCasing,
    showStickyBar,
    stickyBarWidth,
    showStickyBarImage,
    showBuyNowButton,
    buyNowText,
    ...rest
  } = props;
  const { product } = useLoaderData<typeof productRouteLoader>();
  const { quantity } = useProductQuantity(product?.id);
  const { setInView, setScrolledPast } = useATCVisibilityStore();
  const {
    ref: inViewRef,
    inView,
    entry,
  } = useInView({
    threshold: 0,
    // Otherwise buttons that start below the screen aren't reported at first.
    initialInView: true,
  });

  useEffect(() => {
    setInView(inView);
  }, [inView, setInView]);

  // The observer reports nothing when the page jumps over the buttons, such as
  // straight back to the top, so their position is read while the page scrolls.
  useEffect(() => {
    const buttons = entry?.target;
    if (!buttons) return;
    function updateScrolledPast() {
      const scrolledPast = (buttons?.getBoundingClientRect().bottom ?? 0) < 0;
      if (scrolledPast !== useATCVisibilityStore.getState().scrolledPast) {
        setScrolledPast(scrolledPast);
      }
    }
    updateScrolledPast();
    window.addEventListener("scroll", updateScrolledPast, { passive: true });
    return () => window.removeEventListener("scroll", updateScrolledPast);
  }, [entry, setScrolledPast]);

  const selectedVariant = useSelectedVariant(product);

  const isBundle = Boolean(product.isBundle?.requiresComponents);

  let atcButtonText = "Add to cart";
  if (selectedVariant?.availableForSale) {
    atcButtonText = isBundle ? addBundleToCartText : addToCartText;
  } else {
    atcButtonText = soldOutText;
  }

  return (
    <div {...elementAttributes(rest)} ref={weaverseRef}>
      <div ref={inViewRef} className="space-y-2">
        <AddToCartButton
          product={product}
          quantity={quantity}
          data-test="add-to-cart"
          className="w-full"
          style={{ textTransform: textCasing }}
        >
          {atcButtonText}
        </AddToCartButton>
        {showShopPayButton && selectedVariant?.availableForSale && (
          <ProductShopPayButton
            product={product}
            width="100%"
            variants={[{ id: selectedVariant.id, quantity }]}
          />
        )}
        {showStickyBar && (
          <StickyATCBar
            addToCartText={addToCartText}
            addBundleToCartText={addBundleToCartText}
            barWidth={stickyBarWidth}
            showImage={showStickyBarImage}
          />
        )}
      </div>
    </div>
  );
}

export const schema = createSchema({
  type: "mp--atc-buttons",
  title: "Buy buttons",
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [
    {
      group: "General",
      inputs: [
        {
          type: "text",
          label: "Add to cart text",
          name: "addToCartText",
          defaultValue: "Add to cart",
          placeholder: "Add to cart",
        },
        {
          type: "text",
          label: "Bundle add to cart text",
          name: "addBundleToCartText",
          defaultValue: "Add bundle to cart",
          placeholder: "Add bundle to cart",
          helpText:
            "Apply if the product is a bundled product. Learn more about <a href='https://shopify.dev/docs/apps/build/product-merchandising/bundles' target='_blank'>Shopify product bundles</a>.",
        },
        {
          type: "text",
          label: "Sold out text",
          name: "soldOutText",
          defaultValue: "Sold out",
          placeholder: "Sold out",
        },
        {
          type: "switch",
          label: "Show Shop Pay button",
          name: "showShopPayButton",
          defaultValue: true,
        },
        {
          type: "select",
          label: "Text casing",
          name: "textCasing",
          defaultValue: "uppercase",
          configs: {
            options: [
              { value: "none", label: "None" },
              { value: "uppercase", label: "UPPERCASE" },
              { value: "lowercase", label: "lowercase" },
              { value: "capitalize", label: "Capitalize" },
            ],
          },
        },
      ],
    },
    {
      group: "Sticky bar",
      inputs: [
        {
          type: "switch",
          label: "Show sticky bar",
          name: "showStickyBar",
          defaultValue: true,
          helpText:
            "Display a fixed bottom bar with the Add to Cart button when the main button scrolls out of view.",
        },
        {
          type: "select",
          label: "Bar width",
          name: "stickyBarWidth",
          defaultValue: "narrow",
          condition: (data: ProductATCButtonsProps) => data.showStickyBar,
          configs: {
            options: [
              { value: "narrow", label: "Narrow" },
              { value: "full", label: "Full width" },
            ],
          },
        },
        {
          type: "switch",
          label: "Show product image",
          name: "showStickyBarImage",
          defaultValue: true,
          condition: (data: ProductATCButtonsProps) => data.showStickyBar,
        },
        {
          type: "switch",
          label: "Show Buy Now button",
          name: "showBuyNowButton",
          defaultValue: false,
          condition: (data: ProductATCButtonsProps) => data.showStickyBar,
        },
        {
          type: "text",
          label: "Buy now text",
          name: "buyNowText",
          defaultValue: "Buy now",
          placeholder: "Buy now",
          condition: (data: ProductATCButtonsProps) =>
            data.showStickyBar && data.showBuyNowButton,
        },
      ],
    },
  ],
});
