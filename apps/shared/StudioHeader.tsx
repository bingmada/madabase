"use client";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  Menu,
  Moon,
  Pause,
  Play,
  Search,
  Sun,
  X,
} from "lucide-react";
import { SearchForm } from "./SearchControls";
import { rooms, mainUrl, type Room } from "./studio-rooms";

type Entry = { href: string; name: string };
const key = "madabase:bookmarks:1";
let cache: Entry[] | undefined;
const empty: Entry[] = [];
function getSaved() {
  if (cache) return cache;
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    cache = Array.isArray(data)
      ? data.filter((e) => {
          if (!e || typeof e.name !== "string" || typeof e.href !== "string")
            return false;
          try {
            const u = new URL(e.href, location.href);
            return (
              (u.origin === location.origin ||
                rooms.some((r) => r.url === u.origin + "/")) &&
              /^\/(?:reviews|guides)\/[a-z0-9-]+$/.test(u.pathname)
            );
          } catch {
            return false;
          }
        })
      : [];
  } catch {
    cache = [];
  }
  return cache;
}
function subscribe(fn: () => void) {
  function changed(e: StorageEvent) {
    if (e.key === key || !e.key) {
      cache = undefined;
      fn();
    }
  }
  window.addEventListener("storage", changed);
  window.addEventListener("studio-saved", fn);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener("studio-saved", fn);
  };
}
function useSaved() {
  return useSyncExternalStore(subscribe, getSaved, () => empty);
}
function toggle(e: Entry) {
  const list = getSaved();
  cache = list.some((v) => v.href === e.href)
    ? list.filter((v) => v.href !== e.href)
    : [e, ...list];
  try {
    localStorage.setItem(key, JSON.stringify(cache));
  } catch {
    /* In memory for this tab. */
  }
  window.dispatchEvent(new Event("studio-saved"));
}
export function SaveModel({ href, name }: Entry) {
  const saved = useSaved().some((e) => e.href === href);
  return (
    <button
      type="button"
      className="st-save"
      aria-label={`Save ${name}`}
      aria-pressed={saved}
      title={saved ? "Remove from saved" : "Save this model"}
      onClick={() => toggle({ href, name })}
    >
      <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

export function Wordmark() {
  return (
    <span className="st-brand">
      <svg
        width="42"
        height="36"
        viewBox="0 0 49 39"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M3 35V16L16 5l13 11v19H19V16L32 5l13 11v19"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <circle cx="40.5" cy="5" r="3.5" fill="#ffae65" />
      </svg>
      madabase
    </span>
  );
}

type Props = { site?: Room; nav: string[][]; children?: ReactNode };
type Panel = "Rooms" | "Menu" | "Find a model or guide" | "Saved models";
export function StudioHeader({ site, nav, children }: Props) {
  const [panel, setPanel] = useState<Panel>("Menu");
  const [day, setDay] = useState(false);
  const [paused, pause] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLElement>(null);
  const saved = useSaved();
  const current = rooms.find((r) => r.id === site);
  function open(target: Panel) {
    setPanel(target);
    if (!dialog.current?.open) dialog.current?.showModal();
    requestAnimationFrame(() => {
      dialog.current
        ?.querySelector<HTMLInputElement>(
          target === "Find a model or guide" ? "input" : ".st-close",
        )
        ?.focus();
    });
  }
  useEffect(() => {
    const root = document.documentElement;
    setDay(root.dataset.theme === "day");
    pause(root.dataset.motion === "off");
    const update = () => {
      const y = window.scrollY;
      header.current?.classList.toggle("st-scrolled", y > 25);
      header.current?.style.setProperty(
        "--progress",
        String(y / Math.max(1, root.scrollHeight - innerHeight)),
      );
    };
    function keydown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !dialog.current?.open &&
        !(e.target as Element)?.closest?.(
          "input,select,textarea,[contenteditable]",
        )
      ) {
        e.preventDefault();
        open("Find a model or guide");
      }
    }
    function restore() {
      dialog.current?.close();
      update();
    }
    const showRooms = () => open("Rooms");
    document.addEventListener("studio-rooms", showRooms);
    update();
    window.addEventListener("pageshow", restore);
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("studio-rooms", showRooms);
      document.removeEventListener("keydown", keydown);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("scroll", update);
    };
  }, []);
  function preference(k: "theme" | "motion", v: string) {
    document.documentElement.dataset[k] = v;
    try {
      if (/(^|\.)madabase\.com$/.test(location.hostname)) {
        document.cookie = `mb_${k}=${v}; Path=/; Domain=madabase.com; Max-Age=15552000; SameSite=Lax; Secure`;
      } else localStorage.setItem("mb_" + k, v);
    } catch {
      /* Use the current document if storage is disabled. */
    }
  }
  function lights(el: HTMLButtonElement) {
    const apply = () => {
      preference("theme", day ? "night" : "day");
      setDay(!day);
    };
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (
      !doc.startViewTransition ||
      paused ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      apply();
      return;
    }
    const rect = el.getBoundingClientRect(),
      point = `at ${rect.x + rect.width / 2}px ${rect.y + rect.height / 2}px`;
    doc
      .startViewTransition(apply)
      .ready.then(() =>
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px ${point})`,
              `circle(${Math.hypot(innerWidth, innerHeight)}px ${point})`,
            ],
          },
          {
            duration: 810,
            easing: "cubic-bezier(.65,0,.16,1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ),
      )
      .catch(() => {});
  }
  const navigation = nav.map(([label, url]) => (
    <a key={label} href={url}>
      {label}
    </a>
  ));
  return (
    <>
      <header className="st-mast" ref={header}>
        <nav className="st-wrap st-topbar" aria-label="Primary navigation">
          <a
            className="st-home"
            href="/"
            aria-label={
              current ? `Madabase ${current.title} home` : "Madabase home"
            }
          >
            <Wordmark />
            {current && <span>{current.title}</span>}
          </a>
          <div className="st-mid">
            <button onClick={() => open("Rooms")}>
              Rooms <ChevronDown size={16} />
            </button>
            {navigation.slice(0, 3)}
          </div>
          <div className="st-right">
            <button
              className="st-lights"
              title="Day / Night"
              aria-label={day ? "Switch to night" : "Switch to day"}
              onClick={(e) => lights(e.currentTarget)}
            >
              <Sun />
              <Moon />
              <i />
            </button>
            <button
              aria-label="Search"
              onClick={() => open("Find a model or guide")}
            >
              <Search />
            </button>
            <button
              aria-label="Saved models"
              className="st-bookmarks"
              onClick={() => open("Saved models")}
            >
              <Bookmark />
              {saved.length > 0 && <sup>{saved.length}</sup>}
            </button>
            <button
              aria-label="Open navigation menu"
              onClick={() => open("Menu")}
            >
              <Menu />
            </button>
          </div>
        </nav>
      </header>
      <dialog
        className="st-drawer"
        ref={dialog}
        aria-label={panel}
        onClick={(e) => {
          if (e.target instanceof Element && e.target.closest("a"))
            dialog.current?.close();
          if (
            e.target === dialog.current &&
            e.clientX < dialog.current.getBoundingClientRect().left
          )
            dialog.current.close();
        }}
      >
        <div className="st-drawer-top">
          <h2>{panel}</h2>
          <button
            className="st-close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {panel === "Find a model or guide" && <SearchForm compact />}
        {panel === "Saved models" && (
          <div>
            <p>
              Saved on this site in this browser. Use the bookmark on a model
              card to add it here.
            </p>
            {saved.map((e) => (
              <div className="st-saved-row" key={e.href}>
                <a href={e.href}>{e.name}</a>
                <button
                  aria-label={`Remove ${e.name}`}
                  onClick={() => toggle(e)}
                >
                  <X size={20} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div hidden={panel !== "Menu" && panel !== "Rooms"}>
          <div className="st-room-list">
            {rooms.map((r) => (
              <a key={r.id} href={r.url}>
                <span
                  style={{ backgroundImage: `url(/studio/${r.id}.webp)` }}
                />
                {r.title}
                <ArrowUpRight size={20} />
              </a>
            ))}
          </div>
          <nav aria-label="Site navigation">
            <a href={site ? mainUrl : "/"}>Madabase home</a>
            {navigation}
            <a href="/search">Search</a>
            <button onClick={() => open("Saved models")}>Saved</button>
          </nav>
          {children}
          <button
            className="st-motion"
            onClick={() => {
              preference("motion", paused ? "on" : "off");
              pause(!paused);
            }}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
            {paused ? "Enable motion" : "Pause motion"}
          </button>
        </div>
      </dialog>
    </>
  );
}
