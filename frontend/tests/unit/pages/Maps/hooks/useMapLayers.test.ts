// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { TFunction } from 'i18next';
import { useMapLayers } from '../../../../../src/pages/Maps/hooks/useMapLayers';
import { MapLayer, MapsFormData } from '../../../../../src/models/maps.model';

describe('useMapLayers', () => {
  let mockT: TFunction;

  beforeEach(() => {
    mockT = jest.fn((key) => key) as unknown as TFunction;
  });

  const renderUseMapLayers = (initialLayers: MapLayer[] = []) => {
    return renderHook(() => {
      const { control, getValues, setValue } = useForm<MapsFormData>({
        defaultValues: {
          name: 'Test Map',
          scope: 'PRIVATE',
          description: '',
          style_url: '',
          layers: initialLayers,
          plots: [],
          municipalities: [],
        },
      });

      return useMapLayers({
        control,
        getValues,
        setValue,
        t: mockT,
      });
    });
  };

  describe('Initial State', () => {
    it('should initialize with layer form hidden', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.showLayerForm).toBe(false);
    });

    it('should initialize with no layer being edited', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.editLayerIndex).toBeNull();
    });

    it('should initialize with 3D disabled', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.is3DEnabled).toBe(false);
    });

    it('should initialize with empty layer fields', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.layerFields).toEqual([]);
    });

    it('should provide all necessary functions', () => {
      const { result } = renderUseMapLayers();

      expect(typeof result.current.handleAddLayer).toBe('function');
      expect(typeof result.current.handleEditLayer).toBe('function');
      expect(typeof result.current.handleDeleteLayer).toBe('function');
      expect(typeof result.current.handleToggleVisibility).toBe('function');
      expect(typeof result.current.handleReorder).toBe('function');
      expect(typeof result.current.handleCancelLayer).toBe('function');
      expect(typeof result.current.handleLayerFormSubmit).toBe('function');
      expect(typeof result.current.validateLayerName).toBe('function');
      expect(typeof result.current.validateLayerKey).toBe('function');
      expect(typeof result.current.setLayerValue).toBe('function');
    });

    it('should provide layer control', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.layerControl).toBeDefined();
    });
  });

  describe('Add Layer', () => {
    it('should show layer form when adding layer', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.showLayerForm).toBe(false);

      act(() => {
        result.current.handleAddLayer();
      });

      expect(result.current.showLayerForm).toBe(true);
    });

    it('should clear edit index when adding layer', () => {
      const { result } = renderUseMapLayers();

      act(() => {
        result.current.handleAddLayer();
      });

      expect(result.current.editLayerIndex).toBeNull();
    });
  });

  describe('Edit Layer', () => {
    const mockLayer: MapLayer = {
      id: 'layer-1',
      layerId: 'layer-key-1',
      configuration: {
        key: 'test-key',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#000000',
      },
    };

    it('should show layer form when editing existing layer', () => {
      const { result } = renderUseMapLayers([mockLayer]);

      expect(result.current.showLayerForm).toBe(false);

      act(() => {
        result.current.handleEditLayer(mockLayer);
      });

      expect(result.current.showLayerForm).toBe(true);
    });

    it('should set edit index when editing existing layer', () => {
      const { result } = renderUseMapLayers([mockLayer]);

      act(() => {
        result.current.handleEditLayer(mockLayer);
      });

      expect(result.current.editLayerIndex).toBe(0);
    });

    it('should not change state when editing non-existent layer', () => {
      const { result } = renderUseMapLayers();
      const nonExistentLayer = {
        ...mockLayer,
        configuration: { ...mockLayer.configuration, key: 'non-existent' },
      };

      act(() => {
        result.current.handleEditLayer(nonExistentLayer);
      });

      expect(result.current.showLayerForm).toBe(false);
      expect(result.current.editLayerIndex).toBeNull();
    });
  });

  describe('Delete Layer', () => {
    const mockLayer: MapLayer = {
      id: 'layer-1',
      layerId: 'layer-key-1',
      configuration: {
        key: 'test-key',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#000000',
      },
    };

    it('should remove layer from layers list', () => {
      const { result } = renderUseMapLayers([mockLayer]);

      expect(result.current.layerFields).toHaveLength(1);

      act(() => {
        result.current.handleDeleteLayer(mockLayer);
      });

      expect(result.current.layerFields).toHaveLength(0);
    });

    it('should disable 3D when deleting last fill-extrusion layer', () => {
      const layer3D: MapLayer = {
        ...mockLayer,
        configuration: {
          ...mockLayer.configuration,
          type: 'fill-extrusion',
        },
      };
      const { result } = renderUseMapLayers([layer3D]);

      act(() => {
        result.current.setIs3DEnabled(true);
      });

      expect(result.current.is3DEnabled).toBe(true);

      act(() => {
        result.current.handleDeleteLayer(layer3D);
      });

      expect(result.current.is3DEnabled).toBe(false);
    });
  });

  describe('Toggle Visibility', () => {
    const mockLayer: MapLayer = {
      id: 'layer-1',
      layerId: 'layer-key-1',
      configuration: {
        key: 'test-key',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#000000',
      },
    };

    it('should toggle visibility from true to false', () => {
      const { result } = renderUseMapLayers([mockLayer]);

      expect(result.current.layerFields[0].configuration.visibility).toBe(true);

      act(() => {
        result.current.handleToggleVisibility(mockLayer);
      });

      expect(result.current.layerFields[0].configuration.visibility).toBe(false);
    });

    it('should toggle visibility from false to true', () => {
      const invisibleLayer: MapLayer = {
        ...mockLayer,
        configuration: {
          ...mockLayer.configuration,
          visibility: false,
        },
      };
      const { result } = renderUseMapLayers([invisibleLayer]);

      expect(result.current.layerFields[0].configuration.visibility).toBe(false);

      act(() => {
        result.current.handleToggleVisibility(invisibleLayer);
      });

      expect(result.current.layerFields[0].configuration.visibility).toBe(true);
    });
  });

  describe('Cancel Layer', () => {
    it('should hide layer form when cancelling', () => {
      const { result } = renderUseMapLayers();

      act(() => {
        result.current.handleAddLayer();
      });

      expect(result.current.showLayerForm).toBe(true);

      act(() => {
        result.current.handleCancelLayer();
      });

      expect(result.current.showLayerForm).toBe(false);
    });

    it('should clear edit index when cancelling', () => {
      const { result } = renderUseMapLayers();

      act(() => {
        result.current.handleAddLayer();
      });

      act(() => {
        result.current.handleCancelLayer();
      });

      expect(result.current.editLayerIndex).toBeNull();
    });
  });

  describe('Reorder Layers', () => {
    const layer1: MapLayer = {
      id: 'layer-1',
      layerId: 'layer-key-1',
      configuration: {
        key: 'layer-1-circle',
        name: 'Layer 1',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#000000',
      },
    };

    const layer2: MapLayer = {
      id: 'layer-2',
      layerId: 'layer-key-2',
      configuration: {
        key: 'layer-2-circle',
        name: 'Layer 2',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#FF0000',
      },
    };

    it('should reorder layers when dragging', () => {
      const { result } = renderUseMapLayers([layer1, layer2]);

      expect(result.current.layerFields[0].configuration.key).toBe('layer-1-circle');
      expect(result.current.layerFields[1].configuration.key).toBe('layer-2-circle');

      act(() => {
        result.current.handleReorder('layer-1-circle', 'layer-2-circle');
      });

      expect(result.current.layerFields[0].configuration.key).toBe('layer-2-circle');
      expect(result.current.layerFields[1].configuration.key).toBe('layer-1-circle');
    });

    it('should not reorder when over key is undefined', () => {
      const { result } = renderUseMapLayers([layer1, layer2]);

      const originalOrder = result.current.layerFields.map((f) => f.configuration.key);

      act(() => {
        result.current.handleReorder('layer-1-circle', undefined);
      });

      const newOrder = result.current.layerFields.map((f) => f.configuration.key);
      expect(newOrder).toEqual(originalOrder);
    });

    it('should not reorder when active equals over key', () => {
      const { result } = renderUseMapLayers([layer1, layer2]);

      const originalOrder = result.current.layerFields.map((f) => f.configuration.key);

      act(() => {
        result.current.handleReorder('layer-1-circle', 'layer-1-circle');
      });

      const newOrder = result.current.layerFields.map((f) => f.configuration.key);
      expect(newOrder).toEqual(originalOrder);
    });
  });

  describe('Validate Layer Name', () => {
    const layer1: MapLayer = {
      id: 'layer-1',
      layerId: 'layer-key-1',
      configuration: {
        key: 'test-key-1',
        name: 'Existing Layer',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#000000',
      },
    };

    it('should return true for valid unique name', () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult: string | true = 'error';
      act(() => {
        validationResult = result.current.validateLayerName('Unique Name');
      });

      expect(validationResult).toBe(true);
    });

    it('should return error message for duplicate name', () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult: string | true = true;
      act(() => {
        validationResult = result.current.validateLayerName('Existing Layer');
      });

      expect(validationResult).toBe('domains.maps.errors.layerNameExists');
    });

    it('should return error for duplicate name ignoring case', () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult: string | true = true;
      act(() => {
        validationResult = result.current.validateLayerName('EXISTING LAYER');
      });

      expect(validationResult).toBe('domains.maps.errors.layerNameExists');
    });

    it('should return error for duplicate name ignoring whitespace', () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult: string | true = true;
      act(() => {
        validationResult = result.current.validateLayerName('  Existing Layer  ');
      });

      expect(validationResult).toBe('domains.maps.errors.layerNameExists');
    });

    it('should allow same name when editing current layer', () => {
      const { result } = renderUseMapLayers([layer1]);

      // Set edit mode for layer at index 0
      act(() => {
        result.current.handleEditLayer(layer1);
      });

      let validationResult: string | true = 'error';
      act(() => {
        validationResult = result.current.validateLayerName('Existing Layer');
      });

      expect(validationResult).toBe(true);
    });
  });

  describe('Validate Layer Key', () => {
    const layer1: MapLayer = {
      id: 'layer-1',
      layerId: 'layer-key-1',
      configuration: {
        key: 'existing-id-circle',
        name: 'Test Layer',
        visibility: true,
        type: 'circle',
        opacity: 100,
        beforeKey: null,
        interactive: false,
        height: 0,
        unit: 'M',
        color: '#000000',
      },
    };

    it('should return true for unique key', async () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult: string | true = 'error';
      await act(async () => {
        validationResult = await result.current.validateLayerKey('unique-id', 'circle');
      });

      expect(validationResult).toBe(true);
    });

    it('should return error message for duplicate key', async () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult: string | true = true;
      await act(async () => {
        validationResult = await result.current.validateLayerKey('existing-id', 'circle');
      });

      expect(validationResult).toBe('domains.maps.layers.errors.layerKeyExists');
    });

    it('should return true when id or type is empty', async () => {
      const { result } = renderUseMapLayers([layer1]);

      let validationResult1: string | true = 'error';
      await act(async () => {
        validationResult1 = await result.current.validateLayerKey('', 'circle');
      });

      expect(validationResult1).toBe(true);

      let validationResult2: string | true = 'error';
      await act(async () => {
        validationResult2 = await result.current.validateLayerKey('test-id', '');
      });

      expect(validationResult2).toBe(true);
    });

    it('should allow same key when editing current layer', async () => {
      const { result } = renderUseMapLayers([layer1]);

      // Set edit mode for layer at index 0
      act(() => {
        result.current.handleEditLayer(layer1);
      });

      let validationResult: string | true = 'error';
      await act(async () => {
        validationResult = await result.current.validateLayerKey('existing-id', 'circle');
      });

      expect(validationResult).toBe(true);
    });
  });

  describe('3D Mode', () => {
    it('should enable 3D mode', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.is3DEnabled).toBe(false);

      act(() => {
        result.current.setIs3DEnabled(true);
      });

      expect(result.current.is3DEnabled).toBe(true);
    });

    it('should disable 3D mode', () => {
      const { result } = renderUseMapLayers();

      act(() => {
        result.current.setIs3DEnabled(true);
      });

      expect(result.current.is3DEnabled).toBe(true);

      act(() => {
        result.current.setIs3DEnabled(false);
      });

      expect(result.current.is3DEnabled).toBe(false);
    });

    it('should toggle 3D mode multiple times', () => {
      const { result } = renderUseMapLayers();

      expect(result.current.is3DEnabled).toBe(false);

      act(() => {
        result.current.setIs3DEnabled(true);
      });

      expect(result.current.is3DEnabled).toBe(true);

      act(() => {
        result.current.setIs3DEnabled(false);
      });

      expect(result.current.is3DEnabled).toBe(false);

      act(() => {
        result.current.setIs3DEnabled(true);
      });

      expect(result.current.is3DEnabled).toBe(true);
    });
  });

  describe('Form Submit', () => {
    it('should add new layer to the beginning of layers list', async () => {
      const { result } = renderUseMapLayers();

      const layerData = {
        id: 'new-layer',
        configuration: {
          key: '',
          name: 'New Layer',
          type: 'circle' as const,
          color: '#FF0000',
          opacity: 100,
          visibility: true,
          interactive: false,
          beforeKey: null,
          height: 0,
          unit: 'M' as const,
        },
      };

      expect(result.current.layerFields).toHaveLength(0);

      act(() => {
        result.current.setLayerValue('id', layerData.id);
        result.current.setLayerValue('configuration', layerData.configuration);
      });

      await act(async () => {
        result.current.handleLayerFormSubmit();
      });

      expect(result.current.layerFields).toHaveLength(1);
      expect(result.current.layerFields[0].configuration.name).toBe('New Layer');
      expect(result.current.showLayerForm).toBe(false);
      expect(result.current.editLayerIndex).toBeNull();
    });

    it('should update existing layer when editing', async () => {
      const existingLayer: MapLayer = {
        id: 'layer-1',
        layerId: 'layer-key-1',
        configuration: {
          key: 'test-key',
          name: 'Original Name',
          visibility: true,
          type: 'circle',
          opacity: 100,
          beforeKey: null,
          interactive: false,
          height: 0,
          unit: 'M',
          color: '#000000',
        },
      };

      const { result } = renderUseMapLayers([existingLayer]);

      act(() => {
        result.current.handleEditLayer(existingLayer);
      });

      expect(result.current.editLayerIndex).toBe(0);

      act(() => {
        result.current.setLayerValue('configuration.name', 'Updated Name');
      });

      await act(async () => {
        result.current.handleLayerFormSubmit();
      });

      expect(result.current.layerFields).toHaveLength(1);
      expect(result.current.layerFields[0].configuration.name).toBe('Updated Name');
      expect(result.current.showLayerForm).toBe(false);
      expect(result.current.editLayerIndex).toBeNull();
    });
  });
});
