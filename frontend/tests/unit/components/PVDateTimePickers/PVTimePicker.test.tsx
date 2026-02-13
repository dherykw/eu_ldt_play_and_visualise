// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import dayjs from 'dayjs';
import { Control, Controller, UseFormTrigger } from 'react-hook-form';
import PVTimePicker from '../../../../src/components/PVTimePicker/PVTimePicker';

jest.mock('@mui/x-date-pickers/LocalizationProvider', () => ({
  LocalizationProvider: ({ children }: { readonly children: React.ReactNode }) => (
    <div data-testid="localization-provider">{children}</div>
  ),
}));

jest.mock('@mui/x-date-pickers/AdapterDayjs', () => ({
  AdapterDayjs: jest.fn(),
}));

jest.mock('@mui/x-date-pickers/TimePicker', () => ({
  TimePicker: jest.fn(
    ({
      label,
      value,
      onChange,
      onClose,
      disabled,
      ampm,
      slotProps,
    }: {
      label: string;
      value: dayjs.Dayjs | null;
      onChange: (val: dayjs.Dayjs | null) => void;
      onClose?: () => void;
      disabled?: boolean;
      ampm?: boolean;
      slotProps?: { textField: { error: boolean; helperText: string } };
    }) => (
      <div data-testid="mui-timepicker">
        <span data-testid="picker-label">{label}</span>
        <span data-testid="picker-value">{value ? value.toISOString() : 'null'}</span>
        <span data-testid="picker-disabled">{disabled ? 'true' : 'false'}</span>
        <span data-testid="picker-ampm">{ampm ? 'true' : 'false'}</span>
        {slotProps?.textField?.error && <span data-testid="picker-error">Error Active</span>}
        <button
          type="button"
          data-testid="trigger-change"
          onClick={() => {
            onChange(dayjs('2025-01-02T12:30:00.000Z'));
            if (onClose) onClose();
          }}
        >
          Change Time
        </button>
        <button
          type="button"
          data-testid="trigger-clear"
          onClick={() => {
            onChange(null);
            if (onClose) onClose();
          }}
        >
          Clear Time
        </button>
      </div>
    ),
  ),
}));

jest.mock('react-hook-form', () => ({
  Controller: jest.fn(),
}));

interface FormValues {
  testTime: string | null;
}

describe('PVTimePicker', () => {
  const mockControl = {} as Control<FormValues>;
  const mockTrigger = jest.fn() as unknown as UseFormTrigger<FormValues>;
  const mockOnChange = jest.fn();
  const mockOnBlur = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (Controller as jest.Mock).mockImplementation(({ render: renderProp }) =>
      renderProp({
        field: {
          onChange: mockOnChange,
          onBlur: mockOnBlur,
          value: '2025-01-01T10:00:00.000Z',
          ref: jest.fn(),
        },
        fieldState: { error: null },
      }),
    );
  });

  it('renders correctly with basic props', () => {
    render(<PVTimePicker name="testTime" control={mockControl} label="Test Time" />);

    expect(screen.getByTestId('localization-provider')).toBeInTheDocument();
    expect(screen.getByTestId('mui-timepicker')).toBeInTheDocument();
    expect(screen.getByTestId('picker-label')).toHaveTextContent('Test Time');
    expect(screen.getByTestId('picker-value')).toHaveTextContent('2025-01-01T10:00:00.000Z');
    expect(screen.getByTestId('picker-disabled')).toHaveTextContent('false');
    expect(screen.getByTestId('picker-ampm')).toHaveTextContent('false');
  });

  it('handles null value correctly', () => {
    (Controller as jest.Mock).mockImplementation(({ render: renderProp }) =>
      renderProp({
        field: {
          onChange: mockOnChange,
          onBlur: mockOnBlur,
          value: null,
          ref: jest.fn(),
        },
        fieldState: { error: null },
      }),
    );

    render(<PVTimePicker name="testTime" control={mockControl} label="Test Time" />);
    expect(screen.getByTestId('picker-value')).toHaveTextContent('null');
  });

  it('passes disabled and ampm props correctly', () => {
    render(<PVTimePicker name="testTime" control={mockControl} label="Test Time" disabled ampm />);
    expect(screen.getByTestId('picker-disabled')).toHaveTextContent('true');
    expect(screen.getByTestId('picker-ampm')).toHaveTextContent('true');
  });

  it('calls onChange with ISO string when time changes', () => {
    render(
      <PVTimePicker
        name="testTime"
        control={mockControl}
        label="Test Time"
        referenceDate="2025-01-02T00:00:00.000Z"
      />,
    );

    const btn = screen.getByTestId('trigger-change');
    fireEvent.click(btn);

    expect(mockOnChange).toHaveBeenCalledWith('2025-01-02T12:30:00.000Z');
  });

  it('calls onChange with null when cleared', () => {
    render(<PVTimePicker name="testTime" control={mockControl} label="Test Time" />);

    const btn = screen.getByTestId('trigger-clear');
    fireEvent.click(btn);

    expect(mockOnChange).toHaveBeenCalledWith(null);
  });

  it('calls trigger when provided and time changes', () => {
    render(
      <PVTimePicker
        name="testTime"
        control={mockControl}
        label="Test Time"
        trigger={mockTrigger}
      />,
    );

    const btn = screen.getByTestId('trigger-change');
    fireEvent.click(btn);

    expect(mockTrigger).toHaveBeenCalledWith('testTime');
  });

  it('displays error state correctly', () => {
    (Controller as jest.Mock).mockImplementation(({ render: renderProp }) =>
      renderProp({
        field: {
          onChange: mockOnChange,
          onBlur: mockOnBlur,
          value: null,
          ref: jest.fn(),
        },
        fieldState: { error: { message: 'Invalid time' } },
      }),
    );

    render(<PVTimePicker name="testTime" control={mockControl} label="Test Time" />);
    expect(screen.getByTestId('picker-error')).toBeInTheDocument();
  });
});
