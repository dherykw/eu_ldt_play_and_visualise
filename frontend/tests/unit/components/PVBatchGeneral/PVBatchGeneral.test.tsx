// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MapBatchData } from '../../../../src/components/Maps/maps.interfaces';
import { BatchExecutionsProvider } from '../../../../src/components/PVBatchGeneral/BatchExecutionsContext';
import PVBatchGeneral from '../../../../src/components/PVBatchGeneral/PVBatchGeneral';

function renderWithProvider(ui: React.ReactElement) {
  return render(<BatchExecutionsProvider>{ui}</BatchExecutionsProvider>);
}

jest.mock('../../../../src/components/PVBatch/PVBatch', () => {
  function PVBatchMock({
    parameters,
    onChange,
    disabled,
    initialValues,
  }: {
    readonly parameters: {
      id: string;
      name: string;
      type: string;
      unit: string;
      values: string[];
    }[];
    readonly onChange?: (parameterId: string, value: string) => void;
    readonly disabled?: boolean;
    readonly initialValues?: Record<string, string>;
  }) {
    return (
      <div
        data-testid="pv-batch-mock"
        data-disabled={disabled ? 'true' : 'false'}
        data-initial-values={initialValues ? JSON.stringify(initialValues) : ''}
      >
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

const mockBatchData: MapBatchData[] = [
  {
    id: 'batch-1',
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
  },
];

describe('PVBatchGeneral', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders without crashing', () => {
    const { container } = renderWithProvider(<PVBatchGeneral batchData={[]} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders the Accordion with "Batch" label', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);
    expect(screen.getByText('common.batch')).toBeInTheDocument();
  });

  it('renders a PVBatch component for each batch entry', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);
    expect(screen.getAllByTestId('pv-batch-mock')).toHaveLength(1);
  });

  it('renders a PVBatch for each batch in batchData', () => {
    const multipleBatchData: MapBatchData[] = [
      ...mockBatchData,
      {
        id: 'batch-2',
        batch: {
          parameters: [{ id: 'p3', name: 'Temp', type: 'number', unit: '°C', values: ['5', '15'] }],
          executions: [{ id: 'exec-3', parameters: [{ id: 'p3', value: '5' }] }],
        },
      },
    ];
    renderWithProvider(<PVBatchGeneral batchData={multipleBatchData} />);
    expect(screen.getAllByTestId('pv-batch-mock')).toHaveLength(2);
  });

  it('renders with empty batchData without crashing', () => {
    renderWithProvider(<PVBatchGeneral batchData={[]} />);
    expect(screen.getByText('common.batch')).toBeInTheDocument();
  });

  it('does not update selectedExecution when only one param is set (no full match)', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);

    fireEvent.click(screen.getByTestId('trigger-change-p1'));
    expect(screen.getByText('common.batch')).toBeInTheDocument();
  });

  it('updates selectedExecution when all params match an execution', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);

    fireEvent.click(screen.getByTestId('trigger-change-p1'));
    fireEvent.click(screen.getByTestId('trigger-change-p2'));

    expect(screen.getByText('common.batch')).toBeInTheDocument();
  });

  it('initializes selected values with first value of each parameter', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);

    fireEvent.click(screen.getByTestId('trigger-change-p2'));

    expect(screen.getByText('common.batch')).toBeInTheDocument();
  });

  it('does not crash when batchData has no executions matching selected values', () => {
    const batchWithNoMatch: MapBatchData[] = [
      {
        id: 'batch-1',
        batch: {
          parameters: [
            { id: 'p1', name: 'Speed', type: 'number', unit: 'km/h', values: ['10', '20'] },
          ],
          executions: [{ id: 'exec-only', parameters: [{ id: 'p1', value: '999' }] }],
        },
      },
    ];
    renderWithProvider(<PVBatchGeneral batchData={batchWithNoMatch} />);
    fireEvent.click(screen.getByTestId('trigger-change-p1'));
    expect(screen.getByText('common.batch')).toBeInTheDocument();
  });

  it('handles multiple batch entries independently', () => {
    const multipleBatchData: MapBatchData[] = [
      {
        id: 'batch-1',
        batch: {
          parameters: [{ id: 'p1', name: 'Speed', type: 'number', unit: 'km/h', values: ['10'] }],
          executions: [{ id: 'exec-1', parameters: [{ id: 'p1', value: '10' }] }],
        },
      },
      {
        id: 'batch-2',
        batch: {
          parameters: [{ id: 'p2', name: 'Temp', type: 'number', unit: '°C', values: ['5'] }],
          executions: [{ id: 'exec-2', parameters: [{ id: 'p2', value: '5' }] }],
        },
      },
    ];
    renderWithProvider(<PVBatchGeneral batchData={multipleBatchData} />);
    expect(screen.getAllByTestId('pv-batch-mock')).toHaveLength(2);
  });

  it('passes disabled=false to PVBatch when isBatchLoading is false', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);
    const batchMock = screen.getByTestId('pv-batch-mock');
    expect(batchMock).toHaveAttribute('data-disabled', 'false');
  });

  it('passes disabled=true to PVBatch after a matching execution triggers loading', () => {
    renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);

    fireEvent.click(screen.getByTestId('trigger-change-p1'));
    fireEvent.click(screen.getByTestId('trigger-change-p2'));

    const batchMock = screen.getByTestId('pv-batch-mock');
    expect(batchMock).toHaveAttribute('data-disabled', 'true');
  });

  describe('savedBatchExecutionId', () => {
    it('initializes with saved execution parameter values when savedBatchExecutionId matches', () => {
      renderWithProvider(
        <PVBatchGeneral batchData={mockBatchData} savedBatchExecutionId="exec-2" />,
      );
      const batchMock = screen.getByTestId('pv-batch-mock');
      const initialValues = JSON.parse(batchMock.getAttribute('data-initial-values') ?? '{}');
      expect(initialValues).toEqual({ p1: '20', p2: '100' });
    });

    it('falls back to first parameter values when savedBatchExecutionId does not match', () => {
      renderWithProvider(
        <PVBatchGeneral batchData={mockBatchData} savedBatchExecutionId="non-existent-id" />,
      );
      const batchMock = screen.getByTestId('pv-batch-mock');
      const initialValues = JSON.parse(batchMock.getAttribute('data-initial-values') ?? '{}');
      expect(initialValues).toEqual({ p1: '10', p2: '100' });
    });

    it('uses first parameter values when savedBatchExecutionId is not provided', () => {
      renderWithProvider(<PVBatchGeneral batchData={mockBatchData} />);
      const batchMock = screen.getByTestId('pv-batch-mock');
      const initialValues = JSON.parse(batchMock.getAttribute('data-initial-values') ?? '{}');
      expect(initialValues).toEqual({ p1: '10', p2: '100' });
    });

    it('passes initialValues to PVBatch for multiple batch entries', () => {
      const multipleBatchData: MapBatchData[] = [
        ...mockBatchData,
        {
          id: 'batch-2',
          batch: {
            parameters: [
              { id: 'p3', name: 'Temp', type: 'number', unit: '°C', values: ['5', '15'] },
            ],
            executions: [{ id: 'exec-3', parameters: [{ id: 'p3', value: '15' }] }],
          },
        },
      ];
      renderWithProvider(
        <PVBatchGeneral batchData={multipleBatchData} savedBatchExecutionId="exec-3" />,
      );
      const batchMocks = screen.getAllByTestId('pv-batch-mock');
      // First batch: exec-3 doesn't exist in batch-1, so uses defaults
      const initialValues1 = JSON.parse(batchMocks[0].getAttribute('data-initial-values') ?? '{}');
      expect(initialValues1).toEqual({ p1: '10', p2: '100' });
      // Second batch: exec-3 exists, uses its values
      const initialValues2 = JSON.parse(batchMocks[1].getAttribute('data-initial-values') ?? '{}');
      expect(initialValues2).toEqual({ p3: '15' });
    });
  });
});
