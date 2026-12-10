import { NextResponse } from "next/server";
import { z } from "zod";
import { createReservation } from "@/lib/travel/store";

export const runtime = "nodejs";

const Schema = z.object({
  offerId: z.string().min(1),
  departureId: z.string().min(1),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40),
  email: z.string().email().optional().nullable().or(z.literal("")),
  adults: z.number().int().min(0).max(20),
  children: z.number().int().min(0).max(20),
  infants: z.number().int().min(0).max(20),
  payMode: z.enum(["TRANSFER", "AGENCY"]).optional().nullable(),
  note: z.string().max(2000).optional().nullable(),
});

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "Réservation invalide." } }, { status: 400 });
  }
  const data = parsed.data;
  if (data.adults + data.children + data.infants < 1) {
    return NextResponse.json({ ok: false, error: { message: "Au moins un voyageur." } }, { status: 400 });
  }
  try {
    const row = await createReservation({
      ...data,
      email: data.email || null,
      note: data.note || null,
      payMode: data.payMode || null,
    });
    return NextResponse.json({
      ok: true,
      id: row.id,
      reference: row.reference,
      amount: Number(row.amount),
      currency: "DZD",
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "Échec réservation." } },
      { status: 400 },
    );
  }
}
