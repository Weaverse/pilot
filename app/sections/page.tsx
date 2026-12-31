import { createSchema, useTranslation } from "@weaverse/hydrogen/react-router";
import { useLoaderData } from "react-router";
import { Link } from "~/components/link";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import type { PageDetailsQuery } from "~/routes/pages/regular-page";

interface PageProps extends SectionProps {}

export default function Page(props: PageProps) {
  const { t } = useTranslation();
  const { ...rest } = props;
  const { page } = useLoaderData<PageDetailsQuery>();

  if (page) {
    return (
      <Section {...rest}>
        <div className="text-body-subtle mb-4 flex items-center justify-center gap-2">
          <Link to="/" className="underline-offset-4 hover:underline">
            {t("navigation.home")}
          </Link>
          <span>/</span>
          <span>pages</span>
          <span>/</span>
          <span>{page.title}</span>
        </div>
        <h1 className="h2 mb-8 text-center md:mb-16">{page.title}</h1>
        <div className="mx-auto max-w-3xl">
          <div
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: page.body }}
            className="prose border-t border-gray-200"
          />
        </div>
      </Section>
    );
  }
  return <Section {...rest} />;
}

export const schema = createSchema({
  type: "page",
  title: "Page",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/page.v2.webp?v=1797482863",
  limit: 1,
  enabled: ({ page }) => page.type === "PAGE",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter((input) => input.name !== "gap"),
    },
  ],
});
