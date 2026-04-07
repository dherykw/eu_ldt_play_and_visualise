// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render } from '@testing-library/react';
import { MapsFormDeleteDialog } from '../../../../../src/pages/Maps/MapsForms/MapsFormDeleteDialog';
import {
  IMapLayerDependencies,
  IMapPlotDependencies,
} from '../../../../../src/types/dependencies.types';

const mockPVConfirmDeleteWrapper = jest.fn();

jest.mock('../../../../../src/components/Forms/PVConfirmDeleteWrapper', () => {
  interface MockPVConfirmDeleteWrapperProps {
    open: boolean;
    title: string;
    content: React.ReactNode;
    onCancel: () => void;
    onConfirm: () => void;
    dependencies?: IMapLayerDependencies | IMapPlotDependencies | null;
    domain: string;
  }

  return function MockPVConfirmDeleteWrapper(props: MockPVConfirmDeleteWrapperProps) {
    mockPVConfirmDeleteWrapper(props);
    return null;
  };
});

describe('MapsFormDeleteDialog', () => {
  const mockOnCancel = jest.fn();
  const mockOnConfirm = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return null when itemToDelete is null', () => {
    const { container } = render(
      <MapsFormDeleteDialog
        itemToDelete={null}
        onCancel={mockOnCancel}
        onConfirm={mockOnConfirm}
      />,
    );

    expect(container.firstChild).toBeNull();
    expect(mockPVConfirmDeleteWrapper).not.toHaveBeenCalled();
  });

  it('should transform props correctly for layer type', () => {
    const layerDependencies: IMapLayerDependencies = {
      hasDependencies: true,
      dependencies: {
        Layer: {
          key: 'layer-1',
          datalayer_id: 'datalayer-1',
          configuration: { key: 'config-1' },
          actions: 'read',
          Map: {
            id: '1',
            name: 'Map 1',
            actions: 'read',
            created_at: '2025-01-01',
            updated_at: '2025-01-01',
          },
        },
      },
    };

    render(
      <MapsFormDeleteDialog
        itemToDelete={{ type: 'layer', dependencies: layerDependencies }}
        onCancel={mockOnCancel}
        onConfirm={mockOnConfirm}
      />,
    );

    expect(mockPVConfirmDeleteWrapper).toHaveBeenCalledTimes(1);
    expect(mockPVConfirmDeleteWrapper).toHaveBeenCalledWith({
      open: true,
      title: 'domains.maps.delete_title_layer',
      content: expect.anything(),
      domain: 'delete.dependenciesTable.types.layer',
      dependencies: layerDependencies,
      onCancel: mockOnCancel,
      onConfirm: mockOnConfirm,
    });
  });

  it('should transform props correctly for plot type', () => {
    const plotDependencies: IMapPlotDependencies = {
      hasDependencies: true,
      dependencies: {
        Plot: {
          id: 'plot-1',
          name: 'Plot 1',
          plotType: 'scatter',
          dataLayerId: 'datalayer-1',
          created_at: '2025-01-01',
          updated_at: '2025-01-01',
          actions: 'read',
          Map: {
            id: '2',
            name: 'Map 2',
            actions: 'read',
            created_at: '2025-01-01',
            updated_at: '2025-01-01',
          },
        },
      },
    };

    render(
      <MapsFormDeleteDialog
        itemToDelete={{ type: 'plot', dependencies: plotDependencies }}
        onCancel={mockOnCancel}
        onConfirm={mockOnConfirm}
      />,
    );

    expect(mockPVConfirmDeleteWrapper).toHaveBeenCalledTimes(1);
    expect(mockPVConfirmDeleteWrapper).toHaveBeenCalledWith({
      open: true,
      title: 'domains.maps.delete_title_plot',
      content: expect.anything(),
      domain: 'delete.dependenciesTable.types.plot',
      dependencies: plotDependencies,
      onCancel: mockOnCancel,
      onConfirm: mockOnConfirm,
    });
  });
});
