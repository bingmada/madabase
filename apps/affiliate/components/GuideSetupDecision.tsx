import type { SiteKey } from "@/lib/types";
import { AqaraFeatureMatrix } from "./AqaraFeatureMatrix";
import { XfinitySetupPlanner } from "./XfinitySetupPlanner";

export function setupModuleForGuide(site: SiteKey, slug: string) {
  if (site === "network" && slug === "xfinity-gateway-bridge-mode-vs-own-router-guide") return "xfinity";
  if (site === "smarthome" && slug === "aqara-hub-m3-home-assistant-matter-guide") return "aqara";
  return undefined;
}

export function GuideSetupDecision({ site, slug }: { site: SiteKey; slug: string }) {
  const kind = setupModuleForGuide(site, slug);
  return kind === "xfinity" ? <XfinitySetupPlanner /> : kind === "aqara" ? <AqaraFeatureMatrix /> : null;
}
