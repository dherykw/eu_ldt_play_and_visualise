import { MapLayer } from '../../../src/models/maps.model';
import {
  editMapLayer,
  deleteMapLayer,
  prepareLayerForDeletion,
  toggleMapLayerVisibility,
} from '../../../src/utils/mapLayerUtils';

jest.mock('../../../src/utils/layerOrder', () => ({
  withBeforeKeysFromOrder: (arr: MapLayer[]) => arr,
}));

describe('mapLayerUtils', () => {
  const mockLayerFields: MapLayer[] = [
    {
      id: '1',
      configuration: {
        key: 'key1',
        name: 'Layer 1',
        type: 'circle',
        visibility: true,
        opacity: 100,
        beforeKey: null,
        color: '#FFFFFF',
      },
    },
    {
      id: '2',
      configuration: {
        key: 'key2',
        name: 'Layer 2',
        type: 'line',
        visibility: false,
        opacity: 80,
        beforeKey: 'key1',
        color: '#000000',
      },
    },
    {
      id: '3',
      configuration: {
        key: 'key3',
        name: 'Layer 3',
        type: 'circle',
        visibility: true,
        opacity: 50,
        beforeKey: null,
        color: '#FF0000',
      },
    },
  ];

  const mockSetEditLayerIndex = jest.fn();
  const mockResetLayerForm = jest.fn();
  const mockSetShowLayerForm = jest.fn();
  const mockSetValue = jest.fn();
  const mockUpdateLayer = jest.fn();
  const mockSetItemToDelete = jest.fn();

  const dependencies = {
    layerFields: mockLayerFields,
    setEditLayerIndex: mockSetEditLayerIndex,
    resetLayerForm: mockResetLayerForm,
    setShowLayerForm: mockSetShowLayerForm,
    updateLayer: mockUpdateLayer,
    setItemToDelete: mockSetItemToDelete,
    setValue: mockSetValue,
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

      const expected = [mockLayerFields[0], mockLayerFields[2]];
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
        },
      };
      deleteMapLayer(layerToDelete, dependencies);

      expect(mockSetValue).toHaveBeenCalledWith('layers', mockLayerFields, { shouldDirty: true });
    });
  });

  describe('prepareLayerForDeletion', () => {
    it('should call setItemToDelete with the correct layer', () => {
      const layerToPrepare: MapLayer = mockLayerFields[2];
      prepareLayerForDeletion(layerToPrepare, dependencies);

      expect(mockSetItemToDelete).toHaveBeenCalledWith({ type: 'layer', item: layerToPrepare });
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
        },
      };
      toggleMapLayerVisibility(layerToToggle, dependencies);

      expect(mockUpdateLayer).not.toHaveBeenCalled();
    });
  });
});
