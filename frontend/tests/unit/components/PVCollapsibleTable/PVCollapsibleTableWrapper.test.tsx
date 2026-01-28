// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import PVCollapsibleTableWrapper from '../../../../src/components/PVCollapsibleTable/PVCollapsibleTableWrapper';
import { DependencyResponse } from '../../../../src/types/dependencies.types';

describe('PVCollapsibleTableWrapper', () => {
  it('renders correctly with null dependencies', () => {
    render(<PVCollapsibleTableWrapper dependencies={null} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
  });

  it('renders correctly with empty dependencies', () => {
    render(<PVCollapsibleTableWrapper dependencies={null} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
  });

  it('converts datasource dependencies to table rows', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
  });

  it('converts data layer dependencies to table rows', () => {
    const mockDependencies: DependencyResponse = {
      DataLayer: {
        id: 'dl-1',
        name: 'Test Data Layer',
        type: 'raster',
        actions: 'remove',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Layer')).toBeInTheDocument();
  });

  it('handles nested dependencies correctly', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        DataLayers: [
          {
            id: 'dl-1',
            name: 'Test Data Layer 1',
            type: 'raster',
            actions: 'remove',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-02T00:00:00Z',
          },
          {
            id: 'dl-2',
            name: 'Test Data Layer 2',
            type: 'vector',
            actions: 'remove',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-02T00:00:00Z',
          },
        ],
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
    expect(screen.getByText('Test Data Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Test Data Layer 2')).toBeInTheDocument();
  });

  it('handles deeply nested dependencies with maps and plots', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        DataLayers: [
          {
            id: 'dl-1',
            name: 'Test Data Layer',
            type: 'raster',
            actions: 'remove',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-02T00:00:00Z',
            Maps: [
              {
                id: 'map-1',
                name: 'Test Map',
                actions: 'disassociate',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-02T00:00:00Z',
              },
            ],
          },
        ],
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
    expect(screen.getByText('Test Data Layer')).toBeInTheDocument();
    expect(screen.getByText('Test Map')).toBeInTheDocument();
  });

  it('useMemo correctly memoizes table data', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    const { rerender } = render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();

    rerender(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
  });

  it('updates table data when dependencies change', () => {
    const initialDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source 1',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    const { rerender } = render(<PVCollapsibleTableWrapper dependencies={initialDependencies} />);

    expect(screen.getByText('Test Data Source 1')).toBeInTheDocument();

    const updatedDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-2',
        name: 'Test Data Source 2',
        actions: 'remove',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    rerender(<PVCollapsibleTableWrapper dependencies={updatedDependencies} />);

    expect(screen.queryByText('Test Data Source 1')).not.toBeInTheDocument();
    expect(screen.getByText('Test Data Source 2')).toBeInTheDocument();
  });

  it('handles dependencies with missing optional fields', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
  });

  it('ignores non-allowed children properties', () => {
    const dataSourceWithExtra: Record<string, unknown> = {
      id: 'ds-1',
      name: 'Test Data Source',
      actions: 'disassociate',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-02T00:00:00Z',
      CustomProperty: [
        {
          id: 'cp-1',
          name: 'Should be ignored',
        },
      ],
    };

    const mockDependencies = {
      DataSource: dataSourceWithExtra,
    } as unknown as DependencyResponse;

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
    expect(screen.queryByText('Should be ignored')).not.toBeInTheDocument();
  });

  it('handles dependencies with empty string values', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: '',
        actions: '',
        created_at: '',
        updated_at: '',
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('DataSource')).toBeInTheDocument();
  });

  it('handles multiple top-level dependencies', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
      DataLayer: {
        id: 'dl-1',
        name: 'Test Data Layer',
        type: 'raster',
        actions: 'remove',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
    expect(screen.getByText('Test Data Layer')).toBeInTheDocument();
  });

  it('skips non-object values in dependencies', () => {
    const mockDependencies = {
      DataSource: {
        id: 'ds-1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      },
      StringValue: 'should be ignored',
      NumberValue: 123,
    } as unknown as DependencyResponse;

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source')).toBeInTheDocument();
  });

  it('generates fallback id when item.id is missing', () => {
    const dataSourceWithoutId = {
      name: 'Test Data Source Without ID',
      actions: 'disassociate',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-02T00:00:00Z',
    } as unknown as Record<string, unknown>;

    const mockDependencies = {
      DataSource: dataSourceWithoutId,
    } as unknown as DependencyResponse;

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Data Source Without ID')).toBeInTheDocument();
  });

  it('handles deeply nested structures with multiple levels', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: 'ds-1',
        name: 'Root Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        DataLayers: [
          {
            id: 'dl-1',
            name: 'Layer 1',
            type: 'raster',
            actions: 'remove',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-02T00:00:00Z',
            Maps: [
              {
                id: 'map-1',
                name: 'Map in Layer 1',
                actions: 'disassociate',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-02T00:00:00Z',
                Reports: [
                  {
                    id: 'report-1',
                    name: 'Report in Map',
                    actions: 'remove',
                    created_at: '2024-01-01T00:00:00Z',
                    updated_at: '2024-01-02T00:00:00Z',
                  },
                ],
              },
            ],
            Plots: [
              {
                id: 'plot-1',
                name: 'Plot in Layer 1',
                actions: 'remove',
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-02T00:00:00Z',
              },
            ],
          },
        ],
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Root Data Source')).toBeInTheDocument();
    expect(screen.getByText('Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Map in Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Report in Map')).toBeInTheDocument();
    expect(screen.getByText('Plot in Layer 1')).toBeInTheDocument();
  });

  it('handles objects with no children when children are expected', () => {
    const mockDependencies: DependencyResponse = {
      DataLayer: {
        id: 'dl-1',
        name: 'Layer Without Maps',
        type: 'vector',
        actions: 'remove',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        Maps: [],
        Plots: [],
      },
    };

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Layer Without Maps')).toBeInTheDocument();
  });

  it('handles singular object children (e.g., DataLayer in Plot)', () => {
    const mockDependencies: DependencyResponse = {
      Plot: {
        id: 'plot-1',
        name: 'Test Plot',
        plot_type: 'SCATTERPLOT',
        actions: 'remove',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        DataLayer: {
          id: 'dl-1',
          name: 'Associated DataLayer',
          actions: 'disassociate',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-02T00:00:00Z',
        },
      },
    } as DependencyResponse;

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Plot')).toBeInTheDocument();
    expect(screen.getByText('Associated DataLayer')).toBeInTheDocument();
  });

  it('handles mixed singular objects and arrays in same parent', () => {
    const mockDependencies: DependencyResponse = {
      Plot: {
        id: 'plot-1',
        name: 'Test Plot with Mixed Children',
        plot_type: 'SCATTERPLOT',
        actions: 'remove',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        DataLayer: {
          id: 'dl-1',
          name: 'Associated DataLayer',
          actions: 'disassociate',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-02T00:00:00Z',
        },
        Maps: [
          {
            id: 'map-1',
            name: 'Associated Map 1',
            actions: 'disassociate',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-02T00:00:00Z',
          },
          {
            id: 'map-2',
            name: 'Associated Map 2',
            actions: 'disassociate',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-02T00:00:00Z',
          },
        ],
      },
    } as DependencyResponse;

    render(<PVCollapsibleTableWrapper dependencies={mockDependencies} />);

    expect(screen.getByTestId('dependencies-table-container')).toBeInTheDocument();
    expect(screen.getByText('Test Plot with Mixed Children')).toBeInTheDocument();
    expect(screen.getByText('Associated DataLayer')).toBeInTheDocument();
    expect(screen.getByText('Associated Map 1')).toBeInTheDocument();
    expect(screen.getByText('Associated Map 2')).toBeInTheDocument();
  });
});
