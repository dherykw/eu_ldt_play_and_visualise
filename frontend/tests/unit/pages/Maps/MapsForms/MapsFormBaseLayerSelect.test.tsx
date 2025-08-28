import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import { MapsFormData } from '../../../../../src/models/maps.model';
import { CustomError, IApiService } from '../../../../../src/services/api/IApiService';
import MapsFormBaseLayerSelect from '../../../../../src/pages/Maps/MapsForms/MapsFormBaseLayerSelect';
import { IFilterOperator } from '../../../../../src/config/interfaces';

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
};

function TestComponent({ isReadOnly }: { readonly isReadOnly: boolean }) {
  const { control } = useForm<MapsFormData>();
  return <MapsFormBaseLayerSelect control={control} isReadOnly={isReadOnly} />;
}

describe('MapsFormBaseLayerSelect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly and fetches base dataLayers', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce([
      { id: 'layer1', name: 'Layer 1' },
      { id: 'layer2', name: 'Layer 2' },
    ]);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <TestComponent isReadOnly={false} />
      </ApiServiceContext.Provider>,
    );

    expect(screen.getByLabelText('domains.maps.fields.style')).toBeInTheDocument();
    expect(screen.getByLabelText('domains.maps.fields.style')).toBeDisabled();

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
      expect(screen.getByLabelText('domains.maps.fields.style')).not.toBeDisabled();
    });

    act(() => {
      userEvent.click(screen.getByLabelText('domains.maps.fields.style'));
    });
    expect(await screen.findByText('Layer 1')).toBeInTheDocument();
    expect(screen.getByText('Layer 2')).toBeInTheDocument();
    expect(screen.queryByText('domains.maps.errors.noBaseDatalayers')).not.toBeInTheDocument();
    expect(screen.queryByText('common.apiError')).not.toBeInTheDocument();
  });

  it('handles no base dataLayers available', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce([]);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <TestComponent isReadOnly={false} />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    expect(await screen.findByText('domains.maps.errors.noBaseDatalayers')).toBeInTheDocument();
  });

  it('handles fetch error', async () => {
    const fetchError = new CustomError('Failed to fetch', 'FETCH_ERROR');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(fetchError);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <TestComponent isReadOnly={false} />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    expect(await screen.findByText('common.apiError')).toBeInTheDocument();
  });

  it('handles generic fetch error', async () => {
    const genericError = new Error('Network error');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(genericError);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <TestComponent isReadOnly={false} />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [{ field: 'type', op: IFilterOperator.EQ, value: 'BASE' }],
      });
    });

    expect(await screen.findByText('common.apiError')).toBeInTheDocument();
  });

  it('disables the select when isReadOnly is true', async () => {
    (mockApiService.getAll as jest.Mock).mockResolvedValueOnce([{ id: 'layer1', name: 'Layer 1' }]);

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <TestComponent isReadOnly />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalled();
    });

    expect(screen.getByLabelText('domains.maps.fields.style')).toBeDisabled();
  });
});
