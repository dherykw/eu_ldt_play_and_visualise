// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro
 */
import { describe, it, expect } from "vitest";
import {
  FeatureColor,
  getFeatureColor,
  getDefaultLayerColor,
  parseColorConfig,
} from "../../../src/maps/utils/getFeatureColor.js";

describe("getFeatureColor", () => {
  it("should return color without alpha channel when valid 9-character hex color is provided", () => {
    const result = getFeatureColor("#FF5733FF", {});
    expect(result).toBe("#FF5733");
  });

  it("should extract color from JSON string with default property containing color code", () => {
    const colorJson: FeatureColor = { default: "#00AA22FF", type: "FIX" };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      default: "#123456FF",
    });
    expect(result).toBe("#00AA22");
  });

  it("should extract color from Category field", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "CAT",
      catColors: { default: "#001122FF", A: "#112233FF", B: "#445566FF" },
      propField: "category",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      category: "A",
    });
    expect(result).toBe("#112233");
  });

  it("should extract color from numeric Category field", () => {
    const colorJson: FeatureColor = {
      type: "CAT",
      default: "#001122FF",
      catColors: { "0": "#00AA22FF", "1": "#445566FF" },
      propField: "category",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), { category: 0 });
    expect(result).toBe("#00AA22");
  });

  it("should use default color when category is not found", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "CAT",
      catColors: { A: "#112233FF", B: "#445566FF" },
      propField: "category",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      category: "a",
    });
    expect(result).toBe("#00AA22");
  });

  it("should use default color when propField is not found", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "CAT",
      catColors: { A: "#112233FF", B: "#445566FF" },
      propField: "unknownField",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      otherField: "A",
    });
    expect(result).toBe("#00AA22");
  });

  it("should use default color from catColors when catColors has a default value and Category is not found", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "CAT",
      catColors: { default: "#001122FF", A: "#112233FF", B: "#445566FF" },
      propField: "unknownField",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      category: "a",
    });
    expect(result).toBe("#001122");
  });

  it("should use default color when something is missing on CAT type", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "CAT",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      category: "A",
    });
    expect(result).toBe("#00AA22");
  });

  it("should use default color when something is missing on NUM type", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "NUM",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      category: "A",
    });
    expect(result).toBe("#00AA22");
  });

  it("should interpolate color based on numeric value using minValue, maxValue and maxColor", () => {
    const colorJson: FeatureColor = {
      default: "#FF0000FF",
      type: "NUM",
      propField: "value",
      minValue: 10,
      maxValue: 100,
      maxColor: "#0000FFFF",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), { value: 5 });
    expect(result).toBe("#FF0000");
  });

  it("should use minColor when value is not a number", () => {
    const colorJson: FeatureColor = {
      default: "#FF0000FF",
      type: "NUM",
      propField: "value",
      minValue: 10,
      maxValue: 100,
      maxColor: "#0000FFFF",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), {
      value: "not a number",
    });
    expect(result).toBe("#FF0000");
  });

  it("should show maxColor when value is greater than or equal to maxValue", () => {
    const colorJson: FeatureColor = {
      default: "#FF0000FF",
      type: "NUM",
      propField: "value",
      minValue: 10,
      maxValue: 100,
      maxColor: "#0000FFFF",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), { value: 100 });
    expect(result).toBe("#0000FF");
  });

  it("should show interpolated color when value is in the middle", () => {
    const colorJson: FeatureColor = {
      default: "#00FF00FF",
      type: "NUM",
      propField: "value",
      minValue: 0,
      maxValue: 100,
      maxColor: "#FF0000FF",
    };
    const result = getFeatureColor(JSON.stringify(colorJson), { value: 50 });
    expect(result).toBe("#808000");
  });
});

