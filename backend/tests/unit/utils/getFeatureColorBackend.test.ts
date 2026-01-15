// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro
 */
import { describe, it, expect } from 'vitest';
import {
  FeatureColor,
  getFeatureColorBackend,
  getDefaultLayerColorBackend,
} from '../../../src/utils/getFeatureColorBackend';

describe('getFeatureColorBackend', () => {
  it('should return color without alpha channel when valid 9-character hex color is provided', () => {
    const result = getFeatureColorBackend('#FF5733FF', {});
    expect(result).toBe('#FF5733');
  });

  it('should extract color from JSON string with default property containing color code', () => {
    const colorJson: FeatureColor = { default: '#00AA22FF', type: 'FIX' };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      default: '#123456FF',
    });
    expect(result).toBe('#00AA22');
  });

  it('should extract color from Category field', () => {
    const colorJson: FeatureColor = {
      default: '#00AA22FF',
      type: 'CAT',
      catColors: { default: '#001122FF', A: '#112233FF', B: '#445566FF' },
      propField: 'category',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      category: 'A',
    });
    expect(result).toBe('#112233');
  });

  it('should use default color when category is not found', () => {
    const colorJson: FeatureColor = {
      default: '#00AA22FF',
      type: 'CAT',
      catColors: { A: '#112233FF', B: '#445566FF' },
      propField: 'category',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      category: 'a',
    });
    expect(result).toBe('#00AA22');
  });

  it('should use default color when propField is not found', () => {
    const colorJson: FeatureColor = {
      default: '#00AA22FF',
      type: 'CAT',
      catColors: { A: '#112233FF', B: '#445566FF' },
      propField: 'unknownField',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      otherField: 'A',
    });
    expect(result).toBe('#00AA22');
  });

  it('should use default color from catColors when catColors has a default value and Category is not found', () => {
    const colorJson: FeatureColor = {
      default: '#00AA22FF',
      type: 'CAT',
      catColors: { default: '#001122FF', A: '#112233FF', B: '#445566FF' },
      propField: 'unknownField',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      category: 'a',
    });
    expect(result).toBe('#001122');
  });

  it('should use default color when something is missing on CAT type', () => {
    const colorJson: FeatureColor = {
      default: '#00AA22FF',
      type: 'CAT',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      category: 'A',
    });
    expect(result).toBe('#00AA22');
  });

  it('should use default color when something is missing on NUM type', () => {
    const colorJson: FeatureColor = {
      default: '#00AA22FF',
      type: 'NUM',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      category: 'A',
    });
    expect(result).toBe('#00AA22');
  });

  it('should interpolate color based on numeric value using minValue, maxValue and maxColor', () => {
    const colorJson: FeatureColor = {
      default: '#FF0000FF',
      type: 'NUM',
      propField: 'value',
      minValue: 10,
      maxValue: 100,
      maxColor: '#0000FFFF',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      value: 5,
    });
    expect(result).toBe('#FF0000');
  });

  it('should use minColor when value is not a number', () => {
    const colorJson: FeatureColor = {
      default: '#FF0000FF',
      type: 'NUM',
      propField: 'value',
      minValue: 10,
      maxValue: 100,
      maxColor: '#0000FFFF',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      value: 'not a number',
    });
    expect(result).toBe('#FF0000');
  });

  it('should show maxColor when value is greater than or equal to maxValue', () => {
    const colorJson: FeatureColor = {
      default: '#FF0000FF',
      type: 'NUM',
      propField: 'value',
      minValue: 10,
      maxValue: 100,
      maxColor: '#0000FFFF',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      value: 100,
    });
    expect(result).toBe('#0000FF');
  });

  it('should show interpolated color when value is in the middle', () => {
    const colorJson: FeatureColor = {
      default: '#00FF00FF',
      type: 'NUM',
      propField: 'value',
      minValue: 0,
      maxValue: 100,
      maxColor: '#FF0000FF',
    };
    const result = getFeatureColorBackend(JSON.stringify(colorJson), {
      value: 50,
    });
    expect(result).toBe('#808000');
  });
});

describe('getDefaultLayerColorBackend', () => {
  it('should return the default color from JSON when valid JSON string is provided', () => {
    const colorJson = { default: '#FF5733FF' };
    const result = getDefaultLayerColorBackend(JSON.stringify(colorJson));
    expect(result).toBe('#FF5733FF');
  });

  it('should return #000000 when JSON does not have a default property', () => {
    const colorJson = { other: 'test' };
    const result = getDefaultLayerColorBackend(JSON.stringify(colorJson));
    expect(result).toBe('#000000');
  });

  it('should return the plain color string when invalid JSON is provided', () => {
    const result = getDefaultLayerColorBackend('#FF5733FF');
    expect(result).toBe('#FF5733FF');
  });

  it('should return #000000 when default property is null or undefined', () => {
    const colorJson = { default: null };
    const result = getDefaultLayerColorBackend(JSON.stringify(colorJson));
    expect(result).toBe('#000000');
  });
});
