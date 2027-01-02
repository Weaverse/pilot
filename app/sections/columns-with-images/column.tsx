import {
  createSchema,
  type WeaverseComponentProps,
  IMAGES_PLACEHOLDERS,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { Image } from "~/components/image";
import Link, { type LinkProps, linkContentInputs } from "~/components/link";
import { Prose } from "~/components/prose";
import { ScrollReveal } from "~/components/scroll-reveal";
import type { ImageAspectRatio } from "~/types/others";
import { cn } from "~/utils/cn";
import { elementAttributes } from "~/utils/element-attributes";
import { calculateAspectRatio } from "~/utils/image";
import { imageOrPlaceholder } from "~/utils/placeholder";

const variants = cva("", {
  variants: {
    size: {
      large: "col-span-6",
      medium: "col-span-4",
    },
    hideOnMobile: {
      true: "hidden sm:block",
      false: "",
    },
  },
});

interface ColumnWithImageItemProps
  extends
    VariantProps<typeof variants>,
    Pick<LinkProps, "variant" | "text" | "to">,
    WeaverseComponentProps {
  imageSrc: WeaverseImage;
  imageAspectRatio: ImageAspectRatio;
  heading: string;
  content: string;
}

function ColumnWithImageItem(props: ColumnWithImageItemProps) {
  const {
    imageSrc,
    imageAspectRatio,
    heading,
    content,
    text,
    to,
    variant,
    hideOnMobile,
    size,
    ...rest
  } = props;
  const image = imageOrPlaceholder(imageSrc);

  return (
    <ScrollReveal
      animation="clip-up"
      {...elementAttributes(rest)}
      className={cn(variants({ size, hideOnMobile }))}
    >
      <Image
        data={image}
        sizes="auto"
        className="h-auto rounded-md"
        aspectRatio={calculateAspectRatio(image, imageAspectRatio)}
      />
      <div className="mt-6 w-full space-y-3.5 text-center">
        {heading && <h6>{heading}</h6>}
        {content && <Prose as="p" unstyled html={content} />}
        {text && (
          <Link variant={variant} to={to}>
            {text}
          </Link>
        )}
      </div>
    </ScrollReveal>
  );
}

export default ColumnWithImageItem;

export const schema = createSchema({
  type: "column-with-image--item",
  title: "Column",
  label: (data: ColumnWithImageItemProps) => data.heading,
  settings: [
    {
      group: "Column",
      inputs: [
        {
          type: "select",
          name: "size",
          label: "Column size",
          configs: {
            options: [
              {
                label: "Large",
                value: "large",
              },
              {
                label: "Medium",
                value: "medium",
              },
            ],
          },
          defaultValue: "medium",
        },
        {
          type: "switch",
          label: "Hide on Mobile",
          name: "hideOnMobile",
          defaultValue: false,
        },
        {
          type: "heading",
          label: "Image",
        },
        {
          type: "image",
          name: "imageSrc",
          label: "Image",
        },
        {
          type: "select",
          name: "imageAspectRatio",
          label: "Image aspect ratio",
          defaultValue: "adapt",
          configs: {
            options: [
              { value: "adapt", label: "Adapt to image" },
              { value: "1/1", label: "Square (1/1)" },
              { value: "3/4", label: "Portrait (3/4)" },
              { value: "4/3", label: "Landscape (4/3)" },
              { value: "16/9", label: "Widescreen (16/9)" },
            ],
          },
          helpText:
            'Learn more about image <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio" target="_blank" rel="noopener noreferrer">aspect ratio</a> property.',
        },
        {
          type: "heading",
          label: "Content",
        },
        {
          type: "text",
          name: "heading",
          label: "Heading",
          placeholder: "Example heading",
          defaultValue: "Example heading",
        },
        {
          type: "richtext",
          label: "Description",
          name: "content",
          placeholder:
            "Use this section to promote content throughout every page of your site. Add images for further impact.",
          defaultValue:
            "Use this section to promote content throughout every page of your site. Add images for further impact.",
        },

        {
          type: "heading",
          label: "Button (optional)",
        },
        ...linkContentInputs,
      ],
    },
  ],
  presets: {
    imageSrc: IMAGES_PLACEHOLDERS.product_4,
  },
});
