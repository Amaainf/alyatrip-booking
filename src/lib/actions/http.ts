import { NextResponse } from "next/server";
import { NuiteeApiError } from "@/lib/nuitee/client";
import type { LiteResult } from "@/lib/liteapi";
import type { ActionResult } from "@/lib/actions/types";

export function actionResponse<T>(result: ActionResult<T>) {
  const status = result.ok ? 200 : result.error.httpStatus;
  return NextResponse.json(result, { status });
}

export function unwrapLite<T>(result: LiteResult<T>, endpoint: string): T {
  if (result.ok) return result.data;
  const body =
    result.errorBody && typeof result.errorBody === "object"
      ? (result.errorBody as { code?: number; message?: string; description?: string })
      : null;
  throw new NuiteeApiError(
    result.status,
    {
      code: body?.code ?? 0,
      message: body?.message || "Nuitee a refusé l'opération.",
      description: body?.description,
    },
    null,
    endpoint,
  );
}
