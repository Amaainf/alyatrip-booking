import { describe, expect, it } from "vitest";
import { hasPermission } from "@/lib/actions/permissions";
import { live } from "@/lib/booking/office-tools";
import { NuiteeApiError } from "@/lib/nuitee/client";
import {
  differences,
  filterPartners,
  findPartner,
  jobView,
  matchViews,
  partnerRows,
  pollDelay,
  resultText,
  scoringPutBody,
  scoringView,
  shouldPoll,
} from "@/lib/booking/matching";

describe("supplier matching", () => {
  it("returns the supplier error and does not invent partners", async () => {
    const failed = await live(() => {
      throw new NuiteeApiError(503, { code: 503, message: "service down" }, null, "/hotels/match/partners");
    });
    expect(failed).toEqual({ ok: false, error: "service down" });
  });

  it("lists only returned partner fields and keeps an empty payload empty", () => {
    expect(partnerRows({})).toEqual([]);
    expect(partnerRows({ partners: [{ partner: "expedia", mappings: 3, status: "active" }] })).toEqual([
      {
        key: "expedia",
        name: "expedia",
        mappings: "3",
        status: "active",
        fields: [
          { label: "partner", value: "expedia" },
          { label: "mappings", value: "3" },
          { label: "status", value: "active" },
        ],
      },
    ]);
  });

  it("filters partners without mixing another partner", () => {
    const rows = partnerRows({
      partners: [
        { id: "a", partner: "expedia" },
        { id: "b", partner: "hotelbeds" },
      ],
    });
    expect(filterPartners(rows, "hotel", "").map((row) => row.key)).toEqual(["b"]);
    expect(findPartner(rows, "a")?.name).toBe("expedia");
    expect(findPartner(rows, "a")?.key).not.toBe("b");
  });

  it("shows a supplier score and does not invent a band", () => {
    const [row] = matchViews({ matches: [{ id: "m1", score: 0.99, referenceName: "Ada", supplierName: "Ada Inn" }] });
    expect(row.score).toBe("0.99");
    expect(row.band).toBe("");
    expect(row.diffs).toEqual([{ label: "referenceName / supplierName", value: "Ada ≠ Ada Inn" }]);
    expect(differences({ referenceName: "Ada" })).toEqual([]);
  });

  it("keeps a supplier band when the payload has one", () => {
    const [row] = matchViews({ matches: [{ confidence: "exact", score: 1 }] });
    expect(row.band).toBe("exact");
    expect(matchViews({})).toEqual([]);
  });

  it("explains a scoring profile only from returned fields", () => {
    expect(scoringView({}).missing).toEqual([
      "Aucun poids renvoyé.",
      "La liste softened est absente.",
      "autoThreshold est absent.",
    ]);
    const view = scoringView({ weights: { view: 0.2 }, softened: ["access"], autoThreshold: 0.95 });
    expect(view.weights).toEqual([{ label: "view", value: "0.2" }]);
    expect(view.softened).toEqual(["access"]);
    expect(view.autoThreshold).toBe("0.95");
    expect(view.missing).toEqual([]);
  });

  it("sends only the scoring fields that were provided", () => {
    expect(scoringPutBody({ weights: { view: 0.2 }, softened: ["access", "invented"], autoThreshold: 0.95 })).toEqual({
      weights: { view: 0.2 },
      softened: ["access"],
      autoThreshold: 0.95,
    });
  });

  it("polls a running job and stops when it is finished, failed, or unknown", () => {
    expect(jobView({ status: "processing", createdAt: "2026-12-09" }).dates).toEqual([
      { label: "createdAt", value: "2026-12-09" },
    ]);
    expect(jobView({}).status).toBe("Statut non renvoyé par le fournisseur");
    expect(shouldPoll("processing", 1)).toBe(true);
    expect(shouldPoll("done", 1)).toBe(false);
    expect(shouldPoll("failed", 1)).toBe(false);
    expect(shouldPoll("mystery", 1)).toBe(false);
    expect(shouldPoll("processing", 6)).toBe(false);
    expect(pollDelay(1)).toBe(2000);
    expect(pollDelay(8)).toBe(10000);
    expect(resultText("a,b,c")).toBe("a,b,c");
  });

  it("reserves scoring writes for an admin", () => {
    expect(hasPermission("AGENT", "match.write")).toBe(false);
    expect(hasPermission("SUPERVISOR", "match.write")).toBe(false);
    expect(hasPermission("ADMIN", "match.write")).toBe(true);
    expect(hasPermission("AGENT", "office.read")).toBe(true);
  });
});
