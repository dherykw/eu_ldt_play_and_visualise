// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import type { LayerConfig } from '../../../src/components/Maps/maps.interfaces';
import { mergeVisibilityFromCompare } from '../../../src/utils/mapCompareLayers';

const makeLayer = (
  key: string,
  visibility: string,
  extras: Partial<LayerConfig['configuration']> = {},
): LayerConfig => ({
  configuration: {
    key,
    name: `Layer ${key}`,
    type: 'circle',
    opacity: '100',
    beforeKey: '',
    color: '#FFFFFF',
    interactive: 'true',
    visibility,
    ...extras,
  },
  id: '',
  rhfId: '',
});

describe('mergeVisibilityFromCompare', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return visibility true when layer is visible on the left OR right', () => {
    const base = [
      makeLayer('a', 'false'),
      makeLayer('b', 'false'),
      makeLayer('c', 'false'),
      makeLayer('d', 'false'),
    ];

    const left = [
      makeLayer('a', 'true'),
      makeLayer('b', 'true'),
      makeLayer('c', 'false'),
      makeLayer('d', 'false'),
    ];

    const right = [
      makeLayer('a', 'true'),
      makeLayer('b', 'false'),
      makeLayer('c', 'true'),
      makeLayer('d', 'false'),
    ];

    const result = mergeVisibilityFromCompare(base, left, right);

    expect(result).toHaveLength(4);
    expect(result[0].configuration.key).toBe('a');
    expect(result[0].configuration.visibility).toBe('true');

    expect(result[1].configuration.key).toBe('b');
    expect(result[1].configuration.visibility).toBe('true');

    expect(result[2].configuration.key).toBe('c');
    expect(result[2].configuration.visibility).toBe('true');

    expect(result[3].configuration.key).toBe('d');
    expect(result[3].configuration.visibility).toBe('false');
  });

  it('should be true if missing in left but visible in right', () => {
    const base = [makeLayer('x', 'true')];
    const left: LayerConfig[] = [];
    const right = [makeLayer('x', 'true')];

    const result = mergeVisibilityFromCompare(base, left, right);
    expect(result[0].configuration.visibility).toBe('true');
  });

  it('should be true if missing in right but visible in left', () => {
    const base = [makeLayer('x', 'true')];
    const left = [makeLayer('x', 'true')];
    const right: LayerConfig[] = [];

    const result = mergeVisibilityFromCompare(base, left, right);
    expect(result[0].configuration.visibility).toBe('true');
  });

  it('you must not mutate baseLayers objects', () => {
    const base = [makeLayer('imm', 'false', { color: '#FF00FF', opacity: '77' })];
    const baseClone = JSON.parse(JSON.stringify(base));

    const left = [makeLayer('imm', 'true')];
    const right = [makeLayer('imm', 'true')];

    const result = mergeVisibilityFromCompare(base, left, right);

    expect(base).toEqual(baseClone);

    expect(result[0]).not.toBe(base[0]);
    expect(result[0].configuration).not.toBe(base[0].configuration);

    expect(result[0].configuration.color).toBe('#FF00FF');
    expect(result[0].configuration.opacity).toBe('77');

    expect(result[0].configuration.visibility).toBe('true');
  });

  it('you must keep the order of baseLayers and only change visibility.', () => {
    const base = [
      makeLayer('a', 'true', { name: 'A', beforeKey: 'z' }),
      makeLayer('b', 'false', { name: 'B', beforeKey: undefined }),
    ];
    const left = [makeLayer('a', 'true'), makeLayer('b', 'true')];
    const right = [makeLayer('a', 'true'), makeLayer('b', 'false')];

    const result = mergeVisibilityFromCompare(base, left, right);

    expect(result.map((l) => l.configuration.key)).toEqual(['a', 'b']);

    expect(result[0].configuration.name).toBe('A');
    expect(result[0].configuration.beforeKey).toBe('z');

    expect(result[0].configuration.visibility).toBe('true');
    expect(result[1].configuration.visibility).toBe('true');
  });
});
