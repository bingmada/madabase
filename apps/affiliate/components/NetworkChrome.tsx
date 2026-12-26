import { setupNav } from "../../shared/setups/catalog";
import Link from "next/link";
import { StudioHeader } from "../../shared/StudioHeader";
import type { SiteConfig } from "@/lib/sites";
import { PageCommissionDisclosure } from "./PageCommissionDisclosure";
import { NetworkJourneyEvents } from "./NetworkPlanState";

const nav=[ ["Wi-Fi & mesh","/categories/wifi"],["Wired & installation","/categories/wired"],["Power & recovery","/categories/backup"],["Search models","/search"] ];
export function NetworkChrome({site,children}:{site:SiteConfig;children:React.ReactNode}) {
  return <body className="network-site" data-site={site.key}>
    <a className="network-skip" href="#network-main">Skip to content</a>
    <StudioHeader site={site.key} nav={[["Guides","/#guides"],["Compare","/#choose-products"],["Tools","/#tools"],...setupNav,...nav,["Ethernet checker","/compatibility/ethernet"],["Methodology","/methodology"]]}/>
    <div id="network-main" tabIndex={-1}/><NetworkJourneyEvents/>{children}
    <footer className="network-footer"><div className="shell"><div className="network-footer-top"><div><Link className="network-logo" href="/">Signalwise<span>Picks</span></Link><p>Home-network decisions from Madabase.</p><p>Keep useful equipment. Match the complete path before buying.</p></div><nav aria-label="Topic libraries">{nav.map(([name,href])=><Link key={href} href={href}>{name}</Link>)}<Link href="/compatibility/ethernet">Ethernet checker</Link></nav><nav aria-label="Site information">{["about","methodology","editorial-policy","affiliate-disclosure","privacy","contact"].map(slug=><Link key={slug} href={slug === "editorial-policy" ? "https://madabase.com/editorial-policy" : `/${slug}`}>{({about:"About",methodology:"Research method","editorial-policy":"Editorial policy","affiliate-disclosure":"Affiliate disclosure",privacy:"Privacy",contact:"Contact"} as Record<string,string>)[slug]}</Link>)}</nav></div><PageCommissionDisclosure>{site.disclosure}</PageCommissionDisclosure><p className="network-footer-network"><a href="https://madabase.com">Madabase research</a><a href="https://homeoffice.madabase.com">Homeoffice equipment and compatibility</a><a href="https://smarthome.madabase.com">Smart-home control and compatibility</a></p></div></footer>
  </body>;
}
