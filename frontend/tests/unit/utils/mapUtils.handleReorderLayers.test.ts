// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { arrayMove } from '@dnd-kit/sortable';
import { UseFormGetValues, UseFormSetValue } from 'react-hook-form';
import { handleReorderLayers } from '../../../src/utils/mapUtils';
import { MapLayer, MapsFormData } from '../../../src/models/maps.model';

interface LayerField extends MapLayer {
  rhfId: string;
}

jest.mock('@dnd-kit/sortable', () => ({
  arrayMove: jest.fn((array, oldIndex, newIndex) => {
    const newArray = [...array];
    const [removed] = newArray.splice(oldIndex, 1);
    newArray.splice(newIndex, 0, removed);
    return newArray;
  }),
}));

describe('handleReorderLayers', () => {
  let layerFields: LayerField[];
  let getValues: UseFormGetValues<MapsFormData>;
  let setValue: UseFormSetValue<MapsFormData>;

  beforeEach(() => {
    jest.clearAllMocks();
    layerFields = [
      { rhfId: 'layer1-rhfId', id: 'layer1-id', configuration: { key: 'layer1' } },
      { rhfId: 'layer2-rhfId', id: 'layer2-id', configuration: { key: 'layer2' } },
      { rhfId: 'layer3-rhfId', id: 'layer3-id', configuration: { key: 'layer3' } },
    ] as LayerField[];

    getValues = jest.fn(() => [
      { rhfId: 'layer1-rhfId', id: 'layer1-id', configuration: { key: 'layer1' } },
      { rhfId: 'layer2-rhfId', id: 'layer2-id', configuration: { key: 'layer2' } },
      { rhfId: 'layer3-rhfId', id: 'layer3-id', configuration: { key: 'layer3' } },
    ]) as unknown as UseFormGetValues<MapsFormData>;

    setValue = jest.fn() as UseFormSetValue<MapsFormData>;
  });

  it('should not reorder if overKey is undefined', () => {
    handleReorderLayers('layer1', undefined, layerFields, getValues, setValue);
    expect(arrayMove).not.toHaveBeenCalled();
    expect(setValue).not.toHaveBeenCalled();
  });

  it('should not reorder if activeKey is the same as overKey', () => {
    handleReorderLayers('layer1', 'layer1', layerFields, getValues, setValue);
    expect(arrayMove).not.toHaveBeenCalled();
    expect(setValue).not.toHaveBeenCalled();
  });

  it('should reorder layers correctly when using configuration key', () => {
    handleReorderLayers('layer1', 'layer3', layerFields, getValues, setValue);

    expect(arrayMove).toHaveBeenCalledWith(getValues('layers'), 0, 2);
    expect(setValue).toHaveBeenCalledWith('layers', expect.any(Array), { shouldDirty: true });
    const updatedLayers = (setValue as jest.Mock).mock.calls[0][1] as MapLayer[];
    expect(updatedLayers.map((l) => l.configuration.key)).toEqual(['layer2', 'layer3', 'layer1']);
  });

  it('should reorder layers correctly when using rhfId', () => {
    handleReorderLayers('layer1-rhfId', 'layer3-rhfId', layerFields, getValues, setValue);

    expect(arrayMove).toHaveBeenCalledWith(getValues('layers'), 0, 2);
    expect(setValue).toHaveBeenCalledWith('layers', expect.any(Array), { shouldDirty: true });
    const updatedLayers = (setValue as jest.Mock).mock.calls[0][1] as MapLayer[];
    expect(updatedLayers.map((l) => l.configuration.key)).toEqual(['layer2', 'layer3', 'layer1']);
  });

  it('should reorder layers correctly when using id', () => {
    handleReorderLayers('layer1-id', 'layer3-id', layerFields, getValues, setValue);

    expect(arrayMove).toHaveBeenCalledWith(getValues('layers'), 0, 2);
    expect(setValue).toHaveBeenCalledWith('layers', expect.any(Array), { shouldDirty: true });
    const updatedLayers = (setValue as jest.Mock).mock.calls[0][1] as MapLayer[];
    expect(updatedLayers.map((l) => l.configuration.key)).toEqual(['layer2', 'layer3', 'layer1']);
  });

  it('should set shouldDirty to true when reordering', () => {
    handleReorderLayers('layer1', 'layer2', layerFields, getValues, setValue);
    expect(setValue).toHaveBeenCalledWith('layers', expect.any(Array), { shouldDirty: true });
  });

  it('should not reorder if activeKey or overKey are not found in layerFields', () => {
    handleReorderLayers('nonExistentKey', 'layer1', layerFields, getValues, setValue);
    expect(arrayMove).not.toHaveBeenCalled();
    expect(setValue).not.toHaveBeenCalled();

    handleReorderLayers('layer1', 'nonExistentKey', layerFields, getValues, setValue);
    expect(arrayMove).not.toHaveBeenCalled();
    expect(setValue).not.toHaveBeenCalled();

    handleReorderLayers('nonExistentKey1', 'nonExistentKey2', layerFields, getValues, setValue);
    expect(arrayMove).not.toHaveBeenCalled();
    expect(setValue).not.toHaveBeenCalled();
  });
});
