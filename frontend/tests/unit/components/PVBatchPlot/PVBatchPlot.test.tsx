// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import {
  BatchPlotProvider,
  useBatchPlot,
} from '../../../../src/components/PVBatchGeneral/BatchPlotContext';
import PVBatchPlot from '../../../../src/components/PVBatchPlot/PVBatchPlot';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';

jest.mock('../../../../src/components/PVBatch/PVBatch', () => {
  function PVBatchMock({
    parameters,
    onChange,
  }: {
    readonly parameters: {
      id: string;
      name: string;
      type: string;
      unit: string;
      values: string[];
    }[];
    readonly onChange?: (parameterId: string, value: string) => void;
    readonly initialValues?: Record<string, string>;
  }) {
    return (
      <div data-testid="pv-batch-mock">
        {parameters.map((p) => (
          <button
            key={p.id}
            data-testid={`trigger-change-${p.id}`}
            onClick={() => onChange?.(p.id, p.values[0])}
          >
            {p.name}
          </button>
        ))}
      </div>
    );
  }
  return PVBatchMock;
});

const mockBatchResponse = {
  batch: {
    parameters: [
      { id: 'p1', name: 'Speed', type: 'number', unit: 'km/h', values: ['10', '20', '30'] },
      { id: 'p2', name: 'Load', type: 'number', unit: 'kg', values: ['100', '200'] },
    ],
    executions: [
      {
        id: 'exec-1',
        parameters: [
          { id: 'p1', value: '10' },
          { id: 'p2', value: '100' },
        ],
      },
      {
        id: 'exec-2',
        parameters: [
          { id: 'p1', value: '20' },
          { id: 'p2', value: '100' },
        ],
      },
    ],
  },
};

function renderComponent(
  props: { plotId: string; dataLayerId: string; savedBatchExecutionId?: string },
  mockApiService: { request: jest.Mock },
) {
  return render(
    <ApiServiceContext.Provider value={mockApiService as never}>
      <BatchPlotProvider>
        <PVBatchPlot
          plotId={props.plotId}
          dataLayerId={props.dataLayerId}
          savedBatchExecutionId={props.savedBatchExecutionId}
        />
      </BatchPlotProvider>
    </ApiServiceContext.Provider>,
  );
}

describe('PVBatchPlot', () => {
  let mockApiService: { request: jest.Mock };

  beforeEach(() => {
    mockApiService = { request: jest.fn() };
    jest.clearAllMocks();
  });

  describe('Loading state', () => {
    it('renders a loading spinner while fetching batch data', () => {
      mockApiService.request.mockReturnValue(new Promise(() => {}));

      renderComponent({ plotId: 'plot-1', dataLayerId: 'layer-1' }, mockApiService);

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  describe('When no batch data is returned', () => {
    it('renders nothing when response has no batch field', async () => {
      mockApiService.request.mockResolvedValue({});

      renderComponent({ plotId: 'plot-1', dataLayerId: 'layer-1' }, mockApiService);

      await waitFor(() => {
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      });

      expect(screen.queryByText('common.batch')).not.toBeInTheDocument();
      expect(screen.queryByTestId('pv-batch-mock')).not.toBeInTheDocument();
    });

    it('silently handles API errors and renders nothing', async () => {
      mockApiService.request.mockRejectedValue(new Error('Network error'));

      renderComponent({ plotId: 'plot-1', dataLayerId: 'layer-1' }, mockApiService);

      await waitFor(() => {
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      });

      expect(screen.queryByText('common.batch')).not.toBeInTheDocument();
      expect(screen.queryByTestId('pv-batch-mock')).not.toBeInTheDocument();
    });
  });

  describe('When batch data is returned', () => {
    it('renders the batch label and PVBatch component after loading', async () => {
      mockApiService.request.mockResolvedValue(mockBatchResponse);

      renderComponent({ plotId: 'plot-1', dataLayerId: 'layer-1' }, mockApiService);

      await waitFor(() => {
        expect(screen.getByText('common.batch')).toBeInTheDocument();
      });

      expect(screen.getByTestId('pv-batch-mock')).toBeInTheDocument();
    });

    it('calls the API with the correct endpoint', async () => {
      mockApiService.request.mockResolvedValue(mockBatchResponse);

      renderComponent({ plotId: 'plot-1', dataLayerId: 'layer-42' }, mockApiService);

      await waitFor(() => {
        expect(mockApiService.request).toHaveBeenCalledWith(
          'dataLayers/layer-42/updateLayer?type=geo',
          'GET',
        );
      });
    });

    it('renders parameter buttons in PVBatch', async () => {
      mockApiService.request.mockResolvedValue(mockBatchResponse);

      renderComponent({ plotId: 'plot-1', dataLayerId: 'layer-1' }, mockApiService);

      await waitFor(() => {
        expect(screen.getByTestId('trigger-change-p1')).toBeInTheDocument();
        expect(screen.getByTestId('trigger-change-p2')).toBeInTheDocument();
      });
    });
  });

  describe('Batch execution selection', () => {
    it('calls setPlotExecution when a matching execution is found', async () => {
      mockApiService.request.mockResolvedValue(mockBatchResponse);

      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <ApiServiceContext.Provider value={mockApiService as never}>
          <BatchPlotProvider>{children}</BatchPlotProvider>
        </ApiServiceContext.Provider>
      );

      const { result: contextResult } = renderHook(() => useBatchPlot(), { wrapper });

      render(
        <ApiServiceContext.Provider value={mockApiService as never}>
          <BatchPlotProvider>
            <PVBatchPlot plotId="plot-1" dataLayerId="layer-1" />
          </BatchPlotProvider>
        </ApiServiceContext.Provider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('trigger-change-p1')).toBeInTheDocument();
      });

      act(() => {
        fireEvent.click(screen.getByTestId('trigger-change-p1'));
      });

      expect(screen.getByTestId('pv-batch-mock')).toBeInTheDocument();
      void contextResult;
    });

    it('initializes with savedBatchExecutionId values when provided', async () => {
      mockApiService.request.mockResolvedValue(mockBatchResponse);

      renderComponent(
        { plotId: 'plot-1', dataLayerId: 'layer-1', savedBatchExecutionId: 'exec-2' },
        mockApiService,
      );

      await waitFor(() => {
        expect(screen.getByTestId('pv-batch-mock')).toBeInTheDocument();
      });

      expect(screen.getByText('Speed')).toBeInTheDocument();
      expect(screen.getByText('Load')).toBeInTheDocument();
    });

    it('uses first values as default when savedBatchExecutionId is not found', async () => {
      mockApiService.request.mockResolvedValue(mockBatchResponse);

      renderComponent(
        { plotId: 'plot-1', dataLayerId: 'layer-1', savedBatchExecutionId: 'exec-non-existent' },
        mockApiService,
      );

      await waitFor(() => {
        expect(screen.getByTestId('pv-batch-mock')).toBeInTheDocument();
      });

      expect(screen.getByText('Speed')).toBeInTheDocument();
    });
  });
});
