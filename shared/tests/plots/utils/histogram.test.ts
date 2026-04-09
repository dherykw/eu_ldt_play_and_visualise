// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import {
  parsePositiveInt,
  extractNumericValues,
  computeMinMax,
  createHistogramBinLabels,
  createHistogramBins,
  applyFrequencyType,
  createHistogramDataset,
} from "../../../src/plots/utils/histogram.js";
import { DataRecord } from "../../../src/plots/core.js";

describe("parsePositiveInt", () => {
  it("should parse valid positive integers", () => {
    expect(parsePositiveInt("10", 5)).toBe(10);
    expect(parsePositiveInt(15, 5)).toBe(15);
  });

  it("should return fallback for invalid values and clamp to max", () => {
    expect(parsePositiveInt("invalid", 5)).toBe(5);
    expect(parsePositiveInt(undefined, 5)).toBe(5);
    expect(parsePositiveInt(0, 5)).toBe(5);
    expect(parsePositiveInt(-10, 5)).toBe(5);
    expect(parsePositiveInt(150, 5)).toBe(100);
  });
});

describe("extractNumericValues", () => {
  it("should extract valid numeric values from data", () => {
    const data: DataRecord[] = [
      { value: 10 },
      { value: 20.5 },
      { value: "30" },
      { value: "invalid" },
      { value: null },
    ];

    const result = extractNumericValues(data, "value");

    expect(result).toEqual([10, 20.5, 30]);
  });
});

describe("computeMinMax", () => {
  it("should use data min/max when config values are invalid", () => {
    const values = [5, 10, 15, 20];

    const result = computeMinMax(undefined, undefined, values);

    expect(result.minValue).toBe(5);
    expect(result.maxValue).toBe(20);
  });

  it("should use config values when valid", () => {
    const values = [5, 10, 15, 20];

    const result = computeMinMax("7", "18", values);

    expect(result.minValue).toBe(7);
    expect(result.maxValue).toBe(18);
  });

  it("should fallback to data min/max when config min >= max", () => {
    const values = [5, 10, 15, 20];

    const result = computeMinMax("18", "7", values);

    expect(result.minValue).toBe(5);
    expect(result.maxValue).toBe(20);
  });
});

describe("createHistogramBinLabels", () => {
  it("should create correct bin labels", () => {
    const result = createHistogramBinLabels(0, 10, 5);

    expect(result).toHaveLength(5);
    expect(result[0]).toBe("0.00-2.00");
    expect(result[4]).toBe("8.00-10.00");
  });
});

describe("createHistogramBins", () => {
  it("should distribute values into correct bins", () => {
    const values = [-5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    const result = createHistogramBins(values, 0, 10, 5);

    expect(result).toEqual([1, 2, 2, 2, 3]);
  });
});

describe("applyFrequencyType", () => {
  it("should return bins unchanged when not relative", () => {
    const bins = [10, 20, 30];

    const result = applyFrequencyType(bins, 60, false);

    expect(result).toEqual([10, 20, 30]);
  });

  it("should convert to percentages when relative", () => {
    const bins = [10, 20, 30];

    const result = applyFrequencyType(bins, 60, true);

    expect(result[0]).toBeCloseTo(16.67, 1);
    expect(result[1]).toBeCloseTo(33.33, 1);
    expect(result[2]).toBe(50);
  });
});

describe("createHistogramDataset", () => {
  it("should create dataset with correct properties", () => {
    const data = [10, 20, 30];
    const label = "Frequency";

    const result = createHistogramDataset(data, label);

    expect(result.label).toBe("Frequency");
    expect(result.data).toEqual([10, 20, 30]);
    expect(result.barPercentage).toBe(1);
    expect(result.categoryPercentage).toBe(1);
  });
});
