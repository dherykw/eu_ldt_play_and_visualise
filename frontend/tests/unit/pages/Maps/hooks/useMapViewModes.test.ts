// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { NavigateFunction } from 'react-router-dom';
import { useMapViewModes } from '../../../../../src/pages/Maps/hooks/useMapViewModes';
import { MAP_MODES } from '../../../../../src/config/config.const';
import { APP_ROUTES } from '../../../../../src/config/routes.const';

describe('useMapViewModes', () => {
  let mockNavigate: jest.MockedFunction<NavigateFunction>;
  let mockSetIs3DEnabled: jest.Mock;

  beforeEach(() => {
    mockNavigate = jest.fn() as jest.MockedFunction<NavigateFunction>;
    mockSetIs3DEnabled = jest.fn();
  });

  const renderUseMapViewModes = (mapId?: string, is3DEnabled: boolean = false) => {
    return renderHook(
      ({ mapId, is3DEnabled }) =>
        useMapViewModes({
          mapId,
          is3DEnabled,
          setIs3DEnabled: mockSetIs3DEnabled,
          navigate: mockNavigate,
        }),
      {
        initialProps: { mapId, is3DEnabled },
      },
    );
  };

  describe('Initial State', () => {
    it('should initialize with TWO_D_VIEW as current map mode', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });
    });

    it('should initialize with first person view disabled', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        expect(result.current.isFirstPersonViewEnabled).toBe(false);
      });
    });

    it('should provide all necessary functions', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        expect(typeof result.current.setMapMode).toBe('function');
        expect(typeof result.current.handle3DStatusChange).toBe('function');
        expect(typeof result.current.handleFirstPersonViewStatusChange).toBe('function');
      });
    });
  });

  describe('setMapMode', () => {
    it('should navigate to reports page when mode is REPORT and mapId exists', async () => {
      const { result } = renderUseMapViewModes('test-map-123');

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.REPORT);
        });
        expect(mockNavigate).toHaveBeenCalledWith(
          APP_ROUTES.REPORTS.replace(':mapId', 'test-map-123'),
        );
      });
    });

    it('should not navigate when mode is REPORT but mapId is undefined', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.REPORT);
        });
        expect(mockNavigate).not.toHaveBeenCalled();
      });
    });

    it('should set current map mode when mode is not REPORT', async () => {
      const { result } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.THREE_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
        expect(mockNavigate).not.toHaveBeenCalled();
      });
    });

    it('should set current map mode to SUMMARY', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.SUMMARY);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });
    });

    it('should set current map mode to COMPARE', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.COMPARE);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.COMPARE);
      });
    });

    it('should set current map mode to FIRST_PERSON_VIEW', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.FIRST_PERSON_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.FIRST_PERSON_VIEW);
      });
    });

    it('should allow switching between different modes', async () => {
      const { result } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.THREE_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.SUMMARY);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.TWO_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });
    });

    it('should use mapId in navigation when provided', async () => {
      const { result } = renderUseMapViewModes('map-456');

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.REPORT);
        });
        expect(mockNavigate).toHaveBeenCalledWith('/maps_visualisation/map-456/reports');
      });
    });
  });

  describe('handle3DStatusChange', () => {
    it('should call setIs3DEnabled with true', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.handle3DStatusChange(true);
        });
        expect(mockSetIs3DEnabled).toHaveBeenCalledWith(true);
      });
    });

    it('should call setIs3DEnabled with false', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.handle3DStatusChange(false);
        });
        expect(mockSetIs3DEnabled).toHaveBeenCalledWith(false);
      });
    });

    it('should call setIs3DEnabled multiple times with different values', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.handle3DStatusChange(true);
        });
        expect(mockSetIs3DEnabled).toHaveBeenCalledWith(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handle3DStatusChange(false);
        });
        expect(mockSetIs3DEnabled).toHaveBeenCalledWith(false);
      });

      expect(mockSetIs3DEnabled).toHaveBeenCalledTimes(2);
    });
  });

  describe('handleFirstPersonViewStatusChange', () => {
    it('should enable first person view', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        expect(result.current.isFirstPersonViewEnabled).toBe(false);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(true);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(true);
      });
    });

    it('should disable first person view', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(true);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(false);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(false);
      });
    });

    it('should toggle first person view multiple times', async () => {
      const { result } = renderUseMapViewModes();

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(true);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(true);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(false);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(false);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(true);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(true);
      });
    });
  });

  describe('3D auto-disable effect', () => {
    it('should reset to TWO_D_VIEW when is3DEnabled becomes false while in THREE_D_VIEW', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.THREE_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });

      rerender({ mapId: undefined, is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });
    });

    it('should not change mode when is3DEnabled becomes false while in TWO_D_VIEW', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });

      rerender({ mapId: undefined, is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });
    });

    it('should not change mode when is3DEnabled becomes false in SUMMARY mode', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.SUMMARY);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });

      rerender({ mapId: undefined, is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });
    });

    it('should not change mode when is3DEnabled becomes false in COMPARE mode', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.COMPARE);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.COMPARE);
      });

      rerender({ mapId: undefined, is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.COMPARE);
      });
    });

    it('should not change mode when is3DEnabled is true and in THREE_D_VIEW', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.THREE_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });

      rerender({ mapId: undefined, is3DEnabled: true });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });
    });

    it('should handle is3DEnabled changing from false to true without affecting mode', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, false);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.SUMMARY);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });

      rerender({ mapId: undefined, is3DEnabled: true });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });
    });
  });

  describe('function stability', () => {
    it('should maintain stable function references across renders', async () => {
      const { result, rerender } = renderUseMapViewModes();

      let initialSetMapMode: (mode: string) => void;
      let initialHandle3DStatusChange: (enabled: boolean) => void;
      let initialHandleFirstPersonViewStatusChange: (enabled: boolean) => void;

      await waitFor(() => {
        initialSetMapMode = result.current.setMapMode;
        initialHandle3DStatusChange = result.current.handle3DStatusChange;
        initialHandleFirstPersonViewStatusChange = result.current.handleFirstPersonViewStatusChange;
      });

      rerender({ mapId: undefined, is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.setMapMode).toBe(initialSetMapMode);
        expect(result.current.handle3DStatusChange).toBe(initialHandle3DStatusChange);
        expect(result.current.handleFirstPersonViewStatusChange).toBe(
          initialHandleFirstPersonViewStatusChange,
        );
      });
    });

    it('should update setMapMode function when mapId changes', async () => {
      const { result, rerender } = renderUseMapViewModes();

      let initialSetMapMode: (mode: string) => void;

      await waitFor(() => {
        initialSetMapMode = result.current.setMapMode;
      });

      rerender({ mapId: 'new-map-id', is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.setMapMode).not.toBe(initialSetMapMode);
      });
    });

    it('should update handle3DStatusChange function when setIs3DEnabled changes', async () => {
      const newMockSetIs3DEnabled = jest.fn();
      const { result, rerender } = renderHook(
        ({ setIs3DEnabled }) =>
          useMapViewModes({
            mapId: undefined,
            is3DEnabled: false,
            setIs3DEnabled,
            navigate: mockNavigate,
          }),
        {
          initialProps: { setIs3DEnabled: mockSetIs3DEnabled },
        },
      );

      let initialHandle3DStatusChange: (enabled: boolean) => void;

      await waitFor(() => {
        initialHandle3DStatusChange = result.current.handle3DStatusChange;
      });

      rerender({ setIs3DEnabled: newMockSetIs3DEnabled });

      await waitFor(() => {
        expect(result.current.handle3DStatusChange).not.toBe(initialHandle3DStatusChange);
      });
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete workflow from 2D to 3D and back', async () => {
      const { result, rerender } = renderUseMapViewModes(undefined, false);

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });

      await waitFor(() => {
        act(() => {
          result.current.handle3DStatusChange(true);
        });
        expect(mockSetIs3DEnabled).toHaveBeenCalledWith(true);
      });

      rerender({ mapId: undefined, is3DEnabled: true });

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.THREE_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });

      await waitFor(() => {
        act(() => {
          result.current.handle3DStatusChange(false);
        });
        expect(mockSetIs3DEnabled).toHaveBeenCalledWith(false);
      });

      rerender({ mapId: undefined, is3DEnabled: false });

      await waitFor(() => {
        expect(result.current.currentMapMode).toBe(MAP_MODES.TWO_D_VIEW);
      });
    });

    it('should handle navigation workflow with mapId present', async () => {
      const { result } = renderUseMapViewModes('workflow-map-id');

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.SUMMARY);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.SUMMARY);
      });

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.REPORT);
        });
        expect(mockNavigate).toHaveBeenCalledWith('/maps_visualisation/workflow-map-id/reports');
      });
    });

    it('should handle first person view toggling independently of map mode', async () => {
      const { result } = renderUseMapViewModes(undefined, true);

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.THREE_D_VIEW);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });

      await waitFor(() => {
        act(() => {
          result.current.handleFirstPersonViewStatusChange(true);
        });
        expect(result.current.isFirstPersonViewEnabled).toBe(true);
        expect(result.current.currentMapMode).toBe(MAP_MODES.THREE_D_VIEW);
      });

      await waitFor(() => {
        act(() => {
          result.current.setMapMode(MAP_MODES.COMPARE);
        });
        expect(result.current.currentMapMode).toBe(MAP_MODES.COMPARE);
        expect(result.current.isFirstPersonViewEnabled).toBe(true);
      });
    });
  });
});
