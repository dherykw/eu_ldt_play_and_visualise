// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render, screen, fireEvent } from '@testing-library/react';
import dayjs from 'dayjs';
import InstancesDatePickerField from '../../../../../src/pages/Instances/components/InstancesDatePickerField';

describe('InstancesDatePickerField Component', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const getDateInput = (labelText: string) => {
    const label = screen.getByText((content, element) => {
      return element?.tagName === 'LABEL' && content.includes(labelText);
    });
    const inputId = label.getAttribute('for');
    if (!inputId) {
      throw new Error(`No 'for' attribute found on label: ${labelText}`);
    }
    const input = document.getElementById(inputId) as HTMLInputElement;
    if (!input) {
      throw new Error(`No input found with id: ${inputId}`);
    }
    return input;
  };

  it('should render without crashing', () => {
    render(<InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} />);
    expect(getDateInput('Test Date')).toBeInTheDocument();
  });

  it('should display the provided label', () => {
    render(<InstancesDatePickerField label="Custom Label" value={null} onChange={mockOnChange} />);
    expect(screen.getByText('Custom Label')).toBeInTheDocument();
  });

  it('should display the provided value', () => {
    const testDate = dayjs('2025-01-15');
    render(<InstancesDatePickerField label="Test Date" value={testDate} onChange={mockOnChange} />);
    const input = getDateInput('Test Date');
    expect(input).toHaveValue('15/01/2025');
  });

  it('should call onChange when date is changed', () => {
    render(<InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} />);
    const input = getDateInput('Test Date');
    fireEvent.change(input, { target: { value: '20/01/2025' } });
    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should display error message when error prop is provided', () => {
    const errorMessage = 'This field is required';
    render(
      <InstancesDatePickerField
        label="Test Date"
        value={null}
        onChange={mockOnChange}
        error={errorMessage}
      />,
    );
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('should mark input as error state when error prop is provided', () => {
    render(
      <InstancesDatePickerField
        label="Test Date"
        value={null}
        onChange={mockOnChange}
        error="Error message"
      />,
    );
    const input = getDateInput('Test Date');
    expect(input).toBeInvalid();
  });

  it('should not display error when error prop is empty string', () => {
    render(
      <InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} error="" />,
    );
    const errorText = screen.queryByText(/required_field|error/i);
    expect(errorText).not.toBeInTheDocument();
  });

  it('should apply minDate constraint when provided', () => {
    const minDate = dayjs('2025-01-10');
    const { container } = render(
      <InstancesDatePickerField
        label="Test Date"
        value={null}
        onChange={mockOnChange}
        minDate={minDate}
      />,
    );
    expect(getDateInput('Test Date')).toBeInTheDocument();
    const datePickerInput = container.querySelector('.MuiPickersInputBase-root');
    expect(datePickerInput).toBeInTheDocument();
  });

  it('should mark field as required by default', () => {
    render(<InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} />);
    const input = getDateInput('Test Date');
    expect(input).toBeRequired();
  });

  it('should mark field as not required when required is false', () => {
    render(
      <InstancesDatePickerField
        label="Test Date"
        value={null}
        onChange={mockOnChange}
        required={false}
      />,
    );
    const input = getDateInput('Test Date');
    expect(input).not.toBeRequired();
  });

  it('should handle null value correctly', () => {
    render(<InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} />);
    const input = getDateInput('Test Date');
    expect(input).toHaveValue('');
  });

  it('should update value when onChange is triggered with a new date', () => {
    const { rerender } = render(
      <InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} />,
    );
    const input = getDateInput('Test Date');
    fireEvent.change(input, { target: { value: '25/01/2025' } });

    const newDate = dayjs('2025-01-25');
    rerender(
      <InstancesDatePickerField label="Test Date" value={newDate} onChange={mockOnChange} />,
    );
    expect(input).toHaveValue('25/01/2025');
  });

  it('should have correct width styling', () => {
    const { container } = render(
      <InstancesDatePickerField label="Test Date" value={null} onChange={mockOnChange} />,
    );
    const box = container.firstChild as HTMLElement;
    expect(box).toHaveStyle({ width: '318px' });
  });
});
