import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { PredictiveSearchProvider } from "@shopify/hydrogen/react";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Icon } from "~/components/icon";
import Link from "~/components/link";
import { ShopifyInboxOverlayGuard } from "~/components/shopify-inbox";
import { usePredictiveSearch } from "~/hooks/use-predictive-search";
import { cn } from "~/utils/cn";
import { localizePath, resolveLocale } from "~/utils/locale";
import { PopularKeywords } from "./popular-keywords";
import { PREDICTIVE_SEARCH_SETTINGS } from "./predictive-search-query";
import { PredictiveSearchResult } from "./predictive-search-result";
import { PredictiveSearchForm } from "./search-form";

export function PredictiveSearchButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Close when navigation changes.
  useEffect(() => {
    setOpen(false);
    // oxlint-disable-next-line react/exhaustive-deps -- close when navigation changes
  }, [location]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        asChild
        className="hidden h-8 w-8 items-center justify-center focus-visible:outline-hidden lg:flex"
      >
        <button type="button" aria-label={t("search.title")}>
          <Icon name="magnifying-glass" className="h-5 w-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 z-10 bg-black/50",
            "data-[state=open]:animate-[fade-in_150ms_ease-out]",
            "data-[state=closed]:animate-[fade-out_150ms_ease-in]",
          )}
        />
        <Dialog.Content
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={cn(
            "fixed inset-x-0 top-0 z-10 bg-(--color-header-bg)",
            "data-[state=open]:animate-[enter-from-top_200ms_ease-out]",
            "data-[state=closed]:animate-[exit-to-top_200ms_ease-in]",
            "focus-visible:outline-hidden",
          )}
          aria-describedby={undefined}
        >
          <ShopifyInboxOverlayGuard />
          <VisuallyHidden.Root asChild>
            <Dialog.Title>{t("accessibility.predictiveSearch")}</Dialog.Title>
          </VisuallyHidden.Root>
          {/* Mounted with the dialog, so every open starts with fresh results.
              No debounce: a request per keystroke, earlier ones cancelled, as before. */}
          <PredictiveSearchProvider
            {...PREDICTIVE_SEARCH_SETTINGS}
            types={[...PREDICTIVE_SEARCH_SETTINGS.types]}
            debounceInMs={0}
          >
            <div className="relative pt-(--topbar-height)">
              <PredictiveSearchForm>
                {({ fetchResults, inputRef }) => (
                  <div className="mx-auto w-140 max-w-[90vw] space-y-2 py-6">
                    <div className="border-line-subtle flex items-center gap-3 rounded-lg border px-3">
                      <Icon
                        name="magnifying-glass"
                        className="h-5 w-5 shrink-0 text-gray-500"
                      />
                      <input
                        name="q"
                        type="search"
                        onChange={(e) => fetchResults(e.target.value)}
                        onFocus={(e) => fetchResults(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const query = e.currentTarget.value.trim();
                            if (query) {
                              // Client-side, like "View all results".
                              navigate(
                                localizePath(
                                  `/search?q=${encodeURIComponent(query)}`,
                                  resolveLocale(location.pathname),
                                ),
                              );
                            }
                          }
                        }}
                        placeholder={t("search.enterKeyword")}
                        ref={inputRef}
                        autoComplete="off"
                        className="h-full w-full border-none py-4 focus:ring-0 focus:outline-hidden focus-visible:outline-hidden"
                      />
                      <button
                        type="button"
                        className="shrink-0 p-1 text-gray-500"
                        aria-label={t("accessibility.clearSearch")}
                        onClick={() => {
                          if (inputRef.current) {
                            inputRef.current.value = "";
                            fetchResults("");
                          }
                        }}
                      >
                        <Icon name="x" className="h-5 w-5" />
                      </button>
                    </div>
                    <PopularKeywords
                      onKeywordClick={(keyword) => {
                        if (inputRef.current) {
                          inputRef.current.value = keyword;
                          fetchResults(keyword);
                        }
                      }}
                    />
                  </div>
                )}
              </PredictiveSearchForm>
              <PredictiveSearchResults />
            </div>
          </PredictiveSearchProvider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PredictiveSearchResults() {
  const { t } = useTranslation();
  const { results, totalResults, searchTerm } = usePredictiveSearch();
  const queries = results?.find(({ type }) => type === "queries");
  const articles = results?.find(({ type }) => type === "articles");
  const products = results?.find(({ type }) => type === "products");

  if (!totalResults) {
    return (
      <div className="absolute top-full z-10 flex w-full items-center justify-center">
        <NoResults searchTerm={searchTerm} />
      </div>
    );
  }
  return (
    <div className="absolute top-full left-1/2 z-10 flex w-fit -translate-x-1/2 items-center justify-center">
      <div className="grid max-h-[80vh] w-screen max-w-180 min-w-107.5 grid-cols-1 gap-6 overflow-y-auto rounded-b-lg bg-(--color-header-bg) p-6 lg:grid-cols-[1fr_2fr]">
        <div className="space-y-8">
          <div className="divide-line flex flex-col gap-4 divide-y">
            <PredictiveSearchResult type="queries" items={queries?.items} />
          </div>
          <div className="flex flex-col gap-4">
            <PredictiveSearchResult type="articles" items={articles?.items} />
          </div>
        </div>
        <div className="space-y-6">
          <PredictiveSearchResult
            type="products"
            items={products?.items?.slice(0, 5)}
          />
          {searchTerm && (
            <div>
              <Link
                to={`/search?q=${encodeURIComponent(searchTerm)}`}
                variant="underline"
                className="flex w-fit items-center gap-2"
              >
                <span>{t("search.viewAllResults")}</span>
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NoResults({ searchTerm }: { searchTerm: string }) {
  const { t } = useTranslation();
  if (!searchTerm) {
    return null;
  }
  return (
    <p className="bg-background shadow-header w-160 rounded-b-lg p-6">
      {t("search.noResultsShort")} <q>{searchTerm}</q>
    </p>
  );
}
