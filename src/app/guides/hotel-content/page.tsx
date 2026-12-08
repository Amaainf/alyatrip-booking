import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Image, Star, BedDouble, Sparkles, Video } from "lucide-react";
import HighlightedCode from "@/components/HighlightedCode";
import MethodBadge from "@/components/MethodBadge";
import HotelMediaShowcase from "@/components/HotelMediaShowcase";

export const metadata: Metadata = {
  title: "Hotel content",
  description:
    "Retrieve hotel details like photos, amenities, ratings, and room information to enrich your search results.",
};

const HOTELS_LIST = `curl -X GET "https://api.liteapi.travel/v3.0/data/hotels?countryCode=IT&cityName=Rome&limit=20" \\
  -H "X-API-Key: YOUR_API_KEY"`;

const HOTEL_DETAIL = `curl -X GET "https://api.liteapi.travel/v3.0/data/hotel?hotelId=lp3803c&language=en" \\
  -H "X-API-Key: YOUR_API_KEY"`;

const HOTEL_REVIEWS = `curl -X GET "https://api.liteapi.travel/v3.0/data/reviews?hotelId=lp3803c&limit=10" \\
  -H "X-API-Key: YOUR_API_KEY"`;

const FACILITIES = `curl -X GET "https://api.liteapi.travel/v3.0/data/facilities?language=en" \\
  -H "X-API-Key: YOUR_API_KEY"`;

const CARD_TSX = `interface HotelCard {
  id: string;
  name: string;
  main_photo: string;
  hotelImages: { url: string; urlHd?: string; caption?: string; order?: number }[];
  videoUrl?: string;
  rating: number;
  reviewCount: number;
  amenities: string[];
  price?: { amount: number; currency: string };
}

export function HotelCard({ hotel }: { hotel: HotelCard }) {
  // Order the gallery, then pick the hero image
  const gallery = [...hotel.hotelImages].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  return (
    <article className="overflow-hidden rounded-xl border border-neutral-200">
      <img src={hotel.main_photo} alt={hotel.name} className="h-40 w-full object-cover" />

      {hotel.videoUrl && (
        <video src={hotel.videoUrl} preload="metadata" playsInline className="w-full" />
      )}

      <div className="p-4">
        <h3 className="font-semibold">{hotel.name}</h3>
        <p className="text-sm text-neutral-500">
          <Star className="inline h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {hotel.rating} ({hotel.reviewCount} reviews)
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {hotel.amenities.map((a) => (
            <li key={a} className="rounded bg-neutral-100 px-2 py-0.5 text-xs">
              {a}
            </li>
          ))}
        </ul>
        {hotel.price && (
          <p className="mt-3 text-lg font-bold">
            {hotel.price.currency} {hotel.price.amount}
          </p>
        )}
      </div>
    </article>
  );
}`;

const CONTENT_SECTIONS = [
  {
    icon: Image,
    title: "Photos",
    desc: "Property photos with dimensions and categories, so you can pick a hero image per listing and build a gallery without extra calls.",
  },
  {
    icon: Video,
    title: "Video",
    desc: "A single videoUrl per property — the shortest path to a property video on your detail page.",
  },
  {
    icon: Sparkles,
    title: "Amenities",
    desc: "Facilities come from a shared, normalised list with multi-language support — one facility ID means the same thing across every property.",
  },
  {
    icon: Star,
    title: "Ratings and reviews",
    desc: "Aggregate score, review count and the full review feed per property, so you can show a trustworthy rating badge.",
  },
  {
    icon: BedDouble,
    title: "Room information",
    desc: "Room types, bed configurations, room amenities and room views — the details your customers compare before booking.",
  },
];

