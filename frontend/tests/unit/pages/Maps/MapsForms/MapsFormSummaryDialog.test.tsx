// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render } from '@testing-library/react';
import { MapLayer, MapPlot } from '../../../../../src/models/maps.model';
import { MunicipalitiesModel } from '../../../../../src/models/municipalities.model';
import { MapsFormSummaryDialog } from '../../../../../src/pages/Maps/MapsForms/MapsFormSummaryDialog';

const mockMapSummary = jest.fn();

jest.mock('../../../../../src/components/MapSummary/MapSummary', () => {
  interface MockMapSummaryProps {
    open: boolean;
    onClose: () => void;
    mapName: string;
    mapStyleId?: string;
    mapStyleName?: string;
    mapScope?: string;
    layers: MapLayer[];
    plots: MapPlot[];
    municipalities: string[];
  }

  return function MockMapSummary(props: MockMapSummaryProps) {
    mockMapSummary(props);
    return null;
  };
});

describe('MapsFormSummaryDialog', () => {
  const mockOnClose = jest.fn();

  const mockLayers: MapLayer[] = [
    {
      id: 'layer-1',
      configuration: {
        key: 'layer-key-1',
        name: 'Layer 1',
        visibility: true,
        type: 'circle',
        opacity: 0.8,
        beforeKey: null,
        interactive: true,
        height: 10,
        unit: 'm',
        color: '#FF0000',
      },
    },
  ];

  const mockPlots: MapPlot[] = [
    {
      id: 'plot-1',
      configuration: {
        key: 'plot-key-1',
        name: 'Plot 1',
        visibility: true,
        dataLayerId: 'datalayer-1',
      },
    },
  ];

  const mockMunicipalities: MunicipalitiesModel[] = [
    {
      id: 'municipality-1',
      name: 'Municipality 1',
      region: 'Region 1',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 },
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
    {
      id: 'municipality-2',
      name: 'Municipality 2',
      region: 'Region 2',
      geographicalBoundary: { minLatitude: 0, minLongitude: 0, maxLatitude: 1, maxLongitude: 1 },
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Props transformation', () => {
    it('should transform props correctly when open', () => {
      render(
        <MapsFormSummaryDialog
          isOpen={true}
          onClose={mockOnClose}
          mapName="Test Map"
          mapStyleId="test-style-id"
          mapStyleName="test-style"
          mapScope="PUBLIC"
          plots={mockPlots}
          layers={mockLayers}
          municipalities={mockMunicipalities}
          isUserLoggedInAndHasRole={true}
        />,
      );

      expect(mockMapSummary).toHaveBeenCalledTimes(1);
      expect(mockMapSummary).toHaveBeenCalledWith({
        open: true,
        onClose: mockOnClose,
        mapName: 'Test Map',
        mapStyleId: 'test-style-id',
        mapStyleName: 'test-style',
        mapScope: 'PUBLIC',
        plots: mockPlots,
        layers: mockLayers,
        municipalities: mockMunicipalities,
        isUserLoggedInAndHasRole: true,
      });
    });

    it('should transform props correctly when closed', () => {
      render(
        <MapsFormSummaryDialog
          isOpen={false}
          onClose={mockOnClose}
          mapName="Test Map"
          mapStyleId="test-style-id"
          mapStyleName="test-style"
          mapScope="PRIVATE"
          plots={mockPlots}
          layers={mockLayers}
          municipalities={mockMunicipalities}
          isUserLoggedInAndHasRole={true}
        />,
      );

      expect(mockMapSummary).toHaveBeenCalledTimes(1);
      expect(mockMapSummary).toHaveBeenCalledWith({
        open: false,
        onClose: mockOnClose,
        mapName: 'Test Map',
        mapStyleId: 'test-style-id',
        mapStyleName: 'test-style',
        mapScope: 'PRIVATE',
        plots: mockPlots,
        layers: mockLayers,
        municipalities: mockMunicipalities,
        isUserLoggedInAndHasRole: true,
      });
    });

    it('should pass undefined mapStyleName to MapSummary', () => {
      render(
        <MapsFormSummaryDialog
          isOpen={true}
          onClose={mockOnClose}
          mapName="Test Map"
          mapStyleId=""
          mapStyleName={undefined}
          mapScope="PUBLIC"
          plots={mockPlots}
          layers={mockLayers}
          municipalities={mockMunicipalities}
          isUserLoggedInAndHasRole={true}
        />,
      );

      expect(mockMapSummary).toHaveBeenCalledTimes(1);
      expect(mockMapSummary).toHaveBeenCalledWith({
        open: true,
        onClose: mockOnClose,
        mapName: 'Test Map',
        mapStyleId: '',
        mapStyleName: undefined,
        mapScope: 'PUBLIC',
        plots: mockPlots,
        layers: mockLayers,
        municipalities: mockMunicipalities,
        isUserLoggedInAndHasRole: true,
      });
    });
  });
});
