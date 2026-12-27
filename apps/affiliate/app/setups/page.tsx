import { notFound } from "next/navigation";
import { getCurrentSite } from "@/lib/sites";
import { pageMetadata } from "@/lib/seo";
import { setups, topics } from "../../../shared/setups/catalog";
import { Finder } from "../../../shared/setups/Finder";
import { publication } from "../../../shared/setups/model";

export async function generateMetadata() {
  const site = await getCurrentSite();
  const title = publication(site.key).title;
  return pageMetadata(site, "/setups", title + " setup finder and buying guides",
    "Work through everyday " + title.toLowerCase() + " questions with layout examples, model details, practical fit checks and links to Amazon US.");
}

export default async function Page() {
  const { key } = await getCurrentSite();
  const cases = setups.filter(x => x.site === key);
  if (!cases.length) notFound();
  return <Finder cases={cases} site={key} directory={topics.filter(x => x.site === key)} />;
}
