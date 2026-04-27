// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptSecret, encryptSecret, getMasterKey, resetCache } from "../../../src/utils/secretsUtils";

const PLAINTEXT = "sensitive data";
const VALID_KEY_SIZE = 32;
const INVALID_KEY_SIZE = 16;

describe("secretsUtils", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetCache();
  });

  describe("getMasterKey", () => {
    it("should load master key from environment variable in hex format", () => {
      const expectedKey = randomBytes(VALID_KEY_SIZE);
      const hexKey = expectedKey.toString("hex");
      vi.stubEnv("TEST_MASTER_KEY", hexKey);

      const testMasterKey = getMasterKey("TEST_MASTER_KEY");

      expect(testMasterKey).toEqual(expectedKey);
    });

    it("should load master key from environment variable in base64 format", () => {
      const expectedKey = randomBytes(VALID_KEY_SIZE);
      const base64Key = expectedKey.toString("base64");
      vi.stubEnv("TEST_MASTER_KEY", base64Key);

      const testMasterKey = getMasterKey("TEST_MASTER_KEY");

      expect(testMasterKey).toEqual(expectedKey);
    });

    it("should throw an error when environment variable is not defined", () => {
      expect(() => getMasterKey("UNDEFINED_VAR")).toThrow("Environment variable UNDEFINED_VAR is not defined");
    });

    it("should throw an error when loaded key has invalid size", () => {
      const invalidKey = randomBytes(INVALID_KEY_SIZE);
      const hexKey = invalidKey.toString("hex");
      vi.stubEnv("TEST_MASTER_KEY", hexKey);

      expect(() => getMasterKey("TEST_MASTER_KEY")).toThrow(`Master key must be ${VALID_KEY_SIZE} bytes (256 bits), got ${INVALID_KEY_SIZE} bytes`);
    });

    it("should return cached key on subsequent calls without accessing process.env", () => {
      const expectedKey = randomBytes(VALID_KEY_SIZE);
      const hexKey = expectedKey.toString("hex");
      vi.stubEnv("TEST_MASTER_KEY", hexKey);

      const firstCall = getMasterKey("TEST_MASTER_KEY");
      
      vi.stubEnv("TEST_MASTER_KEY", randomBytes(VALID_KEY_SIZE).toString("hex"));
      const secondCall = getMasterKey("TEST_MASTER_KEY");

      expect(firstCall).toEqual(expectedKey);
      expect(secondCall).toEqual(expectedKey);
      expect(secondCall).toBe(firstCall);
    });
  });

  describe("encrypt and decrypt secrets", () => {
    it("should return encrypted data different from plaintext", () => {
      const testMasterKey = randomBytes(VALID_KEY_SIZE);

      const encrypted = encryptSecret(PLAINTEXT, testMasterKey);

      expect(encrypted).not.toBe(PLAINTEXT);
      expect(Buffer.from(encrypted, "base64").toString("utf8")).not.toContain(PLAINTEXT);
    });

    it("should throw an error when master key has invalid size", () => {
      const invalidKey = randomBytes(INVALID_KEY_SIZE);

      expect(() => encryptSecret(PLAINTEXT, invalidKey)).toThrow();
    });

    it("should throw an error when master key is undefined", () => {
      expect(() => encryptSecret(PLAINTEXT, undefined as any)).toThrow();
    });

    it("should only decrypt with the valid master key", () => {
      const masterKey = randomBytes(VALID_KEY_SIZE);
      const wrongKey = randomBytes(VALID_KEY_SIZE);

      const encrypted = encryptSecret(PLAINTEXT, masterKey);

      expect(() => decryptSecret(encrypted, wrongKey)).toThrow();
    });

    it("should encrypt and decrypt a string successfully", () => {
      const masterKey = randomBytes(VALID_KEY_SIZE);

      const encrypted = encryptSecret(PLAINTEXT, masterKey);
      const decrypted = decryptSecret(encrypted, masterKey);

      expect(decrypted).toBe(PLAINTEXT);
    });
  });
});
