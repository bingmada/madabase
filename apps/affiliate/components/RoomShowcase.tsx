"use client";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { useState } from "react";
import type { CatalogPurchase } from "@/lib/catalog-purchase";
import { AffiliateButton } from "./AffiliateButton";

export type RoomSpot = {
  x: number;
  y: number;
  label: string;
  name: string;
  fit: string;
  href: string;
  purchase: CatalogPurchase;
};
const number = (index: number) => String(index + 1).padStart(2, "0");

export function RoomShowcase({
  image,
  zone,
  spots,
}: {
  image: string;
  zone: string;
  spots: RoomSpot[];
}) {
  const [selected, setSelected] = useState(0);
  const index = selected < spots.length ? selected : 0;
  const current = spots[index];
  if (!current) return null;
  return (
    <>
      <div className="spotLayout">
        <div className="sceneBox">
          <div className="stageImage">
            <Image
              src={image}
              width={1672}
              height={941}
              alt={zone + " illustration"}
              priority
              unoptimized
            />
            {spots.map((item, i) => (
              <button
                type="button"
                className="pickDot"
                key={item.href}
                style={{ left: item.x + "%", top: item.y + "%" }}
                onClick={() => setSelected(i)}
                aria-controls="room-choice"
                aria-label={`Show ${item.label.toLowerCase()} · ${item.name}`}
                aria-pressed={index === i}
              >
                <span>
                  {i === index ? <Check aria-hidden /> : <Plus aria-hidden />}
                </span>
              </button>
            ))}
            <span className="sceneCaption">Room illustration</span>
          </div>
        </div>
        <div className="spotDetails">
          <div className="spotHeader">
            <span className="st-meta">
              <i />
              Shop the room
            </span>
            <div>
              <button
                type="button"
                className="room-ico"
                aria-label="Previous product"
                onClick={() =>
                  setSelected((index + spots.length - 1) % spots.length)
                }
              >
                <ArrowLeft />
              </button>
              <button
                type="button"
                className="room-ico"
                aria-label="Next product"
                onClick={() => setSelected((index + 1) % spots.length)}
              >
                <ArrowRight />
              </button>
            </div>
          </div>
          <div id="room-choice">
            <div aria-live="polite" aria-atomic="true">
              <div className="spotCopy" key={current.href}>
                <p className="st-meta">
                  {number(index)} / {current.label}
                </p>
                <h2>
                  <a href={current.href}>{current.name}</a>
                </h2>
                <p>{current.fit}</p>
              </div>
            </div>
            <div className="spotLine">
              <AffiliateButton
                {...current.purchase}
                key={current.purchase.product.slug}
                position="room-feature"
                appearance="room"
                resolveCreatorsListing={false}
              />
              <a className="st-textLink" href={current.href}>
                Full review <ArrowRight aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="spotRail" role="group" aria-label="Products in this room">
        {spots.map((item, i) => (
          <button
            type="button"
            key={item.href}
            aria-pressed={i === index}
            aria-controls="room-choice"
            onClick={() => setSelected(i)}
          >
            <small>{number(i)}</small>
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
