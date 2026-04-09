// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import {
  parseCategoriesToDates,
  extractTimeSeriesValues,
  createTimeSeriesDatasets,
} from "../../../src/plots/utils/timeseries.js";
import { DataRecord } from "../../../src/plots/core.js";

describe("parseCategoriesToDates", () => {
  it("should convert timestamps to Date objects", () => {
    const date1 = new Date("2021-01-01T00:00:00.000Z");
    const date2 = new Date("2021-02-01T00:00:00.000Z");
    const categories = [date1.getTime(), date2.getTime()];

    const result = parseCategoriesToDates(categories);

    expect(result[0]).toEqual(date1);
    expect(result[1]).toEqual(date2);
  });

  it("should convert date strings to Date objects", () => {
    const categories = ["2021-01-01", "2021-02-01"];

    const result = parseCategoriesToDates(categories);

    expect(result[0]).toEqual(new Date("2021-01-01"));
    expect(result[1]).toEqual(new Date("2021-02-01"));
  });

  it("should keep invalid dates as strings", () => {
    const categories = ["invalid", "not-a-date"];

    const result = parseCategoriesToDates(categories);

    expect(result[0]).toBe("invalid");
    expect(result[1]).toBe("not-a-date");
  });
});

describe("extractTimeSeriesValues", () => {
  it("should extract numeric values and preserve nulls", () => {
    const data: DataRecord[] = [
      { value: 10 },
      { value: null },
      { value: 20 },
      { value: undefined },
      { value: "30" },
      { value: "invalid" },
    ];

    const result = extractTimeSeriesValues(data, "value");

    expect(result).toEqual([10, null, 20, null, 30, null]);
  });
});

describe("createTimeSeriesDatasets", () => {
  it("should create datasets with correct properties", () => {
    const data: DataRecord[] = [
      { time: "2021-01-01", value1: 10, value2: 20 },
      { time: "2021-01-02", value1: 15, value2: 25 },
    ];

    const result = createTimeSeriesDatasets(data, ["value1", "value2"]);

    expect(result).toHaveLength(2);
    expect(result[0].label).toBe("value1");
    expect(result[0].data).toEqual([10, 15]);
    expect(result[0].borderWidth).toBe(2);
    expect(result[0].fill).toBe(false);
    expect(result[0].tension).toBe(0.4);
    expect(result[1].label).toBe("value2");
    expect(result[1].data).toEqual([20, 25]);
  });
});
