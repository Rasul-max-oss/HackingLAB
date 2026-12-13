// Crypto Engine: реальные алгоритмы (не заготовленные ответы)
const A = "abcdefghijklmnopqrstuvwxyz"; const AU = A.toUpperCase();
const RU = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя"; const RUU = RU.toUpperCase();
export const caesar = (t: string, k: number) => [...t].map((c) => {
  let i = A.indexOf(c); if (i >= 0) return A[(((i + k) % 26) + 26) % 26];
  i = AU.indexOf(c); if (i >= 0) return AU[(((i + k) % 26) + 26) % 26];
  i = RU.indexOf(c); if (i >= 0) return RU[(((i + k) % 33) + 33) % 33];
  i = RUU.indexOf(c); if (i >= 0) return RUU[(((i + k) % 33) + 33) % 33];
  return c;
}).join("");
export const atbash = (t: string) => [...t].map((c) => { let i = A.indexOf(c); if (i >= 0) return A[25 - i]; i = AU.indexOf(c); return i >= 0 ? AU[25 - i] : c; }).join("");
export const vigenere = (t: string, key: string, dec = false) => {
  const k = key.toLowerCase().replace(/[^a-z]/g, ""); if (!k) return t; let j = 0;
  return [...t].map((c) => { if (!/[a-z]/i.test(c)) return c; const s = k.charCodeAt(j++ % k.length) - 97; return caesar(c, dec ? -s : s); }).join("");
};
export const xorHex = (t: string, key: string) => {
  if (!key) return ""; const b = new TextEncoder().encode(t); return [...b].map((x, i) => (x ^ key.charCodeAt(i % key.length)).toString(16).padStart(2, "0")).join("");
};
export const xorDecrypt = (h: string, key: string) => {
  if (!key || !/^([0-9a-f]{2})+$/i.test(h)) return "";
  const b = new Uint8Array(h.match(/../g)!.map((x, i) => parseInt(x, 16) ^ key.charCodeAt(i % key.length))); return new TextDecoder().decode(b);
};
export const toB64 = (t: string) => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
export const fromB64 = (t: string) => { try { return new TextDecoder().decode(Uint8Array.from(atob(t.trim()), (c) => c.charCodeAt(0))); } catch { return ""; } };
export const toHex = (t: string) => [...new TextEncoder().encode(t)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const fromHex = (h: string) => { try { return new TextDecoder().decode(new Uint8Array((h.replace(/\s/g, "").match(/../g) || []).map((x) => parseInt(x, 16)))); } catch { return ""; } };
export const toBin = (t: string) => [...new TextEncoder().encode(t)].map((x) => x.toString(2).padStart(8, "0")).join(" ");
export const rot13 = (t: string) => caesar(t, 13);

const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
export function sha256Hex(msg: string): string {
  const bytes = [...new TextEncoder().encode(msg)]; const l = bytes.length * 8;
  bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (l >>> (i * 8)) & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const r = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < bytes.length; o += 64) {
    const w: number[] = [];
    for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3); const s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
/** Учебный быстрый хеш (djb2) — для демонстрации идеи хеширования */
export const djb2 = (s: string) => { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, "0"); };

// Учебный RSA на маленьких числах (BigInt)
export const modPow = (b: bigint, e: bigint, m: bigint) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; e >>= 1n; b = (b * b) % m; } return r; };
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
const inv = (a: bigint, m: bigint) => { let [o, r, s, t] = [a, m, 1n, 0n]; while (r) { const q = o / r; [o, r] = [r, o - q * r]; [s, t] = [t, s - q * t]; } return ((s % m) + m) % m; };
export function rsaKeys(p: number, q: number, e = 17) {
  const P = BigInt(p), Q = BigInt(q), n = P * Q, phi = (P - 1n) * (Q - 1n); const E = BigInt(e);
  if (gcd(E, phi) !== 1n) return null; return { n, e: E, d: inv(E, phi) };
}
export const strength = (pw: string) => {
  const checks = [
    { l: "Длина от 12 символов", ok: pw.length >= 12 }, { l: "Строчные буквы", ok: /[a-zа-я]/.test(pw) }, { l: "Заглавные буквы", ok: /[A-ZА-Я]/.test(pw) },
    { l: "Цифры", ok: /\d/.test(pw) }, { l: "Специальные символы", ok: /[^\w\sа-яА-Я]/.test(pw) },
    { l: "Нет простых слов (123, qwerty, password)", ok: !/(123|qwerty|password|admin|111|abc|парол)/i.test(pw) },
  ];
  let pool = 0; if (/[a-z]/.test(pw)) pool += 26; if (/[A-Z]/.test(pw)) pool += 26; if (/\d/.test(pw)) pool += 10; if (/[^\w]/.test(pw)) pool += 32; if (/[а-яА-Я]/.test(pw)) pool += 33;
  let bits = pw.length * Math.log2(Math.max(pool, 1)); if (!checks[5].ok) bits *= 0.4; if (/^(.)\1+$/.test(pw)) bits = 2;
  const score = checks.filter((c) => c.ok).length;
  return { checks, bits: Math.round(bits), score, label: bits < 28 ? "Очень слабый" : bits < 45 ? "Слабый" : bits < 60 ? "Средний" : bits < 80 ? "Хороший" : "Отличный" };
};
export const crackTime = (bits: number) => { const s = Math.pow(2, bits) / 1e9 / 2; if (s < 1) return "меньше секунды"; if (s < 60) return Math.round(s) + " сек"; if (s < 3600) return Math.round(s / 60) + " мин"; if (s < 86400) return Math.round(s / 3600) + " ч"; if (s < 3.15e7) return Math.round(s / 86400) + " дней"; if (s < 3.15e9) return Math.round(s / 3.15e7) + " лет"; return "тысячи лет и больше"; };
