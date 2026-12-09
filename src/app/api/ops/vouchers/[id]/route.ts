import { NextResponse } from "next/server";
import { getVoucher, updateVoucher } from "@/lib/liteapi";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const result = await getVoucher(id);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const result = await updateVoucher(id, body);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}
