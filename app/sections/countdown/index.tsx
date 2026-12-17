import {
  createSchema,
  IMAGES_PLACEHOLDERS,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { backgroundInputs } from "~/components/background-image";
import { overlayInputs } from "~/components/overlay";
import type { SectionProps } from "~/components/section";
import { Section } from "~/components/section";

const variants = cva("flex flex-col px-4 sm:px-16 [&_.paragraph]:mx-[unset]", {
  variants: {
    alignment: {
      left: "items-start [&_.countdown--timer]:-ml-4 [&_.paragraph]:text-left",
      center: "items-center [&_.paragraph]:text-center",
      right: "items-end [&_.countdown--timer]:-mr-4 [&_.paragraph]:text-right",
    },
  },
});

interface CountdownProps extends VariantProps<typeof variants>, SectionProps {}

function Countdown(props: CountdownProps) {
  const { children, alignment, ...rest } = props;
  return (
    <Section {...rest} containerClassName={variants({ alignment })}>
      {children}
    </Section>
  );
}

export default Countdown;

export const schema = createSchema({
  type: "countdown",
  title: "Countdown",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/countdown.v2.webp?v=1797482863",
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "width",
          label: "Content width",
          configs: {
            options: [
              { value: "full", label: "Full page" },
              { value: "stretch", label: "Stretch" },
              { value: "fixed", label: "Fixed" },
            ],
          },
          defaultValue: "fixed",
        },
        {
          type: "toggle-group",
          name: "alignment",
          label: "Alignment",
          configs: {
            options: [
              { value: "left", label: "Left", icon: "align-start-vertical" },
              {
                value: "center",
                label: "Center",
                icon: "align-center-vertical",
              },
              { value: "right", label: "Right", icon: "align-end-vertical" },
            ],
          },
          defaultValue: "center",
        },
        {
          type: "range",
          name: "gap",
          label: "Items spacing",
          configs: {
            min: 0,
            max: 60,
            step: 4,
            unit: "px",
          },
          defaultValue: 20,
        },
        {
          type: "select",
          name: "verticalPadding",
          label: "Vertical padding",
          configs: {
            options: [
              { value: "none", label: "None" },
              { value: "small", label: "Small" },
              { value: "medium", label: "Medium" },
              { value: "large", label: "Large" },
            ],
          },
          defaultValue: "medium",
        },
      ],
    },
    { group: "Background", inputs: backgroundInputs },
    { group: "Overlay", inputs: overlayInputs },
  ],
  childTypes: ["heading", "subheading", "countdown--timer", "button"],
  presets: {
    backgroundImage: IMAGES_PLACEHOLDERS.banner_2,
    width: "stretch",
    enableOverlay: true,
    overlayOpacity: 40,
    verticalPadding: "large",
    children: [
      {
        type: "heading",
        content: "Sale ends in",
        color: "white",
      },
      {
        type: "paragraph",
        content: "Use this timer to create urgency and boost sales.",
        width: "full",
        color: "white",
      },
      {
        type: "countdown--timer",
        textColor: "white",
      },
      {
        type: "button",
        text: "Shop now",
        variant: "custom",
        backgroundColor: "#00000000",
        textColor: "#fff",
        borderColor: "#fff",
        backgroundColorHover: "#fff",
        textColorHover: "#000",
        borderColorHover: "#fff",
      },
    ],
  },
});
