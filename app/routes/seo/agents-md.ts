import { serveAgentsMd } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs } from "react-router";

/** `/agents.md`, `/llms.txt` and `/llms-full.txt`: the store's agent instructions. */
export function loader({ request, context }: LoaderFunctionArgs) {
  return serveAgentsMd({ request, storefront: context.storefront });
}
