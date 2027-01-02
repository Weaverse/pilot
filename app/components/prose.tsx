import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import type { HTMLAttributes, MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { ScrollReveal } from "~/components/scroll-reveal";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import { localizeContentLinks, routerPathForLink } from "~/utils/content-links";
import { resolveLocale } from "~/utils/locale";

interface ProseProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "dangerouslySetInnerHTML"
> {
  html: string | null | undefined;
  as?: "div" | "p";
  ref?: React.Ref<HTMLElement>;
  /** Reveal the content when it scrolls into view. */
  reveal?: boolean;
  /** For short text that a section styles itself: no article typography. */
  unstyled?: boolean;
}

/**
 * HTML the merchant wrote: articles, pages, policies, rich text settings.
 *
 * Its links are plain `<a>` elements that the router doesn't know about. This
 * keeps them in the shopper's market and opens the ones inside the shop without
 * loading a new document, like the theme's `Link`.
 */
export function Prose({
  html,
  as = "div",
  reveal = false,
  unstyled = false,
  className,
  onClick,
  ...rest
}: ProseProps) {
  const Tag = as as React.ElementType;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { enableViewTransition } = useThemeSettings<ThemeSettings>();

  function handleClick(event: MouseEvent<HTMLElement>) {
    onClick?.(event);
    const path = routerPathForClick(event);
    if (path) {
      event.preventDefault();
      navigate(path, { viewTransition: enableViewTransition });
    }
  }

  const props = {
    ...rest,
    className: unstyled ? className : cn("prose", className),
    onClick: handleClick,
    // Browsers normalize merchant HTML, so it can differ from the string.
    suppressHydrationWarning: true,
    dangerouslySetInnerHTML: {
      __html: localizeContentLinks(html ?? "", resolveLocale(pathname)),
    },
  };

  return reveal ? <ScrollReveal as={Tag} {...props} /> : <Tag {...props} />;
}

/** Where the router should go for a click, or `null` to leave it alone. */
function routerPathForClick(event: MouseEvent<HTMLElement>): string | null {
  const link = (event.target as Element).closest("a");
  if (
    !(link instanceof HTMLAnchorElement) ||
    !link.href ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (link.target && link.target !== "_self") ||
    link.hasAttribute("download")
  ) {
    return null;
  }
  return routerPathForLink(new URL(link.href), new URL(window.location.href));
}
