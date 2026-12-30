import {
  createSchema,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import type { SectionProps } from "~/components/section";
import { Section, sectionSettings } from "~/components/section";

interface TestimonialsProps extends SectionProps {}

function Testimonials(props: TestimonialsProps) {
  const { children, ...rest } = props;

  return <Section {...rest}>{children}</Section>;
}

export default Testimonials;

/** Generic copy: a preset must not quote real people. */
const PLACEHOLDER_TESTIMONIALS = Array.from({ length: 6 }, (_, index) => ({
  type: "testimonial--item",
  authorName: "Customer name",
  authorTitle: "Verified buyer",
  authorImage: IMAGES_PLACEHOLDERS.image,
  heading: "Testimonial heading",
  content:
    "Use this text to share what a customer says about your products, your service or their experience with your store.",
  hideOnMobile: index > 1,
}));

export const schema = createSchema({
  type: "testimonials",
  title: "Testimonials",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/testimonials.v2.webp?v=1797482863",
  childTypes: ["subheading", "heading", "paragraph", "testimonials-items"],
  settings: sectionSettings,
  presets: {
    children: [
      {
        type: "heading",
        content: "Testimonials",
      },
      {
        type: "paragraph",
        content:
          "Show new customers what others think of your products and your store.",
      },
      {
        type: "testimonials-items",
        children: PLACEHOLDER_TESTIMONIALS,
      },
    ],
  },
});
