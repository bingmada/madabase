import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { setups, topics } from "../../../shared/setups/catalog";
import { Finder } from "../../../shared/setups/Finder";

export const metadata = pageMetadata("Home setup finder and buying guide directory", "Explore home projects, compare models and browse buying guides for Wi-Fi, smart homes, office work, pet care and baby gear.", "/setups");

export default function Page() {
  if (!setups.length) notFound();
  const index = setups.map(({ id, site, title, category, guide, options }) =>
    ({ id, site, title, category, guide, options: options.map(({ name, url, asin }) => ({ name, url, asin })) }));
  return <Finder index={index} directory={topics} />;
}
