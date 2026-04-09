// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import { getStringValue } from "../src/utils.js";

describe("getStringValue", () => {
  it("should convert primitives to string and return empty string for non-primitives", () => {
    expect(getStringValue("text")).toBe("text");
    expect(getStringValue(123)).toBe("123");
    expect(getStringValue(true)).toBe("true");
    expect(getStringValue(false)).toBe("false");
    expect(getStringValue(null)).toBe("");
    expect(getStringValue(undefined)).toBe("");
    expect(getStringValue({ key: "value" })).toBe("");
    expect(getStringValue([1, 2, 3])).toBe("");
  });
});
