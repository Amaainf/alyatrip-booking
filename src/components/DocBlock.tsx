import { Play } from "lucide-react";

interface Block {
  index: number;
  html: string;
  video: string | null;
  image: string | null;
  hasSvg: boolean;
}

interface Props {
  block: Block;
}

/**
 * Renders an interactive HTML block from the official documentation
 * (booking flow, product tiles, hero illustrations).
 */
export default function DocBlock({ block }: Props) {
  if (block.video) {
    return (
      <div className="my-6 overflow-hidden rounded-xl border border-ink-200 bg-ink-950">
        <video
          src={block.video}
          autoPlay
          muted
          loop
          playsInline
          className="h-auto w-full"
        />
      </div>
    );
  }

  if (block.image) {
    return (
      <figure className="my-6 overflow-hidden rounded-xl border border-ink-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={block.image} alt="" className="h-auto w-full" />
      </figure>
    );
  }

  return (
    <div
      className="my-6"
      // The markup comes from the official Nuitee Connect documentation and
      // is embedded verbatim so the illustrations match the source.
      dangerouslySetInnerHTML={{ __html: block.html }}
    />
  );
}

export function BookingFlowBlock() {
  const steps = ["Search", "Prebook", "Book"];
  return (
    <div className="my-7 flex flex-wrap items-center justify-center gap-3">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center gap-3">
          {i > 0 ? (
            <span className="text-lg text-nc-400" aria-hidden="true">
              →
            </span>
          ) : null}
          <span className="flex items-center gap-2.5 rounded-full border border-nc-200 bg-nc-50 px-4 py-2.5 shadow-sm shadow-nc-900/5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-nc-900 text-[12px] font-bold text-white">
              {i + 1}
            </span>
            <span className="text-[15px] font-semibold text-nc-900">{label}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function ProductTilesBlock({
  tiles,
}: {
  tiles: { title: string; desc: string; tone: string }[];
}) {
  return (
    <div className="my-7 grid gap-3 sm:grid-cols-2">
      {tiles.map((t) => (
        <div key={t.title} className="rounded-xl border border-nc-200 bg-nc-50 p-4">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${t.tone} text-white`}
          >
            <Play className="h-3 w-3" />
          </span>
          <h3 className="mt-2.5 text-[15px] font-semibold text-nc-900">
            {t.title}
          </h3>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">
            {t.desc}
          </p>
        </div>
      ))}
    </div>
  );
}
