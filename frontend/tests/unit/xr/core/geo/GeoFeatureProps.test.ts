// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import type { FeatureProperties } from '../../../../../src/xr/core/geo/GeoTypes';
import {
  resolveHeightMeters,
  resolveColorHex,
  resolveRadiusMeters,
  resolvePointElevationMeters,
  resolveTextValue,
  resolveTextSize,
  resolvePointFeatureKey,
  resolveFeatureKey,
  getDetailsPanelEntries,
  sanitizeDetailsPanelProperties,
} from '../../../../../src/xr/core/geo/GeoFeatureProps';

const createMockCanvasContext = () => {
  let fillStyleValue = '#000000';
  return {
    get fillStyle() {
      return fillStyleValue;
    },
    set fillStyle(value: string) {
      const lowerValue = value.toLowerCase().trim();
      const namedColors: Record<string, string> = {
        red: 'rgb(255, 0, 0)',
        green: 'rgb(0, 128, 0)',
        blue: 'rgb(0, 0, 255)',
        white: 'rgb(255, 255, 255)',
        black: 'rgb(0, 0, 0)',
        yellow: 'rgb(255, 255, 0)',
      };

      if (namedColors[lowerValue]) {
        fillStyleValue = namedColors[lowerValue];
      } else if (lowerValue.startsWith('#')) {
        fillStyleValue = value;
      } else if (lowerValue.startsWith('rgb')) {
        fillStyleValue = value;
      } else {
        fillStyleValue = value;
      }
    },
  };
};

Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: jest.fn(createMockCanvasContext),
  configurable: true,
});

