import { NextResponse } from "next/server";
import { z } from "zod";
import { setVoucherStatus } from "@/lib/liteapi";

export const runtime = "nodejs";

const BodySchema = z.object({ status: z.enum(["active", "inactive"]) });

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const result = await setVoucherStatus(id, parsed.data.status);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}
