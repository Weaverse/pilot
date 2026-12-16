import { createSchema } from "@weaverse/hydrogen/react-router";
import type { SectionProps } from "~/components/section";
import { Section, sectionSettings } from "~/components/section";

interface ColumnsWithImagesProps extends SectionProps {}

function ColumnsWithImages(props: ColumnsWithImagesProps) {
  const { children, ...rest } = props;
  return <Section {...rest}>{children}</Section>;
}

export default ColumnsWithImages;

export const schema = createSchema({
  type: "columns-with-images",
  title: "Columns with images",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/columns-with-images.v1.webp?v=1797395912",
  settings: sectionSettings,
  childTypes: [
    "columns-with-images--items",
    "subheading",
    "heading",
    "paragraph",
  ],
  presets: {
    gap: 48,
    children: [
      {
        type: "heading",
        content: "Columns with images",
      },
      {
        type: "columns-with-images--items",
      },
    ],
  },
});
