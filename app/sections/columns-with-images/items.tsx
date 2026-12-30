import {
  createSchema,
  type WeaverseComponentProps,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import { elementAttributes } from "~/utils/element-attributes";

interface ColumnsWithImagesItemsProps extends WeaverseComponentProps {
  gap: number;
}

function ColumnsWithImagesItems(props: ColumnsWithImagesItemsProps) {
  const { children, gap, ...rest } = props;

  return (
    <div
      {...elementAttributes(rest)}
      className="flex flex-col sm:grid sm:grid-cols-12"
      style={{ gap: `${gap}px` }}
    >
      {children}
    </div>
  );
}

export default ColumnsWithImagesItems;

export const schema = createSchema({
  type: "columns-with-images--items",
  title: "Items",
  settings: [
    {
      group: "Items",
      inputs: [
        {
          type: "range",
          label: "Items gap",
          name: "gap",
          configs: {
            min: 16,
            max: 80,
            step: 4,
            unit: "px",
          },
          defaultValue: 40,
        },
      ],
    },
  ],
  childTypes: ["column-with-image--item"],
  presets: {
    children: [
      {
        type: "column-with-image--item",
        imageSrc: IMAGES_PLACEHOLDERS.product_1,
      },
      {
        type: "column-with-image--item",
        imageSrc: IMAGES_PLACEHOLDERS.product_2,
      },
      {
        type: "column-with-image--item",
        imageSrc: IMAGES_PLACEHOLDERS.product_3,
      },
    ],
  },
});
