import * as Collapsible from "@radix-ui/react-collapsible";
import * as Dialog from "@radix-ui/react-dialog";
import {
  getThemeElementProps,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { Icon } from "~/components/icon";
import Link from "~/components/link";
import { ScrollArea } from "~/components/scroll-area";
import { ShopifyInboxOverlayGuard } from "~/components/shopify-inbox";
import { useShopMenu } from "~/hooks/use-shop-menu";
import type { SingleMenuItem } from "~/types/menu";
import { cn } from "~/utils/cn";
import { headerSettings } from "~/weaverse/settings/header";

export function MobileMenu() {
  const { t } = useTranslation();
  const { headerMenu } = useShopMenu();

  if (!headerMenu) {
    return <MenuTrigger />;
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger
        asChild
        className="relative flex h-8 w-8 items-center justify-center focus-visible:outline-hidden lg:hidden"
      >
        <MenuTrigger />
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
          // The open drawer renders the Header settings over the page.
          {...getThemeElementProps(headerSettings.group)}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={cn([
            "fixed inset-0 z-10 h-screen bg-(--color-header-bg) pt-4 pb-2 text-(--color-header-text)",
            "data-[state=open]:animate-[enter-from-left_200ms_ease-out]",
            "data-[state=closed]:animate-[exit-to-left_200ms_ease-in]",
            "focus-visible:outline-hidden",
          ])}
          aria-describedby={undefined}
        >
          <ShopifyInboxOverlayGuard />
          <Dialog.Title asChild>
            <div className="px-4">{t("navigation.menu")}</div>
          </Dialog.Title>
          <Dialog.Close
            className="fixed top-4 right-4"
            aria-label={t("accessibility.closeMenu")}
          >
            <Icon name="x" className="h-5 w-5" />
          </Dialog.Close>
          <div className="border-line-subtle mt-4 border-t" />
          <div className="py-2">
            <ScrollArea className="h-[calc(100vh-5rem)]">
              <div className="space-y-1 px-4">
                {headerMenu.items.map((item) => (
                  <CollapsibleMenuItem
                    key={item.id}
                    item={item as unknown as SingleMenuItem}
                  />
                ))}
              </div>
            </ScrollArea>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CollapsibleMenuItem({ item }: { item: SingleMenuItem }) {
  const { title, to, items } = item;

  if (!items?.length) {
    return (
      <Dialog.Close asChild>
        <Link to={to} className="block py-3">
          {title}
        </Link>
      </Dialog.Close>
    );
  }

  return (
    <Collapsible.Root>
      <Collapsible.Trigger asChild>
        <button
          type="button"
          className='flex w-full items-center justify-between gap-4 py-3 data-[state="open"]:[&>svg]:rotate-90'
        >
          <span>{title}</span>
          <Icon name="caret-right" className="h-4 w-4" />
        </button>
      </Collapsible.Trigger>
      <Collapsible.Content className="flex flex-col border-l border-gray-300 pl-4">
        {items.map((childItem) => (
          <CollapsibleMenuItem key={childItem.id} item={childItem} />
        ))}
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

function MenuTrigger(
  props: Dialog.DialogTriggerProps & { ref?: React.Ref<HTMLButtonElement> },
) {
  const { t } = useTranslation();
  const { ...rest } = props;
  return (
    <button type="button" aria-label={t("accessibility.openMenu")} {...rest}>
      <Icon name="list" className="h-5 w-5" />
    </button>
  );
}
