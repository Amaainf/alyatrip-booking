"use client";

import { useRef, useState } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize2 } from "lucide-react";

interface Props {
  src: string;
  poster?: string;
  hotelName: string;
}

/**
 * Renders the hotel video returned by the Hotel Data API (`videoUrl`).
 * Uses the native controls so streaming and range requests work as expected.
 */
export default function HotelVideo({ src, poster, hotelName }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
    } else {
      v.pause();
    }
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }

  function fullscreen() {
    const v = videoRef.current;
    if (!v) return;
    if (v.requestFullscreen) void v.requestFullscreen();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-ink-950">
      <div className="relative aspect-video">
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          preload="metadata"
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          className="h-full w-full object-contain"
        >
          Your browser does not support the video tag.
        </video>

        {!playing ? (
          <button
            type="button"
            onClick={toggle}
            aria-label={`Play video of ${hotelName}`}
            className="absolute inset-0 flex items-center justify-center bg-ink-950/25 transition hover:bg-ink-950/40"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-nc-900 shadow-xl transition hover:scale-105">
              <Play className="ml-1 h-7 w-7" />
            </span>
          </button>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-ink-950/90 to-transparent px-3 pt-8 pb-2.5 opacity-0 transition group-hover:opacity-100 hover:opacity-100">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="rounded-md p-1.5 text-white transition hover:bg-white/15"
          >
            {playing ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute" : "Mute"}
            className="rounded-md p-1.5 text-white transition hover:bg-white/15"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={fullscreen}
            aria-label="Fullscreen"
            className="ml-auto rounded-md p-1.5 text-white transition hover:bg-white/15"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5">
        <p className="min-w-0 truncate text-[12.5px] font-medium text-ink-200">
          {hotelName} — property video
        </p>
        <code className="shrink-0 font-mono text-[11px] text-ink-400">videoUrl</code>
      </div>
    </div>
  );
}
