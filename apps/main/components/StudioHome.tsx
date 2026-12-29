"use client";
import { useEffect, useState, useRef, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Plus,
  Search,
  Wifi,
  LampDesk,
  Baby,
  House,
  PawPrint,
} from "lucide-react";
import { rooms, decoPath, tapoPath } from "../../shared/studio-rooms";

const icons = {
  network: Wifi,
  homeoffice: LampDesk,
  smarthome: House,
  baby: Baby,
  pet: PawPrint,
};

export function StudioHome({
  featured,
}: {
  featured: ({ name: string; href: string } | null)[];
}) {
  const [active, setActive] = useState(0);
  const room = rooms[active];
  function hover(i: number) {
    return { onPointerEnter: () => setActive(i), onFocus: () => setActive(i) };
  }
  return (
    <section className="st-stage" aria-label="Explore rooms">
      <script dangerouslySetInnerHTML={{__html:`(function(){var t=document.documentElement.dataset.theme==='day'?'day':'house';var p=document.createElement('link');p.rel='preload';p.as='image';p.fetchPriority='high';p.href='/studio/'+t+(matchMedia('(max-width:760px)').matches?'-800':'-1536')+'.webp';document.head.appendChild(p)})()`}}/>
      <div className="st-stageSky" />
      <div className="st-wrap st-above">
        <div className="st-intro">
          <div className="st-headline">
            <span className="st-cut">
              <span>
                Home,
                <svg
                  viewBox="0 0 102 102"
                  className="st-flare"
                  aria-hidden="true"
                >
                  <path
                    d="M51 1v100M1 51h100M15.65 15.65l70.7 70.7m0-70.7-70.7 70.7M31.9 4.8l38.2 92.4M4.8 70.1l92.4-38.2M4.8 31.9l92.4 38.2M31.9 97.2l38.2-92.4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                  />
                </svg>
              </span>
            </span>
            <span className="st-cut">
              <span>
                decoded<span className="st-dot">.</span>
              </span>
            </span>
          </div>
          <div className="st-lead">
            <h1>Find gear that fits your home.</h1> Independent buying guides
            and model comparisons.
          </div>
          <div className="st-calls">
            <a
              className="st-action"
              href="#categories"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  document.dispatchEvent(new Event("studio-rooms"));
                }
              }}
            >
              Explore rooms <ArrowRight size={20} />
            </a>
            <a className="st-textLink" href="/search">
              <Search size={19} />
              Find a model
            </a>
            <a className="st-textLink" href="#choose-products">Compare models ↓</a>
          </div>
        </div>
        <div className="st-world">
          <div
            className="st-villa"
            style={
              { "--hx": room.x + "%", "--hy": room.y + "%" } as CSSProperties
            }
          >
            <div
              className="st-scenery"
              role="img"
              aria-label="An open house with a study, nursery, living room, kitchen and terrace."
            />
            <div className="st-sparks" aria-hidden="true">
              {Array.from({ length: 26 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 377) % 960) / 10 + 2 + "%",
                    top: ((i * 171) % 680) / 10 + 18 + "%",
                    animationDelay: -((i * 13) % 60) / 10 + "s",
                    animationDuration: 4 + (i % 5) + "s",
                  }}
                />
              ))}
            </div>
            {rooms.map((r, i) => (
              <a
                className={`st-pin ${active === i ? "st-active" : ""} ${r.x > 56 ? "st-toLeft" : ""}`}
                key={r.id}
                href={featured[i]?.href ?? r.url}
                style={{ "--x": r.x + "%", "--y": r.y + "%" } as CSSProperties}
                aria-label={
                  featured[i]
                    ? `View ${featured[i].name} · ${r.title} details and buying options`
                    : `Explore ${r.title}`
                }
                {...hover(i)}
              >
                <span className="st-target">
                  <Plus />
                </span>
                <span className="st-tag">
                  {featured[i]?.name ?? r.title}
                  <ArrowUpRight />
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="st-wrap st-stageFoot" id="categories">
        <nav className="st-rail" aria-label="Categories">
          {rooms.map((r, i) => {
            const Icon = icons[r.id];
            return (
              <a
                href={r.url}
                aria-label={r.title}
                className={i === active ? "st-active" : ""}
                key={r.id}
                {...hover(i)}
              >
                <Icon />
                <span>{r.title}</span>
                <em>{r.short}</em>
              </a>
            );
          })}
        </nav>
        <a
          className="st-down"
          href="#feature"
          aria-label="Scroll to featured guides"
        >
          <ArrowDown />
        </a>
      </div>
    </section>
  );
}
const features = [
  {
    href: "https://network.madabase.com" + decoPath,
    topic: "Home network",
    title: "Where does the switch go?",
    sub: "Trace the path from the main Deco to each room and count the ports you’ll need.",
    action: "Try the wiring planner",
    img: "network-tp-link-deco-be63-wifi-7-mesh-realistic",
    tone: "#a3cbff",
  },
  {
    href: "https://smarthome.madabase.com" + tapoPath,
    topic: "Smart home",
    title: "One plug or the other?",
    sub: "Choose between the Tapo P110M and P125M by what you want to measure and how many outlets you use.",
    action: "Choose a plug",
    img: "smarthome",
    tone: "#ffc690",
  },
  {
    href: "/guides/connected-home-buying-order",
    topic: "Field guide",
    title: "What comes before automation?",
    sub: "Start with the Wi-Fi signal, then match controllers and devices to the rooms they serve.",
    action: "Read the guide",
    img: "network",
    tone: "#cdbaf8",
  },
];
export function InFocus() {
  const [index, select] = useState(0);
  const chapters = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !chapters.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting)
            select(Number((e.target as HTMLElement).dataset.index));
      },
      {
        rootMargin: `-${innerHeight * 0.44}px 0px -${innerHeight * 0.44}px 0px`,
      },
    );
    for (const article of chapters.current.children) observer.observe(article);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="st-highlights" id="feature">
      <div className="st-wrap">
        <div className="st-sectionTop">
          <h2>
            In focus<span className="st-dot">.</span>
          </h2>
          <div className="st-calls">
            <a className="st-textLink" href="#workbench">Try the calculators <ArrowDown size={18} /></a>
            <a className="st-textLink" href="#choose-products">
              Compare models <ArrowDown size={18} />
            </a>
            <Link className="st-textLink" href="/guides">
              All guides <ArrowRight size={18} />
            </Link>
          </div>
        </div>
        <div className="st-spread">
          <div className="st-frames">
            {features.map((s, i) => (
              <a
                key={s.href}
                href={s.href}
                aria-label={s.action}
                aria-hidden={i !== index}
                tabIndex={i === index ? 0 : -1}
                className={`st-frame ${i === index ? "st-active" : ""}`}
              >
                <Image unoptimized src={`/studio/${s.img}.webp`} fill alt="" />
                <span className="st-openCircle">
                  <ArrowUpRight />
                </span>
              </a>
            ))}
          </div>
          <div className="st-chapters" ref={chapters}>
            {features.map((s, i) => (
              <article
                key={s.href}
                data-index={i}
                style={
                  {
                    "--tone": s.tone,
                    "--still": `url(/studio/${s.img}.webp)`,
                  } as CSSProperties
                }
              >
                <div className="st-chapter">
                  <div className="st-meta">
                    0{i + 1} / 03 &nbsp; · &nbsp; {s.topic}
                  </div>
                  <h3>
                    <a href={s.href}>{s.title}</a>
                  </h3>
                  <p>{s.sub}</p>
                  <a href={s.href} className="st-outline">
                    {s.action}
                    <ArrowRight size={20} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
