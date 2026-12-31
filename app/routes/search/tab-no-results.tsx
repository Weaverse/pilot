import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Icon } from "~/components/icon";
import type { SearchType } from "./types";

interface TabNoResultsProps {
  type: SearchType;
  searchTerm: string;
}

export function TabNoResults({ type, searchTerm }: TabNoResultsProps) {
  const { t } = useTranslation();
  const typeLabel = t(`search.types.${type}`);
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="bg-secondary mb-4 rounded-full p-4">
        <Icon name="magnifying-glass" className="text-body-subtle size-8" />
      </div>
      <h3 className="text-lg font-medium">
        {t("search.noneFound", { type: typeLabel })}
      </h3>
      <p className="text-body-subtle mt-1">
        {t("search.noneMatching", { type: typeLabel, term: searchTerm })}
      </p>
      <p className="text-body-subtle mt-2 text-sm">
        {t("search.checkSpelling")}
      </p>
    </div>
  );
}
