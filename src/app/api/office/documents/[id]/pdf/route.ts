import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { readStoredDocument } from "@/lib/booking/doc-store";
import { renderOfficePdf } from "@/lib/booking/pdf-doc";

export const runtime = "nodejs";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const { id } = await context.params;
  const doc = await readStoredDocument(id);
  if (!doc) return NextResponse.json({ ok: false, error: { message: "Document introuvable." } }, { status: 404 });
  try {
    const bytes = await renderOfficePdf(doc);
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${doc.number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "PDF non généré.";
    return NextResponse.json({ ok: false, error: { message } }, { status: 409 });
  }
}
