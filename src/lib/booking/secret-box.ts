import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const PREFIX = "enc:v1:";

function sealingKey() {
  const secret = process.env["AUTH_SECRET"];
  if (!secret || secret.length < 32) return null;
  return createHash("sha256").update(`alya-prebook-secret:${secret}`).digest();
}

/** Seals a PaymentIntent client secret. Returns null when AUTH_SECRET cannot seal it. */
export function sealClientSecret(plain: string): string | null {
  const key = sealingKey();
  if (!key || !plain) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/**
 * Opens a stored client secret.
 * Rows written before sealing have no prefix and are still readable.
 * A sealed value is never returned when the key is missing or the tag fails.
 */
export function openClientSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith(PREFIX)) return stored;
  const key = sealingKey();
  if (!key) return null;
  const [ivPart, tagPart, dataPart] = stored.slice(PREFIX.length).split(".");
  if (!ivPart || !tagPart || !dataPart) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivPart, "base64url"));
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataPart, "base64url")),
      decipher.final(),
    ]);
    return plain.toString("utf8");
  } catch {
    return null;
  }
}

export function paymentIntentIdFromSecret(secret: string | null | undefined) {
  if (!secret || !secret.includes("_secret_")) return undefined;
  const id = secret.split("_secret_")[0];
  return id.startsWith("pi_") ? id : undefined;
}
