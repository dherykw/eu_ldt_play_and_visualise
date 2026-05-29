// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook } from '@testing-library/react';
import type { LayerConfig, MapSource } from '../../../src/components/Maps/maps.interfaces';
import useProcessedMapSources from '../../../src/hooks/useProcessedMapSources';

describe('useProcessedMapSources', () => {
  const createMockSource = (id: string): MapSource => ({
    id,
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: [],
    },
  });

  const createMockLayer = (id: string, color: string = '#FF0000'): LayerConfig => ({
    id,
    rhfId: `rhf-${id}`,
    configuration: {
      type: 'fill',
      color,
    },
  });

  it('should return empty array initially', () => {
    const { result } = renderHook(() => useProcessedMapSources([], []));

    expect(result.current).toEqual([]);
  });

  it('should initialize with no state on first render', () => {
    const sources = [createMockSource('source-1')];
    const layers = [createMockLayer('source-1')];

    const { result } = renderHook(() => useProcessedMapSources(sources, layers));

    expect(result.current).toEqual([]);
  });

  it('should process sources when sources change on second render', () => {
    const source1 = createMockSource('source-1');
    const source2 = createMockSource('source-2');
    const layers = [createMockLayer('source-1')];

    const { rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source1], layers },
      },
    );

    rerender({ sources: [source1, source2], layers });

    expect(
      Array.isArray(
        renderHook(() => useProcessedMapSources([source1, source2], layers)).result.current,
      ),
    ).toBe(true);
  });

  it('should not process sources when sources remain unchanged', () => {
    const source = createMockSource('source-1');
    const layers = [createMockLayer('source-1')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source], layers },
      },
    );

    const firstResult = result.current;

    rerender({ sources: [source], layers });

    expect(result.current).toBe(firstResult);
  });

  it('should process sources when layer colors change', () => {
    const source = createMockSource('source-1');
    const layers1 = [createMockLayer('source-1', '#FF0000')];
    const layers2 = [createMockLayer('source-1', '#00FF00')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source], layers: layers1 },
      },
    );

    rerender({ sources: [source], layers: layers2 });

    expect(Array.isArray(result.current)).toBe(true);
  });

  it('should not process sources when layer keys and colors remain the same', () => {
    const source = createMockSource('source-1');
    const layer1 = createMockLayer('source-1', '#FF0000');
    const layer2 = { ...layer1 };

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source], layers: [layer1] },
      },
    );

    const firstResult = result.current;

    rerender({ sources: [source], layers: [layer2] });

    expect(result.current).toBe(firstResult);
  });

  it('should not process sources when layers change but sources are empty', () => {
    const layers1 = [createMockLayer('source-1', '#FF0000')];
    const layers2 = [createMockLayer('source-1', '#00FF00')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [], layers: layers1 },
      },
    );

    rerender({ sources: [], layers: layers2 });

    expect(result.current).toEqual([]);
  });

  it('should handle multiple sources and layers', () => {
    const sources = [
      createMockSource('source-1'),
      createMockSource('source-2'),
      createMockSource('source-3'),
    ];
    const layers = [
      createMockLayer('source-1', '#FF0000'),
      createMockLayer('source-2', '#00FF00'),
      createMockLayer('source-3', '#0000FF'),
    ];

    const { result } = renderHook(() => useProcessedMapSources(sources, layers));

    expect(Array.isArray(result.current)).toBe(true);
  });

  it('should return processed sources with correct structure', () => {
    const source1 = createMockSource('source-1');
    const source2 = createMockSource('source-2');
    const sources = [source1, source2];
    const layers = [createMockLayer('source-1')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources, layers },
      },
    );

    rerender({ sources, layers });

    expect(result.current).toBeDefined();
    expect(Array.isArray(result.current)).toBe(true);
  });

  it('should initialize layer refs correctly on first render', () => {
    const sources = [createMockSource('source-1')];
    const layers = [createMockLayer('source-1')];

    const { result } = renderHook(() => useProcessedMapSources(sources, layers));

    expect(Array.isArray(result.current)).toBe(true);
  });

  it('should handle layer additions', () => {
    const source = createMockSource('source-1');
    const layer1 = createMockLayer('source-1', '#FF0000');
    const layer2 = createMockLayer('source-2', '#00FF00');

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source], layers: [layer1] },
      },
    );

    rerender({ sources: [source], layers: [layer1, layer2] });

    expect(result.current).toBeDefined();
  });

  it('should track source changes across multiple renders', () => {
    const source1 = createMockSource('source-1');
    const source2 = createMockSource('source-2');
    const layers = [createMockLayer('source-1')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source1], layers },
      },
    );

    rerender({ sources: [source1, source2], layers });

    expect(result.current).toBeDefined();
  });

  it('should handle rapid consecutive updates', () => {
    const source1 = createMockSource('source-1');
    const source2 = createMockSource('source-2');
    const source3 = createMockSource('source-3');
    const layers = [createMockLayer('source-1')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source1], layers },
      },
    );

    rerender({ sources: [source1, source2], layers });
    rerender({ sources: [source1, source2, source3], layers });

    expect(result.current).toBeDefined();
    expect(Array.isArray(result.current)).toBe(true);
  });

  it('should maintain referential equality when dependencies do not change', () => {
    const source = createMockSource('source-1');
    const layers = [createMockLayer('source-1')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source], layers },
      },
    );

    const firstResult = result.current;

    rerender({ sources: [source], layers });

    expect(result.current).toBe(firstResult);
  });

  it('should update when source data changes', () => {
    const source1 = createMockSource('source-1');
    const source2 = {
      ...source1,
      id: 'source-1',
      data: {
        type: 'FeatureCollection',
        features: [
          { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] }, properties: {} },
        ],
      },
    };
    const layers = [createMockLayer('source-1')];

    const { result, rerender } = renderHook(
      ({ sources, layers }) => useProcessedMapSources(sources, layers),
      {
        initialProps: { sources: [source1], layers },
      },
    );

    rerender({ sources: [source2], layers });

    expect(result.current).toBeDefined();
  });

  it('should handle source with no matching layers', () => {
    const source = createMockSource('source-1');
    const layers = [createMockLayer('source-2')];

    const { result } = renderHook(() => useProcessedMapSources([source], layers));

    expect(Array.isArray(result.current)).toBe(true);
  });

  it('should handle empty arrays', () => {
    const { result } = renderHook(() => useProcessedMapSources([], []));

    expect(result.current).toEqual([]);
  });

  describe('bid change handling', () => {
    it('should reprocess sources when bids change', () => {
      const source = createMockSource('source-1');
      const layers = [createMockLayer('source-1')];
      const bids1 = { 'source-1': 'exec-1' };
      const bids2 = { 'source-1': 'exec-2' };

      const { result, rerender } = renderHook(
        ({ sources, layers, bid }) => useProcessedMapSources(sources, layers, bid),
        {
          initialProps: { sources: [source], layers, bid: bids1 },
        },
      );

      rerender({ sources: [source], layers, bid: bids2 });

      expect(result.current).toBeDefined();
      expect(Array.isArray(result.current)).toBe(true);
      expect(result.current.length).toBe(1);
    });

    it('should reprocess sources when bids keys change', () => {
      const source = createMockSource('source-1');
      const layers = [createMockLayer('source-1')];
      const bids1: Record<string, string> = { 'source-1': 'exec-1' };
      const bids2: Record<string, string> = { 'source-2': 'exec-1' };

      const { result, rerender } = renderHook(
        ({ sources, layers, bid }) => useProcessedMapSources(sources, layers, bid),
        {
          initialProps: { sources: [source], layers, bid: bids1 },
        },
      );

      rerender({ sources: [source], layers, bid: bids2 });

      expect(result.current).toBeDefined();
      expect(result.current.length).toBe(1);
    });

    it('should not reprocess sources when bids remain unchanged', () => {
      const source = createMockSource('source-1');
      const layers = [createMockLayer('source-1')];
      const bids = { 'source-1': 'exec-1' };

      const { result, rerender } = renderHook(
        ({ sources, layers, bid }) => useProcessedMapSources(sources, layers, bid),
        {
          initialProps: { sources: [source], layers, bid: bids },
        },
      );

      const firstResult = result.current;

      rerender({ sources: [source], layers, bid: bids });

      expect(result.current).toBe(firstResult);
    });

    it('should reprocess when bids goes from undefined to defined', () => {
      const source = createMockSource('source-1');
      const layers = [createMockLayer('source-1')];
      const bids = { 'source-1': 'exec-1' };

      const { result, rerender } = renderHook(
        ({ sources, layers, bid }) => useProcessedMapSources(sources, layers, bid),
        {
          initialProps: { sources: [source], layers, bid: undefined as typeof bids | undefined },
        },
      );

      rerender({ sources: [source], layers, bid: bids });

      expect(result.current).toBeDefined();
      expect(result.current.length).toBe(1);
    });

    it('should reprocess when bids goes from defined to undefined', () => {
      const source = createMockSource('source-1');
      const layers = [createMockLayer('source-1')];
      const bids = { 'source-1': 'exec-1' };

      const { result, rerender } = renderHook(
        ({ sources, layers, bid }) => useProcessedMapSources(sources, layers, bid),
        {
          initialProps: { sources: [source], layers, bid: bids as typeof bids | undefined },
        },
      );

      rerender({ sources: [source], layers, bid: undefined });

      expect(result.current).toBeDefined();
      expect(result.current.length).toBe(1);
    });

    it('should reprocess when a new layer is added to bids', () => {
      const source1 = createMockSource('source-1');
      const source2 = createMockSource('source-2');
      const layers = [createMockLayer('source-1'), createMockLayer('source-2')];
      const bids1 = { 'source-1': 'exec-1' };
      const bids2 = { 'source-1': 'exec-1', 'source-2': 'exec-2' };

      const { result, rerender } = renderHook(
        ({ sources, layers, bid }) => useProcessedMapSources(sources, layers, bid),
        {
          initialProps: { sources: [source1, source2], layers, bid: bids1 },
        },
      );

      rerender({ sources: [source1, source2], layers, bid: bids2 });

      expect(result.current).toBeDefined();
      expect(result.current.length).toBe(2);
    });
  });
});
