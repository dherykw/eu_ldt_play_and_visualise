import type { FeatureProperties } from './GeoTypes';

export const resolveHeightMeters = (props?: FeatureProperties): number => {
  if (!props) return 5;

  const direct = Number(props.vr_height);
  if (Number.isFinite(direct)) return direct;

  const height = Number(props.height);
  if (Number.isFinite(height)) return height;

  const legacy = Number(props.initial_uv);
  if (Number.isFinite(legacy) && legacy > 0) return legacy / 10;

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

  const rgbMatch = value.match(/^rgba?\(([^)]+)\)$/i);
  if (rgbMatch) {
    const parts = rgbMatch[1].split(',').map((p) => Number.parseFloat(p.trim()));
    if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) {
      const r = Math.max(0, Math.min(255, Math.round(parts[0])));
      const g = Math.max(0, Math.min(255, Math.round(parts[1])));
      const b = Math.max(0, Math.min(255, Math.round(parts[2])));
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
        .toString(16)
        .padStart(2, '0')}`;
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillStyle = value;
        const normalized = ctx.fillStyle;
        const normalizedMatch = normalized.match(/^rgba?\(([^)]+)\)$/i);
        if (normalizedMatch) {
          const parts = normalizedMatch[1].split(',').map((p) => Number.parseFloat(p.trim()));
          if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) {
            const r = Math.max(0, Math.min(255, Math.round(parts[0])));
            const g = Math.max(0, Math.min(255, Math.round(parts[1])));
            const b = Math.max(0, Math.min(255, Math.round(parts[2])));
            return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
              .toString(16)
              .padStart(2, '0')}`;
          }
        }
      }
    } catch {
      return null;
    }
  }

  return null;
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
