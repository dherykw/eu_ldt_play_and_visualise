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
    disabled,
  }: {
    readonly 'aria-label'?: string;
    readonly 'data-testid'?: string;
    readonly onChange: (event: Event, value: number) => void;
    readonly value: number;
    readonly min?: number;
    readonly max?: number;
    readonly disabled?: boolean;
  }) {
    return (
      <input
        type="range"
        aria-label={ariaLabel}
        data-testid={dataTestId}
        value={value}
        min={min ?? 0}
        max={max ?? 100}
        disabled={disabled}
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

  it('does not call onChange on mount (initial render)', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
    expect(mockOnChange).not.toHaveBeenCalled();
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

  it('renders sliders as disabled when disabled prop is true', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} disabled={true} />);
    const slider1 = screen.getByTestId('pv-batch-slider-param-1');
    const slider2 = screen.getByTestId('pv-batch-slider-param-2');
    expect(slider1).toBeDisabled();
    expect(slider2).toBeDisabled();
  });

  it('renders sliders as enabled when disabled prop is false', () => {
    render(<PVBatch parameters={mockParameters} onChange={mockOnChange} disabled={false} />);
    const slider1 = screen.getByTestId('pv-batch-slider-param-1');
    const slider2 = screen.getByTestId('pv-batch-slider-param-2');
    expect(slider1).not.toBeDisabled();
    expect(slider2).not.toBeDisabled();
  });

  describe('initialValues prop', () => {
    it('sets slider to the correct initial index when initialValues is provided', () => {
      render(
        <PVBatch
          parameters={mockParameters}
          onChange={mockOnChange}
          initialValues={{ 'param-1': '20', 'param-2': '2' }}
        />,
      );
      expect(screen.getByTestId('pv-batch-value-param-1')).toHaveTextContent('Temperature: 20 °C');
      expect(screen.getByTestId('pv-batch-value-param-2')).toHaveTextContent('Pressure: 2 bar');
    });

    it('falls back to index 0 when initialValue is not found in parameter values', () => {
      render(
        <PVBatch
          parameters={mockParameters}
          onChange={mockOnChange}
          initialValues={{ 'param-1': '999' }}
        />,
      );
      expect(screen.getByTestId('pv-batch-value-param-1')).toHaveTextContent('Temperature: 10 °C');
    });

    it('falls back to index 0 when initialValues does not contain a parameter id', () => {
      render(
        <PVBatch
          parameters={mockParameters}
          onChange={mockOnChange}
          initialValues={{ 'param-1': '30' }}
        />,
      );
      expect(screen.getByTestId('pv-batch-value-param-1')).toHaveTextContent('Temperature: 30 °C');
      expect(screen.getByTestId('pv-batch-value-param-2')).toHaveTextContent('Pressure: 1 bar');
    });

    it('sets correct slider input value when initialValues is provided', () => {
      render(
        <PVBatch
          parameters={mockParameters}
          onChange={mockOnChange}
          initialValues={{ 'param-1': '30' }}
        />,
      );
      const slider = screen.getByTestId('pv-batch-slider-param-1');
      expect(slider).toHaveValue('2'); // '30' is at index 2
    });

    it('renders with default index 0 when initialValues is undefined', () => {
      render(<PVBatch parameters={mockParameters} onChange={mockOnChange} />);
      expect(screen.getByTestId('pv-batch-value-param-1')).toHaveTextContent('Temperature: 10 °C');
      const slider = screen.getByTestId('pv-batch-slider-param-1');
      expect(slider).toHaveValue('0');
    });
  });
});
