import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { useContext, useId } from "react";
import { ProductCard } from "~/components/product-card";
import { ProductCardPlaceholder } from "~/components/product-card/placeholder";
import { Swimlane } from "~/components/swimlane";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import { elementAttributes } from "~/utils/element-attributes";
import { PLACEHOLDER_PRODUCTS } from "~/utils/placeholder";
import {
  type FeaturedProductsLoaderData,
  type FeaturedProductsSectionData,
  loader as featuredProductsLoader,
  productSelectionInputs,
} from "../featured-products";
import { TabGroupContext } from "./index";

interface TabProps
  extends
    WeaverseComponentProps<FeaturedProductsLoaderData>,
    FeaturedProductsSectionData {
  ref?: React.Ref<HTMLLabelElement>;
  label: string;
}

export default function Tab(props: TabProps) {
  let {
    ref,
    label,
    loaderData,
    // Read by the loader only; kept off the DOM.
    selectionMethod: _selectionMethod,
    collection: _collection,
    products: _products,
    ...rest
  } = props;
  let group = useContext(TabGroupContext);
  let id = useId();
  let isDesignMode = useWeaverseStudioCheck();

  // An empty tab would open first and hide the ones that have products.
  if (loaderData?.isPlaceholder && !isDesignMode) {
    return null;
  }

  // Three siblings in the section's flex row: radio, label (the tab, which
  // Studio selects) and panel.
  return (
    <>
      <input type="radio" name={group} id={id} className="peer sr-only" />
      <label
        ref={ref}
        {...elementAttributes(rest)}
        htmlFor={id}
        className="hover:text-body cursor-pointer pb-2 text-sm tracking-[0.15em] uppercase transition-colors peer-focus-visible:outline md:text-base"
      >
        {label}
      </label>
      <div className="tab-panel">
        <Swimlane withArrows={false} className="gap-4">
          {loaderData?.isPlaceholder &&
            PLACEHOLDER_PRODUCTS.map((product) => (
              <ProductCardPlaceholder
                key={product.image}
                product={product}
                className="w-80 shrink-0 snap-start"
              />
            ))}
          {loaderData?.products?.nodes?.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              className="w-80 snap-start"
            />
          ))}
        </Swimlane>
      </div>
    </>
  );
}

export const loader = featuredProductsLoader;

export const schema = createSchema({
  type: "tabbed-products--tab",
  title: "Tab",
  label: (data: TabProps) => data.label,
  settings: [
    {
      group: "Tab",
      inputs: [
        { type: "text", name: "label", label: "Label", defaultValue: "Tab" },
        ...productSelectionInputs,
      ],
    },
  ],
  presets: { label: "Tab", selectionMethod: "manual" },
});
