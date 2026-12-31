import * as Popover from "@radix-ui/react-popover";
import {
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { Fragment, useState } from "react";
import ReactCountryFlag from "react-country-flag";
import { Icon } from "~/components/icon";
import { ScrollArea } from "~/components/scroll-area";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import { MarketForm } from "./market-form";
import { useCountrySelector } from "./use-country-selector";

export function HeaderCountrySelector() {
  const { t } = useTranslation();
  const { selectedLocale, groupedCountries, getRedirectUrl } =
    useCountrySelector();
  const [open, setOpen] = useState(false);
  const { countryNameDisplay } = useThemeSettings<ThemeSettings>();

  return (
    <div className="hidden items-center gap-1.5 md:flex">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="flex cursor-pointer items-center gap-2 p-1.5 outline-hidden"
            aria-label={t("accessibility.selectCountry")}
          >
            <ReactCountryFlag
              svg
              alt=""
              countryCode={selectedLocale.country}
              className="rounded-xs"
              style={{ width: "24px", height: "16px" }}
            />
            {countryNameDisplay === "full" ? (
              <>
                <span className="hidden xl:inline">{selectedLocale.label}</span>
                <span className="xl:hidden">{selectedLocale.country}</span>
              </>
            ) : (
              <span>{selectedLocale.country}</span>
            )}
            <Icon name="caret-down" className="h-3 w-3" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="center" sideOffset={8} className="z-50">
            <ScrollArea
              size="sm"
              style={{ maxHeight: 360, width: 300 }}
              rootClassName="border border-gray-300 rounded-lg bg-white py-2 shadow-lg"
            >
              {groupedCountries.map((group) => {
                const isActiveCountry =
                  group.country === selectedLocale.country;
                if (group.locales.length === 1) {
                  const locale = group.locales[0];
                  return (
                    <MarketForm
                      key={locale.pathPrefix}
                      locale={locale}
                      redirectTo={getRedirectUrl(locale)}
                      label={t("accessibility.selectMarket", {
                        country: locale.label,
                      })}
                      className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left transition hover:bg-neutral-200"
                    >
                      <ReactCountryFlag
                        svg
                        alt=""
                        countryCode={locale.country}
                        className="shrink-0 rounded-xs"
                        style={{ width: "24px", height: "16px" }}
                      />
                      <span
                        className={cn(
                          "truncate",
                          isActiveCountry && "font-medium",
                        )}
                      >
                        {locale.label}
                      </span>
                      {isActiveCountry ? (
                        <Icon
                          name="check"
                          className="ml-auto size-4 shrink-0"
                        />
                      ) : null}
                    </MarketForm>
                  );
                }

                return (
                  <div key={group.country} className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <ReactCountryFlag
                        svg
                        alt=""
                        countryCode={group.country}
                        className="shrink-0 rounded-xs"
                        style={{ width: "24px", height: "16px" }}
                      />
                      <span
                        className={cn(
                          "truncate",
                          isActiveCountry && "font-medium",
                        )}
                      >
                        {group.label}
                      </span>
                      {isActiveCountry ? (
                        <Icon
                          name="check"
                          className="ml-auto size-4 shrink-0"
                        />
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 pl-8">
                      {group.locales.map((locale, i) => {
                        const isSelected =
                          locale.pathPrefix === selectedLocale.pathPrefix;
                        return (
                          <Fragment key={locale.pathPrefix}>
                            {i > 0 ? (
                              <span
                                aria-hidden
                                className="h-3.5 w-px bg-neutral-300"
                              />
                            ) : null}
                            <MarketForm
                              locale={locale}
                              redirectTo={getRedirectUrl(locale)}
                              label={t("accessibility.selectMarketLanguage", {
                                country: locale.label,
                                language: locale.languageLabel,
                              })}
                              className={cn(
                                "cursor-pointer underline-offset-4 transition",
                                isSelected
                                  ? "font-medium text-neutral-900 underline"
                                  : "text-neutral-500 hover:text-neutral-900 hover:underline",
                              )}
                            >
                              {locale.languageLabel}
                            </MarketForm>
                          </Fragment>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </ScrollArea>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <div className="h-4 w-1 border-l border-gray-300" />
    </div>
  );
}
