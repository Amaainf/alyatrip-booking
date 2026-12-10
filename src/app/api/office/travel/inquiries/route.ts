import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { listInquiries, updateInquiryStatus, type TravelServiceKind } from "@/lib/travel/store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const service = new URL(req.url).searchParams.get("service") as TravelServiceKind | null;
  const rows = await listInquiries(service === "ORGANIZED" || service === "OMRA" ? service : undefined);
  return NextResponse.json({
    ok: true,
    inquiries: rows.map((row) => ({
      id: row.id,
      status: row.status,
      fullName: row.fullName,
      phone: row.phone,
      email: row.email,
      message: row.message,
      adults: row.adults,
      children: row.children,
      infants: row.infants,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
      offer: { id: row.offer.id, title: row.offer.title, service: row.offer.service, slug: row.offer.slug },
      departure: row.departure
        ? { id: row.departure.id, departAt: row.departure.departAt.toISOString() }
        : null,
    })),
  });
}

const PatchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["NEW", "CONTACTED", "CLOSED"]),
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
  await updateInquiryStatus(parsed.data.id, parsed.data.status, parsed.data.note);
  return NextResponse.json({ ok: true });
}
