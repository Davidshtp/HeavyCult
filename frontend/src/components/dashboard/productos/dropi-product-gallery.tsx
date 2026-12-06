"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ImageOffIcon } from "lucide-react";
import type { RemoteProduct } from "@/lib/dropi-api";

export function DropiProductGallery({
  product,
  compact = false,
}: {
  product: RemoteProduct;
  compact?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const image = product.gallery[index];
  return (
    <div>
      <div
        className={`relative flex items-center justify-center overflow-hidden ${compact ? "aspect-[4/3] bg-white/[0.02]" : "h-80 rounded-2xl bg-[#f2f2f4] sm:h-96"}`}
      >
        {image && !failed.includes(image.urlS3) ? (
          <Image
            src={image.urlS3}
            alt={`${product.name}, imagen ${index + 1}`}
            width={640}
            height={480}
            unoptimized
            referrerPolicy="no-referrer"
            className={
              compact
                ? "absolute inset-0 size-full object-cover transition duration-500 motion-safe:group-hover:scale-[1.04]"
                : "h-full w-full object-contain p-5"
            }
            onError={() => setFailed((values) => [...values, image.urlS3])}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-zinc-500">
            <ImageOffIcon className="size-10" />
            <span className="text-xs">Imagen no disponible</span>
          </div>
        )}
        {product.gallery.length > 1 && (
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
            <button
              type="button"
              aria-label="Imagen anterior"
              onClick={() =>
                setIndex(
                  (index + product.gallery.length - 1) % product.gallery.length,
                )
              }
              className="rounded-full bg-white/95 p-2 text-zinc-800 shadow-sm hover:bg-violet-100"
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            <span className="rounded-full bg-white/95 px-3 py-1 text-[10px] font-medium text-zinc-600 shadow-sm">
              {index + 1} / {product.gallery.length}
            </span>
            <button
              type="button"
              aria-label="Imagen siguiente"
              onClick={() => setIndex((index + 1) % product.gallery.length)}
              className="rounded-full bg-white/95 p-2 text-zinc-800 shadow-sm hover:bg-violet-100"
            >
              <ChevronRightIcon className="size-4" />
            </button>
          </div>
        )}
      </div>
      {!compact && product.gallery.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          {product.gallery.map((photo, position) => (
            <button
              type="button"
              key={`${photo.urlS3}-${position}`}
              aria-label={`Ver imagen ${position + 1}`}
              aria-pressed={position === index}
              onClick={() => setIndex(position)}
              className={`size-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${index === position ? "border-violet-400" : "border-transparent"}`}
            >
              <Image
                src={photo.urlS3}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="size-full object-contain"
                referrerPolicy="no-referrer"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
