import {
  createSchema,
  type WeaverseComponentProps,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { Image } from "~/components/image";
import { Prose } from "~/components/prose";
import { ScrollReveal } from "~/components/scroll-reveal";
import { elementAttributes } from "~/utils/element-attributes";

interface TestimonialItemProps extends WeaverseComponentProps {
  heading: string;
  content: string;
  authorImage: WeaverseImage;
  authorName: string;
  authorTitle: string;
  hideOnMobile: boolean;
}

export default function TestimonialItem(props: TestimonialItemProps) {
  const {
    heading,
    content,
    authorImage,
    authorName,
    authorTitle,
    hideOnMobile,
    ...rest
  } = props;

  return (
    <ScrollReveal
      animation="slide-in"
      {...elementAttributes(rest)}
      className={clsx(hideOnMobile && "hidden sm:block")}
    >
      <figure className="rounded-md bg-gray-50 p-6">
        <blockquote>
          <h4 className="text-xl md:text-2xl md:leading-[1.3]">{heading}</h4>
          <Prose
            as="p"
            unstyled
            html={content}
            className="my-4 text-gray-500"
          />
        </blockquote>
        <figcaption className="flex items-center space-x-3">
          {authorImage && (
            <Image
              className="h-9 w-9 rounded-lg"
              data={
                typeof authorImage === "object"
                  ? authorImage
                  : { url: authorImage, altText: authorName }
              }
              alt={authorName}
              width={36}
              sizes="auto"
            />
          )}
          <div className="space-y-0.5">
            <div className="font-medium">{authorName}</div>
            <div className="text-sm text-gray-500">{authorTitle}</div>
          </div>
        </figcaption>
      </figure>
    </ScrollReveal>
  );
}

export const schema = createSchema({
  type: "testimonial--item",
  title: "Testimonial",
  label: (data: TestimonialItemProps) => data.heading,
  settings: [
    {
      group: "Testimonial",
      inputs: [
        {
          type: "text",
          name: "heading",
          label: "Heading",
          defaultValue: "Reliable international shipping",
          placeholder: "Testimonial heading",
        },
        {
          type: "textarea",
          name: "content",
          label: "Content",
          defaultValue: `I've ordered to multiple countries without issue. Their calculated duties/taxes and import fees make international delivery transparent.`,
          placeholder: "Testimonial content",
        },
        {
          type: "image",
          name: "authorImage",
          label: "Author image",
        },
        {
          type: "text",
          name: "authorName",
          label: "Author Name",
          defaultValue: "Emma Thomas",
          placeholder: "Author name",
        },
        {
          type: "text",
          name: "authorTitle",
          label: "Author Title",
          defaultValue: "International Customer",
          placeholder: "Author title",
        },
        {
          type: "switch",
          label: "Hide on Mobile",
          name: "hideOnMobile",
          defaultValue: false,
        },
      ],
    },
  ],
});
