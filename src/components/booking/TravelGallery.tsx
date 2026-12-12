"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function TravelGallery({ title, images }: { title: string; images: string[] }) {
  const photos = images.filter(Boolean);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (photos.length < 2) return;
    const timer = window.setInterval(() => {
      setActive((value) => (value + 1) % photos.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [photos.length]);

  // The early return has to come after every hook: returning before
  // useEffect would change the hook order between renders.
  if (photos.length === 0) return null;
  const current = photos[Math.min(active, photos.length - 1)];

  function prev() {
    setActive((value) => (value - 1 + photos.length) % photos.length);
  }
  function next() {
    setActive((value) => (value + 1) % photos.length);
  }

  return (
    <div className="travel-gallery">
      <div className="travel-gallery-main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={current} src={current} alt={title} className="travel-gallery-img" />
        {photos.length > 1 ? (
          <>
            <button type="button" className="travel-gallery-nav is-prev" onClick={prev} aria-label="Photo précédente">
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="travel-gallery-nav is-next" onClick={next} aria-label="Photo suivante">
              <ChevronRight size={18} />
            </button>
            <div className="travel-gallery-count">
              {active + 1} / {photos.length}
            </div>
          </>
        ) : null}
      </div>
      {photos.length > 1 ? (
        <div className="travel-gallery-thumbs">
          {photos.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              className={`travel-gallery-thumb ${index === active ? "is-active" : ""}`}
              onClick={() => setActive(index)}
              aria-label={`Photo ${index + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
