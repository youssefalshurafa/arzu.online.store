import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Random, unguessable token for a one-time link. Store only its hash. */
export function createToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
