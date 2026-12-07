import { roundCurrency } from "./invoice-sequence";

/**
 * Desglosa un monto total (incluido IGV) en base imponible e IGV (18% por defecto).
 */
export function computeIgvBreakdown(
  total: number,
  igvRate = 0.18
): { subtotal: number; igv: number; total: number } {
  const safeTotal = Math.max(0, roundCurrency(total));
  const subtotal = roundCurrency(safeTotal / (1 + igvRate));
  const igv = roundCurrency(safeTotal - subtotal);

  return {
    subtotal,
    igv,
    total: safeTotal,
  };
}

/**
 * Formatea el número completo de un comprobante electrónico SUNAT (Serie-8 dígitos).
 */
export function formatSunatDocumentNumber(
  series: string,
  correlative: number
): string {
  const cleanSeries = series.trim().toUpperCase() || "B001";
  const safeCorrelative = Math.max(1, Math.trunc(correlative));
  return `${cleanSeries}-${String(safeCorrelative).padStart(8, "0")}`;
}

/**
 * Valida el documento de identidad del receptor según reglas básicas de SUNAT.
 */
export function validateSunatCustomerDoc(
  docType: "BOLETA" | "FACTURA",
  customerDocNumber: string
): { valid: boolean; error?: string } {
  const clean = customerDocNumber.trim();

  if (docType === "FACTURA") {
    if (!/^(10|20)\d{9}$/.test(clean)) {
      return {
        valid: false,
        error: "Para Factura se requiere un RUC válido de 11 dígitos (inicia en 10 o 20)",
      };
    }
    return { valid: true };
  }

  if (/^\d{8}$/.test(clean) || /^[A-Za-z0-9]{9,12}$/.test(clean)) {
    return { valid: true };
  }

  return {
    valid: false,
    error: "Para Boleta ingresa un DNI (8 dígitos) o CE/Pasaporte válido (9-12 caracteres)",
  };
}