describe('GeoFeatureProps', () => {
  describe('resolveHeightMeters', () => {
    it('should return default height 5 when props is undefined', () => {
      expect(resolveHeightMeters()).toBe(5);
    });

    it('should return default height 5 when props is null', () => {
      expect(resolveHeightMeters(null as unknown as FeatureProperties)).toBe(5);
    });

    it('should return vr_height when it is a valid number', () => {
      const props: FeatureProperties = { vr_height: 10 };
      expect(resolveHeightMeters(props)).toBe(10);
    });

    it('should return vr_height when it is a valid string number', () => {
      const props: FeatureProperties = { vr_height: '15' };
      expect(resolveHeightMeters(props)).toBe(15);
    });

    it('should return height when vr_height is not valid', () => {
      const props: FeatureProperties = { vr_height: 'invalid', height: 20 };
      expect(resolveHeightMeters(props)).toBe(20);
    });

    it('should return height as string when converted to number', () => {
      const props: FeatureProperties = { height: '25' };
      expect(resolveHeightMeters(props)).toBe(25);
    });

    it('should prioritize vr_height over other properties', () => {
      const props: FeatureProperties = {
        vr_height: 100,
        height: 50,
      };
      expect(resolveHeightMeters(props)).toBe(100);
    });

    it('should return default 5 when all values are invalid', () => {
      const props: FeatureProperties = {
        vr_height: 'invalid',
        height: 'invalid',
      };
      expect(resolveHeightMeters(props)).toBe(5);
    });

    it('should handle NaN values correctly', () => {
      const props: FeatureProperties = { vr_height: NaN };
      expect(resolveHeightMeters(props)).toBe(5);
    });
  });

  describe('resolveColorHex', () => {
    it('should return default color when properties is undefined', () => {
      expect(resolveColorHex()).toBe('#9ea7bf');
    });

    it('should return default color when properties is null', () => {
      expect(resolveColorHex(null as unknown as FeatureProperties)).toBe('#9ea7bf');
    });

    it('should return vr_color when it is a valid hex color', () => {
      const props: FeatureProperties = { vr_color: '#ff0000' };
      expect(resolveColorHex(props)).toBe('#ff0000');
    });

    it('should return color when vr_color is not available', () => {
      const props: FeatureProperties = { color: '#00ff00' };
      expect(resolveColorHex(props)).toBe('#00ff00');
    });

    it('should prioritize vr_color over color', () => {
      const props: FeatureProperties = { vr_color: '#ff0000', color: '#00ff00' };
      expect(resolveColorHex(props)).toBe('#ff0000');
    });

    it('should convert 8-digit hex to 6-digit hex', () => {
      const props: FeatureProperties = { vr_color: '#ff0000ff' };
      expect(resolveColorHex(props)).toBe('#ff0000');
    });

    it('should convert rgb() format to hex', () => {
      const props: FeatureProperties = { vr_color: 'rgb(255, 0, 0)' };
      expect(resolveColorHex(props)).toBe('#ff0000');
    });

    it('should convert rgba() format to hex ignoring alpha', () => {
      const props: FeatureProperties = { vr_color: 'rgba(0, 255, 0, 0.5)' };
      expect(resolveColorHex(props)).toBe('#00ff00');
    });

    it('should clamp RGB values to 0-255 range', () => {
      const props: FeatureProperties = { vr_color: 'rgb(300, -50, 128)' };
      const result = resolveColorHex(props);
      expect(result).toBe('#ff0080');
    });

    it('should convert canvas-normalized rgb to hex with correct padding', () => {
      const props: FeatureProperties = { vr_color: 'rgb(15, 16, 255)' };
      expect(resolveColorHex(props)).toBe('#0f10ff');
    });

    it('should convert rgb with single-digit values to padded hex format', () => {
      const props: FeatureProperties = { vr_color: 'rgb(1, 2, 3)' };
      expect(resolveColorHex(props)).toBe('#010203');
    });

    it('should convert rgb with double-digit values to padded hex format', () => {
      const props: FeatureProperties = { vr_color: 'rgb(170, 187, 204)' };
      expect(resolveColorHex(props)).toBe('#aabbcc');
    });

    it('should handle named colors (if canvas context is available)', () => {
      const props: FeatureProperties = { vr_color: 'red' };
      const result = resolveColorHex(props);
      expect(result).toMatch(/^#[0-9a-f]{6}$/i);
    });

    it('should return default color for invalid input', () => {
      const props: FeatureProperties = { vr_color: 'invalid-color' };
      expect(resolveColorHex(props)).toBe('#9ea7bf');
    });

    it('should handle empty string', () => {
      const props: FeatureProperties = { vr_color: '' };
      expect(resolveColorHex(props)).toBe('#9ea7bf');
    });

    it('should trim whitespace from input', () => {
      const props: FeatureProperties = { vr_color: '  #0000ff  ' };
      expect(resolveColorHex(props)).toBe('#0000ff');
    });

    it('should handle non-string values', () => {
      const props: FeatureProperties = { vr_color: 123 as unknown as string };
      expect(resolveColorHex(props)).toBe('#9ea7bf');
    });
  });

  describe('resolveRadiusMeters', () => {
    it('should return default radius 2 when properties is undefined', () => {
      expect(resolveRadiusMeters()).toBe(2);
    });

    it('should return default radius 2 when properties is null', () => {
      expect(resolveRadiusMeters(null as unknown as FeatureProperties)).toBe(2);
    });

    it('should return vr_radius when it is a valid positive number', () => {
      const props: FeatureProperties = { vr_radius: 5 };
      expect(resolveRadiusMeters(props)).toBe(5);
    });

    it('should return vr_radius as string when converted', () => {
      const props: FeatureProperties = { vr_radius: '7' };
      expect(resolveRadiusMeters(props)).toBe(7);
    });

    it('should return radius when vr_radius is not available', () => {
      const props: FeatureProperties = { radius: 3 };
      expect(resolveRadiusMeters(props)).toBe(3);
    });

    it('should prioritize vr_radius over radius', () => {
      const props: FeatureProperties = { vr_radius: 10, radius: 5 };
      expect(resolveRadiusMeters(props)).toBe(10);
    });

    it('should return default 2 when radius is 0 or negative', () => {
      const props: FeatureProperties = { vr_radius: 0 };
      expect(resolveRadiusMeters(props)).toBe(2);

      const props2: FeatureProperties = { radius: -5 };
      expect(resolveRadiusMeters(props2)).toBe(2);
    });

    it('should return default 2 when value is invalid', () => {
      const props: FeatureProperties = { vr_radius: 'invalid' };
      expect(resolveRadiusMeters(props)).toBe(2);
    });
  });

  describe('resolvePointElevationMeters', () => {
    it('should return default elevation 1.5 when properties is undefined', () => {
      expect(resolvePointElevationMeters()).toBe(1.5);
    });

    it('should return vr_height when it is a valid number', () => {
      const props: FeatureProperties = { vr_height: 5 };
      expect(resolvePointElevationMeters(props)).toBe(5);
    });

    it('should return vr_height as string converted to number', () => {
      const props: FeatureProperties = { vr_height: '2.5' };
      expect(resolvePointElevationMeters(props)).toBe(2.5);
    });

    it('should return height when vr_height is not available', () => {
      const props: FeatureProperties = { height: 3.5 };
      expect(resolvePointElevationMeters(props)).toBe(3.5);
    });

    it('should prioritize vr_height over height', () => {
      const props: FeatureProperties = { vr_height: 10, height: 5 };
      expect(resolvePointElevationMeters(props)).toBe(10);
    });

    it('should return default 1.5 when value is invalid', () => {
      const props: FeatureProperties = { vr_height: 'invalid' };
      expect(resolvePointElevationMeters(props)).toBe(1.5);
    });

    it('should return default 1.5 when value is NaN', () => {
      const props: FeatureProperties = { vr_height: NaN };
      expect(resolvePointElevationMeters(props)).toBe(1.5);
    });

    it('should allow negative values', () => {
      const props: FeatureProperties = { vr_height: -5 };
      expect(resolvePointElevationMeters(props)).toBe(-5);
    });
  });

  describe('resolveTextValue', () => {
    it('should return null when properties is undefined', () => {
      expect(resolveTextValue()).toBeNull();
    });

    it('should return null when properties is null', () => {
      expect(resolveTextValue(null as unknown as FeatureProperties)).toBeNull();
    });

    it('should return vr_text when it is a non-empty string', () => {
      const props: FeatureProperties = { vr_text: 'Hello' };
      expect(resolveTextValue(props)).toBe('Hello');
    });

    it('should return null when vr_text is not a string', () => {
      const props: FeatureProperties = { vr_text: 123 as unknown as string };
      expect(resolveTextValue(props)).toBeNull();
    });

    it('should return null when vr_text is empty', () => {
      const props: FeatureProperties = { vr_text: '' };
      expect(resolveTextValue(props)).toBeNull();
    });

    it('should return null when vr_text is only whitespace', () => {
      const props: FeatureProperties = { vr_text: '   ' };
      expect(resolveTextValue(props)).toBeNull();
    });

    it('should preserve whitespace in non-empty text', () => {
      const props: FeatureProperties = { vr_text: '  Hello World  ' };
      expect(resolveTextValue(props)).toBe('  Hello World  ');
    });

    it('should return null when vr_text is undefined', () => {
      const props: FeatureProperties = {};
      expect(resolveTextValue(props)).toBeNull();
    });
  });

  describe('resolveTextSize', () => {
    it('should return default size 64 when properties is undefined', () => {
      expect(resolveTextSize()).toBe(64);
    });

    it('should return default size 64 when properties is null', () => {
      expect(resolveTextSize(null as unknown as FeatureProperties)).toBe(64);
    });

    it('should return vr_text_size when it is a valid positive number', () => {
      const props: FeatureProperties = { vr_text_size: 32 };
      expect(resolveTextSize(props)).toBe(32);
    });

    it('should return vr_text_size as string converted', () => {
      const props: FeatureProperties = { vr_text_size: '48' };
      expect(resolveTextSize(props)).toBe(48);
    });

    it('should return default 64 when vr_text_size is 0', () => {
      const props: FeatureProperties = { vr_text_size: 0 };
      expect(resolveTextSize(props)).toBe(64);
    });

    it('should return default 64 when vr_text_size is negative', () => {
      const props: FeatureProperties = { vr_text_size: -16 };
      expect(resolveTextSize(props)).toBe(64);
    });

    it('should return default 64 when vr_text_size is invalid', () => {
      const props: FeatureProperties = { vr_text_size: 'invalid' };
      expect(resolveTextSize(props)).toBe(64);
    });

    it('should handle decimal values', () => {
      const props: FeatureProperties = { vr_text_size: 25.5 };
      expect(resolveTextSize(props)).toBe(25.5);
    });
  });

  describe('resolveFeatureKey', () => {
    it('should return default key based on index when properties is undefined', () => {
      expect(resolveFeatureKey(undefined, 0)).toBe('idx_0');
      expect(resolveFeatureKey(undefined, 5)).toBe('idx_5');
    });

    it('should return vr_id when it is available', () => {
      const props: FeatureProperties = { vr_id: 'feature_123' };
      expect(resolveFeatureKey(props)).toBe('feature_123');
    });

    it('should return id when vr_id is not available', () => {
      const props: FeatureProperties = { id: 'id_456' };
      expect(resolveFeatureKey(props)).toBe('id_456');
    });

    it('should return osm_id when id is not available', () => {
      const props: FeatureProperties = { osm_id: 'osm_789' };
      expect(resolveFeatureKey(props)).toBe('osm_789');
    });

    it('should return fid when osm_id is not available', () => {
      const props: FeatureProperties = { fid: 'fid_101' };
      expect(resolveFeatureKey(props)).toBe('fid_101');
    });

    it('should return feature_id when fid is not available', () => {
      const props: FeatureProperties = { feature_id: 'feature_202' };
      expect(resolveFeatureKey(props)).toBe('feature_202');
    });

    it('should return name when other ids are not available', () => {
      const props: FeatureProperties = { name: 'MyFeature' };
      expect(resolveFeatureKey(props)).toBe('MyFeature');
    });

    it('should follow priority order: vr_id > id > osm_id > fid > feature_id > name', () => {
      const props: FeatureProperties = {
        vr_id: 'vr_id',
        id: 'id',
        osm_id: 'osm_id',
        fid: 'fid',
        feature_id: 'feature_id',
        name: 'name',
      };
      expect(resolveFeatureKey(props)).toBe('vr_id');
    });

    it('should convert numeric IDs to strings', () => {
      const props: FeatureProperties = { vr_id: 12345 };
      expect(resolveFeatureKey(props)).toBe('12345');
    });

    it('should return default key when all identifiers are empty', () => {
      const props: FeatureProperties = { vr_id: '', id: '', name: '' };
      expect(resolveFeatureKey(props, 10)).toBe('idx_10');
    });

    it('should return default key when all identifiers are null', () => {
      const props: FeatureProperties = {
        vr_id: undefined,
        id: undefined,
        name: undefined,
      };
      expect(resolveFeatureKey(props, 7)).toBe('idx_7');
    });

    it('should return default key with 0 when index is not provided', () => {
      expect(resolveFeatureKey()).toBe('idx_0');
    });
  });

  describe('resolvePointFeatureKey', () => {
    it('should return base key with kind when pointIndex is undefined', () => {
      const props: FeatureProperties = { vr_id: 'feature_1' };
      expect(resolvePointFeatureKey(props, 0)).toBe('feature_1_circle');
    });

    it('should return base key with circle kind by default', () => {
      const props: FeatureProperties = { id: 'feature_2' };
      expect(resolvePointFeatureKey(props, 1, 0)).toBe('feature_2_circle_pt_0');
    });

    it('should return base key with text kind when specified', () => {
      const props: FeatureProperties = { name: 'MyFeature' };
      expect(resolvePointFeatureKey(props, 2, 0, 'text')).toBe('MyFeature_text_pt_0');
    });

    it('should include pointIndex in key when provided', () => {
      const props: FeatureProperties = { vr_id: 'feature_3' };
      expect(resolvePointFeatureKey(props, 0, 5)).toBe('feature_3_circle_pt_5');
    });

    it('should return key without pointIndex when pointIndex is null', () => {
      const props: FeatureProperties = { vr_id: 'feature_4' };
      // @ts-expect-error Testing null pointIndex
      expect(resolvePointFeatureKey(props, 0, null)).toBe('feature_4_circle');
    });

    it('should handle different kinds correctly', () => {
      const props: FeatureProperties = { id: 'feature_5' };
      expect(resolvePointFeatureKey(props, 0, 0, 'circle')).toMatch(/_circle/);
      expect(resolvePointFeatureKey(props, 0, 0, 'text')).toMatch(/_text/);
    });

    it('should use default kind circle when not specified', () => {
      const props: FeatureProperties = { name: 'Feature' };
      expect(resolvePointFeatureKey(props, 0, undefined)).toBe('Feature_circle');
    });

    it('should work with undefined properties', () => {
      expect(resolvePointFeatureKey(undefined, 0, 0, 'circle')).toBe('idx_0_circle_pt_0');
      expect(resolvePointFeatureKey(undefined, 0, undefined, 'circle')).toBe('idx_0_circle');
    });

    it('should include pointIndex even when it is 0', () => {
      const props: FeatureProperties = { vr_id: 'feature_6' };
      expect(resolvePointFeatureKey(props, 0, 0)).toContain('_pt_0');
    });
  });

  describe('details panel property filtering', () => {
    it('should hide VR-specific keys and keep visible map properties', () => {
      const props: FeatureProperties = {
        vr_color: '#ff0000',
        vr_height: 12,
        name: 'Building A',
        height: 10,
        empty: null,
      };

      expect(getDetailsPanelEntries(props as GeoJSON.GeoJsonProperties)).toEqual([
        ['name', 'Building A'],
        ['height', 10],
      ]);

      expect(sanitizeDetailsPanelProperties(props as GeoJSON.GeoJsonProperties)).toEqual({
        name: 'Building A',
        height: 10,
      });
    });
  });
});
