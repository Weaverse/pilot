import { useTranslation } from "@weaverse/hydrogen/react-router";
import { cn } from "~/utils/cn";
import type { SearchCounts, SearchType } from "./types";

interface SearchTabsProps {
  counts: SearchCounts;
  activeTab: SearchType;
  onTabChange: (type: SearchType) => void;
}

const TABS: SearchType[] = ["products", "articles", "pages", "collections"];

export function SearchTabs({
  counts,
  activeTab,
  onTabChange,
}: SearchTabsProps) {
  const { t } = useTranslation();
  return (
    <div className="border-line-subtle border-b">
      <div className="hidden-scroll flex gap-8 overflow-x-auto overflow-y-hidden">
        {TABS.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onTabChange(type)}
            className={cn(
              "relative cursor-pointer py-3 font-medium transition-colors",
              activeTab === type
                ? "text-foreground"
                : "text-body-subtle hover:text-foreground",
            )}
          >
            <span className="inline-block first-letter:uppercase">
              {t(`search.types.${type}`)}
            </span>
            <span
              className={cn(
                "ml-1.5",
                activeTab === type ? "text-foreground" : "text-body-subtle",
              )}
            >
              ({counts[type]})
            </span>
            {activeTab === type && (
              <span className="bg-foreground absolute right-0 bottom-0 left-0 h-0.5" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
