import { setupNav } from "../../shared/setups/catalog";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { publications } from "@/lib/content";

import { StudioHeader, Wordmark } from "../../shared/StudioHeader";

export function Logo() {
  return <Link href="/" aria-label="Madabase home"><Wordmark /></Link>;
}

export function Header() {
  return <StudioHeader nav={[["Guides","/guides"],["Compare","/#choose-products"],["Research","/research"],...setupNav,["Categories","/#categories"],["Methodology","/methodology"]]} />;
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-intro">
          <Logo />
          <p>Independent buying research for the choices that shape a home and the people living in it.</p>
        </div>
        <div>
          <h2>Publications</h2>
          <ul>
            {publications.map((publication) => (
              <li key={publication.key}>
                <a href={publication.domain}>{publication.name}<ArrowUpRight size={13} aria-hidden="true" /></a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Editorial</h2>
          <ul>
            <li><Link href="/methodology">Methodology</Link></li>
            <li><Link href="/editorial-policy">Editorial policy</Link></li>
            <li><Link href="/affiliate-disclosure">Affiliate disclosure</Link></li>
            <li><Link href="/about">About Madabase</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="shell footer-bottom">
        <p>© 2026 Madabase. Research before the checkout page.</p>
        <div className="footer-legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
