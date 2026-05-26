// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MapBatchData } from '../../../../src/components/Maps/maps.interfaces';
import PVBatchGeneral from '../../../../src/components/PVBatchGeneral/PVBatchGeneral';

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
    const { container } = render(<PVBatchGeneral batchData={[]} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders the Accordion with "Batch" label', () => {
    render(<PVBatchGeneral batchData={mockBatchData} />);
    expect(screen.getByText('Batch')).toBeInTheDocument();
  });

  it('renders a PVBatch component for each batch entry', () => {
    render(<PVBatchGeneral batchData={mockBatchData} />);
    // Accordion may be collapsed — expand it first
    fireEvent.click(screen.getByText('Batch'));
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
    render(<PVBatchGeneral batchData={multipleBatchData} />);
    fireEvent.click(screen.getByText('Batch'));
    expect(screen.getAllByTestId('pv-batch-mock')).toHaveLength(2);
  });

  it('renders with empty batchData without crashing', () => {
    render(<PVBatchGeneral batchData={[]} />);
    expect(screen.getByText('Batch')).toBeInTheDocument();
  });

  it('logs the selected execution when a slider changes', () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    render(<PVBatchGeneral batchData={mockBatchData} />);
    fireEvent.click(screen.getByText('Batch'));

    fireEvent.click(screen.getByTestId('trigger-change-p1'));
    // Only p1 is set → no full match yet, selectedExecution is null
    expect(consoleSpy).toHaveBeenCalledWith('SELECTED EXECUTION', null);
  });

  it('updates selectedExecution to matching execution id when all params match', () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    render(<PVBatchGeneral batchData={mockBatchData} />);
    fireEvent.click(screen.getByText('Batch'));

    // Trigger both parameters to match exec-1
    fireEvent.click(screen.getByTestId('trigger-change-p1')); // p1 = '10'
    fireEvent.click(screen.getByTestId('trigger-change-p2')); // p2 = '100'

    expect(consoleSpy).toHaveBeenLastCalledWith('SELECTED EXECUTION', 'exec-1');
  });
});
