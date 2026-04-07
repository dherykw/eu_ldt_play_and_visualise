// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { LayerFormData, LayerType, MapLayer } from '../../../src/models/maps.model';
import { LayerConfig } from '../../../src/components/Maps/maps.interfaces';
import {
  applyLayerComparisonResult,
  deleteMapLayer,
  editMapLayer,
  getFormLayersToDB,
  handleActualLayerSubmit,
  toggleMapLayerVisibility,
  validateLayerKey,
  validateLayerName,
} from '../../../src/utils/mapLayerUtils';

type MockTFunction = ((key: string) => string) & { $TFunctionBrand: unknown };
const mockT: MockTFunction = jest.fn((key: string) => key) as unknown as MockTFunction;

jest.mock('../../../src/utils/layerOrder', () => ({
  withBeforeKeysFromOrder: (arr: MapLayer[]) => arr,
}));

describe('mapLayerUtils', () => {
  const mockLayerFields: MapLayer[] = [
    {
      id: '1',
      configuration: {
        key: '1-circle',
        name: 'Layer 1',
        type: 'circle',
        visibility: true,
        opacity: 100,
        beforeKey: null,
        color: '#FF5733',
        interactive: true,
        height: 0,
        unit: '',
      },
    },
    {
      id: '1',
      configuration: {
        key: '1-line',
        name: 'Layer 2',
        type: 'line',
        visibility: false,
        opacity: 80,
        beforeKey: 'key1',
        color: { default: '#00AA22FF', type: 'FIX' },
        interactive: true,
        height: 0,
        unit: '',
      },
    },
    {
      id: '3',
      configuration: {
        key: '3-circle',
        name: 'Layer 3',
        type: 'circle',
        visibility: true,
        opacity: 50,
        beforeKey: null,
        color: {
          default: '#FF0000FF',
          type: 'CAT',
          catColors: { A: '#112233FF', B: '#445566FF' },
          propField: 'category',
        },
        interactive: true,
        height: 0,
        unit: '',
      },
    },
    {
      id: '4',
      configuration: {
        key: '4-fill-extrusion',
        name: 'Layer 4',
        type: 'fill-extrusion',
        visibility: true,
        opacity: 75,
        beforeKey: null,
        color: {
          default: '#0000FFFF',
          type: 'NUM',
          propField: 'value',
          minValue: 0,
          maxValue: 100,
          maxColor: '#FF0000FF',
        },
        interactive: true,
        height: 100,
        unit: 'm',
        propField: 'height',
      },
    },
  ];

  const mockSetEditLayerIndex = jest.fn();
  const mockResetLayerForm = jest.fn();
  const mockSetShowLayerForm = jest.fn();
  const mockSetValue = jest.fn();
  const mockUpdateLayer = jest.fn();
  const mockSetItemToDelete = jest.fn();

  const mockGetValues = jest.fn();
  const mockSetIs3DEnabled = jest.fn();

  const dependencies = {
    layerFields: mockLayerFields,
    setEditLayerIndex: mockSetEditLayerIndex,
    resetLayerForm: mockResetLayerForm,
    setShowLayerForm: mockSetShowLayerForm,
    updateLayer: mockUpdateLayer,
    setItemToDelete: mockSetItemToDelete,
    setValue: mockSetValue,
    getValues: mockGetValues,
    setIs3DEnabled: mockSetIs3DEnabled,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('editMapLayer', () => {
    it('should set editLayerIndex, resetLayerForm, and setShowLayerForm when layer is found', () => {
      const layerToEdit: MapLayer = mockLayerFields[0];
      editMapLayer(layerToEdit, dependencies);

      expect(mockSetEditLayerIndex).toHaveBeenCalledWith(0);
      expect(mockResetLayerForm).toHaveBeenCalledWith(layerToEdit);
      expect(mockSetShowLayerForm).toHaveBeenCalledWith(true);
    });

    it('should not do anything if layer is not found', () => {
      const layerToEdit: MapLayer = {
        id: '99',
        configuration: {
          key: 'key99',
          name: 'Layer 99',
          type: 'circle',
          visibility: true,
          opacity: 100,
          beforeKey: null,
          color: '#CCCCCC',
          interactive: true,
          height: 0,
          unit: '',
        },
      };
      editMapLayer(layerToEdit, dependencies);

      expect(mockSetEditLayerIndex).not.toHaveBeenCalled();
      expect(mockResetLayerForm).not.toHaveBeenCalled();
      expect(mockSetShowLayerForm).not.toHaveBeenCalled();
    });
  });

  describe('deleteMapLayer', () => {
    it('should call removeLayer when layer is found', () => {
      const layerToDelete: MapLayer = mockLayerFields[1];
      deleteMapLayer(layerToDelete, dependencies);

      const expected = [mockLayerFields[0], mockLayerFields[2], mockLayerFields[3]];
      expect(mockSetValue).toHaveBeenCalledWith('layers', expected, { shouldDirty: true });
    });

    it('should not call removeLayer if layer is not found', () => {
      const layerToDelete: MapLayer = {
        id: '99',
        configuration: {
          key: 'key99',
          name: 'Layer 99',
          type: 'line',
          visibility: true,
          opacity: 100,
          beforeKey: null,
          color: '#CCCCCC',
          interactive: true,
          height: 0,
          unit: '',
        },
      };
      deleteMapLayer(layerToDelete, dependencies);

      expect(mockSetValue).toHaveBeenCalledWith('layers', mockLayerFields, { shouldDirty: true });
    });
  });

  describe('toggleMapLayerVisibility', () => {
    it('should toggle visibility from true to false', () => {
      const layerToToggle: MapLayer = mockLayerFields[0]; // visibility: true
      toggleMapLayerVisibility(layerToToggle, dependencies);

      expect(mockUpdateLayer).toHaveBeenCalledWith(0, {
        ...layerToToggle,
        configuration: {
          ...layerToToggle.configuration,
          visibility: false,
        },
      });
    });

    it('should toggle visibility from false to true', () => {
      const layerToToggle: MapLayer = mockLayerFields[1]; // visibility: false
      toggleMapLayerVisibility(layerToToggle, dependencies);

      expect(mockUpdateLayer).toHaveBeenCalledWith(1, {
        ...layerToToggle,
        configuration: {
          ...layerToToggle.configuration,
          visibility: true,
        },
      });
    });

    it('should not call updateLayer if layer is not found', () => {
      const layerToToggle: MapLayer = {
        id: '99',
        configuration: {
          key: 'key99',
          name: 'Layer 99',
          type: 'circle',
          visibility: true,
          opacity: 100,
          beforeKey: null,
          color: '#CCCCCC',
          interactive: true,
          height: 0,
          unit: '',
        },
      };
      toggleMapLayerVisibility(layerToToggle, dependencies);

      expect(mockUpdateLayer).not.toHaveBeenCalled();
    });
  });

  describe('validateLayerName', () => {
    it('should return true if the name is unique', () => {
      const value = 'New Layer';
      const result = validateLayerName(value, {
        layerFields: mockLayerFields,
        editLayerIndex: null,
        t: mockT,
      });
      expect(result).toBe(true);
    });

    it('should return an error message if the name already exists and is not the current layer being edited', () => {
      const value = 'Layer 1';
      const result = validateLayerName(value, {
        layerFields: mockLayerFields,
        editLayerIndex: 1, // Editing 'Layer 2', so 'Layer 1' should be considered a duplicate
        t: mockT,
      });
      expect(result).toBe('domains.maps.errors.layerNameExists');
    });

    it('should return true if the name already exists but is the current layer being edited', () => {
      const value = 'Layer 1';
      const result = validateLayerName(value, {
        layerFields: mockLayerFields,
        editLayerIndex: 0, // Editing 'Layer 1'
        t: mockT,
      });
      expect(result).toBe(true);
    });

    it('should handle trimmed values correctly', () => {
      const value = '  Layer 1  ';
      const result = validateLayerName(value, {
        layerFields: mockLayerFields,
        editLayerIndex: 1,
        t: mockT,
      });
      expect(result).toBe('domains.maps.errors.layerNameExists');
    });
  });

  describe('validateLayerKey', () => {
    it('should return true if the key is unique', async () => {
      const id = 'newId';
      const type = 'newType';
      const result = await validateLayerKey(id, type, null, {
        layerFields: mockLayerFields,
        t: mockT,
      });
      expect(result).toBe(true);
    });

    it('should return an error message if the key already exists and is not the current layer being edited', async () => {
      const id = '1';
      const type = 'circle'; // This would make the key '1-circle' which exists for mockLayerFields
      const result = await validateLayerKey(id, type, 1, {
        // Editing 'Layer 2', so '1-circle' should be considered a duplicate
        layerFields: mockLayerFields,
        t: mockT,
      });
      expect(result).toBe('domains.maps.layers.errors.layerKeyExists');
    });

    it('should return true if the key already exists but is the current layer being edited', async () => {
      const id = '1';
      const type = 'circle'; // This would make the key '1-circle' which exists for mockLayerFields
      const result = await validateLayerKey(id, type, 0, {
        // Editing 'Layer 1'
        layerFields: mockLayerFields,
        t: mockT,
      });
      expect(result).toBe(true);
    });

    it('should return true if id or type are empty', async () => {
      const result1 = await validateLayerKey('', 'type', null, {
        layerFields: mockLayerFields,
        t: mockT,
      });
      expect(result1).toBe(true);

      const result2 = await validateLayerKey('id', '', null, {
        layerFields: mockLayerFields,
        t: mockT,
      });
      expect(result2).toBe(true);
    });
  });

  describe('handleActualLayerSubmit', () => {
    const mockLayerFormData: LayerFormData = {
      id: '4',
      configuration: {
        key: '4-point',
        name: 'Layer 4',
        type: 'point' as LayerType,
        color: '#00FF00',
        opacity: 90,
        visibility: true,
        beforeKey: null,
        interactive: true,
        height: 0,
        unit: '',
      },
    };

    it('should add a new layer if editLayerIndex is null', async () => {
      mockGetValues.mockReturnValueOnce([]);
      await handleActualLayerSubmit(mockLayerFormData, {
        ...dependencies,
        editLayerIndex: null,
      });

      expect(mockSetValue).toHaveBeenCalledWith(
        'layers',
        [{ id: '4', configuration: mockLayerFormData.configuration }],
        { shouldDirty: true },
      );
      expect(mockResetLayerForm).toHaveBeenCalled();
      expect(mockSetShowLayerForm).toHaveBeenCalledWith(false);
      expect(mockSetEditLayerIndex).toHaveBeenCalledWith(null);
    });

    it('should update an existing layer if editLayerIndex is not null', async () => {
      mockGetValues.mockReturnValueOnce(mockLayerFields);
      const updatedLayerData: LayerFormData = {
        ...mockLayerFormData,
        configuration: { ...mockLayerFormData.configuration, name: 'Updated Layer 1' },
      };
      await handleActualLayerSubmit(updatedLayerData, {
        ...dependencies,
        editLayerIndex: 0,
      });

      const expectedLayers = [
        { id: updatedLayerData.id, configuration: updatedLayerData.configuration },
        ...mockLayerFields.slice(1),
      ];
      expect(mockSetValue).toHaveBeenCalledWith('layers', expectedLayers, { shouldDirty: true });
      expect(mockResetLayerForm).toHaveBeenCalled();
      expect(mockSetShowLayerForm).toHaveBeenCalledWith(false);
      expect(mockSetEditLayerIndex).toHaveBeenCalledWith(null);
    });
  });

  describe('getFormLayersToDB', () => {
    it('should convert layer with string color to DB format', () => {
      const layerWithStringColor = mockLayerFields.filter(
        (layer) => typeof layer.configuration.color === 'string',
      );
      const result = getFormLayersToDB(layerWithStringColor);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(layerWithStringColor[0].id);
      expect(result[0].configuration).toEqual({
        ...layerWithStringColor[0].configuration,
        color: JSON.stringify({
          default: layerWithStringColor[0].configuration.color,
          type: 'FIX',
        }),
      });
    });

    it('should convert layer with FIX color object to DB format', () => {
      const layerWithFixColor = mockLayerFields.filter(
        (layer) =>
          typeof layer.configuration.color === 'object' && layer.configuration.color.type === 'FIX',
      );
      const result = getFormLayersToDB(layerWithFixColor);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(layerWithFixColor[0].id);
      expect(result[0].configuration.color).toBe(
        JSON.stringify(layerWithFixColor[0].configuration.color),
      );
      expect(result[0].configuration).toEqual({
        ...layerWithFixColor[0].configuration,
        color: JSON.stringify(layerWithFixColor[0].configuration.color),
      });
    });

    it('should convert layer with CAT color object to DB format', () => {
      const layerWithCatColor = mockLayerFields.filter(
        (layer) =>
          typeof layer.configuration.color === 'object' && layer.configuration.color.type === 'CAT',
      );
      const result = getFormLayersToDB(layerWithCatColor);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(layerWithCatColor[0].id);
      expect(result[0].configuration).toEqual({
        ...layerWithCatColor[0].configuration,
        color: JSON.stringify(layerWithCatColor[0].configuration.color),
      });
    });

    it('should convert layer with NUM color object to DB format', () => {
      const layerWithNumColor = mockLayerFields.filter(
        (layer) =>
          typeof layer.configuration.color === 'object' && layer.configuration.color.type === 'NUM',
      );
      const result = getFormLayersToDB(layerWithNumColor);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(layerWithNumColor[0].id);
      expect(result[0].configuration).toEqual({
        ...layerWithNumColor[0].configuration,
        color: JSON.stringify(layerWithNumColor[0].configuration.color),
      });
    });
  });

  describe('applyLayerComparisonResult', () => {
    it('should update layer visibility when comparison layer has different visibility', () => {
      const layersFromCompare: LayerConfig[] = [
        {
          id: '1',
          configuration: {
            key: '1-circle',
            name: 'Layer 1',
            type: 'circle',
            visibility: 'false',
          },
          rhfId: '1',
        },
      ];

      const result = applyLayerComparisonResult(layersFromCompare, mockLayerFields);

      expect(result[0].configuration.visibility).toBe(false);
      expect(result[0].configuration.name).toBe('Layer 1');
      expect(result[0].configuration.key).toBe('1-circle');
      expect(result[1]).toBe(mockLayerFields[1]);
      expect(result[2]).toBe(mockLayerFields[2]);
      expect(result[3]).toBe(mockLayerFields[3]);
    });

    it('should not mutate original layer when visibility unchanged', () => {
      const layersFromCompare: LayerConfig[] = [
        {
          id: '1',
          configuration: { key: '1-circle', type: 'circle', visibility: 'true' },
          rhfId: '1',
        },
      ];

      const result = applyLayerComparisonResult(layersFromCompare, mockLayerFields);

      expect(result).toEqual(mockLayerFields);
    });
  });
});
