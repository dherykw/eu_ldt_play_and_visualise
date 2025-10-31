// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { computeTopToBottomOrder } from '../../../src/utils/mapUtils';
import { LayerWithBefore } from '../../../src/components/Maps/maps.interfaces';

describe('computeTopToBottomOrder', () => {
  it('should return an empty array for an empty input list', () => {
    const layers: LayerWithBefore[] = [];
    expect(computeTopToBottomOrder(layers)).toEqual([]);
  });

  it('should return layers in their original order if no beforeKey is present', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layerA', beforeKey: undefined },
      { id: 'layerB', beforeKey: undefined },
      { id: 'layerC', beforeKey: undefined },
    ];
    expect(computeTopToBottomOrder(layers)).toEqual(['layerA', 'layerB', 'layerC']);
  });

  it('should correctly order layers with simple beforeKey dependencies', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layerA', beforeKey: undefined },
      { id: 'layerB', beforeKey: 'layerA' },
      { id: 'layerC', beforeKey: 'layerB' },
    ];
    expect(computeTopToBottomOrder(layers)).toEqual(['layerA', 'layerB', 'layerC']);
  });

  it('should handle multiple top-level layers and their chains', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layer1', beforeKey: undefined },
      { id: 'layer2', beforeKey: undefined },
      { id: 'layer1-1', beforeKey: 'layer1' },
      { id: 'layer2-1', beforeKey: 'layer2' },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('layer1');
    expect(result).toContain('layer2');
    expect(result).toContain('layer1-1');
    expect(result).toContain('layer2-1');
    expect(result.indexOf('layer1-1')).toBeGreaterThan(result.indexOf('layer1'));
    expect(result.indexOf('layer2-1')).toBeGreaterThan(result.indexOf('layer2'));
  });

  it('should handle complex branching dependencies', () => {
    const layers: LayerWithBefore[] = [
      { id: 'base', beforeKey: undefined },
      { id: 'branchA', beforeKey: 'base' },
      { id: 'branchB', beforeKey: 'base' },
      { id: 'leafA1', beforeKey: 'branchA' },
      { id: 'leafA2', beforeKey: 'branchA' },
      { id: 'leafB1', beforeKey: 'branchB' },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('base');
    expect(result.indexOf('branchA')).toBeGreaterThan(result.indexOf('base'));
    expect(result.indexOf('branchB')).toBeGreaterThan(result.indexOf('base'));
    expect(result.indexOf('leafA1')).toBeGreaterThan(result.indexOf('branchA'));
    expect(result.indexOf('leafA2')).toBeGreaterThan(result.indexOf('branchA'));
    expect(result.indexOf('leafB1')).toBeGreaterThan(result.indexOf('branchB'));
  });

  it('should place layers without a beforeKey at the beginning of the list if they are not part of a chain', () => {
    const layers: LayerWithBefore[] = [
      { id: 'orphan', beforeKey: undefined },
      { id: 'layerA', beforeKey: undefined },
      { id: 'layerB', beforeKey: 'layerA' },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('orphan');
    expect(result.indexOf('layerA')).toBeGreaterThan(result.indexOf('orphan'));
    expect(result.indexOf('layerB')).toBeGreaterThan(result.indexOf('layerA'));
  });

  it('should handle layers with null beforeKey correctly', () => {
    const layers: LayerWithBefore[] = [{ id: 'layerX' }, { id: 'layerY', beforeKey: 'layerX' }];
    expect(computeTopToBottomOrder(layers)).toEqual(['layerX', 'layerY']);
  });

  it('should handle layers with empty string beforeKey correctly', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layerP', beforeKey: '' },
      { id: 'layerQ', beforeKey: 'layerP' },
    ];
    expect(computeTopToBottomOrder(layers)).toEqual(['layerP', 'layerQ']);
  });

  it('should handle a mix of undefined, null, and empty string beforeKeys', () => {
    const layers: LayerWithBefore[] = [
      { id: 'top1', beforeKey: undefined },
      { id: 'top2' },
      { id: 'top3', beforeKey: '' },
      { id: 'mid1', beforeKey: 'top1' },
      { id: 'mid2', beforeKey: 'top2' },
      { id: 'mid3', beforeKey: 'top3' },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('top1');
    expect(result).toContain('top2');
    expect(result).toContain('top3');
    expect(result.indexOf('mid1')).toBeGreaterThan(result.indexOf('top1'));
    expect(result.indexOf('mid2')).toBeGreaterThan(result.indexOf('top2'));
    expect(result.indexOf('mid3')).toBeGreaterThan(result.indexOf('top3'));
  });

  it('should handle layers that are not part of any chain (orphans) and append them at the end', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layerA', beforeKey: undefined },
      { id: 'layerB', beforeKey: 'layerA' },
      { id: 'orphan1', beforeKey: undefined },
      { id: 'orphan2', beforeKey: undefined },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toEqual(['layerA', 'layerB', 'orphan1', 'orphan2']);
  });

  it('should handle a scenario where all layers are orphans', () => {
    const layers: LayerWithBefore[] = [
      { id: 'orphan1', beforeKey: undefined },
      { id: 'orphan2', beforeKey: undefined },
      { id: 'orphan3', beforeKey: undefined },
    ];
    expect(computeTopToBottomOrder(layers)).toEqual(['orphan1', 'orphan2', 'orphan3']);
  });

  it('should handle a scenario with a single layer', () => {
    const layers: LayerWithBefore[] = [{ id: 'singleLayer', beforeKey: undefined }];
    expect(computeTopToBottomOrder(layers)).toEqual(['singleLayer']);
  });

  it('should handle a scenario with a single layer with a beforeKey that points to nothing', () => {
    const layers: LayerWithBefore[] = [{ id: 'singleLayer', beforeKey: 'nonExistent' }];
    expect(computeTopToBottomOrder(layers)).toEqual(['singleLayer']);
  });

  it('should handle a scenario where a layer points to itself (circular dependency)', () => {
    const layers: LayerWithBefore[] = [{ id: 'layerA', beforeKey: 'layerA' }];
    expect(computeTopToBottomOrder(layers)).toEqual(['layerA']);
  });

  it('should handle a scenario with a circular dependency between two layers', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layerA', beforeKey: 'layerB' },
      { id: 'layerB', beforeKey: 'layerA' },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('layerA');
    expect(result).toContain('layerB');
    expect(result.length).toBe(2);
  });

  it('should handle a scenario with a circular dependency within a chain', () => {
    const layers: LayerWithBefore[] = [
      { id: 'top', beforeKey: undefined },
      { id: 'mid', beforeKey: 'top' },
      { id: 'bottom', beforeKey: 'mid' },
      { id: 'loop', beforeKey: 'bottom' },
      { id: 'mid', beforeKey: 'loop' }, // This creates a loop: top -> mid -> bottom -> loop -> mid
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('top');
    expect(result).toContain('mid');
    expect(result).toContain('bottom');
    expect(result).toContain('loop');
    expect(result.indexOf('mid')).toBeGreaterThan(result.indexOf('top'));
    expect(result.indexOf('bottom')).toBeGreaterThan(result.indexOf('mid'));
    expect(result.indexOf('loop')).toBeGreaterThan(result.indexOf('bottom'));
  });

  it('should handle a scenario where a layer has a beforeKey that does not exist in the list', () => {
    const layers: LayerWithBefore[] = [
      { id: 'layerA', beforeKey: undefined },
      { id: 'layerB', beforeKey: 'nonExistentLayer' },
    ];
    expect(computeTopToBottomOrder(layers)).toEqual(['layerA', 'layerB']);
  });

  it('should handle a scenario where multiple layers point to the same beforeKey', () => {
    const layers: LayerWithBefore[] = [
      { id: 'topLayer', beforeKey: undefined },
      { id: 'child1', beforeKey: 'topLayer' },
      { id: 'child2', beforeKey: 'topLayer' },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('topLayer');
    expect(result.indexOf('child1')).toBeGreaterThan(result.indexOf('topLayer'));
    expect(result.indexOf('child2')).toBeGreaterThan(result.indexOf('topLayer'));
    expect(result.length).toBe(3);
  });

  it('should handle a scenario with a long chain of dependencies', () => {
    const layers: LayerWithBefore[] = [
      { id: 'L1', beforeKey: undefined },
      { id: 'L2', beforeKey: 'L1' },
      { id: 'L3', beforeKey: 'L2' },
      { id: 'L4', beforeKey: 'L3' },
      { id: 'L5', beforeKey: 'L4' },
    ];
    expect(computeTopToBottomOrder(layers)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5']);
  });

  it('should handle a scenario with mixed dependencies and orphans', () => {
    const layers: LayerWithBefore[] = [
      { id: 'A', beforeKey: undefined },
      { id: 'B', beforeKey: 'A' },
      { id: 'C', beforeKey: undefined },
      { id: 'D', beforeKey: 'C' },
      { id: 'E', beforeKey: 'B' },
      { id: 'F', beforeKey: undefined },
    ];
    const result = computeTopToBottomOrder(layers);
    expect(result).toContain('A');
    expect(result).toContain('B');
    expect(result).toContain('C');
    expect(result).toContain('D');
    expect(result).toContain('E');
    expect(result).toContain('F');
    expect(result.indexOf('B')).toBeGreaterThan(result.indexOf('A'));
    expect(result.indexOf('E')).toBeGreaterThan(result.indexOf('B'));
    expect(result.indexOf('D')).toBeGreaterThan(result.indexOf('C'));
    expect(result.length).toBe(6);
  });
});
