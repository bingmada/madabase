import {
  journeyHosts,
  shoppingEventTypes,
  shoppingPage,
  eventRelease,
  type ShoppingEventType,
} from "../../../shared/shopping-events";
import { projectChoice } from "../../shared/setups/project-choice";
import { setups, extraModels } from "../../shared/setups/catalog";
import type { ShoppingChoice } from "../../shared/shopping";

import { decoPath, tapoPath, xfinityPath, plugs } from "./decision-tools";
import { compatibilityTopicForGuide } from "./compatibility-topics";
import type { SiteKey } from "./types";

const projects = extraModels().map(x=>projectChoice(x));
function allowedDecision(
  site: string,
  path: string,
  type: ShoppingEventType,
  position: string,
) {
  const deco = site === "network" && path === decoPath;
  const tapo = site === "smarthome" && path === tapoPath;
  const xfinity = site === "network" && path === xfinityPath;
  if (type === "decision_view")
    return (deco || tapo) && ["landing", "internal"].includes(position);
  if (type === "decision_save")
    return (
      (deco && ["file", "link"].includes(position)) ||
      (xfinity && position === "copy")
    );
  if (type !== "decision_complete") return false;
  if (deco) return ["unknown", "keep", "adjust"].includes(position);
  if (tapo) return ["p110m", "p125m", "keep", "verify"].includes(position);
  if (xfinity)
    return ["keep", "coverage", "bridge", "replace", "ap", "verify"].includes(
      position,
    );
  const topic = path.startsWith("/guides/")
    ? compatibilityTopicForGuide(site as SiteKey, path.slice(8))
    : path.startsWith("/compatibility/")
      ? path.slice(15)
      : undefined;
  return (
    ((site === "network" && topic === "ethernet") ||
      (site === "homeoffice" &&
        ["docks", "monitor-arms", "mini-pcs"].includes(topic ?? ""))) &&
    (["supported", "conditional", "incompatible", "unknown"].includes(
      position,
    ) ||
      (topic === "docks" && position === "compared"))
  );
}

export function validateShoppingEvent(
  body: unknown,
  host: string,
  choices: readonly ShoppingChoice[],
) {
  if (!body || typeof body !== "object") return;
  const b = body as Record<string, unknown>;
  const field = (key: string, max: number) =>
    typeof b[key] === "string" && (b[key] as string).length <= max
      ? (b[key] as string)
      : "";
  const site = field("site", 20),
    path = field("path", 220),
    page = shoppingPage(path);
  const local = host === "localhost" || host === "127.0.0.1";
  const type = field("eventType", 40) as ShoppingEventType;
  const position = field("position", 100),
    releaseId = eventRelease(type, position);
  if (
    !page ||
    !Object.hasOwn(journeyHosts, site) ||
    (!local && journeyHosts[site] !== host) ||
    !shoppingEventTypes.includes(type) ||
    field("releaseId", 80) !== releaseId
  )
    return;
  const sessionId = field("sessionId", 40),
    device = field("device", 10),
    channel = field("channel", 10),
    source = field("source", 64),
    campaign = field("campaign", 64);
  if (
    !/^[a-f0-9-]{36}$/.test(sessionId) ||
    !["desktop", "mobile", "tablet"].includes(device) ||
    !["direct", "search", "social", "referral", "paid"].includes(channel) ||
    !/^[a-z0-9_-]{1,64}$/i.test(source) ||
    (campaign && !/^[a-z0-9_-]{1,64}$/i.test(campaign))
  )
    return;
  const productSlug = field("productSlug", 180);
  const all = [...choices, ...projects];
  const scoped =
    site === "main" ? all : all.filter((c) => c.site === site);
  if (type === "affiliate_click") {
    const allowed = path === "/" ? ["setup-entry", "setup-finder"] :
      path === "/setups" ? ["setup-finder"] : path === "/search" ? ["setup-search"] : [];
    if (site !== "main" || b.merchant !== "" || !allowed.includes(position) ||
      !setups.some(r => r.options.some(o => "setup-" + o.asin.toLowerCase() === productSlug))) return;
  } else if (path === "/setups") return;
  else if (type.startsWith("decision_") || position === "tapo-choice") {
    const fields = [
      "eventType",
      "sessionId",
      "site",
      "path",
      "releaseId",
      "device",
      "channel",
      "source",
      "campaign",
      "productSlug",
      "merchant",
      "position",
    ];
    if (
      b.merchant !== "" ||
      b.productSlug !== productSlug ||
      Object.keys(b).some((key) => !fields.includes(key))
    )
      return;
    if (position === "tapo-choice") {
      if (
        type !== "shopping_model_open" ||
        site !== "smarthome" ||
        path !== tapoPath ||
        !Object.values(plugs).some(
          (p) => "smarthome:" + p.slug === productSlug,
        ) ||
        !scoped.some((c) => c.id === productSlug)
      )
        return;
    } else if (productSlug || !allowedDecision(site, path, type, position))
      return;
  } else if (
    [
      "shopping_compare_add",
      "shopping_compare_remove",
      "shopping_model_open",
    ].includes(type)
  ) {
    if (
      !scoped.some((c) => c.id === productSlug) ||
      !["card", "comparison", "image", "title"].includes(position)
    )
      return;
  } else if (productSlug) return;
  if (type === "shopping_filter") {
    const [filter, value, ...extra] = position.split(":");
    if (extra.length || !value) return;
    const values: Record<string, string[]> = {
      category: [
        "all",
        ...Object.keys(journeyHosts).filter((s) => s !== "main"),
      ],
      task: ["all", ...scoped.map((c) => c.task)],
      requirement: [
        "all",
        ...scoped.flatMap((c) => c.requirements.map((r) => r.id)),
      ],
      price: ["all", "$", "$$", "$$$", "$$$$"],
      "mesh-pack": ["all", "1", "2", "3"],
      "mesh-10g": ["all", "1", "2"],
      query: ["entered", "cleared"],
      reset: ["all"],
    };
    if (!values[filter]?.includes(value)) return;
  } else if (
    ["shopping_view", "shopping_compare_clear", "shopping_more"].includes(
      type,
    ) &&
    position !== "browser"
  )
    return;
  return {
    eventType: type,
    sessionId,
    site,
    path,
    ...page,
    releaseId,
    device,
    channel,
    source,
    campaign,
    productSlug,
    merchant: type === "affiliate_click" ? "Amazon US" : "",
    position,
  };
}
