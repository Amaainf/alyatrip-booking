import { Suspense } from "react";
import DocsSidebar from "./DocsSidebar";

/**
 * Server wrapper: the sidebar reads the current path on the client,
 * so it must sit behind a Suspense boundary to stay prerenderable.
 */
export default function DocsSidebarShell({ activeId }: { activeId?: string }) {
  return (
    <Suspense fallback={<SidebarSkeleton />}>
      <DocsSidebar activeId={activeId} />
    </Suspense>
  );
}

function SidebarSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <div
          key={i}
          className="h-7 animate-pulse rounded-md bg-ink-100"
          style={{ width: `${70 - i * 5}%` }}
        />
      ))}
    </div>
  );
}
