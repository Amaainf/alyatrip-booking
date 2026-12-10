import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write, isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { scoringPutBody } from "@/lib/booking/matching";
import { loadScoreProfile } from "@/lib/booking/office-tools";
import { nuiteeFetch } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const BodySchema = z.object({
  weights: z.record(z.string(), z.number()),
  softened: z.array(z.enum(["access", "outdoor_negated", "bed_count", "bedrooms"])),
  autoThreshold: z.number().min(0.9).max(1).optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const result = await runAction({
    action: "match.scoring",
    targetType: "MATCH",
    targetId: "scoring-profile",
    permission: "match.write",
    input: body,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Profil de score invalide.");
      if (Object.keys(parsed.data.weights).length === 0) throw new Error("Aucun poids à renvoyer.");
      return parsed.data;
    },
    loadBefore: () => loadScoreProfile(),
    execute: async (ctx, input) => {
      assertStep1Write(ctx);
      const payload = scoringPutBody(input);
      const saved = await nuiteeFetch(
        "/rooms/match/async/scoring-profile",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        { environment: "sandbox" },
      );
      if (!isSimulatedNuiteeBody(saved)) {
        throw new Error("Réponse inattendue. Le profil n'est pas considéré comme enregistré.");
      }
      return { simulated: true, status: "SIMULATED" as const };
    },
  });
  return actionResponse(result);
}
