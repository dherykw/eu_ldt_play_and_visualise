// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import type { FeatureProperties } from './GeoTypes';

const isVRSpecificDetailsKey = (key: string): boolean => key.toLowerCase().startsWith('vr_');

export const getDetailsPanelEntries = (
  properties?: GeoJSON.GeoJsonProperties | null,
): Array<[string, unknown]> => {
  if (!properties) return [];

  return Object.entries(properties).filter(
    ([key, value]) => value !== null && value !== undefined && !isVRSpecificDetailsKey(key),
  );
};

export const sanitizeDetailsPanelProperties = (
  properties?: GeoJSON.GeoJsonProperties | null,
): GeoJSON.GeoJsonProperties | null => {
  if (!properties) return null;

  return Object.fromEntries(getDetailsPanelEntries(properties)) as GeoJSON.GeoJsonProperties;
};

export const resolveHeightMeters = (props?: FeatureProperties): number => {
  if (!props) return 5;

  const direct = Number(props.vr_height);
  if (Number.isFinite(direct)) return direct;

  const height = Number(props.height);
  if (Number.isFinite(height)) return height;

  return 5;
};

export const resolveColorHex = (properties?: FeatureProperties): string => {
  const raw = properties?.vr_color ?? properties?.color;
  const normalized = normalizeColorToHex(raw);
  return normalized ?? '#9ea7bf';
};

const normalizeColorToHex = (raw: unknown): string | null => {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (value.length === 0) return null;

  if (value.startsWith('#') && (value.length === 7 || value.length === 9)) {
    return value.length === 9 ? value.substring(0, 7) : value;
  }

  const rgbHex = parseRgbToHex(value);
  if (rgbHex) return rgbHex;

  if (typeof window !== 'undefined') {
    const normalizedHex = normalizeCssColorToHex(value);
    if (normalizedHex) return normalizedHex;
  }

  return null;
};

const parseRgbToHex = (value: string): string | null => {
  const rgbRegex = /^rgba?\(([^)]+)\)$/i;
  const rgbMatch = rgbRegex.exec(value);
  if (!rgbMatch) return null;
  const parts = rgbMatch[1].split(',').map((p) => Number.parseFloat(p.trim()));
  if (parts.length < 3 || !parts.slice(0, 3).every((v) => Number.isFinite(v))) {
    return null;
  }
  return toHexColor(parts[0], parts[1], parts[2]);
};

const normalizeCssColorToHex = (value: string): string | null => {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#000000';
    ctx.fillStyle = value;
    const normalized = ctx.fillStyle;
    return parseRgbToHex(normalized);
  } catch {
    return null;
  }
};

const toHexColor = (r: number, g: number, b: number): string => {
  const rr = Math.max(0, Math.min(255, Math.round(r)));
  const gg = Math.max(0, Math.min(255, Math.round(g)));
  const bb = Math.max(0, Math.min(255, Math.round(b)));
  return `#${rr.toString(16).padStart(2, '0')}${gg.toString(16).padStart(2, '0')}${bb
    .toString(16)
    .padStart(2, '0')}`;
};

export const resolveRadiusMeters = (properties?: FeatureProperties): number => {
  const raw = properties?.vr_radius ?? properties?.radius;
  const value = Number(raw);
  if (Number.isFinite(value) && value > 0) return value;
  return 2;
};

export const resolvePointElevationMeters = (properties?: FeatureProperties): number => {
  const raw = properties?.vr_height ?? properties?.height;
  const value = Number(raw);
  if (Number.isFinite(value)) return value;
  return 1.5;
};

export const resolveTextValue = (properties?: FeatureProperties): string | null => {
  const raw = properties?.vr_text;
  if (typeof raw === 'string' && raw.trim().length > 0) return raw;
  return null;
};

export const resolveTextSize = (properties?: FeatureProperties): number => {
  const raw = properties?.vr_text_size;
  const value = Number(raw);
  if (Number.isFinite(value) && value > 0) return value;
  return 64;
};

export const resolvePointFeatureKey = (
  properties?: FeatureProperties,
  idx?: number,
  pointIndex?: number,
  kind: 'circle' | 'text' = 'circle',
): string => {
  const base = resolveFeatureKey(properties, idx);
  if (pointIndex === undefined || pointIndex === null) return `${base}_${kind}`;
  return `${base}_${kind}_pt_${pointIndex}`;
};

export const resolveFeatureKey = (properties?: FeatureProperties, idx?: number): string => {
  const stable =
    properties?.vr_id ??
    properties?.id ??
    properties?.osm_id ??
    properties?.fid ??
    properties?.feature_id ??
    properties?.name;

  if (stable !== undefined && stable !== null && String(stable).length > 0) {
    return String(stable);
  }

  return `idx_${idx ?? 0}`;
};
