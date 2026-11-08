import { createHash, randomBytes } from "node:crypto";

export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Public, non-secret identifier embedded in the snippet. Origins are what protect a site. */
export const generateSiteKey = () => `lc_${randomBytes(12).toString("hex")}`;
