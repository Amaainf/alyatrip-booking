import { notFound, redirect } from "next/navigation";
import { groupById } from "@/lib/booking/endpoint-map";
import {
  AnalyticsScreen,
  CatalogScreen,
  LoyaltyScreen,
  MatchScreen,
  PricesScreen,
  SupplyScreen,
} from "@/components/booking/office/WorkScreens";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function day(value: string, fallback: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

export default async function OfficeSection({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { section } = await params;
  const query = await searchParams;
  const group = groupById(section);
  if (!group) notFound();
  if (group.live) redirect(group.live);

  if (section === "analytics") {
    return <AnalyticsScreen from={day(one(query.from), "2026-01-01")} to={day(one(query.to), "2026-12-31")} />;
  }
  if (section === "loyalty") return <LoyaltyScreen guestId={one(query.guestId).replace(/\D/g, "").slice(0, 12)} />;
  if (section === "catalog") return <CatalogScreen q={one(query.q)} kind={one(query.kind)} />;
  if (section === "match") {
    return (
      <MatchScreen
        hotelId={one(query.hotelId).slice(0, 40)}
        jobId={one(query.jobId).slice(0, 80)}
      />
    );
  }
  if (section === "prices") return <PricesScreen country={one(query.country).slice(0, 2).toUpperCase()} city={one(query.city).slice(0, 60)} />;
  if (section === "supply") return <SupplyScreen />;
  notFound();
}
