// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, renderHook } from '@testing-library/react';
import { useMapFormUI } from '../../../../../src/pages/Maps/hooks/useMapFormUI';

describe('useMapFormUI', () => {
  const renderUseMapFormUI = (isReadOnly = false) => {
    return renderHook(() => useMapFormUI({ isReadOnly }));
  };

  describe('Initial State', () => {
    it('should initialize with sidebar open when not read-only', () => {
      const { result } = renderUseMapFormUI(false);

      expect(result.current.isSidebarOpen).toBe(true);
    });

    it('should initialize with sidebar closed when read-only', () => {
      const { result } = renderUseMapFormUI(true);

      expect(result.current.isSidebarOpen).toBe(false);
    });

    it('should initialize with default expanded sections', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.expandedSections).toEqual({
        layers: true,
        plots: true,
      });
    });

    it('should initialize with map section active', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.activeSection).toBe('map');
    });

    it('should initialize with summary dialog closed', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.isSummaryDialogOpen).toBe(false);
    });

    it('should initialize with no feature properties', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.featureProperties).toBeUndefined();
    });

    it('should provide all necessary functions', () => {
      const { result } = renderUseMapFormUI();

      expect(typeof result.current.openSidebar).toBe('function');
      expect(typeof result.current.closeSidebar).toBe('function');
      expect(typeof result.current.toggleSection).toBe('function');
      expect(typeof result.current.showMapInformation).toBe('function');
      expect(typeof result.current.showLayersPlots).toBe('function');
      expect(typeof result.current.openSummaryDialog).toBe('function');
      expect(typeof result.current.closeSummaryDialog).toBe('function');
      expect(typeof result.current.handleFeatureClick).toBe('function');
      expect(typeof result.current.closeDetailsPanel).toBe('function');
    });
  });

  describe('Sidebar', () => {
    it('should open sidebar', () => {
      const { result } = renderUseMapFormUI(true);

      expect(result.current.isSidebarOpen).toBe(false);

      act(() => {
        result.current.openSidebar();
      });

      expect(result.current.isSidebarOpen).toBe(true);
    });

    it('should close sidebar', () => {
      const { result } = renderUseMapFormUI(false);

      expect(result.current.isSidebarOpen).toBe(true);

      act(() => {
        result.current.closeSidebar();
      });

      expect(result.current.isSidebarOpen).toBe(false);
    });

    it('should toggle sidebar multiple times', () => {
      const { result } = renderUseMapFormUI(false);

      expect(result.current.isSidebarOpen).toBe(true);

      act(() => {
        result.current.closeSidebar();
      });

      expect(result.current.isSidebarOpen).toBe(false);

      act(() => {
        result.current.openSidebar();
      });

      expect(result.current.isSidebarOpen).toBe(true);
    });
  });

  describe('Section Expansion', () => {
    it('should toggle section from expanded to collapsed', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.expandedSections.layers).toBe(true);

      act(() => {
        result.current.toggleSection('layers');
      });

      expect(result.current.expandedSections.layers).toBe(false);
    });

    it('should toggle section from collapsed to expanded', () => {
      const { result } = renderUseMapFormUI();

      act(() => {
        result.current.toggleSection('layers');
      });

      expect(result.current.expandedSections.layers).toBe(false);

      act(() => {
        result.current.toggleSection('layers');
      });

      expect(result.current.expandedSections.layers).toBe(true);
    });

    it('should toggle multiple sections independently', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.expandedSections.layers).toBe(true);
      expect(result.current.expandedSections.plots).toBe(true);

      act(() => {
        result.current.toggleSection('layers');
      });

      expect(result.current.expandedSections.layers).toBe(false);
      expect(result.current.expandedSections.plots).toBe(true);

      act(() => {
        result.current.toggleSection('plots');
      });

      expect(result.current.expandedSections.layers).toBe(false);
      expect(result.current.expandedSections.plots).toBe(false);
    });

    it('should add new section when toggling non-existent section', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.expandedSections.newSection).toBeUndefined();

      act(() => {
        result.current.toggleSection('newSection');
      });

      expect(result.current.expandedSections.newSection).toBe(true);
    });
  });

  describe('Active Section', () => {
    it('should switch to map information section', () => {
      const { result } = renderUseMapFormUI();

      act(() => {
        result.current.showLayersPlots();
      });

      expect(result.current.activeSection).toBe('layersPlots');

      act(() => {
        result.current.showMapInformation();
      });

      expect(result.current.activeSection).toBe('map');
    });

    it('should switch to layers plots section', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.activeSection).toBe('map');

      act(() => {
        result.current.showLayersPlots();
      });

      expect(result.current.activeSection).toBe('layersPlots');
    });

    it('should switch between sections multiple times', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.activeSection).toBe('map');

      act(() => {
        result.current.showLayersPlots();
      });

      expect(result.current.activeSection).toBe('layersPlots');

      act(() => {
        result.current.showMapInformation();
      });

      expect(result.current.activeSection).toBe('map');

      act(() => {
        result.current.showLayersPlots();
      });

      expect(result.current.activeSection).toBe('layersPlots');
    });
  });

  describe('Summary Dialog', () => {
    it('should open summary dialog', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.isSummaryDialogOpen).toBe(false);

      act(() => {
        result.current.openSummaryDialog();
      });

      expect(result.current.isSummaryDialogOpen).toBe(true);
    });

    it('should close summary dialog', () => {
      const { result } = renderUseMapFormUI();

      act(() => {
        result.current.openSummaryDialog();
      });

      expect(result.current.isSummaryDialogOpen).toBe(true);

      act(() => {
        result.current.closeSummaryDialog();
      });

      expect(result.current.isSummaryDialogOpen).toBe(false);
    });

    it('should toggle summary dialog multiple times', () => {
      const { result } = renderUseMapFormUI();

      expect(result.current.isSummaryDialogOpen).toBe(false);

      act(() => {
        result.current.openSummaryDialog();
      });

      expect(result.current.isSummaryDialogOpen).toBe(true);

      act(() => {
        result.current.closeSummaryDialog();
      });

      expect(result.current.isSummaryDialogOpen).toBe(false);

      act(() => {
        result.current.openSummaryDialog();
      });

      expect(result.current.isSummaryDialogOpen).toBe(true);
    });
  });

  describe('Feature Properties', () => {
    it('should set feature properties when feature is clicked', () => {
      const { result } = renderUseMapFormUI();

      const mockProperties = {
        id: '123',
        name: 'Test Feature',
        type: 'point',
      };

      expect(result.current.featureProperties).toBeUndefined();

      act(() => {
        result.current.handleFeatureClick(mockProperties);
      });

      expect(result.current.featureProperties).toEqual(mockProperties);
    });

    it('should clear feature properties when null is clicked', () => {
      const { result } = renderUseMapFormUI();

      const mockProperties = {
        id: '123',
        name: 'Test Feature',
      };

      act(() => {
        result.current.handleFeatureClick(mockProperties);
      });

      expect(result.current.featureProperties).toEqual(mockProperties);

      act(() => {
        result.current.handleFeatureClick(null);
      });

      expect(result.current.featureProperties).toBeUndefined();
    });

    it('should update feature properties when different feature is clicked', () => {
      const { result } = renderUseMapFormUI();

      const firstProperties = {
        id: '123',
        name: 'First Feature',
      };

      const secondProperties = {
        id: '456',
        name: 'Second Feature',
      };

      act(() => {
        result.current.handleFeatureClick(firstProperties);
      });

      expect(result.current.featureProperties).toEqual(firstProperties);

      act(() => {
        result.current.handleFeatureClick(secondProperties);
      });

      expect(result.current.featureProperties).toEqual(secondProperties);
    });

    it('should close details panel', () => {
      const { result } = renderUseMapFormUI();

      const mockProperties = {
        id: '123',
        name: 'Test Feature',
      };

      act(() => {
        result.current.handleFeatureClick(mockProperties);
      });

      expect(result.current.featureProperties).toEqual(mockProperties);

      act(() => {
        result.current.closeDetailsPanel();
      });

      expect(result.current.featureProperties).toBeUndefined();
    });

    it('should handle complex feature properties', () => {
      const { result } = renderUseMapFormUI();

      const complexProperties = {
        id: '123',
        name: 'Complex Feature',
        metadata: {
          category: 'test',
          tags: ['tag1', 'tag2'],
        },
        coordinates: [10, 20],
        active: true,
      };

      act(() => {
        result.current.handleFeatureClick(complexProperties);
      });

      expect(result.current.featureProperties).toEqual(complexProperties);
    });
  });
});
