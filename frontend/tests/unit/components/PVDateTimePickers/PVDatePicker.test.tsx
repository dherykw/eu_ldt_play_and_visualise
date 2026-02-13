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
import PVDatePicker from '../../../../src/components/PVDatePicker/PVDatePicker';

jest.mock('@mui/x-date-pickers/LocalizationProvider', () => ({
  LocalizationProvider: ({ children }: { readonly children: React.ReactNode }) => (
    <div data-testid="localization-provider">{children}</div>
  ),
}));

jest.mock('@mui/x-date-pickers/AdapterDayjs', () => ({
  AdapterDayjs: jest.fn(),
}));

jest.mock('@mui/x-date-pickers/DatePicker', () => ({
  DatePicker: jest.fn(
    ({
      label,
      value,
      onChange,
      onClose,
      disabled,
      slotProps,
    }: {
      label: string;
      value: dayjs.Dayjs | null;
      onChange: (val: dayjs.Dayjs | null) => void;
      onClose?: () => void;
      disabled?: boolean;
      slotProps?: { textField: { error: boolean; helperText: string } };
    }) => (
      <div data-testid="mui-datepicker">
        <span data-testid="picker-label">{label}</span>
        <span data-testid="picker-value">{value ? value.toISOString() : 'null'}</span>
        <span data-testid="picker-disabled">{disabled ? 'true' : 'false'}</span>
        {slotProps?.textField?.error && <span data-testid="picker-error">Error Active</span>}
        <button
          type="button"
          data-testid="trigger-change"
          onClick={() => {
            onChange(dayjs('2025-01-02T00:00:00.000Z'));
            if (onClose) onClose();
          }}
        >
          Change Date
        </button>
        <button
          type="button"
          data-testid="trigger-clear"
          onClick={() => {
            onChange(null);
            if (onClose) onClose();
          }}
        >
          Clear Date
        </button>
      </div>
    ),
  ),
}));

jest.mock('react-hook-form', () => ({
  Controller: jest.fn(),
}));

interface FormValues {
  testDate: string | null;
}

describe('PVDatePicker', () => {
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
          value: '2025-01-01T00:00:00.000Z',
          ref: jest.fn(),
        },
        fieldState: { error: null },
      }),
    );
  });

  it('renders correctly with basic props', () => {
    render(<PVDatePicker name="testDate" control={mockControl} label="Test Date" />);

    expect(screen.getByTestId('localization-provider')).toBeInTheDocument();
    expect(screen.getByTestId('mui-datepicker')).toBeInTheDocument();
    expect(screen.getByTestId('picker-label')).toHaveTextContent('Test Date');
    expect(screen.getByTestId('picker-value')).toHaveTextContent('2025-01-01T00:00:00.000Z');
    expect(screen.getByTestId('picker-disabled')).toHaveTextContent('false');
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

    render(<PVDatePicker name="testDate" control={mockControl} label="Test Date" />);
    expect(screen.getByTestId('picker-value')).toHaveTextContent('null');
  });

  it('passes disabled prop correctly', () => {
    render(<PVDatePicker name="testDate" control={mockControl} label="Test Date" disabled />);
    expect(screen.getByTestId('picker-disabled')).toHaveTextContent('true');
  });

  it('calls onChange with ISO string when date changes', () => {
    render(<PVDatePicker name="testDate" control={mockControl} label="Test Date" />);

    const btn = screen.getByTestId('trigger-change');
    fireEvent.click(btn);

    expect(mockOnChange).toHaveBeenCalledWith('2025-01-02T00:00:00.000Z');
  });

  it('calls onChange with null when cleared', () => {
    render(<PVDatePicker name="testDate" control={mockControl} label="Test Date" />);

    const btn = screen.getByTestId('trigger-clear');
    fireEvent.click(btn);

    expect(mockOnChange).toHaveBeenCalledWith(null);
  });

  it('calls trigger when provided and date changes', () => {
    render(
      <PVDatePicker
        name="testDate"
        control={mockControl}
        label="Test Date"
        trigger={mockTrigger}
      />,
    );

    const btn = screen.getByTestId('trigger-change');
    fireEvent.click(btn);

    expect(mockTrigger).toHaveBeenCalledWith('testDate');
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
        fieldState: { error: { message: 'Required field' } },
      }),
    );

    render(<PVDatePicker name="testDate" control={mockControl} label="Test Date" />);
    expect(screen.getByTestId('picker-error')).toBeInTheDocument();
  });
});
