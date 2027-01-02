import {
  createSchema,
  type WeaverseComponentProps,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";
import { Icon } from "~/components/icon";
import { Prose } from "~/components/prose";
import { ShopifyImage } from "~/components/shopify-image";
import { cn } from "~/utils/cn";
import { elementAttributes } from "~/utils/element-attributes";

let ICONS = {
  none: null,
  gift: "gift",
  tag: "tag",
  megaphone: "megaphone",
  truck: "truck",
} as const;

type IconOption = keyof typeof ICONS;

interface ProductPromoTextProps extends WeaverseComponentProps {
  text: string;
  icon: IconOption;
  customIcon: WeaverseImage;
  textColor: string;
  backgroundColor: string;
}

export default function ProductPromoText(props: ProductPromoTextProps) {
  let { text, icon, customIcon, textColor, backgroundColor, ...rest } = props;

  if (!text) {
    return null;
  }

  let iconName = ICONS[icon];

  return (
    <div
      {...elementAttributes(rest)}
      className={cn("flex items-center gap-2 rounded-md px-4 py-3 font-medium")}
      style={{ color: textColor, backgroundColor }}
    >
      {customIcon?.url ? (
        <ShopifyImage
          data={customIcon}
          width={20}
          height={20}
          className="size-5 shrink-0 object-contain"
        />
      ) : iconName ? (
        <Icon name={iconName} className="size-5 shrink-0" />
      ) : null}
      <Prose unstyled html={text} />
    </div>
  );
}

export let schema = createSchema({
  type: "mp--promo-text",
  title: "Promo text",
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [
    {
      group: "General",
      inputs: [
        {
          type: "richtext",
          label: "Text",
          name: "text",
          defaultValue: "Holidays Sale: Up To 20% OFF Sitewide!",
          placeholder: "Enter promotion text...",
        },
        {
          type: "select",
          label: "Icon",
          name: "icon",
          configs: {
            options: [
              { value: "none", label: "None" },
              { value: "gift", label: "Gift" },
              { value: "tag", label: "Tag" },
              { value: "megaphone", label: "Megaphone" },
              { value: "truck", label: "Truck" },
            ],
          },
          defaultValue: "gift",
        },
        {
          type: "image",
          label: "Custom icon",
          name: "customIcon",
          helpText: "Upload a custom image to override the default icon.",
        },
        {
          type: "color",
          label: "Text color",
          name: "textColor",
        },
        {
          type: "color",
          label: "Background color",
          name: "backgroundColor",
          defaultValue: "#f5e1e7",
        },
      ],
    },
  ],
});
