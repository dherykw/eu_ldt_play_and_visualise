// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from "vitest";
import {
  createScatterPoints,
  calculatePointRadii,
  createScatterDatasets,
} from "../../../src/plots/utils/scatter.js";
import { DataRecord } from "../../../src/plots/core.js";

describe("createScatterPoints", () => {
  it("should filter out invalid data and create valid scatter points", () => {
    const data: DataRecord[] = [
      { age: 25, weight: 70 },
      { age: 30, weight: 80 },
      { age: "invalid", weight: 75 },
      { age: 35, weight: "not a number" },
      { age: 40, weight: 90 },
    ];

    const result = createScatterPoints(data, "age", "weight");

    expect(result).toEqual([
      { x: 25, y: 70 },
      { x: 30, y: 80 },
      { x: 40, y: 90 },
    ]);
  });
});

describe("calculatePointRadii", () => {
  it("should clamp size values between min and max radius and add hover offset", () => {
    const data: DataRecord[] = [
      { size: 1 },
      { size: 8 },
      { size: 20 },
      { size: "invalid" },
    ];

    const result = calculatePointRadii(data, "size");

    expect(result.pointRadius).toEqual([3, 8, 15, 5]);
    expect(result.hoverRadius).toEqual([5, 10, 17, 7]);
  });
});

describe("createScatterDatasets", () => {
  it("should create multiple datasets when color column is provided", () => {
    const data: DataRecord[] = [
      { x: 10, y: 20, category: "A" },
      { x: 15, y: 25, category: 123 },
      { x: 20, y: 30, category: true },
      { x: 25, y: 35, category: null },
      { x: 30, y: 40, category: { nested: "object" } },
      { x: 35, y: 45, category: "A" },
    ];

    const result = createScatterDatasets(data, "x", "y", "category", undefined);

    expect(result).toMatchObject([
      {
        label: "A",
        data: [
          { x: 10, y: 20 },
          { x: 35, y: 45 },
        ],
      },
      { label: "123", data: [{ x: 15, y: 25 }] },
      { label: "true", data: [{ x: 20, y: 30 }] },
      {
        label: "",
        data: [
          { x: 25, y: 35 },
          { x: 30, y: 40 },
        ],
      },
    ]);
  });

  it("should create single dataset without color grouping", () => {
    const data: DataRecord[] = [
      { x: 10, y: 20 },
      { x: 15, y: 25 },
      { x: 20, y: 30 },
    ];

    const result = createScatterDatasets(data, "x", "y", undefined, undefined);

    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("Data Points");
    expect(result[0].data).toEqual([
      { x: 10, y: 20 },
      { x: 15, y: 25 },
      { x: 20, y: 30 },
    ]);
    expect(result[0].pointRadius).toBe(5);
    expect(result[0].pointHoverRadius).toBe(7);
  });
});
