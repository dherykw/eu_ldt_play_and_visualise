import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const VERSION = Buffer.from([0x01]);
const VERSION_LENGTH = 1;
const TAG_LENGTH = 16;
const REQUIRED_KEY_SIZE = 32;

const keyCache = new Map<string, Buffer>();

export function getMasterKey(envVarName: string): Buffer {
  const cached = keyCache.get(envVarName);
  if (cached) {
    return cached;
  }

  const keyValue = process.env[envVarName];

  if (!keyValue) {
    throw new Error(`Environment variable ${envVarName} is not defined`);
  }

  let keyBuffer: Buffer;

  if (/^[0-9a-fA-F]+$/.test(keyValue)) {
    keyBuffer = Buffer.from(keyValue, "hex");
  } else {
    keyBuffer = Buffer.from(keyValue, "base64");
  }

  if (keyBuffer.length !== REQUIRED_KEY_SIZE) {
    throw new Error(
      `Master key must be ${REQUIRED_KEY_SIZE} bytes (256 bits), got ${keyBuffer.length} bytes`
    );
  }

  keyCache.set(envVarName, keyBuffer);
  return keyBuffer;
}

export function resetCache(): void {
  keyCache.clear();
}

function validateMasterKey(masterKey: Buffer): void {
  if (!masterKey || masterKey?.length !== REQUIRED_KEY_SIZE) {
    throw new Error(
      `Master key must be ${REQUIRED_KEY_SIZE} bytes (256 bits)`
    );
  }
}

export function encryptSecret(plaintext: string, masterKey: Buffer): string {
  validateMasterKey(masterKey);

  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, masterKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  const combined = Buffer.concat([VERSION, iv, encrypted, tag]);
  return combined.toString("base64");
}

export function decryptSecret(encryptedValue: string, masterKey: Buffer): string {
  validateMasterKey(masterKey);

  const combined = Buffer.from(encryptedValue, "base64");
  const iv = combined.subarray(VERSION_LENGTH, VERSION_LENGTH + IV_LENGTH);
  const tag = combined.subarray(combined.length - TAG_LENGTH);
  const encrypted = combined.subarray(VERSION_LENGTH + IV_LENGTH, combined.length - TAG_LENGTH);
  const decipher = createDecipheriv(ALGORITHM, masterKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}