import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { listReservations, updateReservationStatus, type TravelServiceKind } from "@/lib/travel/store";
import { formatDzd } from "@/lib/travel/pricing";

export const runtime = "nodejs";

function money(value: { toNumber?: () => number } | number | string) {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber?.() ?? Number(value);
}

export async function GET(req: Request) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const service = new URL(req.url).searchParams.get("service") as TravelServiceKind | null;
  const rows = await listReservations(service === "ORGANIZED" || service === "OMRA" ? service : undefined);
  return NextResponse.json({
    ok: true,
    reservations: rows.map((row) => ({
      id: row.id,
      reference: row.reference,
      status: row.status,
      payMode: row.payMode,
      fullName: row.fullName,
      phone: row.phone,
      email: row.email,
      adults: row.adults,
      children: row.children,
      infants: row.infants,
      amount: money(row.amount),
      amountLabel: formatDzd(money(row.amount)),
      currency: row.currency,
      note: row.note,
      paidAt: row.paidAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      offer: { id: row.offer.id, title: row.offer.title, service: row.offer.service, slug: row.offer.slug },
      departure: { id: row.departure.id, departAt: row.departure.departAt.toISOString() },
    })),
  });
}

const PatchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "PAID"]),
  payMode: z.enum(["TRANSFER", "AGENCY"]).optional().nullable(),
  note: z.string().max(2000).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requirePermission("booking.create");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  }
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "Statut invalide." } }, { status: 400 });
  }
  try {
    await updateReservationStatus(parsed.data.id, parsed.data.status, parsed.data.payMode, parsed.data.note);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "Échec." } },
      { status: 400 },
    );
  }
}
