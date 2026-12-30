import { ArticleCard } from "~/sections/blogs";
import type { ArticleSearchResult } from "./types";

interface ArticlesGridProps {
  articles: ArticleSearchResult[];
}

export function ArticlesGrid({ articles }: ArticlesGridProps) {
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <ArticleCard
          key={article.id}
          blogHandle={article.blog.handle}
          article={article}
          trackingParameters={article.trackingParameters}
          showAuthor={false}
          showExcerpt={true}
          showDate={true}
          showReadmore={true}
          imageAspectRatio="16/9"
        />
      ))}
    </div>
  );
}
