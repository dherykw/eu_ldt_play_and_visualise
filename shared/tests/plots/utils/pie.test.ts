// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import {
  createPieDatasets,
  createLabelsWithPercentages,
} from "../../../src/plots/utils/pie.js";

describe("createPieDatasets", () => {
  it("should create pie datasets with colors for each segment", () => {
    const categories = ["A", "B", "C"];
    const valueFields = ["sales"];
    const valuesBySeries = [[100, 200, 150]];

    const result = createPieDatasets(categories, valueFields, valuesBySeries);

    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("sales");
    expect(result[0].data).toEqual([100, 200, 150]);
    expect(Array.isArray(result[0].backgroundColor)).toBe(true);
    expect(result[0].backgroundColor).toHaveLength(3);
    expect(result[0].borderColor).toHaveLength(3);
    expect(result[0].borderWidth).toBe(1);
  });

  it("should create multiple datasets for multiple value fields", () => {
    const categories = ["Q1", "Q2"];
    const valueFields = ["sales", "revenue"];
    const valuesBySeries = [
      [100, 200],
      [1000, 2000],
    ];

    const result = createPieDatasets(categories, valueFields, valuesBySeries);

    expect(result).toHaveLength(2);
    expect(result[0].label).toBe("sales");
    expect(result[1].label).toBe("revenue");
    expect(result[0].data).toEqual([100, 200]);
    expect(result[1].data).toEqual([1000, 2000]);
  });
});

describe("createLabelsWithPercentages", () => {
  it("should add correct percentages to category labels", () => {
    const categories = ["A", "B", "C"];
    const dataValues = [100, 200, 200];

    const result = createLabelsWithPercentages(categories, dataValues);

    expect(result).toEqual(["A (20.0%)", "B (40.0%)", "C (40.0%)"]);
  });

  it("should handle zero total by returning 0% for all categories", () => {
    const categories = ["A", "B"];
    const dataValues = [0, 0];

    const result = createLabelsWithPercentages(categories, dataValues);

    expect(result).toEqual(["A (0.0%)", "B (0.0%)"]);
  });
});
