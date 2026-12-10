import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write } from "@/lib/booking/step1";
import { loadSupply } from "@/lib/booking/office-tools";
import { nuiteeFetch } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const BodySchema = z.object({
  advancedAccessibility: z.boolean(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const result = await runAction({
    action: "supply.update",
    targetType: "SUPPLY",
    targetId: "customization",
    permission: "supply.write",
    input: body,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Champ advancedAccessibility invalide.");
      return parsed.data;
    },
    loadBefore: () => loadSupply(),
    execute: (ctx, input) => {
      assertStep1Write(ctx);
      return nuiteeFetch(
        "/supply-customization",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ advancedAccessibility: input.advancedAccessibility }),
        },
        { environment: "sandbox" },
      );
    },
  });
  return actionResponse(result);
}
