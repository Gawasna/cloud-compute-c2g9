export const OPAQUE_SKU_REGEX = /^[1-9][0-9]{7}$/;

const MIN_SKU_NUMBER = 10_000_000;
const SKU_RANGE = 90_000_000; // [10_000_000, 99_999_999]

/**
 * Normalizes human-readable text: Unicode NFC, ASCII straight quotes,
 * collapsed internal whitespace, and trimmed boundaries.
 */
export function normalizeText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeOptionalText(value: unknown): string | null {
  const normalized = normalizeText(value);
  return normalized.length > 0 ? normalized : null;
}

export function normalizeSku(value: unknown): string {
  return String(value ?? "").trim();
}

export function isValidSku(value: unknown): value is string {
  return typeof value === "string" && OPAQUE_SKU_REGEX.test(value);
}

/**
 * Generates an opaque 8-digit numeric SKU (not starting with 0).
 */
export function generateOpaqueSku(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    cryptoApi.getRandomValues(buf);
    return String(MIN_SKU_NUMBER + (buf[0] % SKU_RANGE));
  }
  return String(MIN_SKU_NUMBER + Math.floor(Math.random() * SKU_RANGE));
}
