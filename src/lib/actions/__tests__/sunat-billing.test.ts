import { describe, expect, it } from "vitest";
import {
  computeIgvBreakdown,
  formatSunatDocumentNumber,
  validateSunatCustomerDoc,
} from "@/lib/sunat-billing";

describe("sunat-billing helpers", () => {
  it("computes IGV 18% breakdown where subtotal + igv equals total", () => {
    const res1 = computeIgvBreakdown(118);
    expect(res1).toEqual({ subtotal: 100, igv: 18, total: 118 });

    const res2 = computeIgvBreakdown(150);
    expect(res2.subtotal).toBe(127.12);
    expect(res2.igv).toBe(22.88);
    expect(res2.subtotal + res2.igv).toBe(150);
  });

  it("formats SUNAT series and 8-digit correlatives", () => {
    expect(formatSunatDocumentNumber("b001", 1)).toBe("B001-00000001");
    expect(formatSunatDocumentNumber(" F001 ", 2450)).toBe("F001-00002450");
  });

  it("validates DNI/CE for BOLETA and RUC 10/20 for FACTURA", () => {
    expect(validateSunatCustomerDoc("BOLETA", "71234567")).toEqual({ valid: true });
    expect(validateSunatCustomerDoc("BOLETA", "CE12345678")).toEqual({ valid: true });
    expect(validateSunatCustomerDoc("BOLETA", "123")).toMatchObject({ valid: false });

    expect(validateSunatCustomerDoc("FACTURA", "20512345678")).toEqual({ valid: true });
    expect(validateSunatCustomerDoc("FACTURA", "10456789012")).toEqual({ valid: true });
    expect(validateSunatCustomerDoc("FACTURA", "30123456789")).toMatchObject({
      valid: false,
    });
    expect(validateSunatCustomerDoc("FACTURA", "71234567")).toMatchObject({
      valid: false,
    });
  });
});
