import { Prose } from "~/components/prose";
import { ShopifyImage } from "~/components/shopify-image";
import {
  getThemeElementProps,
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { cva } from "class-variance-authority";
import { useShopMenu } from "~/hooks/use-shop-menu";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import { FooterCountrySelector } from "../country-selector/footer-country-selector";
import { FooterMenu } from "../menu/footer-menu";
import { NewsletterForm } from "./newsletter-form";
import { PaymentMethods } from "./payment-methods";
import { SocialLinks } from "./social-links";
import { StoreInfo } from "./store-info";
import { footerSettings } from "~/weaverse/settings/footer";

const footerVariants = cva("", {
  variants: {
    width: {
      full: "",
      stretch: "",
      fixed: "mx-auto max-w-(--page-width)",
    },
    padding: {
      full: "",
      stretch: "px-3 md:px-10 lg:px-16",
      fixed: "mx-auto px-3 md:px-4 lg:px-6",
    },
  },
});

export function Footer() {
  const { shopName } = useShopMenu();
  const {
    footerWidth,
    socialFacebook,
    socialInstagram,
    socialLinkedIn,
    socialX,
    footerLogoData,
    footerLogoWidth,
    footerLargeWordmark,
    newsletterInputWidth,
    showPaymentMethods,
    showAmazonPay,
    showPayPal,
    showKlarna,
    showGooglePay,
    showApplePay,
    showJCB,
    showAmericanExpress,
    showVisa,
    showMastercard,
    showDiners,
    showDiscover,
    showAlipay,
  } = useThemeSettings<ThemeSettings>();
  const { t } = useTranslation();

  return (
    <footer
      {...getThemeElementProps(footerSettings.group)}
      className={cn(
        "w-full bg-(--color-footer-bg) pt-9 text-(--color-footer-text) lg:pt-16",
        footerVariants({ padding: footerWidth }),
      )}
    >
      <div
        className={cn("h-full w-full", footerVariants({ width: footerWidth }))}
      >
        {/* Covers the wordmark, which waits at the bottom of the screen until
            this scrolls up and uncovers it. */}
        <div className="relative z-1 space-y-9 bg-(--color-footer-bg)">
          <div className="space-y-2 lg:space-y-9">
            <div className="grid w-full gap-8 lg:grid-cols-3">
              <div className="flex flex-col gap-6">
                {footerLogoData ? (
                  <div className="relative" style={{ width: footerLogoWidth }}>
                    <ShopifyImage
                      data={footerLogoData}
                      sizes="auto"
                      width={500}
                      className="h-full w-full object-contain object-left"
                    />
                  </div>
                ) : (
                  <h3 className="text-base font-medium uppercase">
                    {shopName}
                  </h3>
                )}
                {t("footer.bio") ? (
                  <Prose unstyled html={t("footer.bio")} />
                ) : null}
                <SocialLinks
                  socialInstagram={socialInstagram}
                  socialX={socialX}
                  socialLinkedIn={socialLinkedIn}
                  socialFacebook={socialFacebook}
                />
              </div>
              <StoreInfo
                addressTitle={t("footer.addressTitle")}
                storeAddress={t("footer.storeAddress")}
                storeEmail={t("footer.storeEmail")}
              />
              <NewsletterForm
                title={t("footer.newsletterTitle")}
                description={t("footer.newsletterDescription")}
                placeholder={t("footer.newsletterPlaceholder")}
                buttonText={t("footer.newsletterButtonText")}
                inputWidth={newsletterInputWidth}
              />
            </div>
            <FooterMenu />
          </div>
          <div className="border-line-subtle flex grid-cols-[1fr_auto_1fr] flex-col items-center justify-center gap-4 border-t py-9 lg:grid">
            <div className="flex gap-2">
              <FooterCountrySelector />
            </div>
            <p>{t("footer.copyright")}</p>
            <PaymentMethods
              showPaymentMethods={showPaymentMethods}
              showAmazonPay={showAmazonPay}
              showPayPal={showPayPal}
              showKlarna={showKlarna}
              showGooglePay={showGooglePay}
              showApplePay={showApplePay}
              showJCB={showJCB}
              showAmericanExpress={showAmericanExpress}
              showVisa={showVisa}
              showMastercard={showMastercard}
              showDiners={showDiners}
              showDiscover={showDiscover}
              showAlipay={showAlipay}
            />
          </div>
        </div>
        {footerLargeWordmark && (
          <div
            aria-hidden
            className="sticky bottom-0 pt-9 pb-6 select-none lg:pb-10"
          >
            {footerLogoData ? (
              <ShopifyImage
                data={footerLogoData}
                sizes="100vw"
                width={2000}
                alt=""
                className="h-auto w-full"
              />
            ) : (
              // `textLength` stretches the name to the full width on one line,
              // whatever its length.
              <svg viewBox="0 0 1000 160" className="w-full font-serif">
                <text
                  x="0"
                  y="140"
                  textLength="1000"
                  lengthAdjust="spacingAndGlyphs"
                  fontSize="160"
                  fill="currentColor"
                  className="uppercase"
                >
                  {shopName}
                </text>
              </svg>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
