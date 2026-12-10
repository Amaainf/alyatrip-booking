import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { jobView, resultText, shouldPoll } from "@/lib/booking/matching";
import { loadHotelJobResult, loadMatchJob, loadRoomJob } from "@/lib/booking/office-tools";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request, ctx: { params: Promise<{ jobId: string }> }) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: { message: auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée." } },
      { status: auth.httpStatus },
    );
  }
  const { jobId } = await ctx.params;
  if (!UUID.test(jobId)) {
    return NextResponse.json({ ok: false, error: { message: "Identifiant de job invalide." } }, { status: 400 });
  }
  const kind = new URL(req.url).searchParams.get("kind") === "room" ? "room" : "hotel";
  const status = kind === "room" ? await loadRoomJob(jobId) : await loadMatchJob(jobId);
  if (!status.ok) {
    return NextResponse.json({ ok: false, error: { message: status.error } }, { status: 502 });
  }
  const view = jobView(status.data);
  let result = "";
  if (!shouldPoll(view.status, 0)) {
    const downloaded = kind === "hotel" ? await loadHotelJobResult(jobId) : status;
    result = downloaded.ok ? resultText(downloaded.data) : "";
  }
  return NextResponse.json({ ok: true, view, result });
}
