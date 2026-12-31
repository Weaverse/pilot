import { gql } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import invariant from "tiny-invariant";
import { seoPayload } from "~/.server/seo";
import { BreadCrumb } from "~/components/breadcrumb";
import Link from "~/components/link";
import { Section } from "~/components/section";
import { CACHE_DEFAULT, routeHeaders } from "~/utils/cache";
import { unwrapStorefront } from "~/utils/storefront";
import { getRequestUrl } from "~/utils/request-url";

export const headers = routeHeaders;

export async function loader({ request, params, context }: LoaderFunctionArgs) {
  invariant(params.policyHandle, "Missing policy handle");

  const policyName = params.policyHandle.replace(
    /-([a-z])/g,
    (_: unknown, m1: string) => m1.toUpperCase(),
  ) as "privacyPolicy" | "shippingPolicy" | "termsOfService" | "refundPolicy";

  const data = unwrapStorefront(
    await context.storefront.graphql(POLICY_CONTENT_QUERY, {
      variables: {
        privacyPolicy: false,
        shippingPolicy: false,
        termsOfService: false,
        refundPolicy: false,
        [policyName]: true,
      },
      cache: CACHE_DEFAULT,
    }),
  );

  invariant(data, "No data returned from Shopify API");
  const policy = data.shop?.[policyName];

  if (!policy) {
    throw new Response(null, { status: 404 });
  }

  const seo = seoPayload.policy({ policy, url: getRequestUrl(request).href });

  return { policy, seo };
}

export default function Policies() {
  const { t } = useTranslation();
  const { policy } = useLoaderData<typeof loader>();

  return (
    <Section verticalPadding="medium" width="fixed">
      <BreadCrumb page={t("navigation.policies")} className="mb-4" />
      <h4 className="mb-4 font-medium">{t("navigation.policies")}</h4>
      <Link variant="underline" to="/policies">
        &larr; {t("navigation.backToPolicies")}
      </Link>
      <div className="mt-8 lg:mt-20">
        <div
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: policy.body }}
          className="prose"
        />
      </div>
    </Section>
  );
}

const POLICY_CONTENT_QUERY = gql(`
  fragment PolicyHandle on ShopPolicy {
    body
    handle
    id
    title
    url
  }

  query PoliciesHandle(
    $language: LanguageCode
    $privacyPolicy: Boolean!
    $shippingPolicy: Boolean!
    $termsOfService: Boolean!
    $refundPolicy: Boolean!
  ) @inContext(language: $language) {
    shop {
      privacyPolicy @include(if: $privacyPolicy) {
        ...PolicyHandle
      }
      shippingPolicy @include(if: $shippingPolicy) {
        ...PolicyHandle
      }
      termsOfService @include(if: $termsOfService) {
        ...PolicyHandle
      }
      refundPolicy @include(if: $refundPolicy) {
        ...PolicyHandle
      }
    }
  }
`);
