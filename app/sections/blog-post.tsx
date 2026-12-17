import { createSchema, isBrowser } from "@weaverse/hydrogen/react-router";
import { useLoaderData, useRouteLoaderData } from "react-router";
import {
  FacebookShareButton,
  PinterestShareButton,
  XShareButton,
} from "react-share";
import { Icon } from "~/components/icon";
import { Image } from "~/components/image";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import type { RootLoader } from "~/root";
import type { ArticleQuery } from "~/routes/blogs/article";

interface BlogPostProps extends SectionProps {
  showTags: boolean;
  showShareButtons: boolean;
}

export default function BlogPost(props: BlogPostProps) {
  const { showTags, showShareButtons, ...rest } = props;
  const { layout } = useRouteLoaderData<RootLoader>("root");
  const { article, blog, formattedDate } = useLoaderData<{
    article: ArticleQuery["blog"]["articleByHandle"];
    blog: ArticleQuery["blog"];
    formattedDate: string;
  }>();
  const { title, handle, image, contentHtml, author, tags } = article;
  if (article) {
    let domain = layout.shop.primaryDomain.url;
    if (isBrowser) {
      const origin = window.location.origin;
      if (!origin.includes("localhost")) {
        domain = origin;
      }
    }
    const { handle: blogHandle } = blog;
    const articleUrl = `${domain}/blogs/${blogHandle}/${handle}`;
    return (
      <Section {...rest}>
        {image && (
          <div className="h-130">
            <Image data={image} sizes="90vw" />
          </div>
        )}
        <div className="space-y-5 py-4 text-center lg:py-16">
          <div className="text-body-subtle">{formattedDate}</div>
          <h1 className="h3 leading-tight!">{title}</h1>
          {author?.name && (
            <div className="font-medium uppercase">
              by <span>{author.name}</span>
            </div>
          )}
        </div>
        <div className="border-line-subtle mx-auto w-1/3 border-t" />
        <article className="mx-auto py-4 lg:max-w-5xl lg:py-10">
          <div className="mx-auto space-y-8 md:space-y-16">
            <div
              className="prose"
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
            <div className="border-line-subtle mx-auto w-1/3 border-t" />
            <div className="flex flex-col items-center justify-between gap-2 md:flex-row">
              {showShareButtons && (
                <div className="flex items-center gap-2">
                  <strong>Share:</strong>
                  <FacebookShareButton url={articleUrl}>
                    <Icon name="facebook-logo" size={24} />
                  </FacebookShareButton>
                  <PinterestShareButton url={articleUrl} media={image?.url}>
                    <Icon name="pinterest-logo" size={24} />
                  </PinterestShareButton>
                  <XShareButton url={articleUrl} text={title}>
                    <Icon name="x-logo" size={24} />
                  </XShareButton>
                </div>
              )}
              {showTags && tags?.length > 0 && (
                <div>
                  <strong>Tags:</strong>
                  <span className="ml-2">{tags.join(", ")}</span>
                </div>
              )}
            </div>
          </div>
        </article>
      </Section>
    );
  }
  return <Section {...rest} />;
}

export const schema = createSchema({
  type: "blog-post",
  title: "Blog post",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/blog-post.v2.webp?v=1797482863",
  limit: 1,
  enabled: ({ page }) => page.type === "ARTICLE",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs,
    },
    {
      group: "Article",
      inputs: [
        {
          type: "switch",
          label: "Show tags",
          name: "showTags",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show share buttons",
          name: "showShareButtons",
          defaultValue: true,
        },
      ],
    },
  ],
});
