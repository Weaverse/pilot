import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import type { ReactNode } from "react";
import { elementAttributes } from "~/utils/element-attributes";

interface CollectionContentProps extends Omit<
  WeaverseComponentProps,
  "children"
> {
  children: ReactNode;
}

function CollectionContent(props: CollectionContentProps) {
  const { children, ...rest } = props;

  return (
    <div
      {...elementAttributes(rest)}
      className="col-span-full flex flex-col gap-5 lg:flex-row"
    >
      {children}
    </div>
  );
}

export default CollectionContent;

export const schema = createSchema({
  type: "mc--content",
  title: "Content",
  childTypes: ["mc--filters", "mc--product-grid"],
  presets: {
    children: [{ type: "mc--filters" }, { type: "mc--product-grid" }],
  },
});
