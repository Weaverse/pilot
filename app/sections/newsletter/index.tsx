import { createSchema } from "@weaverse/hydrogen/react-router";
import type { SectionProps } from "~/components/section";
import { Section, sectionSettings } from "~/components/section";

interface NewsLetterProps extends SectionProps {}

function NewsLetter(props: NewsLetterProps) {
  const { children, ...rest } = props;
  return <Section {...rest}>{children}</Section>;
}

export default NewsLetter;

export const schema = createSchema({
  type: "newsletter",
  title: "Newsletter",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/newsletter.v1.webp?v=1797395912",
  settings: sectionSettings,
  childTypes: ["subheading", "heading", "paragraph", "newsletter-form"],
  presets: {
    gap: 20,
    children: [
      {
        type: "heading",
        content: "SIGN UP & SAVE 15%",
      },
      {
        type: "paragraph",
        content:
          "Subscribe to get special offers, free giveaways, and once-in-a-lifetime deals.",
      },
      { type: "newsletter-form" },
    ],
  },
});
