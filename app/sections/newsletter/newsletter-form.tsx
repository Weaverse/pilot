import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { useFetcher } from "react-router";
import { Banner } from "~/components/banner";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { Prose } from "~/components/prose";
import { ScrollReveal } from "~/components/scroll-reveal";
import type { CustomerApiPlayLoad } from "~/routes/api/customer";
import { elementAttributes } from "~/utils/element-attributes";

interface NewsLetterInputProps extends WeaverseComponentProps {
  width: number;
  placeholder: string;
  buttonText: string;
  helpText: string;
  successText?: string;
}

function NewsLetterForm(props: NewsLetterInputProps) {
  const { buttonText, width, placeholder, helpText, successText, ...rest } =
    props;
  const fetcher = useFetcher();
  const { state, Form } = fetcher;
  const data = fetcher.data as CustomerApiPlayLoad;
  const submitted = state === "idle" && data;
  const { ok, errorMessage } = data || {};

  return (
    <div
      {...elementAttributes(rest)}
      className="mx-auto max-w-full"
      style={{ width }}
    >
      <ScrollReveal
        as={Form}
        method="POST"
        action="/api/customer"
        className="flex w-full items-center overflow-hidden rounded-md border"
      >
        <div className="flex grow items-center">
          <Icon
            name="envelope-simple"
            className="mr-1.5 ml-3 h-5 w-5 shrink-0"
          />
          <input
            name="email"
            type="email"
            required
            placeholder={placeholder}
            className="w-full rounded-none border-none bg-transparent py-3 pr-3 pl-1.5 leading-tight focus:ring-0 focus:outline-hidden"
          />
        </div>
        <Button
          type="submit"
          className="gap-3 rounded-none border-y-0 border-r-0"
          loading={state === "submitting"}
        >
          {buttonText}
        </Button>
      </ScrollReveal>
      {helpText && (
        <Prose
          reveal
          unstyled
          html={helpText}
          className="text-body-subtle mt-3 text-sm"
        />
      )}
      {submitted && (
        <Banner variant={ok ? "success" : "error"} className="mt-4">
          {ok ? successText : errorMessage || "Something went wrong"}
        </Banner>
      )}
    </div>
  );
}

export default NewsLetterForm;

export const schema = createSchema({
  type: "newsletter-form",
  title: "Form",
  settings: [
    {
      group: "Form",
      inputs: [
        {
          type: "range",
          name: "width",
          label: "Input width",
          configs: {
            min: 300,
            max: 600,
            step: 10,
            unit: "px",
          },
          defaultValue: 500,
        },
        {
          type: "text",
          name: "placeholder",
          label: "Placeholder",
          defaultValue: "Enter your email",
          placeholder: "Enter your email",
        },
        {
          type: "richtext",
          name: "helpText",
          label: "Help text",
          defaultValue:
            '<div>We care about the protection of your data. Read our <a href="/policies/privacy-policy" style="color: #007AFF; text-decoration: underline;">Privacy Policy</a>.</div>',
        },
        {
          type: "text",
          name: "successText",
          label: "Success message",
          placeholder: "🎉 Thank you for subscribing!",
          defaultValue: "🎉 Thank you for subscribing!",
        },
        {
          type: "text",
          name: "buttonText",
          label: "Button text",
          placeholder: "Subscribe",
          defaultValue: "Subscribe",
        },
      ],
    },
  ],
});
