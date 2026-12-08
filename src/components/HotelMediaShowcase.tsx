"use client";

import { useState } from "react";
import { Images, Video, ImageIcon } from "lucide-react";
import HotelVideo from "./HotelVideo";

interface HotelImage {
  url: string;
  urlHd?: string;
  caption?: string;
  order?: number;
  defaultImage?: boolean;
}

const REAL_IMAGES: HotelImage[] = [
  {
    url: "https://snaphotelapi.com/hotels/322367676.jpg",
    caption: "hotel building",
    order: 1,
    defaultImage: false,
  },
  {
    url: "https://snaphotelapi.com/hotels/399360240.jpg",
    caption: "swimming pool",
    order: 7,
    defaultImage: false,
  },
  {
    url: "https://static.cupid.travel/hotels/524489007.jpg",
    urlHd: "https://static.cupid.travel/hotels/524489007.jpg",
    caption: "",
    order: 0,
    defaultImage: true,
  },
  {
    url: "https://static.cupid.travel/hotels/333925043.jpg",
    urlHd: "https://static.cupid.travel/hotels/333925043.jpg",
    caption: "",
    order: 0,
    defaultImage: false,
  },
  {
    url: "https://static.cupid.travel/hotels/40322143.jpg",
    urlHd: "https://static.cupid.travel/hotels/40322143.jpg",
    caption: "",
    order: 0,
    defaultImage: false,
  },
  {
    url: "https://static.cupid.travel/hotels/333925055.jpg",
    urlHd: "https://static.cupid.travel/hotels/333925055.jpg",
    caption: "",
    order: 0,
    defaultImage: false,
  },
];

const REAL_VIDEO = "https://static.nuitee.cloud/videos/lpf82e2.mp4";

type Tab = "photos" | "video";

/**
 * Shows the media fields returned by the Hotel Data API, using the sample
 * payloads published in the official Nuitee Connect documentation.
 */
export default function HotelMediaShowcase() {
  const [tab, setTab] = useState<Tab>("photos");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const ordered = [...REAL_IMAGES].sort(
    (a, b) => (a.order ?? 99) - (b.order ?? 99),
  );
  const current = lightbox != null ? ordered[lightbox] : null;

  return (
    <div>
      <div className="flex gap-1.5">
        <TabButton
          active={tab === "photos"}
          onClick={() => setTab("photos")}
          icon={<Images className="h-3.5 w-3.5" />}
          label={`Photos (${ordered.length})`}
        />
        <TabButton
          active={tab === "video"}
          onClick={() => setTab("video")}
          icon={<Video className="h-3.5 w-3.5" />}
          label="Video"
        />
      </div>

      <div className="mt-4">
        {tab === "photos" ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {ordered.map((img, i) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setLightbox(i)}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-ink-200 bg-ink-100 transition hover:border-nc-300 hover:shadow-md"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.caption || `Hotel photo ${i + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                  {img.caption ? (
                    <span className="absolute inset-x-0 bottom-0 translate-y-2 p-2.5 text-left text-[11.5px] font-medium text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                      {img.caption}
                    </span>
                  ) : null}
                  {img.defaultImage ? (
                    <span className="absolute top-2 left-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-nc-800">
                      Default
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1.5 font-mono text-[11.5px] text-ink-400">
              <ImageIcon className="h-3 w-3" />
              hotelImages[] — url, urlHd, caption, order, defaultImage
            </p>
          </>
        ) : (
          <>
            <HotelVideo
              src={REAL_VIDEO}
              hotelName="Sample property"
            />
            <p className="mt-3 font-mono text-[11.5px] text-ink-400">
              videoUrl — URL of the hotel&apos;s video
            </p>
          </>
        )}
      </div>

      {current ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/95 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.urlHd || current.url}
            alt={current.caption || "Hotel photo"}
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 rounded-lg bg-white/10 px-3 py-1.5 text-[13px] text-white transition hover:bg-white/20"
          >
            Close
          </button>
          {current.caption ? (
            <p className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-ink-950/80 px-3 py-1.5 text-[12.5px] text-white">
              {current.caption}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
        active
          ? "bg-nc-900 text-white"
          : "border border-ink-200 bg-white text-ink-600 hover:bg-ink-50"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
