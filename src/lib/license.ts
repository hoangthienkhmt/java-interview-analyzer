// ============================================================
// LICENSE KEY (client-side soft gate)
// Định dạng: JIA-XXXX-XXXX-CCCC  (CCCC = checksum của 8 ký tự đầu)
// Sinh key bằng: node scripts/generate-license.mjs 10
// LƯU Ý: đây chỉ là khóa mềm chạy phía trình duyệt. Muốn bán thật sự
// an toàn, hãy xác thực key ở server (xem README / hướng dẫn kèm theo).
// ============================================================

export const LICENSE_STORAGE_KEY = "java-analyzer-license-v1";
const SALT = "jia-2026-salt";

export const CHECKOUT_URL = process.env.NEXT_PUBLIC_CHECKOUT_URL || "";

export function computeChecksum(body: string): string {
  let h = 2166136261;
  const input = SALT + body;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36).toUpperCase().padStart(4, "0").slice(-4);
}

export function validateLicenseKey(raw: string): boolean {
  const key = raw.trim().toUpperCase();
  const m = key.match(/^JIA-([A-Z0-9]{4})-([A-Z0-9]{4})-([A-Z0-9]{4})$/);
  if (!m) return false;
  return computeChecksum(`${m[1]}${m[2]}`) === m[3];
}

export function readStoredLicense(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const k = localStorage.getItem(LICENSE_STORAGE_KEY);
    return !!k && validateLicenseKey(k);
  } catch {
    return false;
  }
}

export function saveLicense(key: string): boolean {
  if (!validateLicenseKey(key)) return false;
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, key.trim().toUpperCase());
  } catch {
    return false;
  }
  return true;
}

export function clearLicense(): void {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
