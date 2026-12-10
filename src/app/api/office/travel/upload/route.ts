import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { saveTravelImage } from "@/lib/travel/upload";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const auth = await requirePermission("booking.create");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: { message: "Fichier manquant." } }, { status: 400 });
  }
  try {
    const url = await saveTravelImage(file);
    return NextResponse.json({ ok: true, url });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "Upload échoué." } },
      { status: 400 },
    );
  }
}
