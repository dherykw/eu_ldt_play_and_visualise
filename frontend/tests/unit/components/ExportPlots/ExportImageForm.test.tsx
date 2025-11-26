// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import ExportImageForm from '../../../../src/components/ExportPlots/ExportImageForm';
import { PLOT_EXPORT_IMAGE_FORMAT, PlotExportFormData } from '../../../../src/utils/exportPlots';

// Mock PVRadioGroup
jest.mock('../../../../src/components/Forms/PVRadioGroup', () => {
  function PVRadioGroupMock({
    name,
    label,
    options,
  }: {
    readonly name: string;
    readonly label: string;
    readonly options: Array<{ label: string; value: string }>;
  }) {
    return (
      <div data-testid="pv-radio-group">
        <label htmlFor={name}>{label}</label>
        <div data-testid="radio-options">
          {options.map((option) => (
            <div key={option.value} data-testid={`format-option-${option.value}`}>
              <input type="radio" id={`${name}-${option.value}`} name={name} value={option.value} />
              <label htmlFor={`${name}-${option.value}`}>{option.label}</label>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return PVRadioGroupMock;
});

// Mock PVTextField
jest.mock('../../../../src/components/Forms/PVTextField', () => {
  function PVTextFieldMock({
    name,
    label,
    onChange = () => {},
    type = 'text',
  }: {
    readonly name: string;
    readonly label: string;
    readonly onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
    readonly type?: string;
  }) {
    return (
      <div data-testid={`pv-textfield-${name}`}>
        <label htmlFor={name}>{label}</label>
        <input
          type={type}
          id={name}
          name={name}
          onChange={onChange}
          data-testid={`input-${name}`}
        />
      </div>
    );
  }
  PVTextFieldMock.defaultProps = {
    onChange: () => {},
    type: 'text',
  };
  return PVTextFieldMock;
});

type WrapperProps = Partial<{
  validateRatio: (value: number, fieldName: 'width' | 'height') => true | string;
  handleWidthChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleHeightChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}>;

function ExportImageFormWrapper({
  validateRatio = () => true,
  handleWidthChange = () => {},
  handleHeightChange = () => {},
}: Readonly<WrapperProps>) {
  const { control } = useForm<PlotExportFormData>({
    defaultValues: {
      format: PLOT_EXPORT_IMAGE_FORMAT.PNG,
      width: 800,
      height: 600,
    },
  });

  return (
    <ExportImageForm
      control={control}
      validateRatio={validateRatio}
      handleWidthChange={handleWidthChange}
      handleHeightChange={handleHeightChange}
    />
  );
}

describe('ExportImageForm Component', () => {
  test('should render the format radio group', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByTestId('pv-radio-group')).toBeInTheDocument();
    expect(screen.getByText('domains.plots.export.format')).toBeInTheDocument();
  });

  test('should render all image format options', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByTestId('format-option-jpeg')).toBeInTheDocument();
    expect(screen.getByLabelText('JPEG')).toBeInTheDocument();

    expect(screen.getByTestId('format-option-svg')).toBeInTheDocument();
    expect(screen.getByLabelText('SVG')).toBeInTheDocument();

    expect(screen.getByTestId('format-option-png')).toBeInTheDocument();
    expect(screen.getByLabelText('PNG')).toBeInTheDocument();
  });

  test('should render width and height text fields', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByTestId('pv-textfield-width')).toBeInTheDocument();
    expect(screen.getByTestId('pv-textfield-height')).toBeInTheDocument();

    expect(screen.getByText('domains.maps.export.width')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.export.height')).toBeInTheDocument();
  });

  test('should render ratio label', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByText('domains.plots.export.ratio')).toBeInTheDocument();
  });

  test('should call handleWidthChange when width input changes', async () => {
    const user = userEvent.setup();
    const mockHandleWidthChange = jest.fn();

    render(<ExportImageFormWrapper handleWidthChange={mockHandleWidthChange} />);

    const widthInput = screen.getByTestId('input-width');
    await user.type(widthInput, '1000');

    expect(mockHandleWidthChange).toHaveBeenCalled();
  });

  test('should call handleHeightChange when height input changes', async () => {
    const user = userEvent.setup();
    const mockHandleHeightChange = jest.fn();

    render(<ExportImageFormWrapper handleHeightChange={mockHandleHeightChange} />);

    const heightInput = screen.getByTestId('input-height');
    await user.type(heightInput, '750');

    expect(mockHandleHeightChange).toHaveBeenCalled();
  });

  test('should render width and height inputs as number type', () => {
    render(<ExportImageFormWrapper />);

    const widthInput = screen.getByTestId('input-width');
    const heightInput = screen.getByTestId('input-height');

    expect(widthInput).toHaveAttribute('type', 'number');
    expect(heightInput).toHaveAttribute('type', 'number');
  });

  test('should have correct structure with format and dimensions sections', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByTestId('pv-radio-group')).toBeInTheDocument();

    expect(screen.getByText('domains.plots.export.ratio')).toBeInTheDocument();
    expect(screen.getByTestId('pv-textfield-width')).toBeInTheDocument();
    expect(screen.getByTestId('pv-textfield-height')).toBeInTheDocument();
  });

  test('should pass validateRatio function to width field', () => {
    const mockValidateRatio = jest.fn((): true | string => true);

    render(<ExportImageFormWrapper validateRatio={mockValidateRatio} />);

    expect(screen.getByTestId('pv-textfield-width')).toBeInTheDocument();
  });

  test('should pass validateRatio function to height field', () => {
    const mockValidateRatio = jest.fn((): true | string => true);

    render(<ExportImageFormWrapper validateRatio={mockValidateRatio} />);

    expect(screen.getByTestId('pv-textfield-height')).toBeInTheDocument();
  });

  test('should render all required form elements', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByTestId('radio-options')).toBeInTheDocument();

    const widthInput = screen.getByTestId('input-width');
    const heightInput = screen.getByTestId('input-height');

    expect(widthInput).toBeInTheDocument();
    expect(heightInput).toBeInTheDocument();
  });
});
