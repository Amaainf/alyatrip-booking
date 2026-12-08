"use client";

import { useState } from "react";
import { Play, X } from "lucide-react";

interface Props {
  url: string;
  alt?: string;
  kind: "image" | "video";
  caption?: string;
}

/**
 * Renders an image or a video pulled from the official Nuitee Connect
 * documentation. Videos play inline with a poster frame.
 */
export default function DocMedia({ url, alt, kind, caption }: Props) {
  const [playing, setPlaying] = useState(false);

  if (kind === "video") {
    return (
      <figure className="my-6 overflow-hidden rounded-xl border border-ink-200 bg-ink-950">
        <div className="relative aspect-video">
          {playing ? (
            <video
              src={url}
              controls
              autoPlay
              playsInline
              className="h-full w-full object-contain"
            >
              Your browser does not support the video tag.
            </video>
          ) : (
            <>
              <video
                src={url}
                preload="metadata"
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label="Play video"
                className="absolute inset-0 flex items-center justify-center bg-ink-950/25 transition hover:bg-ink-950/40"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-nc-900 shadow-xl transition hover:scale-105">
                  <Play className="ml-1 h-7 w-7" />
                </span>
              </button>
            </>
          )}
        </div>
        {caption ? (
          <figcaption className="border-t border-white/10 px-4 py-2.5 text-[12px] text-ink-400">
            {caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  return (
    <figure className="my-6">
      <div className="overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt || ""}
          loading="lazy"
          className="h-auto w-full"
        />
      </div>
      {caption ? (
        <figcaption className="mt-2 text-[12.5px] text-ink-500">{caption}</figcaption>
      ) : null}
    </figure>
  );
}

export function DocLightbox({
  url,
  alt,
  onClose,
}: {
  url: string;
  alt?: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/95 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt || ""}
        className="max-h-full max-w-full rounded-lg object-contain"
      />
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 rounded-lg bg-white/10 p-2 text-white transition hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
}
