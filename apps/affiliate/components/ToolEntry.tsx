import { PlatformBench, PortBench } from "./PlanBench";
export function ToolEntry({slug}:{slug:string}){
 if(["deco-be63-ethernet-backhaul-setup","xfinity-gateway-bridge-mode-vs-own-router-guide","home-ethernet-switch-guide"].includes(slug))
   return <details className="bench-entry"><summary>Draw a LAN plan and check spare ports</summary><PortBench/></details>;
 if(["floodlight-security-cameras-buying-guide","aqara-hub-m3-home-assistant-matter-guide","matter-controller-vs-thread-border-router","tapo-p125m-vs-p110m"].includes(slug))
   return <details className="bench-entry"><summary>Check the platform, hub and connection path</summary><PlatformBench/></details>;
 if(slug==="netgear-gs908e-review")return <aside className="bench"><h2>Read the last letter first</h2><div className="path-map"><span>GS908<br/>Unmanaged</span><b>or</b><span>GS908E<br/>Managed Plus</span></div>
   <p>Both have eight Gigabit ports. The E version adds management features including VLANs and cable testing. Neither adds 2.5GbE. Match the unit’s label and revision to the support download before changing firmware.</p><small>Dec 29, 2026 · <a href="https://www.netgear.com/media/GS908_GS908E_tcm148-62499.pdf">NETGEAR comparison</a> · <a href="https://www.downloads.netgear.com/files/GDC/GS908E/GS908E_UM_EN.pdf">GS908E manual</a></small></aside>;
 if(slug==="rfid-feeder-vs-microchip-feeder-guide")return <section className="bench" id="two-cats"><h2>Two cats, one protected meal</h2>
 <dl><dt>One cat cannot wear a collar</dt><dd>Check its implanted chip against the reader’s supported types. Let the cat approach the open bowl before training with the lid.</dd>
 <dt>Both cats wear tags and need separate dry meals</dt><dd>Check which tag opens each unit and whether dispensing is scheduled. Budget for the full number of protected bowls.</dd>
 <dt>The other cat follows closely</dt><dd>Watch a side approach during a supervised trial. If the second cat still reaches the food, feed separately before buying another reader.</dd></dl>
 <small>Dec 29, 2026 · <a href="https://petlibro.com/products/one-rfid-pet-feeder">PETLIBRO ONE</a> · <a href="https://www.surepetcare.com/en-US/pet-feeder/microchip-pet-feeder">SureFeed</a> · <a href="#two-cats">Link to this checklist</a></small></section>;
 return null;
}
export function HatchControls(){
 return <details className="bench-entry"><summary>Which controls are on my Hatch?</summary>
 <div className="bench"><div className="path-map">
 <span><svg viewBox="0 0 100 62" aria-hidden><ellipse cx="50" cy="31" rx="42" ry="25" fill="none" stroke="currentColor" strokeWidth="6"/></svg>Rest 2nd gen</span>
 <span><svg viewBox="0 0 100 62" aria-hidden><circle cx="32" cy="31" r="23" fill="currentColor"/><circle cx="78" cy="31" r="13" stroke="currentColor" fill="none" strokeWidth="3"/><path d="M78 19v9" stroke="currentColor" strokeWidth="3"/></svg>Hatch Baby</span></div>
 <p><a href="https://help.hatch.co/hc/en-us/articles/24148624125335-Controlling-your-Rest-2nd-gen-without-the-app">Rest 2nd gen</a> · Tap the ring for favorites. Hold about three seconds to stop. Check Child Lock if it does not respond.</p>
 <p><a href="https://help.hatch.co/hc/en-us/articles/40619104259479-Hatch-Baby-Controls-Guide-Buttons-and-What-They-Do">Hatch Baby</a> · Press the large button for favorites, hold to stop and turn the dial for volume.</p><small>Control symbols only · Confirm the exact model in the app · Dec 29, 2026</small></div></details>
}
