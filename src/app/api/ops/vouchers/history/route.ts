import { NextResponse } from "next/server";
import { listVoucherHistory } from "@/lib/liteapi";

export const runtime = "nodejs";

export async function GET() {
  const result = await listVoucherHistory();
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}
