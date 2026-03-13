// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import ExportDataForm from '../../../../src/components/ExportPlots/ExportDataForm';
import { PLOT_EXPORT_DATA_FORMAT, PlotExportFormData } from '../../../../src/utils/exportPlots';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'domains.plots.export.dataFormat': 'Formato de datos',
      };
      return translations[key] ?? key;
    },
  }),
}));

// Mock PVRadioGroup
jest.mock('../../../../src/components/Forms/PVRadioGroup', () => {
  function PVRadioGroupMock({
    name,
    label,
    options,
    rules,
  }: {
    readonly name: string;
    readonly label: string;
    readonly options: Array<{ label: string; value: string }>;
    readonly rules: { required: boolean };
  }) {
    return (
      <div data-testid="pv-radio-group">
        <label htmlFor={name}>{label}</label>
        <div data-testid="radio-options">
          {options.map((option) => (
            <div key={option.value} data-testid={`option-${option.value}`}>
              <input
                type="radio"
                id={`${name}-${option.value}`}
                name={name}
                value={option.value}
                required={rules.required}
              />
              <label htmlFor={`${name}-${option.value}`}>{option.label}</label>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return PVRadioGroupMock;
});

function ExportDataFormWrapper() {
  const { control } = useForm<PlotExportFormData>({
    defaultValues: {
      format: PLOT_EXPORT_DATA_FORMAT.JSON,
    },
  });

  return <ExportDataForm control={control} />;
}

describe('ExportDataForm Component', () => {
  test('should render the radio group with correct label', () => {
    render(<ExportDataFormWrapper />);

    expect(screen.getByText('Formato de datos')).toBeInTheDocument();
    expect(screen.getByTestId('pv-radio-group')).toBeInTheDocument();
  });

  test('should render all data format options', () => {
    render(<ExportDataFormWrapper />);

    expect(screen.getByTestId('option-csv')).toBeInTheDocument();
    expect(screen.getByLabelText('CSV')).toBeInTheDocument();

    expect(screen.getByTestId('option-json')).toBeInTheDocument();
    expect(screen.getByLabelText('JSON')).toBeInTheDocument();

    expect(screen.getByTestId('option-xml')).toBeInTheDocument();
    expect(screen.getByLabelText('XML')).toBeInTheDocument();
  });

  test('should set format field as required', () => {
    render(<ExportDataFormWrapper />);

    const radioInputs = screen.getAllByRole('radio');
    radioInputs.forEach((input) => {
      expect(input).toBeRequired();
    });
  });

  test('should pass correct options to PVRadioGroup', () => {
    render(<ExportDataFormWrapper />);

    const radioOptions = screen.getByTestId('radio-options');
    const options = radioOptions.querySelectorAll('[data-testid^="option-"]');

    expect(options).toHaveLength(3);
    expect(screen.getByTestId('option-csv')).toBeInTheDocument();
    expect(screen.getByTestId('option-json')).toBeInTheDocument();
    expect(screen.getByTestId('option-xml')).toBeInTheDocument();
  });

  test('should render with correct name attribute', () => {
    render(<ExportDataFormWrapper />);

    const radioInputs = screen.getAllByRole('radio');
    radioInputs.forEach((input) => {
      expect(input).toHaveAttribute('name', 'format');
    });
  });
});
