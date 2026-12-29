import { hrefFor, type ExtraModel } from "./model";
import type { ShoppingChoice } from "../shopping";

// Map the job described by each project, not an inferred hardware capability.
const jobs: [string,string,string][] = [
  ["access-point","Extend Wi-Fi to a room or outbuilding","garden-signal wall-or-ceiling shed-bridge"],
  ["poe","Power devices over Ethernet","power-cameras add-poe"],
  ["switch","Add wired network ports","wired-room ten-gig-media"],
  ["adapter","Connect a wired client","laptop-nas gigabit-at-desk"],
  ["uplink","Connect a desktop","desktop-wifi"],
  ["gateway","Plan a gateway or rack","gateway-layout gateway-growth rack-gateway"],
  ["storage","Size a NAS or recorder","nas-drive-bays recorder-sizing"],
  ["cable","Choose an Ethernet cable","finish-wall extend-patch terminate-plug termination-bench"],
  ["coax","Terminate a coax run","coax-end"],
  ["sensors","Detect presence or open doors","door-or-room desk-occupancy"],
  ["camera","Choose a camera location","camera-location two-camera-layout porch-camera view-angle"],
  ["hub","Choose a smart-home hub","home-controller"],
  ["automation","Automate an existing fixture","retrofit-control scene-controls remote-layout"],
  ["climate","Read or adjust room conditions","room-readings air-reading room-air"],
  ["lock","Choose a door lock","entry-method"],
  ["smart-light","Change the lighting","two-light-fittings cabinet-light lamp-mood"],
  ["plug","Control a plug-in appliance","plug-readout outdoor-schedule"],
  ["doorbell","Choose a video doorbell","parcel-view"],
  ["dock","Connect a laptop and displays","two-screens desk-or-bag dock-display-count"],
  ["usb","Switch hosts or add USB ports","share-usb extra-ports host-change desk-hub"],
  ["workspace","Organize a small work surface","narrow-desk tablet-notes desk-storage"],
  ["meeting-accessories","Equip a desk or meeting","hybrid-audio projector-direction"],
  ["peripherals","Choose a keyboard or mouse","keyboard-footprint mouse-shape keyboard-numbers number-pad mouse-bag"],
  ["repair","Reuse a drive or check a cable","spare-drive cable-diagnosis"],
  ["charging","Charge devices on the go","travel-charger"],
  ["feeder","Plan feeding and food access","meal-schedule watch-meals dry-feeder"],
  ["fountain","Choose a water fountain","fountain-location wash-fountain water-trail"],
  ["walk","Fit a harness, leash or winter gear","walk-harness leash-length winter-walk carry-gear winter-boots"],
  ["bowls","Pack water and food bowls","pack-bowl camp-bowls"],
  ["bed","Choose a dog bed","travel-bed"],
  ["play","Plan play or foraging","feeding-pace puzzle-motion cat-play play-space"],
  ["litter-box","Choose a litter box","litter-entry litter-service"],
  ["bottle-washer","Wash bottles and pump parts","washer-load"],
  ["bottle-care","Clean or dry feeding equipment","wash-or-dry"],
  ["warmer","Warm milk or a bottle","warm-away"],
  ["table","Set up mealtimes","tray-footprint cup-cleanup bib-coverage snack-stop first-table-kit mess-zone food-batches pack-snacks"],
  ["bath","Organize bath time","bath-footprint rinse-reach towel-reach bath-storage"],
  ["stroller-travel","Travel with a stroller","stroller-luggage stroller-pockets"],
  ["daily-care","Organize feeding and daily care","diaper-station changing-layers day-bag"]
];
const index = new Map(jobs.flatMap(([task,taskLabel,keys])=>keys.split(" ").map(key=>[key,{task,taskLabel}] as const)));
export function projectChoice(x:ExtraModel, here?:string): ShoppingChoice {
  const job=index.get(x.id) ?? {task:x.id,taskLabel:x.title};
  return { ...job, id:x.site+":setup-"+x.asin.toLowerCase(),site:x.site,category:x.category,brand:x.maker,
    href:hrefFor(x,here),name:x.name,priceBand:"",bestFor:x.detail,summary:x.title,caution:x.check,
    purchaseCheck:x.skip,retailerLinkProvided:true,attributes:[],
    requirements:[{id:"project-"+x.id,label:x.title,field:"Use",value:x.condition}] };
}
