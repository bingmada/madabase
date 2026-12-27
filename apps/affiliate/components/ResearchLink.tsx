import type { ComponentPropsWithoutRef } from "react";

// Source lists identify evidence, even when a merchant offer was retired.
// Only the approved purchase controls can send a reader to Amazon.
export function ResearchLink({ href, children, ...rest }: ComponentPropsWithoutRef<"a">) {
  if (href && /^https?:\/\/(?:[\w-]+\.)*(?:amazon\.[a-z.]+|amzn\.to)(?:[/:?#]|$)/i.test(href)) {
    return <span data-retailer-reference="true" className="font-semibold">{children}</span>;
  }
  return <a href={href} {...rest}>{children}</a>;
}
