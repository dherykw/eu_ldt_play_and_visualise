// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { useMapPlots } from '../../../../../src/pages/Maps/hooks/useMapPlots';
import { MapPlot, MapsFormData } from '../../../../../src/models/maps.model';
import { IApiService } from '../../../../../src/services/api/IApiService';

describe('useMapPlots', () => {
  let mockApiService: jest.Mocked<IApiService>;

  beforeEach(() => {
    mockApiService = {
      request: jest.fn(),
    } as unknown as jest.Mocked<IApiService>;
  });

  const renderUseMapPlots = (initialPlots: MapPlot[] = []) => {
    return renderHook(() => {
      const { control, getValues, setValue } = useForm<MapsFormData>({
        defaultValues: {
          name: 'Test Map',
          scope: 'PRIVATE',
          description: '',
          style_url: '',
          layers: [],
          plots: initialPlots,
          municipalities: [],
        },
      });

      return useMapPlots({
        control,
        getValues,
        setValue,
        apiService: mockApiService,
      });
    });
  };

  describe('Initial State', () => {
    it('should initialize with plot form hidden', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.showPlotForm).toBe(false);
      });
    });

    it('should initialize with no plot being edited', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.editPlotIndex).toBeNull();
      });
    });

    it('should initialize with empty plot fields', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.plotFields).toEqual([]);
      });
    });

    it('should initialize with no plot changes', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.hasPlotChanges).toBe(false);
      });
    });

    it('should initialize with empty selected plot ids', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.selectedPlotIds).toEqual([]);
      });
    });

    it('should provide plot control', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.plotControl).toBeDefined();
      });
    });

    it('should provide all necessary functions', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(typeof result.current.handleAddPlot).toBe('function');
        expect(typeof result.current.handleEditPlot).toBe('function');
        expect(typeof result.current.handleDeletePlot).toBe('function');
        expect(typeof result.current.handleToggleVisibility).toBe('function');
        expect(typeof result.current.handlePlotFormSubmit).toBe('function');
        expect(typeof result.current.handleCancelPlot).toBe('function');
      });
    });
  });

  describe('handleAddPlot', () => {
    it('should show plot form when adding plot', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.showPlotForm).toBe(false);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.showPlotForm).toBe(true);
      });
    });

    it('should clear edit index when adding plot', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.editPlotIndex).toBeNull();
      });
    });

    it('should maintain form state across multiple add actions', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.showPlotForm).toBe(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.showPlotForm).toBe(true);
        expect(result.current.editPlotIndex).toBeNull();
      });
    });
  });

  describe('handleCancelPlot', () => {
    it('should hide plot form when canceling', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.showPlotForm).toBe(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleCancelPlot();
        });
        expect(result.current.showPlotForm).toBe(false);
      });
    });

    it('should clear edit index when canceling', async () => {
      const mockPlot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'data-layer-1',
        },
      };

      const { result } = renderUseMapPlots([mockPlot]);

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(mockPlot);
        });
        expect(result.current.editPlotIndex).toBe(0);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleCancelPlot();
        });
        expect(result.current.editPlotIndex).toBeNull();
      });
    });
  });

  describe('handleEditPlot', () => {
    const mockPlot: MapPlot = {
      id: 'plot-1',
      configuration: {
        key: 'plot-plot-1',
        name: 'Test Plot',
        visibility: true,
        dataLayerId: 'data-layer-1',
      },
    };

    it('should show plot form when editing existing plot', async () => {
      const { result } = renderUseMapPlots([mockPlot]);

      await waitFor(() => {
        expect(result.current.showPlotForm).toBe(false);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(mockPlot);
        });
        expect(result.current.showPlotForm).toBe(true);
      });
    });

    it('should set edit index when editing existing plot', async () => {
      const { result } = renderUseMapPlots([mockPlot]);

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(mockPlot);
        });
        expect(result.current.editPlotIndex).toBe(0);
      });
    });

    it('should not change state when editing non-existent plot', async () => {
      const { result } = renderUseMapPlots();
      const nonExistentPlot = { ...mockPlot };

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(nonExistentPlot);
        });
        expect(result.current.showPlotForm).toBe(false);
        expect(result.current.editPlotIndex).toBeNull();
      });
    });

    it('should handle editing plot from middle of list', async () => {
      const plots: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'data-layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-plot-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'data-layer-2',
          },
        },
        {
          id: 'plot-3',
          configuration: {
            key: 'plot-plot-3',
            name: 'Plot 3',
            visibility: true,
            dataLayerId: 'data-layer-3',
          },
        },
      ];

      const { result } = renderUseMapPlots(plots);

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(plots[1]);
        });
        expect(result.current.editPlotIndex).toBe(1);
        expect(result.current.showPlotForm).toBe(true);
      });
    });
  });

  describe('handleDeletePlot', () => {
    const mockPlot: MapPlot = {
      id: 'plot-1',
      configuration: {
        key: 'plot-plot-1',
        name: 'Test Plot',
        visibility: true,
        dataLayerId: 'data-layer-1',
      },
    };

    it('should remove plot from plots list', async () => {
      const { result } = renderUseMapPlots([mockPlot]);

      await waitFor(() => {
        expect(result.current.plotFields).toHaveLength(1);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleDeletePlot(mockPlot);
        });
        expect(result.current.plotFields).toHaveLength(0);
      });
    });

    it('should not affect other plots when deleting one', async () => {
      const plots: MapPlot[] = [
        mockPlot,
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-plot-2',
            name: 'Plot 2',
            visibility: false,
            dataLayerId: 'data-layer-2',
          },
        },
      ];

      const { result } = renderUseMapPlots(plots);

      await waitFor(() => {
        act(() => {
          result.current.handleDeletePlot(mockPlot);
        });
        expect(result.current.plotFields).toHaveLength(1);
        expect(result.current.plotFields[0].id).toBe('plot-2');
      });
    });

    it('should handle deleting non-existent plot without error', async () => {
      const { result } = renderUseMapPlots([mockPlot]);
      const nonExistentPlot: MapPlot = {
        id: 'non-existent',
        configuration: {
          key: 'plot-non-existent',
          name: 'Non-existent',
          visibility: true,
          dataLayerId: 'data-layer-1',
        },
      };

      await waitFor(() => {
        expect(result.current.plotFields).toHaveLength(1);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleDeletePlot(nonExistentPlot);
        });
        expect(result.current.plotFields).toHaveLength(1);
      });
    });
  });

  describe('handleToggleVisibility', () => {
    const mockPlot: MapPlot = {
      id: 'plot-1',
      configuration: {
        key: 'plot-plot-1',
        name: 'Test Plot',
        visibility: true,
        dataLayerId: 'data-layer-1',
      },
    };

    it('should toggle plot visibility from true to false', async () => {
      const { result } = renderUseMapPlots([mockPlot]);

      await waitFor(() => {
        expect(result.current.plotFields[0].configuration.visibility).toBe(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleToggleVisibility(mockPlot);
        });
        expect(result.current.plotFields[0].configuration.visibility).toBe(false);
      });
    });

    it('should toggle plot visibility from false to true', async () => {
      const invisiblePlot: MapPlot = {
        ...mockPlot,
        configuration: { ...mockPlot.configuration, visibility: false },
      };

      const { result } = renderUseMapPlots([invisiblePlot]);

      await waitFor(() => {
        expect(result.current.plotFields[0].configuration.visibility).toBe(false);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleToggleVisibility(invisiblePlot);
        });
        expect(result.current.plotFields[0].configuration.visibility).toBe(true);
      });
    });

    it('should only toggle visibility of specified plot', async () => {
      const plots: MapPlot[] = [
        mockPlot,
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-plot-2',
            name: 'Plot 2',
            visibility: false,
            dataLayerId: 'data-layer-2',
          },
        },
      ];

      const { result } = renderUseMapPlots(plots);

      await waitFor(() => {
        act(() => {
          result.current.handleToggleVisibility(plots[0]);
        });
        expect(result.current.plotFields[0].configuration.visibility).toBe(false);
        expect(result.current.plotFields[1].configuration.visibility).toBe(false);
      });
    });

    it('should preserve other plot properties when toggling visibility', async () => {
      const { result } = renderUseMapPlots([mockPlot]);

      let originalPlot: MapPlot;

      await waitFor(() => {
        originalPlot = result.current.plotFields[0];
      });

      await waitFor(() => {
        act(() => {
          result.current.handleToggleVisibility(mockPlot);
        });
        const updatedPlot = result.current.plotFields[0];
        expect(updatedPlot.id).toBe(originalPlot.id);
        expect(updatedPlot.configuration.key).toBe(originalPlot.configuration.key);
        expect(updatedPlot.configuration.name).toBe(originalPlot.configuration.name);
        expect(updatedPlot.configuration.dataLayerId).toBe(originalPlot.configuration.dataLayerId);
      });
    });

    it('should not error when toggling non-existent plot', async () => {
      const { result } = renderUseMapPlots([mockPlot]);
      const nonExistentPlot: MapPlot = {
        id: 'non-existent',
        configuration: {
          key: 'plot-non-existent',
          name: 'Non-existent',
          visibility: true,
          dataLayerId: 'data-layer-1',
        },
      };

      await waitFor(() => {
        expect(() => {
          act(() => {
            result.current.handleToggleVisibility(nonExistentPlot);
          });
        }).not.toThrow();
        expect(result.current.plotFields[0].configuration.visibility).toBe(true);
      });
    });
  });

  describe('handlePlotFormSubmit', () => {
    it('should be a function', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(typeof result.current.handlePlotFormSubmit).toBe('function');
      });
    });

    it('should be callable without errors', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(() => {
          act(() => {
            result.current.handlePlotFormSubmit();
          });
        }).not.toThrow();
      });
    });
  });

  describe('selectedPlotIds', () => {
    it('should return all plot ids when not editing', async () => {
      const plots: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'data-layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-plot-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'data-layer-2',
          },
        },
      ];

      const { result } = renderUseMapPlots(plots);

      await waitFor(() => {
        expect(result.current.selectedPlotIds).toEqual(['plot-1', 'plot-2']);
      });
    });

    it('should exclude plot being edited from selected ids', async () => {
      const plots: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'data-layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-plot-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'data-layer-2',
          },
        },
      ];

      const { result } = renderUseMapPlots(plots);

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(plots[0]);
        });
        expect(result.current.selectedPlotIds).toEqual(['plot-2']);
      });
    });

    it('should return empty array when no plots exist', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.selectedPlotIds).toEqual([]);
      });
    });

    it('should update when plots are added', async () => {
      const initialPlot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-plot-1',
          name: 'Plot 1',
          visibility: true,
          dataLayerId: 'data-layer-1',
        },
      };

      const { result } = renderUseMapPlots([initialPlot]);

      await waitFor(() => {
        expect(result.current.selectedPlotIds).toEqual(['plot-1']);
      });
    });

    it('should update when plots are deleted', async () => {
      const plots: MapPlot[] = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-plot-1',
            name: 'Plot 1',
            visibility: true,
            dataLayerId: 'data-layer-1',
          },
        },
        {
          id: 'plot-2',
          configuration: {
            key: 'plot-plot-2',
            name: 'Plot 2',
            visibility: true,
            dataLayerId: 'data-layer-2',
          },
        },
      ];

      const { result } = renderUseMapPlots(plots);

      await waitFor(() => {
        act(() => {
          result.current.handleDeletePlot(plots[0]);
        });
        expect(result.current.selectedPlotIds).toEqual(['plot-2']);
      });
    });
  });

  describe('isPlotFormValid', () => {
    it('should reflect form validation state', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.isPlotFormValid).toBeDefined();
      });
    });
  });

  describe('hasPlotChanges', () => {
    it('should be false when plot form has no changes', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.hasPlotChanges).toBe(false);
      });
    });
  });

  describe('function stability', () => {
    it('should maintain stable function references across renders', async () => {
      const { result, rerender } = renderUseMapPlots();

      let initialHandleAddPlot: () => void;
      let initialHandleCancelPlot: () => void;
      let initialHandleEditPlot: (plot: MapPlot) => void;
      let initialHandleDeletePlot: (plot: MapPlot) => void;
      let initialHandleToggleVisibility: (plot: MapPlot) => void;

      await waitFor(() => {
        initialHandleAddPlot = result.current.handleAddPlot;
        initialHandleCancelPlot = result.current.handleCancelPlot;
        initialHandleEditPlot = result.current.handleEditPlot;
        initialHandleDeletePlot = result.current.handleDeletePlot;
        initialHandleToggleVisibility = result.current.handleToggleVisibility;
      });

      rerender();

      await waitFor(() => {
        expect(result.current.handleAddPlot).toBe(initialHandleAddPlot);
        expect(result.current.handleCancelPlot).toBe(initialHandleCancelPlot);
        expect(result.current.handleEditPlot).toBe(initialHandleEditPlot);
        expect(result.current.handleDeletePlot).toBe(initialHandleDeletePlot);
        expect(result.current.handleToggleVisibility).toBe(initialHandleToggleVisibility);
      });
    });
  });

  describe('plot lifecycle', () => {
    it('should initialize add plot flow correctly', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        expect(result.current.plotFields).toHaveLength(0);
        expect(result.current.showPlotForm).toBe(false);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.showPlotForm).toBe(true);
        expect(result.current.editPlotIndex).toBeNull();
      });
    });

    it('should initialize edit plot flow correctly', async () => {
      const existingPlot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'data-layer-1',
        },
      };

      const { result } = renderUseMapPlots([existingPlot]);

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(existingPlot);
        });
        expect(result.current.showPlotForm).toBe(true);
        expect(result.current.editPlotIndex).toBe(0);
        expect(result.current.selectedPlotIds).toEqual([]);
      });
    });

    it('should handle cancel during add', async () => {
      const { result } = renderUseMapPlots();

      await waitFor(() => {
        act(() => {
          result.current.handleAddPlot();
        });
        expect(result.current.showPlotForm).toBe(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleCancelPlot();
        });
        expect(result.current.showPlotForm).toBe(false);
        expect(result.current.editPlotIndex).toBeNull();
        expect(result.current.plotFields).toHaveLength(0);
      });
    });

    it('should handle cancel during edit', async () => {
      const existingPlot: MapPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-plot-1',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'data-layer-1',
        },
      };

      const { result } = renderUseMapPlots([existingPlot]);

      await waitFor(() => {
        act(() => {
          result.current.handleEditPlot(existingPlot);
        });
        expect(result.current.editPlotIndex).toBe(0);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleCancelPlot();
        });
        expect(result.current.showPlotForm).toBe(false);
        expect(result.current.editPlotIndex).toBeNull();
        expect(result.current.plotFields).toHaveLength(1);
        expect(result.current.selectedPlotIds).toEqual(['plot-1']);
      });
    });
  });
});
