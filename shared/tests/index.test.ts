// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import { getVersion } from "../src/index.js";

describe("getVersion", () => {
  it("should return the correct version", () => {
    const version = getVersion();
    expect(version).toBe("0.0.0");
    expect(typeof version).toBe("string");
  });
});