export default function HotelContentPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-nc-200 bg-nc-50 px-3 py-1 text-[11.5px] font-medium text-nc-700">
          Hotel content
        </span>
        <h1 className="mt-4 text-[36px] leading-tight font-bold tracking-tight text-ink-950">
          Hotel content
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-500">
          Retrieve hotel details like photos, amenities, ratings, and room
          information for your customers. Content lives in the Hotel Data API and
          is separate from availability — fetch it once and cache it.
        </p>
      </header>

      {/* The four pillars */}
      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        {CONTENT_SECTIONS.map((s) => (
          <div key={s.title} className="nc-card p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-nc-50 text-nc-700">
              <s.icon className="h-4 w-4" />
            </span>
            <h2 className="mt-3.5 text-[15px] font-semibold text-ink-900">
              {s.title}
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
              {s.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Media showcase — real payloads from the official docs */}
      <section className="mt-12">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Photos and video
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-500">
          The Hotel Data API returns a full media set per property. These are
          the real payloads published in the official documentation — the same
          shapes your integration will receive.
        </p>

        <div className="mt-5">
          <HotelMediaShowcase />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-5">
            <h3 className="text-[13.5px] font-semibold text-ink-900">
              Media fields
            </h3>
            <ul className="mt-2.5 flex flex-col gap-2">
              {[
                { field: "hotelImages[]", desc: "Array of images with url, urlHd, caption, order and defaultImage." },
                { field: "main_photo", desc: "Single URL for the hero image." },
                { field: "thumbnail", desc: "Single URL for the list thumbnail." },
                { field: "videoUrl", desc: "Single URL for the property video." },
              ].map((f) => (
                <li key={f.field}>
                  <code className="font-mono text-[12.5px] font-semibold text-nc-800">
                    {f.field}
                  </code>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-500">
                    {f.desc}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-5">
            <h3 className="text-[13.5px] font-semibold text-ink-900">
              Rendering them
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">
              Order the gallery with the{" "}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11.5px]">
                order
              </code>{" "}
              field and mark the hero with{" "}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11.5px]">
                defaultImage
              </code>
              . Use{" "}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11.5px]">
                urlHd
              </code>{" "}
              for the lightbox and{" "}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11.5px]">
                url
              </code>{" "}
              for thumbnails.
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-ink-500">
              Room-level photos live under a separate path —{" "}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11.5px]">
                rooms-large-pictures
              </code>{" "}
              — and join to rates through{" "}
              <code className="rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[11.5px]">
                mappedRoomId
              </code>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Endpoints */}
      <section className="mt-14">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          The endpoints
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
          Four calls cover the whole content layer.
        </p>

        <div className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white">
          <ul className="divide-y divide-ink-100">
            {[
              {
                method: "GET" as const,
                path: "/data/hotels",
                name: "Retrieve a list of hotels",
                desc: "Filter by country, city and more to resolve hotel IDs for a destination.",
                href: "/docs/hotel-data/get-data-hotels",
              },
              {
                method: "GET" as const,
                path: "/data/hotel",
                name: "Get the details of a hotel",
                desc: "Full content for a single property: photos, amenities, description, policies.",
                href: "/docs/hotel-data/get-data-hotel",
              },
              {
                method: "GET" as const,
                path: "/data/reviews",
                name: "Get the reviews of a hotel",
                desc: "The review feed and aggregate rating for a property.",
                href: "/docs/hotel-data/get-data-reviews",
              },
              {
                method: "GET" as const,
                path: "/data/facilities",
                name: "List hotel facilities",
                desc: "The shared facility catalogue, with multi-language labels.",
                href: "/docs/hotel-data/get-data-facilities",
              },
            ].map((e) => (
              <li key={e.path}>
                <Link
                  href={e.href}
                  className="group flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-nc-50/40"
                >
                  <MethodBadge method={e.method} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium text-ink-900">
                      {e.name}
                    </span>
                    <span className="mt-0.5 block font-mono text-[12px] text-ink-400">
                      {e.path}
                    </span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-ink-500">
                      {e.desc}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-nc-600" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Examples */}
      <section className="mt-14">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Examples
        </h2>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              1 — Resolve hotels in a city
            </h3>
            <HighlightedCode code={HOTELS_LIST} lang="bash" label="cURL" />
          </div>
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              2 — Fetch one hotel&apos;s content
            </h3>
            <HighlightedCode code={HOTEL_DETAIL} lang="bash" label="cURL" />
          </div>
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              3 — Reviews and rating
            </h3>
            <HighlightedCode code={HOTEL_REVIEWS} lang="bash" label="cURL" />
          </div>
          <div>
            <h3 className="mb-2.5 text-[13px] font-semibold text-ink-700">
              4 — Facility catalogue
            </h3>
            <HighlightedCode code={FACILITIES} lang="bash" label="cURL" />
          </div>
        </div>
      </section>

      {/* Rendering */}
      <section className="mt-14">
        <h2 className="text-[22px] font-bold tracking-tight text-ink-900">
          Rendering a hotel card
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-500">
          Map the content payload to your own view model, then render. Keep the
          price separate from content — availability comes from the Search API.
        </p>
        <div className="mt-5">
          <HighlightedCode code={CARD_TSX} lang="tsx" label="HotelCard.tsx" />
        </div>
      </section>

      {/* Tips */}
      <section className="mt-14 rounded-2xl border border-nc-200 bg-nc-50/50 p-6">
        <h2 className="text-[17px] font-semibold text-nc-900">
          Practical notes
        </h2>
        <ul className="mt-3 flex flex-col gap-2.5">
          {[
            "Content is static — fetch it once per property and cache it rather than requesting it on every search.",
            "Use the language parameter to serve content in the guest's language; facility labels are localised too.",
            "Hotel IDs come from the list endpoint — a stable ID per property across all API groups.",
            "Room-level amenities and views are separate from property-level facilities — don't merge them.",
          ].map((t) => (
            <li key={t} className="flex gap-2.5 text-[14px] leading-relaxed text-nc-900/80">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-nc-500" />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/docs/hotel-data"
            className="inline-flex items-center gap-1.5 rounded-lg bg-nc-900 px-4 py-2 text-[13px] font-medium text-white transition hover:bg-nc-800"
          >
            Hotel Data API reference
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/guides/recipes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-nc-300 bg-white px-4 py-2 text-[13px] font-medium text-nc-800 transition hover:bg-nc-100"
          >
            Code recipes
          </Link>
        </div>
      </section>
    </div>
  );
}
