import { setups } from "../../shared/setups/catalog";
import { articleRevision } from "@/lib/topic-guides";
import type { MetadataRoute } from "next";
import { siteGuides, siteProducts, siteRoundups, siteTools } from "@/lib/content";
import { contentDate } from "@/lib/seo";
import { marketSitemapEntries } from "@/lib/market-content";
import { effectiveContentUpdatedAt, searchOpportunityUpdatedAt } from "@/lib/search-opportunities";
import { staticPageSlugs } from "@/lib/static-pages";
import { getCurrentSite } from "@/lib/sites";
import { compatibilityTopics } from "@/lib/compatibility-topics";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getCurrentSite();
  if (site.previewNoIndex) return [];
  const products = siteProducts(site.key).filter((item) => !item.sitemapExcluded).map(item => articleRevision("reviews", item));
  const roundups = siteRoundups(site.key).filter((item) => !item.sitemapExcluded).map(item => articleRevision("best", item));
  const guides = siteGuides(site.key).filter((item) => !item.sitemapExcluded).map(item => articleRevision("guides", item));
  const tools = siteTools(site.key).filter((item) => !item.sitemapExcluded);
  const categoryLastModified = new Map<string, Date>();
  for (const item of [...guides, ...products, ...roundups, ...tools]) {
    const updated = contentDate(item.updatedAt)?.date;
    const previous = categoryLastModified.get(item.category);
    if (updated && (!previous || updated > previous)) categoryLastModified.set(item.category, updated);
  }
  const urls: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
    lastModified?: Date;
  }> = [
    { path: "", changeFrequency: "weekly", priority: 1 },
    ...(setups.some(s => s.site === site.key) ? [{ path: "/setups", priority: 0.86, changeFrequency: "weekly" as const }] : []),
    ...(["homeoffice", "network"].includes(site.key) ? [{ path: "/compatibility", changeFrequency: "monthly" as const, priority: 0.8, lastModified: new Date("2026-10-19T00:00:00Z") }] : []),
    ...compatibilityTopics.filter((item) => item.site === site.key).map((item) => ({ path: `/compatibility/${item.id}`, changeFrequency: "monthly" as const, priority: 0.8, lastModified: new Date("2026-10-19T00:00:00Z") })),
    ...([]),
    ...staticPageSlugs.filter(slug => slug !== "editorial-policy").map((slug) => ({ path: `/${slug}`, changeFrequency: "monthly" as const, priority: 0.45 })),
    ...site.categories.map((category) => ({
      path: `/categories/${category.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.75,
      ...(categoryLastModified.has(category.slug) ? { lastModified: categoryLastModified.get(category.slug) } : {}),
    })),
    ...roundups.map((item) => {
      const updated = contentDate(effectiveContentUpdatedAt(item.updatedAt, searchOpportunityUpdatedAt(site.key, "roundup", item.slug)));

      return {
        path: `/best/${item.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.9,
        ...(updated ? { lastModified: updated.date } : {}),
      };
    }),
    ...products.map((item) => {
      const updated = contentDate(effectiveContentUpdatedAt(item.updatedAt, searchOpportunityUpdatedAt(site.key, "product", item.slug)));

      return {
        path: `/reviews/${item.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.82,
        ...(updated ? { lastModified: updated.date } : {}),
      };
    }),
    ...guides.map((item) => {
      const updated = contentDate(effectiveContentUpdatedAt(item.updatedAt, searchOpportunityUpdatedAt(site.key, "guide", item.slug)));

      return {
        path: `/guides/${item.slug}`,
        changeFrequency: "monthly" as const,
        priority: 0.72,
        ...(updated ? { lastModified: updated.date } : {}),
      };
    }),
    ...tools.map((item) => ({ path: `/tools/${item.slug}`, changeFrequency: "monthly" as const, priority: 0.68 })),
    ...marketSitemapEntries(site.key).map((item) => {
      const updated = contentDate(item.updatedAt);
      return {
        path: item.path,
        changeFrequency: item.changeFrequency,
        priority: item.priority,
        ...(updated ? { lastModified: updated.date } : {}),
      };
    }),
  ];

  return urls.map((entry) => ({
    url: new URL(entry.path || "/", site.domain).toString(),
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
    ...((!entry.path || entry.path==="/setups" || entry.path==="/compatibility/mini-pcs" || entry.path.startsWith("/categories/")) ? {lastModified:new Date("2026-12-29")} : entry.lastModified ? { lastModified: entry.lastModified } : {}),
  }));
}
