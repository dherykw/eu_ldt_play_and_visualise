import { InternalLayerState, identifyLayersToFetch } from '../../../src/hooks/useLayerManager';
import { LayerIdentifier } from '../../../src/models/map.model';

describe('identifyLayersToFetch', () => {
  it('should return an empty array when layerConfigs is empty', () => {
    const layerConfigs: LayerIdentifier[] = [];
    const fetchedData: InternalLayerState = new Map();
    const result = identifyLayersToFetch(layerConfigs, fetchedData);
    expect(result).toEqual([]);
  });

  it('should return all layers when fetchedData is empty', () => {
    const layerConfigs: LayerIdentifier[] = [
      { id: '1', configuration: {} },
      { id: '2', configuration: {} },
    ];
    const fetchedData: InternalLayerState = new Map();
    const result = identifyLayersToFetch(layerConfigs, fetchedData);
    expect(result).toEqual(layerConfigs);
  });

  it('should return only layers not present in fetchedData', () => {
    const layerConfigs: LayerIdentifier[] = [
      { id: '1', configuration: {} },
      { id: '2', configuration: {} },
      { id: '3', configuration: {} },
    ];
    const fetchedData: InternalLayerState = new Map([
      ['1', { status: 'success', config: null, error: null }],
    ]);
    const result = identifyLayersToFetch(layerConfigs, fetchedData);
    expect(result).toEqual([
      { id: '2', configuration: {} },
      { id: '3', configuration: {} },
    ]);
  });

  it('should return an empty array when all layers are already in fetchedData', () => {
    const layerConfigs: LayerIdentifier[] = [
      { id: '1', configuration: {} },
      { id: '2', configuration: {} },
    ];
    const fetchedData: InternalLayerState = new Map([
      ['1', { status: 'success', config: null, error: null }],
      ['2', { status: 'loading', config: null, error: null }],
    ]);
    const result = identifyLayersToFetch(layerConfigs, fetchedData);
    expect(result).toEqual([]);
  });

  it('should handle various statuses in fetchedData', () => {
    const layerConfigs: LayerIdentifier[] = [
      { id: 'a', configuration: {} },
      { id: 'b', configuration: {} },
      { id: 'c', configuration: {} },
    ];
    const fetchedData: InternalLayerState = new Map([
      ['a', { status: 'loading', config: null, error: null }],
      ['b', { status: 'error', config: null, error: new Error('fail') }],
    ]);
    const result = identifyLayersToFetch(layerConfigs, fetchedData);
    expect(result).toEqual([{ id: 'c', configuration: {} }]);
  });

  it('should not return duplicate UUIDs from layerConfigs', () => {
    const layerConfigs: LayerIdentifier[] = [
      { id: '1', configuration: {} },
      { id: '2', configuration: {} },
      { id: '1', configuration: {} },
    ];
    const fetchedData: InternalLayerState = new Map();
    const result = identifyLayersToFetch(layerConfigs, fetchedData);
    expect(result).toEqual([
      { id: '1', configuration: {} },
      { id: '2', configuration: {} },
    ]);
  });
});
