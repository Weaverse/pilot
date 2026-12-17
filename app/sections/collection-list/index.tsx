import { createSchema } from "@weaverse/hydrogen/react-router";
import { layoutInputs, Section, type SectionProps } from "~/components/section";

interface CollectionListProps extends SectionProps {}

function CollectionList(props: CollectionListProps) {
  const { children, ...rest } = props;
  return <Section {...rest}>{children}</Section>;
}

export default CollectionList;

export const schema = createSchema({
  type: "collection-list",
  title: "Collection list",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/collection-list.v2.webp?v=1797482863",
  limit: 1,
  childTypes: ["subheading", "heading", "paragraph", "collections-items"],
  enabled: ({ page }) => page.type === "COLLECTION_LIST",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs,
    },
  ],
  presets: {
    gap: 60,
    children: [
      {
        type: "heading",
        content: "Collections",
      },
      {
        type: "collections-items",
        prevButtonText: "↑ Load previous",
        nextButtonText: "Load more ↓",
        imageAspectRatio: "adapt",
        enableOverlay: true,
        overlayColor: "#000",
        overlayOpacity: 30,
      },
    ],
  },
});
