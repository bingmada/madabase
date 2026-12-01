import data from "../config/reviewed-roundup-content.json";
import type { Roundup } from "./types";
import { repairBabyPetRoundup } from "./audit-baby-pet-repairs";
import { repairNetworkOfficeRoundup } from "./audit-network-office-repairs";
import { repairSmartHomeRoundup } from "./audit-smarthome-repairs";

const repairs = data as Record<string,Partial<Roundup>>;
export function applyReviewedRoundupContent(roundup: Roundup): Roundup {
  const repair = repairs[`${roundup.site}:${roundup.slug}`];
  const reviewed = repair ? {...roundup,...repair,updatedAt:repair.updatedAt ?? "October 22, 2026"} : roundup;
  return repairSmartHomeRoundup(repairNetworkOfficeRoundup(repairBabyPetRoundup(reviewed)));
}
