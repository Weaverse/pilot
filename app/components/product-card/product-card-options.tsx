import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { Button } from "~/components/button";
import { Link } from "~/components/link";
import { RevealUnderline } from "~/components/reveal-underline";
import { ShopifyImage } from "~/components/shopify-image";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/tooltip";
import type {
  ProductCardFragment,
  ProductVariantFragment,
} from "~/graphql/fragments";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import { isLightColor, isValidColor } from "~/utils/misc";
import { isOptionIn, isSameOption, OPTIONS_AS_SWATCH } from "~/utils/product";
import { withTrackingParams } from "~/utils/search-tracking";

export function ProductCardOptions({
  product,
  selectedVariant,
  setSelectedVariant,
  className,
  trackingParameters,
}: {
  product: ProductCardFragment;
  selectedVariant: ProductVariantFragment;
  setSelectedVariant: (variant: ProductVariantFragment) => void;
  className?: string;
  trackingParameters?: string | null;
}) {
  const { pcardShowOptionValues, pcardOptionToShow, pcardMaxOptionValues } =
    useThemeSettings<ThemeSettings>();
  const { handle, options } = product;
  const option = findOption(options, pcardOptionToShow);
  const { optionValues } = option || {};
  const restCount = optionValues?.length - pcardMaxOptionValues;

  if (!(pcardShowOptionValues && optionValues?.length)) {
    return null;
  }

  let selectedValue = "";
  if (selectedVariant) {
    selectedValue = selectedVariant.selectedOptions?.find(
      ({ name }) => name === option?.name,
    )?.value;
  }
  const asSwatch = isOptionIn(OPTIONS_AS_SWATCH, pcardOptionToShow);

  return (
    <div className={cn("flex flex-wrap items-center gap-1 pt-1", className)}>
      {optionValues
        .slice(0, pcardMaxOptionValues)
        .map(({ name, swatch, firstSelectableVariant }) => {
          const swatchColor = swatch?.color || name;
          // No swatch image and no valid color (a translated `Schwarz`):
          // show the name instead of an empty circle.
          const hasSwatch =
            Boolean(swatch?.image?.previewImage) || isValidColor(swatchColor);
          if (asSwatch && hasSwatch) {
            return (
              <Tooltip key={name}>
                <TooltipTrigger>
                  <button
                    type="button"
                    aria-label={name}
                    className={cn(
                      "flex aspect-square size-4.5 rounded-full",
                      "border border-transparent transition-all",
                      selectedValue === name ? "border-gray-800 p-0.5" : "p-0",
                    )}
                    onClick={() => {
                      setSelectedVariant(firstSelectableVariant);
                    }}
                  >
                    {swatch?.image?.previewImage ? (
                      <ShopifyImage
                        data={swatch.image.previewImage}
                        className="h-full w-full rounded-full object-cover object-center"
                        width={200}
                        sizes="auto"
                      />
                    ) : (
                      <span
                        className={clsx(
                          "inline-block h-full w-full rounded-full text-[0px]",
                          isLightColor(swatchColor) &&
                            "border-line-subtle border",
                        )}
                        style={{ backgroundColor: swatchColor }}
                      >
                        {name}
                      </span>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent sideOffset={6}>{name}</TooltipContent>
              </Tooltip>
            );
          }
          return (
            <Button
              key={name}
              variant="outline"
              animate={false}
              className={clsx(
                "border-line-subtle border px-2 py-1 text-center text-sm transition-colors",
                selectedValue === name &&
                  "border-body bg-body text-body-inverse",
              )}
              onClick={() => {
                setSelectedVariant(firstSelectableVariant);
              }}
            >
              {name}
            </Button>
          );
        })}
      {restCount > 0 && (
        <Link
          to={`/products/${handle}${withTrackingParams(trackingParameters)}`}
          className="mt-1 pl-0.5"
        >
          <RevealUnderline>+{restCount}</RevealUnderline>
        </Link>
      )}
    </div>
  );
}

/**
 * The option the "Option to show" setting names: an exact match first, then the
 * same option under a translated name (`Color` finds `Farbe`).
 */
function findOption<T extends { name: string }>(options: T[], name: string) {
  return (
    options.find((option) => option.name === name) ||
    options.find((option) => isSameOption(option.name, name))
  );
}
