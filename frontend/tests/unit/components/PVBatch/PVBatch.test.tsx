// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import PVBatch, { PVBatchParameter } from '../../../../src/components/PVBatch/PVBatch';

jest.mock('../../../../src/components/PVSlider/PVSlider', () => {
  function PVSliderMock({
    'aria-label': ariaLabel,
    'data-testid': dataTestId,
    onChange,
    value,
    min,
    max,
  }: {
    readonly 'aria-label'?: string;
    readonly 'data-testid'?: string;
    readonly onChange: (event: Event, value: number) => void;
    readonly value: number;
    readonly min?: number;
    readonly max?: number;
  }) {
    return (
      <input
        type="range"
        aria-label={ariaLabel}
        data-testid={dataTestId}
        value={value}
        min={min ?? 0}
        max={max ?? 100}
        onChange={(e) => onChange(e.nativeEvent, Number(e.target.value))}
      />
    );
  }
  return PVSliderMock;
});

const mockParameters: PVBatchParameter[] = [
  {
    id: 'param-1',
    name: 'Temperature',
    type: 'number',
    unit: '°C',
    values: ['10', '20', '30'],
  },
  {
    id: 'param-2',
    name: 'Pressure',
    type: 'number',
    unit: 'bar',
    values: ['1', '2'],
  },
];

describe('PVBatch', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  it('renders without crashing with empty parameters', () => {
    const { container } = render(<PVBatch parameters={[]} onChange={mockOnChange} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders one slider row per parameter', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
    expect(screen.getByTestId('pv-batch-slider-param-1')).toBeInTheDocument();
    expect(screen.getByTestId('pv-batch-slider-param-2')).toBeInTheDocument();
  });

  it('displays parameter name, initial value and unit', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
    expect(screen.getByTestId('pv-batch-value-param-1')).toHaveTextContent('Temperature: 10 °C');
    expect(screen.getByTestId('pv-batch-value-param-2')).toHaveTextContent('Pressure: 1 bar');
  });

  it('calls onChange with initial value for each parameter on mount', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
    expect(mockOnChange).toHaveBeenCalledWith('param-1', '10');
    expect(mockOnChange).toHaveBeenCalledWith('param-2', '1');
  });

  it('updates displayed value and calls onChange when slider changes', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);

    const slider = screen.getByTestId('pv-batch-slider-param-1');
    fireEvent.change(slider, { target: { value: '1' } });

    expect(screen.getByTestId('pv-batch-value-param-1')).toHaveTextContent('Temperature: 20 °C');
    expect(mockOnChange).toHaveBeenCalledWith('param-1', '20');
  });

  it('renders correct aria-label for each slider', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
    expect(screen.getByRole('slider', { name: 'batch-slider-param-1' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'batch-slider-param-2' })).toBeInTheDocument();
  });

  it('renders sliders with correct max value based on number of parameter values', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
    const slider1 = screen.getByTestId('pv-batch-slider-param-1');
    const slider2 = screen.getByTestId('pv-batch-slider-param-2');
    expect(slider1).toHaveAttribute('max', '2'); // 3 values → max index = 2
    expect(slider2).toHaveAttribute('max', '1'); // 2 values → max index = 1
  });

  it('works without onChange prop', () => {
    expect(() => render(<PVBatch parameters={mockParameters} />)).not.toThrow();
  });
});
