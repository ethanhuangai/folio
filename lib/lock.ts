import type { NoteLock } from "./types";

export const LOCK_ITERATIONS = 150000;
export const MIN_PASSCODE = 4;
export const MAX_PASSCODE = 64;

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function deriveHash(passcode: string, saltHex: string, iterations: number): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Passcode hashing is not available in this browser.");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passcode),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(saltHex), iterations, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(bits);
}

/** Salted PBKDF2 hash of a passcode. The passcode itself is never stored. */
export async function createLock(passcode: string): Promise<NoteLock> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = toHex(saltBytes.buffer);
  const hash = await deriveHash(passcode, salt, LOCK_ITERATIONS);
  return { salt, hash, iterations: LOCK_ITERATIONS };
}

function sameHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPasscode(passcode: string, lock: NoteLock): Promise<boolean> {
  const hash = await deriveHash(passcode, lock.salt, lock.iterations);
  return sameHash(hash, lock.hash);
}
