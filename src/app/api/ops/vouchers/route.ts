import { NextResponse } from "next/server";
import { z } from "zod";
import { createVoucher, listVouchers } from "@/lib/liteapi";

export const runtime = "nodejs";

const CreateSchema = z.object({
  voucher_code: z.string().min(1),
  discount_type: z.string().min(1),
  discount_value: z.number(),
  minimum_spend: z.number(),
  maximum_discount_amount: z.number(),
  usages_limit: z.number(),
  currency: z.string().min(1),
  validity_start: z.string().min(8),
  validity_end: z.string().min(8),
  status: z.enum(["active", "inactive"]),
  description: z.string().optional(),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const page = Number(url.searchParams.get("page") ?? 1);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const result = await listVouchers(page, limit);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}

export async function POST(req: Request) {
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const result = await createVoucher(parsed.data);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}
