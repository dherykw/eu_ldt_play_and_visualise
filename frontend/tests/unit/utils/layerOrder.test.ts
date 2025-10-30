// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { MapLayer } from '../../../src/models/maps.model';
import { sortByBeforeKey, withBeforeKeysFromOrder } from '../../../src/utils/layerOrder';

describe('sortByBeforeKey', () => {
  it('should return an empty array if the input is an empty array', () => {
    expect(sortByBeforeKey([])).toEqual([]);
  });

  it('should return the same array if it contains a single layer', () => {
    const layer: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    expect(sortByBeforeKey([layer])).toEqual([layer]);
  });

  it('should return layers in their original order if no beforeKey is present', () => {
    const layer1: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer2: MapLayer = {
      id: 'layer2',
      configuration: {
        key: 'key2',
        type: 'fill',
        opacity: 1,
        name: 'Layer 2',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer3: MapLayer = {
      id: 'layer3',
      configuration: {
        key: 'key3',
        type: 'fill',
        opacity: 1,
        name: 'Layer 3',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layer1, layer2, layer3];
    expect(sortByBeforeKey(layers)).toEqual([layer1, layer2, layer3]);
  });

  it('should correctly order layers with simple beforeKey dependencies', () => {
    const layerA: MapLayer = {
      id: 'layerA',
      configuration: {
        key: 'keyA',
        type: 'fill',
        opacity: 1,
        name: 'Layer A',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerB: MapLayer = {
      id: 'layerB',
      configuration: {
        key: 'keyB',
        beforeKey: 'keyA',
        type: 'fill',
        opacity: 1,
        name: 'Layer B',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerC: MapLayer = {
      id: 'layerC',
      configuration: {
        key: 'keyC',
        beforeKey: 'keyB',
        type: 'fill',
        opacity: 1,
        name: 'Layer C',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layerC, layerA, layerB];
    expect(sortByBeforeKey(layers)).toEqual([layerA, layerB, layerC]);
  });

  it('should handle multiple top-level layers and their chains', () => {
    const layer1: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer2: MapLayer = {
      id: 'layer2',
      configuration: {
        key: 'key2',
        type: 'fill',
        opacity: 1,
        name: 'Layer 2',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer1O1: MapLayer = {
      id: 'layer1-1',
      configuration: {
        key: 'key1-1',
        beforeKey: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1-1',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer2O1: MapLayer = {
      id: 'layer2-1',
      configuration: {
        key: 'key2-1',
        beforeKey: 'key2',
        type: 'fill',
        opacity: 1,
        name: 'Layer 2-1',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layer2O1, layer1, layer2, layer1O1];
    const result = sortByBeforeKey(layers);
    expect(result).toEqual([layer1, layer1O1, layer2, layer2O1]);
  });

  it('should place layers without a beforeKey at the beginning of the list if they are not part of a chain', () => {
    const orphan: MapLayer = {
      id: 'orphan',
      configuration: {
        key: 'keyOrphan',
        type: 'fill',
        opacity: 1,
        name: 'Orphan',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerA: MapLayer = {
      id: 'layerA',
      configuration: {
        key: 'keyA',
        type: 'fill',
        opacity: 1,
        name: 'Layer A',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerB: MapLayer = {
      id: 'layerB',
      configuration: {
        key: 'keyB',
        beforeKey: 'keyA',
        type: 'fill',
        opacity: 1,
        name: 'Layer B',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layerB, orphan, layerA];
    const result = sortByBeforeKey(layers);
    expect(result).toEqual([orphan, layerA, layerB]);
  });

  it('should handle layers with null beforeKey correctly', () => {
    const layerX: MapLayer = {
      id: 'layerX',
      configuration: {
        key: 'keyX',
        type: 'fill',
        opacity: 1,
        name: 'Layer X',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerY: MapLayer = {
      id: 'layerY',
      configuration: {
        key: 'keyY',
        beforeKey: null,
        type: 'fill',
        opacity: 1,
        name: 'Layer Y',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layerY, layerX];
    expect(sortByBeforeKey(layers)).toEqual([layerY, layerX]);
  });

  it('should handle layers with empty string beforeKey correctly', () => {
    const layerP: MapLayer = {
      id: 'layerP',
      configuration: {
        key: 'keyP',
        beforeKey: '',
        type: 'fill',
        opacity: 1,
        name: 'Layer P',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerQ: MapLayer = {
      id: 'layerQ',
      configuration: {
        key: 'keyQ',
        beforeKey: 'keyP',
        type: 'fill',
        opacity: 1,
        name: 'Layer Q',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layerQ, layerP];
    expect(sortByBeforeKey(layers)).toEqual([layerP, layerQ]);
  });

  it('should handle a scenario with a single layer', () => {
    const singleLayer: MapLayer = {
      id: 'singleLayer',
      configuration: {
        key: 'keySingleLayer',
        type: 'fill',
        opacity: 1,
        name: 'Single Layer',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [singleLayer];
    expect(sortByBeforeKey(layers)).toEqual([singleLayer]);
  });

  it('should handle a scenario with a single layer with a beforeKey that points to nothing', () => {
    const singleLayer: MapLayer = {
      id: 'singleLayer',
      configuration: {
        key: 'keySingleLayer',
        beforeKey: 'nonExistent',
        type: 'fill',
        opacity: 1,
        name: 'Single Layer',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [singleLayer];
    expect(sortByBeforeKey(layers)).toEqual([singleLayer]);
  });

  it('should handle a scenario where a layer points to itself (circular dependency)', () => {
    const layerA: MapLayer = {
      id: 'layerA',
      configuration: {
        key: 'keyA',
        beforeKey: 'keyA',
        type: 'fill',
        opacity: 1,
        name: 'Layer A',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layerA];
    expect(sortByBeforeKey(layers)).toEqual([layerA]);
  });

  it('should handle a scenario with a circular dependency between two layers', () => {
    const layerA: MapLayer = {
      id: 'layerA',
      configuration: {
        key: 'keyA',
        beforeKey: 'keyB',
        type: 'fill',
        opacity: 1,
        name: 'Layer A',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layerB: MapLayer = {
      id: 'layerB',
      configuration: {
        key: 'keyB',
        beforeKey: 'keyA',
        type: 'fill',
        opacity: 1,
        name: 'Layer B',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [layerA, layerB];
    const result = sortByBeforeKey(layers);
    expect(result).toContain(layerA);
    expect(result).toContain(layerB);
    expect(result.length).toBe(2);
  });

  it('should handle a scenario with a circular dependency within a chain', () => {
    const top: MapLayer = {
      id: 'top',
      configuration: {
        key: 'keyTop',
        type: 'fill',
        opacity: 1,
        name: 'Top',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const mid: MapLayer = {
      id: 'mid',
      configuration: {
        key: 'keyMid',
        beforeKey: 'keyTop',
        type: 'fill',
        opacity: 1,
        name: 'Mid',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const bottom: MapLayer = {
      id: 'bottom',
      configuration: {
        key: 'keyBottom',
        beforeKey: 'keyMid',
        type: 'fill',
        opacity: 1,
        name: 'Bottom',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const loop: MapLayer = {
      id: 'loop',
      configuration: {
        key: 'keyLoop',
        beforeKey: 'keyBottom',
        type: 'fill',
        opacity: 1,
        name: 'Loop',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const midLoop: MapLayer = {
      id: 'midLoop',
      configuration: {
        key: 'keyMid',
        beforeKey: 'keyLoop',
        type: 'fill',
        opacity: 1,
        name: 'Mid Loop',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    }; // This creates a loop: top -> mid -> bottom -> loop -> mid
    const layers = [bottom, mid, top, loop, midLoop];
    const result = sortByBeforeKey(layers);
    expect(result).toContain(top);
    expect(result).toContain(mid);
    expect(result).toContain(bottom);
    expect(result).toContain(loop);
    expect(result.indexOf(mid)).toBeGreaterThan(result.indexOf(top));
    expect(result.indexOf(bottom)).toBeGreaterThan(result.indexOf(mid));
    expect(result.indexOf(loop)).toBeGreaterThan(result.indexOf(bottom));
    expect(result.length).toBe(4);
  });

  it('should handle a scenario where multiple layers point to the same beforeKey', () => {
    const topLayer: MapLayer = {
      id: 'topLayer',
      configuration: {
        key: 'keyTopLayer',
        type: 'fill',
        opacity: 1,
        name: 'Top Layer',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const child1: MapLayer = {
      id: 'child1',
      configuration: {
        key: 'keyChild1',
        beforeKey: 'keyTopLayer',
        type: 'fill',
        opacity: 1,
        name: 'Child 1',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const child2: MapLayer = {
      id: 'child2',
      configuration: {
        key: 'keyChild2',
        beforeKey: 'keyTopLayer',
        type: 'fill',
        opacity: 1,
        name: 'Child 2',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [child2, topLayer, child1];
    const result = sortByBeforeKey(layers);
    expect(result).toContain(topLayer);
    expect(result.indexOf(child1)).toBeGreaterThan(result.indexOf(topLayer));
    expect(result.indexOf(child2)).toBeGreaterThan(result.indexOf(topLayer));
    expect(result.length).toBe(3);
  });

  it('should handle a scenario with a long chain of dependencies', () => {
    const L1: MapLayer = {
      id: 'L1',
      configuration: {
        key: 'keyL1',
        type: 'fill',
        opacity: 1,
        name: 'L1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const L2: MapLayer = {
      id: 'L2',
      configuration: {
        key: 'keyL2',
        beforeKey: 'keyL1',
        type: 'fill',
        opacity: 1,
        name: 'L2',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const L3: MapLayer = {
      id: 'L3',
      configuration: {
        key: 'keyL3',
        beforeKey: 'keyL2',
        type: 'fill',
        opacity: 1,
        name: 'L3',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const L4: MapLayer = {
      id: 'L4',
      configuration: {
        key: 'keyL4',
        beforeKey: 'keyL3',
        type: 'fill',
        opacity: 1,
        name: 'L4',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const L5: MapLayer = {
      id: 'L5',
      configuration: {
        key: 'keyL5',
        beforeKey: 'keyL4',
        type: 'fill',
        opacity: 1,
        name: 'L5',
        color: '#000000',
        visibility: true,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layers = [L5, L3, L1, L4, L2];
    expect(sortByBeforeKey(layers)).toEqual([L1, L2, L3, L4, L5]);
  });
});

describe('withBeforeKeysFromOrder', () => {
  it('should return an empty array for an empty input array', () => {
    expect(withBeforeKeysFromOrder([])).toEqual([]);
  });

  it('should correctly assign beforeKey for a single layer', () => {
    const layer: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const result = withBeforeKeysFromOrder([layer]);
    expect(result[0].configuration.beforeKey).toBeNull();
  });

  it('should correctly assign beforeKeys for multiple layers in order', () => {
    const layer1: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer2: MapLayer = {
      id: 'layer2',
      configuration: {
        key: 'key2',
        type: 'fill',
        opacity: 1,
        name: 'Layer 2',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer3: MapLayer = {
      id: 'layer3',
      configuration: {
        key: 'key3',
        type: 'fill',
        opacity: 1,
        name: 'Layer 3',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const orderedLayers = [layer1, layer2, layer3];
    const result = withBeforeKeysFromOrder(orderedLayers);

    expect(result[0].configuration.beforeKey).toBeNull();
    expect(result[1].configuration.beforeKey).toBe('key1');
    expect(result[2].configuration.beforeKey).toBe('key2');
  });

  it('should preserve existing properties and add beforeKey', () => {
    const layer1: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        color: '#FFF',
        opacity: 1,
        name: 'Layer 1',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const layer2: MapLayer = {
      id: 'layer2',
      configuration: {
        key: 'key2',
        type: 'line',
        opacity: 1,
        name: 'Layer 2',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    const orderedLayers = [layer1, layer2];
    const result = withBeforeKeysFromOrder(orderedLayers);

    expect(result[0].configuration.key).toBe('key1');
    expect(result[0].configuration.color).toBe('#FFF');
    expect(result[0].configuration.beforeKey).toBeNull();

    expect(result[1].configuration.key).toBe('key2');
    expect(result[1].configuration.beforeKey).toBe('key1');
  });

  it('should handle layers with missing configuration gracefully', () => {
    const layer1: MapLayer = {
      id: 'layer1',
      configuration: {
        key: 'key1',
        type: 'fill',
        opacity: 1,
        name: 'Layer 1',
        color: '#000000',
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };
    // @ts-expect-error: Testing missing configuration
    const layer2: MapLayer = { id: 'layer2', configuration: undefined }; // Missing configuration
    const orderedLayers = [layer1, layer2];
    const result = withBeforeKeysFromOrder(orderedLayers);

    expect(result[0].configuration.beforeKey).toBeNull();
    expect(result[1].configuration).toEqual({ beforeKey: 'key1' });
  });
});
