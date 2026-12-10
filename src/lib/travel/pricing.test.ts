import { describe, expect, it } from "vitest";
import { travelAmount, slugify } from "@/lib/travel/pricing";

describe("travelAmount", () => {
  it("prices adult child infant separately", () => {
    expect(
      travelAmount({
        adults: 2,
        children: 1,
        infants: 1,
        priceAdult: 100000,
        priceChild: 80000,
        priceInfant: 20000,
      }),
    ).toBe(300000);
  });

  it("rejects empty party", () => {
    expect(() =>
      travelAmount({
        adults: 0,
        children: 0,
        infants: 0,
        priceAdult: 1,
        priceChild: 1,
        priceInfant: 1,
      }),
    ).toThrow(/voyageur/);
  });
});

describe("slugify", () => {
  it("normalizes french titles", () => {
    expect(slugify("Omra Éco Makkah")).toBe("omra-eco-makkah");
  });
});
