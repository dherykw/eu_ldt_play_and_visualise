// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import {
  aggregateDataByCategory,
  createBarDatasets,
} from "../../../src/plots/utils/bar.js";
import { DataRecord } from "../../../src/plots/core.js";

describe("aggregateDataByCategory", () => {
  it("should aggregate multiple values for the same category", () => {
    const data: DataRecord[] = [
      { category: "A", sales: 100, revenue: 1000 },
      { category: "B", sales: 200, revenue: 2000 },
      { category: "A", sales: 50, revenue: 500 },
      { category: "C", sales: 150, revenue: 1500 },
    ];

    const result = aggregateDataByCategory(data, "category", [
      "sales",
      "revenue",
    ]);

    expect(result.categories).toEqual(["A", "B", "C"]);
    expect(result.valuesBySeries).toEqual([
      [150, 200, 150],
      [1500, 2000, 1500],
    ]);
  });
});

describe("createBarDatasets", () => {
  it("should create datasets with different colors per bar when single value field", () => {
    const categories = ["A", "B", "C"];
    const valueFields = ["sales"];
    const valuesBySeries = [[100, 200, 150]];

    const result = createBarDatasets(categories, valueFields, valuesBySeries);

    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("sales");
    expect(result[0].data).toEqual([100, 200, 150]);
    expect(Array.isArray(result[0].backgroundColor)).toBe(true);
    expect(result[0].borderWidth).toBe(1);
  });

  it("should create datasets with single color per series when multiple value fields", () => {
    const categories = ["A", "B"];
    const valueFields = ["sales", "revenue"];
    const valuesBySeries = [
      [100, 200],
      [1000, 2000],
    ];

    const result = createBarDatasets(categories, valueFields, valuesBySeries);

    expect(result).toHaveLength(2);
    expect(result[0].label).toBe("sales");
    expect(result[1].label).toBe("revenue");
    expect(typeof result[0].backgroundColor).toBe("string");
    expect(typeof result[1].backgroundColor).toBe("string");
  });
});
