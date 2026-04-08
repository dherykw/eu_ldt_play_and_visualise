// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export interface FeatureColor {
  default: string;
  type: "FIX" | "CAT" | "NUM";
  propField?: string;
  catColors?: Record<string, string>;
  minValue?: number;
  maxValue?: number;
  maxColor?: string;
}

type ColorStrategy = (
  config: FeatureColor,
  properties: Record<string, unknown>,
) => string | null;

const stripAlphaChannel = (color: string): string => {
  if (!color?.startsWith("#") || color.length !== 9) {
    return color;
  }
  return color.substring(0, 7);
};

const interpolateColor = (
  startColor: string,
  endColor: string,
  factor: number,
): string => {
  const t = Math.max(0, Math.min(1, factor));
  const start = stripAlphaChannel(startColor);
  const end = stripAlphaChannel(endColor);

  const startR = parseInt(start.substring(1, 3), 16);
  const startG = parseInt(start.substring(3, 5), 16);
  const startB = parseInt(start.substring(5, 7), 16);

  const endR = parseInt(end.substring(1, 3), 16);
  const endG = parseInt(end.substring(3, 5), 16);
  const endB = parseInt(end.substring(5, 7), 16);

  const r = Math.round(startR + (endR - startR) * t);
  const g = Math.round(startG + (endG - startG) * t);
  const b = Math.round(startB + (endB - startB) * t);

  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
};

const applyNumericStrategy = (
  config: FeatureColor,
  properties: Record<string, unknown>,
): string | null => {
  const { propField, minValue, maxValue, maxColor } = config;

  if (
    minValue === undefined ||
    maxValue === undefined ||
    !propField ||
    !maxColor
  ) {
    return null;
  }

  const numValue = properties[propField];

  if (
    numValue === null ||
    numValue === undefined ||
    typeof numValue !== "number"
  ) {
    return null;
  }

  if (numValue <= minValue) {
    return null;
  }

  if (numValue >= maxValue) {
    return maxColor;
  }

  const range = maxValue - minValue;
  const normalizedValue = (numValue - minValue) / range;

  return interpolateColor(config.default, maxColor, normalizedValue);
};

const applyCategoricalStrategy = (
  config: FeatureColor,
  properties: Record<string, unknown>,
): string | null => {
  if (!config.catColors || !config.propField) {
    return null;
  }

  const value = properties[config.propField];
  const key = ["string", "number", "boolean"].includes(typeof value)
    ? String(value)
    : null;

  return (key && config.catColors[key]) ?? config.catColors.default ?? null;
};

const colorStrategies: Record<string, ColorStrategy> = {
  CAT: applyCategoricalStrategy,
  NUM: applyNumericStrategy,
};

const parseToFeatureColor = (value: unknown): FeatureColor => {
  if (typeof value === "object" && value !== null && "type" in value) {
    return value as FeatureColor;
  }

  const stringValue = typeof value === "string" ? value : JSON.stringify(value);
  try {
    return JSON.parse(stringValue) as FeatureColor;
  } catch {
    return { default: stringValue, type: "FIX" };
  }
};

export const parseColorConfig = (value: unknown): FeatureColor => {
  const config = parseToFeatureColor(value);
  return {
    type: config.type ?? "FIX",
    default: config.default ?? "#000000ff",
    propField: config.propField,
    catColors: config.catColors,
    minValue: config.minValue,
    maxValue: config.maxValue,
    maxColor: config.maxColor,
  };
};

export const getDefaultLayerColor = (color: string | FeatureColor): string => {
  try {
    const parsed = parseToFeatureColor(color);
    return parsed.default ?? "#000000";
  } catch {
    return typeof color === "string" ? color : "#000000";
  }
};

export const getFeatureColor = (
  color: string | FeatureColor,
  properties: Record<string, unknown>,
): string => {
  const config = parseColorConfig(color);
  const strategy = colorStrategies[config.type];
  const strategyColor = strategy?.(config, properties);
  const currentColor = strategyColor ?? config.default ?? color;
  return stripAlphaChannel(currentColor);
};
