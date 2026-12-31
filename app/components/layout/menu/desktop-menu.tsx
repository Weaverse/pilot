import * as NavigationMenu from "@radix-ui/react-navigation-menu";
import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useState } from "react";
import { Icon } from "~/components/icon";
import { Image } from "~/components/image";
import Link from "~/components/link";
import { RevealUnderline } from "~/components/reveal-underline";
import { useShopMenu } from "~/hooks/use-shop-menu";
import type { SingleMenuItem } from "~/types/menu";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import {
  buildMegaMenuImageMap,
  getMegaMenuImage,
} from "~/utils/mega-menu-images";
import { DropdownMenu } from "./dropdown-menu";

const MEGA_MENU_MAX_COLUMNS = 6;

export function DesktopMenu() {
  const { headerMenu } = useShopMenu();
  const [value, setValue] = useState<string>("");
  const images = buildMegaMenuImageMap(useThemeSettings<ThemeSettings>() ?? {});

  if (headerMenu?.items?.length) {
    const menuItems = headerMenu.items as unknown as SingleMenuItem[];

    return (
      <NavigationMenu.Root value={value} onValueChange={setValue}>
        <NavigationMenu.List className="hidden h-full grow justify-center lg:flex">
          {menuItems.map((menuItem) => {
            const { id, items = [], title, to } = menuItem;
            // An image from the theme settings replaces a tile's own. Only
            // items without a submenu are tiles.
            const childItems = items.map((item) => {
              const image = item.items?.length
                ? undefined
                : getMegaMenuImage(images, item, [title]);
              return image ? { ...item, resource: { image } } : item;
            });
            const level = getMaxDepth(menuItem);
            const hasSubmenu = level > 1;
            const isDropdown =
              level === 2 &&
              childItems.every(({ resource }) => !resource?.image);

            if (isDropdown) {
              return <DropdownMenu key={id} menuItem={menuItem} />;
            }

            // Use NavigationMenu for mega menu items and items without submenu
            return (
              <NavigationMenu.Item key={id} value={id}>
                <NavigationMenu.Trigger
                  className={clsx([
                    "flex h-full cursor-pointer items-center gap-1.5 px-3 py-2",
                    'data-[state="open"]:[&>svg]:rotate-180',
                    "uppercase focus:outline-hidden",
                  ])}
                >
                  {hasSubmenu ? (
                    <>
                      <span>{title}</span>
                      <Icon
                        name="caret-down"
                        className="h-3.5 w-3.5 transition-transform"
                      />
                    </>
                  ) : (
                    <NavigationMenu.Link asChild>
                      <Link to={to} className="transition-none">
                        {title}
                      </Link>
                    </NavigationMenu.Link>
                  )}
                </NavigationMenu.Trigger>
                {level > 1 && (
                  <NavigationMenu.Content
                    className={cn([
                      "absolute top-0 left-0 w-full",
                      "px-3 py-10 md:px-4 lg:px-6",
                      // The header stays in place while the page scrolls, so a
                      // menu taller than the screen has to scroll by itself.
                      "max-h-[calc(100dvh-var(--height-nav)-var(--topbar-height,var(--initial-topbar-height)))]",
                      "overflow-x-hidden overflow-y-auto overscroll-contain",
                    ])}
                  >
                    <MegaMenu items={childItems} />
                  </NavigationMenu.Content>
                )}
              </NavigationMenu.Item>
            );
          })}
        </NavigationMenu.List>
        <div className="shadow-header absolute inset-x-0 top-full flex w-full justify-center">
          <NavigationMenu.Viewport
            className={cn(
              "relative origin-[top_center] overflow-hidden",
              // A transparent header has its own text color, which can't be
              // read on this background.
              "bg-(--color-header-bg) text-(--color-header-text)",
              "data-[state=closed]:animate-scale-out data-[state=open]:animate-scale-in",
              "transition-[width,height] duration-200",
              "h-(--radix-navigation-menu-viewport-height) w-full",
            )}
          />
        </div>
      </NavigationMenu.Root>
    );
  }
  return null;
}

function MegaMenu({ items }: { items: SingleMenuItem[] }) {
  return (
    <div
      className="mx-auto grid max-w-(--page-width) justify-center gap-x-5 gap-y-8 wrap-break-word xl:gap-x-6"
      style={{
        gridTemplateColumns: `repeat(${Math.min(items.length, MEGA_MENU_MAX_COLUMNS)}, minmax(0, 16rem))`,
      }}
    >
      {items.map(({ id, title, to, items: children, resource }, idx) =>
        resource?.image && children.length === 0 ? (
          <SlideIn
            key={id}
            className="min-w-0"
            style={{ "--idx": idx } as React.CSSProperties}
          >
            <NavigationMenu.Link asChild>
              <Link
                to={to}
                prefetch="intent"
                className="group/item block space-y-3 transition-none"
              >
                {/* The title sits below the image, never on it: a merchant's
                    photo can't be trusted to keep text readable. */}
                <div className="aspect-4/5 overflow-hidden rounded-md">
                  <Image
                    sizes="auto"
                    data={{ ...resource.image, altText: "" }}
                    className="transition-transform duration-500 group-hover/item:scale-[1.03]"
                    width={600}
                  />
                </div>
                <span className="block font-serif text-lg leading-snug">
                  <RevealUnderline
                    className={cn(
                      "bg-position-[left_100%] [--underline-color:currentColor]",
                      "group-hover/item:bg-size-[100%_1px]",
                    )}
                  >
                    {title}
                  </RevealUnderline>
                </span>
              </Link>
            </NavigationMenu.Link>
          </SlideIn>
        ) : (
          <SlideIn
            key={id}
            className="min-w-0 space-y-4"
            style={{ "--idx": idx } as React.CSSProperties}
          >
            <NavigationMenu.Link asChild>
              <Link
                to={to}
                prefetch="intent"
                className="inline-block max-w-full font-serif text-xl leading-snug font-medium transition-none"
              >
                <RevealUnderline className="bg-position-[left_100%] [--underline-color:currentColor]">
                  {title}
                </RevealUnderline>
              </Link>
            </NavigationMenu.Link>
            <div className="flex flex-col gap-2.5">
              {children.map((cItem) => (
                <div key={cItem.id}>
                  <NavigationMenu.Link asChild>
                    <Link
                      to={cItem.to}
                      prefetch="intent"
                      className="group relative inline-block max-w-full items-center gap-2 transition-none"
                    >
                      <RevealUnderline className="[--underline-color:currentColor]">
                        {cItem.title}
                      </RevealUnderline>
                      {cItem.isExternal && (
                        <span className="invisible text-sm group-hover:visible">
                          ↗
                        </span>
                      )}
                    </Link>
                  </NavigationMenu.Link>
                </div>
              ))}
            </div>
          </SlideIn>
        ),
      )}
    </div>
  );
}

function SlideIn(props: {
  className?: string;
  children: React.ReactNode;
  style: React.CSSProperties;
}) {
  const { className, children, style } = props;
  return (
    <div
      className={cn(
        "[animation-delay:calc(var(--idx)*100ms+100ms)]",
        "animate-slide-left [--slide-left-from:40px] [animation-duration:200ms]",
        "opacity-0",
        className,
      )}
      style={style}
    >
      {children}
    </div>
  );
}

function getMaxDepth(item: { items: any[] }): number {
  if (item.items?.length > 0) {
    return Math.max(...item.items.map(getMaxDepth)) + 1;
  }
  return 1;
}
