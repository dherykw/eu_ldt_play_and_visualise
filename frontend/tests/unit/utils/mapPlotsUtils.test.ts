// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { UseFormGetValues, UseFormSetValue } from 'react-hook-form';
import { MapsFormData, PlotFormData } from '../../../src/models/maps.model';
import { PlotsModel } from '../../../src/models/plots.model';
import { MapPlot } from '../../../src/pages/Plots/utils/shared';
import {
  deleteMapPlot,
  editMapPlot,
  handleActualPlotSubmit,
  prepareMapPlotForDeletion,
  toggleMapPlotVisibility,
} from '../../../src/utils/mapPlotsUtils';

describe('mapPlotsUtils', () => {
  describe('handleActualPlotSubmit', () => {
    const mockPlotData: PlotFormData = {
      id: 'plot-1',
      dataLayerId: 'layer-1',
      plotId: 'plot-1',
      name: 'Test Plot',
      configuration: {
        name: 'Test Plot',
        key: 'plot-plot-1',
        visibility: true,
        dataLayerId: 'layer-1',
      },
    };

    const mockSelectedPlot: PlotsModel = {
      id: 'plot-1',
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM',
      associationType: 'LAYER',
      configuration: {},
    };

    it('should throw error if no plot is selected', async () => {
      const dependencies = {
        getValues: jest.fn(),
        setValue: jest.fn(),
        resetPlotForm: jest.fn(),
        setShowPlotForm: jest.fn(),
        selectedPlot: null,
        editPlotIndex: null,
      };

      await expect(handleActualPlotSubmit(mockPlotData, dependencies)).rejects.toThrow(
        'No plot selected',
      );
    });

    it('should add a new plot when editPlotIndex is null', async () => {
      const existingPlots: MapPlot[] = [
        {
          id: 'existing-plot',
          configuration: {
            key: 'plot-existing',
            name: 'Existing Plot',
            visibility: true,
            dataLayerId: 'layer-existing',
          },
        },
      ];

      const getValues = jest.fn().mockReturnValue(existingPlots);
      const setValue = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();

      const dependencies = {
        getValues: getValues as unknown as UseFormGetValues<MapsFormData>,
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
        resetPlotForm,
        setShowPlotForm,
        selectedPlot: mockSelectedPlot,
        editPlotIndex: null,
      };

      await handleActualPlotSubmit(mockPlotData, dependencies);

      expect(setValue).toHaveBeenCalledWith(
        'plots',
        expect.arrayContaining([
          expect.objectContaining({ id: 'existing-plot' }),
          expect.objectContaining({ id: 'plot-1' }),
        ]),
        { shouldDirty: true },
      );
      expect(resetPlotForm).toHaveBeenCalled();
      expect(setShowPlotForm).toHaveBeenCalledWith(false);
    });

    it('should update existing plot when editPlotIndex is provided', async () => {
      const existingPlots: MapPlot[] = [
        {
          id: 'plot-old',
          configuration: {
            key: 'plot-old',
            name: 'Old Plot',
            visibility: true,
            dataLayerId: 'layer-old',
          },
        },
      ];

      const getValues = jest.fn().mockReturnValue(existingPlots);
      const setValue = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();

      const dependencies = {
        getValues: getValues as unknown as UseFormGetValues<MapsFormData>,
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
        resetPlotForm,
        setShowPlotForm,
        selectedPlot: mockSelectedPlot,
        editPlotIndex: 0,
      };

      await handleActualPlotSubmit(mockPlotData, dependencies);

      expect(setValue).toHaveBeenCalledWith(
        'plots',
        [expect.objectContaining({ id: 'plot-1', configuration: expect.any(Object) })],
        { shouldDirty: true },
      );
      expect(resetPlotForm).toHaveBeenCalled();
      expect(setShowPlotForm).toHaveBeenCalledWith(false);
    });

    it('should handle empty plots array', async () => {
      const getValues = jest.fn().mockReturnValue([]);
      const setValue = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();

      const dependencies = {
        getValues: getValues as unknown as UseFormGetValues<MapsFormData>,
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
        resetPlotForm,
        setShowPlotForm,
        selectedPlot: mockSelectedPlot,
        editPlotIndex: null,
      };

      await handleActualPlotSubmit(mockPlotData, dependencies);

      expect(setValue).toHaveBeenCalledWith('plots', [expect.objectContaining({ id: 'plot-1' })], {
        shouldDirty: true,
      });
    });

    it('should clear editPlotIndex when setEditPlotIndex is provided', async () => {
      const getValues = jest.fn().mockReturnValue([]);
      const setValue = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();
      const setEditPlotIndex = jest.fn();

      const dependencies = {
        getValues: getValues as unknown as UseFormGetValues<MapsFormData>,
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
        resetPlotForm,
        setShowPlotForm,
        selectedPlot: mockSelectedPlot,
        editPlotIndex: 0,
        setEditPlotIndex,
      };

      await handleActualPlotSubmit(mockPlotData, dependencies);

      expect(setEditPlotIndex).toHaveBeenCalledWith(null);
      expect(resetPlotForm).toHaveBeenCalled();
      expect(setShowPlotForm).toHaveBeenCalledWith(false);
    });

    it('should reset plot form and hide form on success', async () => {
      const getValues = jest.fn().mockReturnValue([]);
      const setValue = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();

      const dependencies = {
        getValues: getValues as unknown as UseFormGetValues<MapsFormData>,
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
        resetPlotForm,
        setShowPlotForm,
        selectedPlot: mockSelectedPlot,
        editPlotIndex: null,
      };

      await handleActualPlotSubmit(mockPlotData, dependencies);

      expect(resetPlotForm).toHaveBeenCalled();
      expect(setShowPlotForm).toHaveBeenCalledWith(false);
    });
  });

  describe('deleteMapPlot', () => {
    it('should remove the plot from the array', () => {
      const plotToDelete: MapPlot = {
        id: 'plot-to-delete',
        configuration: {
          key: 'plot-delete',
          name: 'Delete Me',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const plotFields: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        plotToDelete,
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'layer-2',
          },
        },
      ];

      const setValue = jest.fn();

      deleteMapPlot(plotToDelete, {
        plotFields,
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
      });

      expect(setValue).toHaveBeenCalledWith(
        'plots',
        expect.not.arrayContaining([expect.objectContaining({ id: 'plot-to-delete' })]),
        { shouldDirty: true },
      );
      expect(setValue).toHaveBeenCalledWith(
        'plots',
        expect.arrayContaining([
          expect.objectContaining({ id: 'plot-1' }),
          expect.objectContaining({ id: 'plot-2' }),
        ]),
        { shouldDirty: true },
      );
    });

    it('should handle deleting from single-item array', () => {
      const plotToDelete: MapPlot = {
        id: 'only-plot',
        configuration: {
          key: 'plot-only',
          name: 'Only Plot',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const setValue = jest.fn();

      deleteMapPlot(plotToDelete, {
        plotFields: [plotToDelete],
        setValue: setValue as unknown as UseFormSetValue<MapsFormData>,
      });

      expect(setValue).toHaveBeenCalledWith('plots', [], { shouldDirty: true });
    });
  });

  describe('prepareMapPlotForDeletion', () => {
    it('should call setItemToDelete with correct parameters', () => {
      const plot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const setItemToDelete = jest.fn();

      prepareMapPlotForDeletion(plot, { setItemToDelete });

      expect(setItemToDelete).toHaveBeenCalledWith({
        type: 'plot',
        item: plot,
      });
    });
  });

  describe('toggleMapPlotVisibility', () => {
    it('should toggle plot visibility from true to false', () => {
      const plot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const plotFields = [plot];
      const updatePlot = jest.fn();

      toggleMapPlotVisibility(plot, { plotFields, updatePlot });

      expect(updatePlot).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          id: 'plot-1',
          configuration: expect.objectContaining({
            visibility: false,
          }),
        }),
      );
    });

    it('should toggle plot visibility from false to true', () => {
      const plot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-1',
          name: 'Test Plot',
          visibility: false,
          dataLayerId: 'layer-1',
        },
      };

      const plotFields = [plot];
      const updatePlot = jest.fn();

      toggleMapPlotVisibility(plot, { plotFields, updatePlot });

      expect(updatePlot).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          configuration: expect.objectContaining({
            visibility: true,
          }),
        }),
      );
    });

    it('should not call updatePlot if plot is not found', () => {
      const plot: MapPlot = {
        id: 'non-existent',
        configuration: {
          key: 'non-existent',
          name: 'Non Existent',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const plotFields: MapPlot[] = [
        {
          id: 'different-plot',
          configuration: {
            key: 'different',
            name: 'Different',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      const updatePlot = jest.fn();

      toggleMapPlotVisibility(plot, { plotFields, updatePlot });

      expect(updatePlot).not.toHaveBeenCalled();
    });

    it('should handle multiple plots and toggle the correct one', () => {
      const plots: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'layer-2',
          },
        },
        {
          id: 'plot-3',
          configuration: {
            key: 'plot-3',
            name: 'Plot 3',
            visibility: true,
            dataLayerId: 'layer-3',
          },
        },
      ];

      const updatePlot = jest.fn();

      toggleMapPlotVisibility(plots[1], { plotFields: plots, updatePlot });

      expect(updatePlot).toHaveBeenCalledWith(1, expect.any(Object));
      expect(updatePlot).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          id: 'plot-2',
          configuration: expect.objectContaining({
            visibility: false,
          }),
        }),
      );
    });
  });

  describe('editMapPlot', () => {
    it('should call resetPlotForm and setShowPlotForm when plot is found', () => {
      const plot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const plotFields = [plot];
      const setEditPlotIndex = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();

      editMapPlot(plot, {
        plotFields,
        setEditPlotIndex,
        resetPlotForm,
        setShowPlotForm,
      });

      expect(setEditPlotIndex).toHaveBeenCalledWith(0);
      expect(resetPlotForm).toHaveBeenCalledWith({
        id: 'plot-1',
        dataLayerId: 'layer-1',
        plotId: 'plot-1',
        name: 'Test Plot',
        configuration: plot.configuration,
      });
      expect(setShowPlotForm).toHaveBeenCalledWith(true);
    });

    it('should handle plot with empty dataLayerId', () => {
      const plot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: '',
        },
      };

      const resetPlotForm = jest.fn();

      editMapPlot(plot, {
        plotFields: [plot],
        setEditPlotIndex: jest.fn(),
        resetPlotForm,
        setShowPlotForm: jest.fn(),
      });

      expect(resetPlotForm).toHaveBeenCalledWith(
        expect.objectContaining({
          dataLayerId: '',
        }),
      );
    });

    it('should not call functions if plot is not found', () => {
      const plot: MapPlot = {
        id: 'non-existent',
        configuration: {
          key: 'non-existent',
          name: 'Non Existent',
          visibility: true,
          dataLayerId: 'layer-1',
        },
      };

      const plotFields: MapPlot[] = [
        {
          id: 'different-plot',
          configuration: {
            key: 'different',
            name: 'Different',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
      ];

      const setEditPlotIndex = jest.fn();
      const resetPlotForm = jest.fn();
      const setShowPlotForm = jest.fn();

      editMapPlot(plot, {
        plotFields,
        setEditPlotIndex,
        resetPlotForm,
        setShowPlotForm,
      });

      expect(setEditPlotIndex).not.toHaveBeenCalled();
      expect(resetPlotForm).not.toHaveBeenCalled();
      expect(setShowPlotForm).not.toHaveBeenCalled();
    });

    it('should find and edit plot in array with multiple plots', () => {
      const plots: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-2',
            name: 'Plot 2',
            visibility: false,
            dataLayerId: 'layer-2',
          },
        },
      ];

      const setEditPlotIndex = jest.fn();

      editMapPlot(plots[1], {
        plotFields: plots,
        setEditPlotIndex,
        resetPlotForm: jest.fn(),
        setShowPlotForm: jest.fn(),
      });

      expect(setEditPlotIndex).toHaveBeenCalledWith(1);
    });
  });
});
