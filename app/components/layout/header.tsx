import {
  getThemeElementProps,
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { cva } from "class-variance-authority";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  useLocation,
  useNavigation,
  useRouteError,
  useRouteLoaderData,
} from "react-router";
import { CartDrawer } from "~/components/cart/cart-drawer";
import { Icon } from "~/components/icon";
import Link from "~/components/link";
import type { RootLoader } from "~/root";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import {
  CUSTOMER_ACCESS_TOKEN_PATH,
  customerAccountLoginPath,
} from "~/utils/customer-account";
import { delocalizePath, resolveLocale } from "~/utils/locale";
import { HeaderCountrySelector } from "./country-selector/header-country-selector";
import { Logo } from "./logo";
import { DesktopMenu } from "./menu/desktop-menu";
import { MobileMenu } from "./menu/mobile-menu";
import { PredictiveSearchButton } from "./predictive-search";
import { headerSettings } from "~/weaverse/settings/header";

const variants = cva("", {
  variants: {
    width: {
      full: "w-full",
      stretch: "w-full",
      fixed: "mx-auto w-full max-w-(--page-width)",
    },
    padding: {
      full: "",
      stretch: "px-3 md:px-10 lg:px-16",
      fixed: "mx-auto px-3 md:px-4 lg:px-6",
    },
  },
});

const STOREFRONT_WEB_COMPONENTS_SRC =
  "https://cdn.shopify.com/storefront/web-components.js";
const ACCOUNT_WEB_COMPONENTS_SRC =
  "https://cdn.shopify.com/storefront/web-components/account.js";

let shopifyAccountComponentsPromise: Promise<void> | null = null;

function loadModuleScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`,
    );
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error(`Failed to load ${src}`)),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.type = "module";
    script.src = src;
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => reject(new Error(`Failed to load ${src}`)),
      { once: true },
    );
    document.head.appendChild(script);
  });
}

function loadShopifyAccountComponents() {
  if (typeof document === "undefined") {
    return Promise.resolve();
  }
  if (
    customElements.get("shopify-store") &&
    customElements.get("shopify-account")
  ) {
    return Promise.resolve();
  }

  shopifyAccountComponentsPromise ??= (async () => {
    // account.js otherwise defines window.Shopify as non-configurable before
    // Hydrogen analytics gets a chance to define/update it. Keep this here too
    // so intent-loading stays safe even if root.tsx's tiny bootstrap script is
    // ever removed.
    if (!window.Shopify) {
      Object.assign(window, { Shopify: {} });
    }
    await loadModuleScript(STOREFRONT_WEB_COMPONENTS_SRC);
    await customElements.whenDefined("shopify-store");
    await loadModuleScript(ACCOUNT_WEB_COMPONENTS_SRC);
    await customElements.whenDefined("shopify-account");
  })();

  return shopifyAccountComponentsPromise;
}

type CustomerAccessTokenState = {
  /** False until this navigation's token response arrives. */
  known: boolean;
  token: string | null;
};

/**
 * The signed-in customer's access token for the account web component.
 *
 * Fetched after hydration from Pilot's private, no-store
 * `CUSTOMER_ACCESS_TOKEN_PATH` endpoint: the token must never be embedded in
 * the SSR document, which stays anonymous so Oxygen can full-page cache it.
 * It is re-fetched on every navigation (an expired token is refreshed
 * server-side) and is unknown while a non-GET submission is in flight, since
 * an action may change the auth state.
 */
function useCustomerAccessToken(): CustomerAccessTokenState {
  const location = useLocation();
  const navigation = useNavigation();
  const [state, setState] = useState<CustomerAccessTokenState>({
    known: false,
    token: null,
  });
  // Set when a submission starts, cleared by the next token response.
  const [stale, setStale] = useState(false);
  const isAuthRelevantSubmission =
    navigation.state !== "idle" &&
    navigation.formMethod != null &&
    navigation.formMethod !== "GET";
  if (isAuthRelevantSubmission && !stale) {
    setStale(true);
  }

  useEffect(() => {
    if (isAuthRelevantSubmission) {
      return;
    }
    const controller = new AbortController();
    function apply(token: unknown) {
      // A superseded request is aborted; the next one owns the state.
      if (controller.signal.aborted) {
        return;
      }
      setStale(false);
      setState({
        known: true,
        token: typeof token === "string" ? token : null,
      });
    }
    fetch(CUSTOMER_ACCESS_TOKEN_PATH, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<{ customerAccessToken?: unknown }>)
          : null,
      )
      .then((payload) => apply(payload?.customerAccessToken))
      .catch(() => apply(null));
    return () => controller.abort();
  }, [location.key, isAuthRelevantSubmission]);

  return { known: state.known && !stale, token: state.token };
}

function useIsHomeCheck() {
  const { pathname } = useLocation();
  return delocalizePath(pathname) === "/";
}

function subscribeToScroll(onScroll: () => void) {
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

/**
 * True once the page is scrolled past 50px. Reads as a yes or no, so the header
 * renders when the answer changes, not on every frame of a scroll.
 */
function useIsScrolled() {
  return useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY >= 50,
    () => false,
  );
}

/** True while scrolling down past the first screen of the page. */
function useHideOnScrollDown(enabled: boolean) {
  let [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!enabled) {
      return;
    }
    let lastY = window.scrollY;
    function onScroll() {
      let y = window.scrollY;
      let delta = y - lastY;
      // Ignore trackpad jitter; slow scrolls still add up past it.
      if (Math.abs(delta) < 4) {
        return;
      }
      lastY = y;
      setHidden(delta > 0 && y > 200);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);
  return enabled && hidden;
}

export function Header() {
  const { t } = useTranslation();
  const {
    enableTransparentHeader,
    hideHeaderOnScroll,
    headerWidth,
    showHeaderCountrySelector,
  } = useThemeSettings<ThemeSettings>();
  const isHome = useIsHomeCheck();
  const routeError = useRouteError();
  const hidden = useHideOnScrollDown(hideHeaderOnScroll);

  const scrolled = useIsScrolled();
  const enableTransparent = enableTransparentHeader && isHome && !routeError;
  const isTransparent = enableTransparent && !scrolled;

  return (
    <header
      {...getThemeElementProps(headerSettings.group)}
      className={cn(
        "z-10 w-full",
        "transition-all duration-300 ease-in-out",
        "bg-(--color-header-bg) hover:bg-(--color-header-bg)",
        "text-(--color-header-text) hover:text-(--color-header-text)",
        "border-b border-gray-200",
        variants({ padding: headerWidth }),
        scrolled ? "shadow-header" : "shadow-none",
        hidden && "-translate-y-full shadow-none",
        enableTransparent
          ? [
              "group/header fixed w-screen",
              "top-(--topbar-height,var(--initial-topbar-height))",
            ]
          : "sticky top-0",
        isTransparent
          ? [
              "border-transparent bg-transparent",
              "text-(--color-transparent-header-text)",
              "[&_.cart-count]:text-(--color-header-text)",
              "[&_.cart-count]:bg-(--color-transparent-header-text)",
              "hover:[&_.cart-count]:bg-(--color-header-text)",
              "hover:[&_.cart-count]:text-(--color-transparent-header-text)",
              "[&_.main-logo]:opacity-0 hover:[&_.main-logo]:opacity-100",
              "[&_.transparent-logo]:opacity-100 hover:[&_.transparent-logo]:opacity-0",
            ]
          : [
              "[&_.cart-count]:text-(--color-header-bg)",
              "[&_.cart-count]:bg-(--color-header-text)",
              "[&_.main-logo]:opacity-100",
              "[&_.transparent-logo]:opacity-0",
            ],
      )}
    >
      <div
        className={cn(
          "grid h-(--height-nav) grid-cols-[1fr_auto_1fr] items-center gap-2 py-1.5 lg:gap-8 lg:py-3",
          variants({ width: headerWidth }),
        )}
      >
        {/* Left: hamburger + search on mobile, logo on desktop */}
        <div className="flex items-center gap-1">
          <MobileMenu />
          <Link
            to="/search"
            className="p-1.5 lg:hidden"
            aria-label={t("search.title")}
          >
            <Icon name="magnifying-glass" className="h-5 w-5" />
          </Link>
          <div className="hidden lg:block">
            <Logo />
          </div>
        </div>
        {/* Center: logo on mobile, desktop menu on desktop */}
        <div className="flex items-center justify-center">
          <div className="h-[calc(var(--height-nav)-0.75rem)] lg:hidden">
            <Logo />
          </div>
          <DesktopMenu />
        </div>
        {/* Right: icons */}
        <div className="z-1 flex items-center justify-end gap-1">
          {showHeaderCountrySelector && <HeaderCountrySelector />}
          <PredictiveSearchButton />
          <ShopifyAccountButton />
          <CartDrawer />
        </div>
      </div>
    </header>
  );
}

function ShopifyAccountButton() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  // The web component navigates to this URL itself (a full document load, as
  // Hydrogen's unprefixed login handler needs), so it must already carry the
  // market or sign-in drops the shopper onto the default storefront. After
  // signing in, the shopper returns to the page they were on.
  const signInUrl = customerAccountLoginPath(
    pathname + search,
    resolveLocale(pathname),
  );
  const accountRef = useRef<HTMLElement>(null);
  const shouldOpenWhenReadyRef = useRef(false);
  const rootData = useRouteLoaderData<RootLoader>("root");
  const publicStoreDomain = rootData?.publicStoreDomain;
  const publicAccessToken = rootData?.consent?.storefrontAccessToken;
  const [componentsReady, setComponentsReady] = useState(
    () =>
      typeof customElements !== "undefined" &&
      customElements.get("shopify-store") !== undefined &&
      customElements.get("shopify-account") !== undefined,
  );
  const [isLoading, setIsLoading] = useState(false);
  // Until the auth state is known — first token response, re-checked after
  // auth-mutating submissions — mounting an active <shopify-account> with a
  // stale/null token would open the wrong flow for shoppers who click during
  // that window. Render an inert icon instead (the old Suspense fallback,
  // which also re-suspended after actions revalidated the root loader's
  // token promise).
  const { known: customerAccessTokenKnown, token: customerAccessToken } =
    useCustomerAccessToken();

  const showAccount = customerAccessTokenKnown && componentsReady;
  // <shopify-account> renders nothing until it has fetched the shop and
  // customer, so swapping it in straight away blanks the icon for a network
  // round trip. Keep Pilot's icon in the slot until the component has drawn
  // its own button (it fires `shopify-render` on the document when it does).
  const [accountRendered, setAccountRendered] = useState(false);

  useEffect(() => {
    const account = accountRef.current;
    if (!(showAccount && account)) {
      return;
    }
    function syncRendered() {
      if (account?.shadowRoot?.querySelector(".account-button")) {
        setAccountRendered(true);
      }
    }
    syncRendered();
    document.addEventListener("shopify-render", syncRendered);
    return () => {
      document.removeEventListener("shopify-render", syncRendered);
      setAccountRendered(false);
    };
  }, [showAccount]);

  useEffect(() => {
    if (!(accountRendered && shouldOpenWhenReadyRef.current)) {
      return;
    }
    shouldOpenWhenReadyRef.current = false;
    accountRef.current?.shadowRoot
      ?.querySelector<HTMLElement>(".account-button")
      ?.click();
  }, [accountRendered]);

  function warmAccountComponents(openWhenReady = false) {
    if (!(customerAccessTokenKnown && publicAccessToken && publicStoreDomain)) {
      return;
    }
    if (openWhenReady) {
      shouldOpenWhenReadyRef.current = true;
    }
    if (componentsReady) {
      return;
    }
    if (openWhenReady) {
      setIsLoading(true);
    }
    loadShopifyAccountComponents()
      .then(() => {
        setComponentsReady(true);
      })
      .catch(() => {
        shouldOpenWhenReadyRef.current = false;
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  // One fixed 32px slot for every state (inert icon, intent button, web
  // component), so resolving the login state never shifts the header.
  return (
    <div className="relative flex h-8 w-8 items-center justify-center">
      {!accountRendered &&
        (customerAccessTokenKnown ? (
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center focus-visible:outline-hidden"
            aria-label={t(
              isLoading
                ? "accessibility.loadingAccount"
                : "account.details.title",
            )}
            aria-busy={isLoading || undefined}
            onClick={() => warmAccountComponents(true)}
            onFocus={() => warmAccountComponents()}
            onPointerEnter={() => warmAccountComponents()}
          >
            <Icon name="user" className="h-5 w-5" />
          </button>
        ) : (
          <span aria-hidden="true" className="flex">
            <Icon name="user" className="h-5 w-5" />
          </span>
        ))}
      {showAccount && (
        <shopify-store
          store-domain={publicStoreDomain}
          public-access-token={publicAccessToken}
          customer-access-token={customerAccessToken || undefined}
          className={cn("flex", !accountRendered && "invisible absolute")}
        >
          <shopify-account ref={accountRef} sign-in-url={signInUrl}>
            <span slot="signed-out-avatar">
              <Icon name="user" className="h-5 w-5" />
            </span>
          </shopify-account>
        </shopify-store>
      )}
    </div>
  );
}
