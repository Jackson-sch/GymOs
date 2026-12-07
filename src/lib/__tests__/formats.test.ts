import { describe, expect, it } from "vitest";
import { capitalizeProperName } from "@/lib/formats";

describe("capitalizeProperName", () => {
  it("capitalizes lowercase and uppercase full names", () => {
    expect(capitalizeProperName("juan perez")).toBe("Juan Perez");
    expect(capitalizeProperName("CARLOS MENDOZA")).toBe("Carlos Mendoza");
  });

  it("collapses extra whitespace", () => {
    expect(capitalizeProperName("  ana   lucía  ")).toBe("Ana Lucía");
  });

  it("preserves Spanish connecting particles except when leading", () => {
    expect(capitalizeProperName("maría de la cruz")).toBe("María de la Cruz");
    expect(capitalizeProperName("DE LA TORRE")).toBe("De la Torre");
  });

  it("handles hyphenated and apostrophe names", () => {
    expect(capitalizeProperName("maría-josé o'connor")).toBe("María-José O'Connor");
  });

  it("returns empty string for blank input", () => {
    expect(capitalizeProperName("   ")).toBe("");
  });
});
