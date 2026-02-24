// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { MapError } from '../../../../../src/components/Maps/maps.interfaces';
import { IFilterOperator } from '../../../../../src/config/interfaces';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import { MapsFormData } from '../../../../../src/models/maps.model';
import MapsFormBaseLayerSelect from '../../../../../src/pages/Maps/MapsForms/MapsFormBaseLayerSelect';
import { CustomError, IApiService } from '../../../../../src/services/api/IApiService';

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

function TestComponent({
  isReadOnly,
  mapStyleError,
}: {
  readonly isReadOnly: boolean;
  readonly mapStyleError?: MapError;
}) {
  const { control } = useForm<MapsFormData>();
  return (
    <MapsFormBaseLayerSelect
      control={control}
      isReadOnly={isReadOnly}
      mapStyleError={mapStyleError}
    />
  );
}

TestComponent.defaultProps = {
  mapStyleError: undefined,
};

describe('MapsFormBaseLayerSelect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly and fetches base dataLayers', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce([
      { id: 'layer1', name: 'Layer 1' },
      { id: 'layer2', name: 'Layer 2' },
    ]);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly={false} />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    expect(screen.getByLabelText('domains.maps.fields.style *')).toBeInTheDocument();

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
      expect(screen.getByLabelText('domains.maps.fields.style *')).not.toBeDisabled();
    });
    act(() => {
      userEvent.click(screen.getByLabelText('domains.maps.fields.style *'));
    });
    expect(await screen.findByText('Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Layer 2')).toBeInTheDocument();
    expect(screen.queryByText('domains.maps.errors.noBaseDatalayers')).not.toBeInTheDocument();
    expect(screen.queryByText('common.apiError')).not.toBeInTheDocument();
  });

  it('handles no base dataLayers available', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce([]);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly={false} />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });
    expect(await screen.findByText('domains.maps.errors.noBaseDatalayers')).toBeInTheDocument();
  });

  it('handles fetch error', async () => {
    const fetchError = new CustomError('Failed to fetch', 'FETCH_BASE_DATALAYERS_ERROR');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(fetchError);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly={false} />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });
    expect(await screen.findByText('common.fetchError')).toBeInTheDocument();
  });

  it('handles generic fetch error', async () => {
    const genericError = new CustomError('Network error', 'FETCH_BASE_DATALAYERS_ERROR');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(genericError);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly={false} />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });
    expect(await screen.findByText('common.fetchError')).toBeInTheDocument();
  });

  it('disables the select when isReadOnly is true', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce([{ id: 'layer1', name: 'Layer 1' }]);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalled();
    });
    expect(screen.getByLabelText('domains.maps.fields.style *')).toBeDisabled();
  });

  it('displays mapStyleError when provided', async () => {
    const mockMapStyleError: MapError = {
      id: 'style-error',
      type: 'map',
      error: new CustomError('Style error message', 'STYLE_ERROR'),
    };

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly={false} mapStyleError={mockMapStyleError} />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    expect(
      screen.getByText('domains.maps.layers.errors.layerCannotBeDisplayed'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('domains.maps.fields.style *')).toBeInTheDocument();
  });

  it('handles paginated response when fetching base dataLayers', async () => {
    const mockPaginatedResponse = {
      data: [
        { id: 'layer1', name: 'Layer 1' },
        { id: 'layer2', name: 'Layer 2' },
      ],
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    };

    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce(mockPaginatedResponse);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <TestComponent isReadOnly={false} />
        </ApiServiceContext.Provider>,
      );
    });
    await act(async () => {});

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    act(() => {
      userEvent.click(screen.getByLabelText('domains.maps.fields.style *'));
    });

    await waitFor(() => {
      expect(screen.getByText('Layer 1')).toBeInTheDocument();
      expect(screen.getByText('Layer 2')).toBeInTheDocument();
    });
  });
});
