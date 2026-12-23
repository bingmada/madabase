import Image from "next/image";
import art from "../../shared/studio-art.json";
import { SaveModel } from "../../shared/StudioHeader";
import type { Product } from "@/lib/types";

export function ModelScene({ product }: { product: Product }) {
  const illustration =
    (art as Record<string, string>)[product.site + ":" + product.slug] ||
    product.site + ".webp";
  return (
    <div className="st-model-scene">
      <Image src={"/studio/" + illustration} alt="" fill unoptimized />
      <span>Room illustration</span>
      <SaveModel name={product.name} href={"/reviews/" + product.slug} />
    </div>
  );
}
