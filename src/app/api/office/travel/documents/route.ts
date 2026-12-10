import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { issueTravelDocument } from "@/lib/travel/documents";
import { renderOfficePdf } from "@/lib/booking/pdf-doc";

export const runtime = "nodejs";

const Schema = z.object({
  id: z.string().min(1),
  source: z.enum(["inquiry", "reservation"]),
  kind: z.enum(["confirmation", "receipt", "invoice", "voucher"]),
  locale: z.enum(["fr", "en"]).optional(),
  download: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "Document invalide." } }, { status: 400 });
  }
  try {
    const doc = await issueTravelDocument(parsed.data);
    if (parsed.data.download) {
      const bytes = await renderOfficePdf(doc);
      return new NextResponse(Buffer.from(bytes), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${doc.number}.pdf"`,
        },
      });
    }
    return NextResponse.json({ ok: true, docId: doc.docId, number: doc.number });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: { message: error instanceof Error ? error.message : "PDF impossible." } },
      { status: 400 },
    );
  }
}
