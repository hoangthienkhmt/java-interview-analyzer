// Sinh license key cho bản Pro.  Cách dùng:  node scripts/generate-license.mjs 10
// Thuật toán checksum phải TRÙNG với src/lib/license.ts
const SALT = "jia-2026-salt";
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function computeChecksum(body) {
  let h = 2166136261;
  const input = SALT + body;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36).toUpperCase().padStart(4, "0").slice(-4);
}

function randGroup() {
  let s = "";
  for (let i = 0; i < 4; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)];
  return s;
}

const count = Number(process.argv[2] || 5);
for (let i = 0; i < count; i++) {
  const g1 = randGroup();
  const g2 = randGroup();
  console.log(`JIA-${g1}-${g2}-${computeChecksum(g1 + g2)}`);
}