describe("getDefaultLayerColor", () => {
  it("should return the default color from JSON when valid JSON string is provided", () => {
    const colorJson = { default: "#FF5733FF" };
    const result = getDefaultLayerColor(JSON.stringify(colorJson));
    expect(result).toBe("#FF5733FF");
  });

  it("should return #000000 when JSON does not have a default property", () => {
    const colorJson = { other: "test" };
    const result = getDefaultLayerColor(JSON.stringify(colorJson));
    expect(result).toBe("#000000");
  });

  it("should return the plain color string when invalid JSON is provided", () => {
    const result = getDefaultLayerColor("#FF5733FF");
    expect(result).toBe("#FF5733FF");
  });

  it("should return #000000 when default property is null or undefined", () => {
    const colorJson = { default: null };
    const result = getDefaultLayerColor(JSON.stringify(colorJson));
    expect(result).toBe("#000000");
  });

  it("should return #000000 when JSON.stringify fails on non-string object", () => {
    const objWithBigInt = { value: BigInt(123) };
    // @ts-expect-error will throw an error when it encounters a BigInt
    const result = getDefaultLayerColor(objWithBigInt);
    expect(result).toBe("#000000");
  });
});

describe("parseColorConfig", () => {
  it("should parse a JSON string with FIX type", () => {
    const colorJson: FeatureColor = { default: "#FF5733FF", type: "FIX" };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.type).toBe("FIX");
    expect(result.default).toBe("#FF5733FF");
  });

  it("should parse a FeatureColor object directly", () => {
    const colorJson: FeatureColor = { default: "#FF5733FF", type: "FIX" };
    const result = parseColorConfig(colorJson);
    expect(result.type).toBe("FIX");
    expect(result.default).toBe("#FF5733FF");
  });

  it("should parse CAT type with catColors", () => {
    const colorJson: FeatureColor = {
      default: "#00AA22FF",
      type: "CAT",
      propField: "category",
      catColors: { A: "#112233FF", B: "#445566FF" },
    };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.type).toBe("CAT");
    expect(result.propField).toBe("category");
    expect(result.catColors).toEqual({ A: "#112233FF", B: "#445566FF" });
  });

  it("should parse NUM type with minValue, maxValue, and maxColor", () => {
    const colorJson: FeatureColor = {
      default: "#FF0000FF",
      type: "NUM",
      propField: "value",
      minValue: 10,
      maxValue: 100,
      maxColor: "#0000FFFF",
    };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.type).toBe("NUM");
    expect(result.propField).toBe("value");
    expect(result.minValue).toBe(10);
    expect(result.maxValue).toBe(100);
    expect(result.maxColor).toBe("#0000FFFF");
  });

  it("should default to FIX type when type is missing", () => {
    const colorJson = { default: "#FF5733FF" };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.type).toBe("FIX");
  });

  it("should default to #000000ff when default is missing", () => {
    const colorJson = { type: "FIX" };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.default).toBe("#000000ff");
  });

  it("should handle invalid JSON by treating it as a plain color string", () => {
    const result = parseColorConfig("#FF5733FF");
    expect(result.type).toBe("FIX");
    expect(result.default).toBe("#FF5733FF");
  });

  it("should return normalized object with all fields when partial config is provided", () => {
    const colorJson = {
      type: "CAT",
      propField: "status",
    };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.type).toBe("CAT");
    expect(result.default).toBe("#000000ff");
    expect(result.propField).toBe("status");
    expect(result.catColors).toBeUndefined();
  });

  it("should preserve optional fields in the parsed config", () => {
    const colorJson: FeatureColor = {
      type: "NUM",
      default: "#FFFFFFFF",
      propField: "temperature",
      minValue: 0,
      maxValue: 50,
    };
    const result = parseColorConfig(JSON.stringify(colorJson));
    expect(result.minValue).toBe(0);
    expect(result.maxValue).toBe(50);
    expect(result.propField).toBe("temperature");
  });

  it("should return default color for non-string primitive values", () => {
    const result = parseColorConfig(12345);
    expect(result.type).toBe("FIX");
    expect(result.default).toBe("#000000ff");
  });
});
