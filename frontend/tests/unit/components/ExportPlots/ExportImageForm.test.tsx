// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { useForm } from 'react-hook-form';
import ExportImageForm from '../../../../src/components/ExportPlots/ExportImageForm';
import { PLOT_EXPORT_IMAGE_FORMAT, PlotExportFormData } from '../../../../src/utils/exportPlots';

type WrapperProps = Partial<{
  validateRatio: (value: number, fieldName: 'width' | 'height') => true | string;
  handleWidthChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleHeightChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onTriggerReady?: (trigger: () => Promise<boolean>) => void;
}>;

function ExportImageFormWrapper({
  validateRatio = () => true,
  handleWidthChange = () => {},
  handleHeightChange = () => {},
  onTriggerReady,
}: Readonly<WrapperProps>) {
  const { control, trigger } = useForm<PlotExportFormData>({
    defaultValues: {
      format: PLOT_EXPORT_IMAGE_FORMAT.PNG,
      width: 800,
      height: 600,
    },
  });

  React.useEffect(() => {
    if (onTriggerReady) {
      onTriggerReady(() => trigger());
    }
  }, [onTriggerReady, trigger]);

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

    expect(
      screen.getByRole('radiogroup', { name: /domains.plots.export.format/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('domains.plots.export.format')).toBeInTheDocument();
  });

  test('should render all image format options', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByLabelText('JPEG')).toBeInTheDocument();
    expect(screen.getByLabelText('SVG')).toBeInTheDocument();
    expect(screen.getByLabelText('PNG')).toBeInTheDocument();
  });

  test('should render width and height text fields', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByRole('spinbutton', { name: /width/i })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /height/i })).toBeInTheDocument();
  });

  test('should render ratio label', () => {
    render(<ExportImageFormWrapper />);

    expect(screen.getByText('domains.plots.export.ratio')).toBeInTheDocument();
  });

  test('should call handleWidthChange when width input changes', async () => {
    const user = userEvent.setup();
    const mockHandleWidthChange = jest.fn();

    render(<ExportImageFormWrapper handleWidthChange={mockHandleWidthChange} />);

    const widthInput = screen.getByRole('spinbutton', { name: /width/i });
    await user.type(widthInput, '1000');

    expect(mockHandleWidthChange).toHaveBeenCalled();
  });

  test('should call handleHeightChange when height input changes', async () => {
    const user = userEvent.setup();
    const mockHandleHeightChange = jest.fn();

    render(<ExportImageFormWrapper handleHeightChange={mockHandleHeightChange} />);

    const heightInput = screen.getByRole('spinbutton', { name: /height/i });
    await user.type(heightInput, '750');

    expect(mockHandleHeightChange).toHaveBeenCalled();
  });

  test('should render width and height inputs as number type', () => {
    render(<ExportImageFormWrapper />);

    const widthInput = screen.getByRole('spinbutton', { name: /width/i });
    const heightInput = screen.getByRole('spinbutton', { name: /height/i });

    expect(widthInput).toHaveAttribute('type', 'number');
    expect(heightInput).toHaveAttribute('type', 'number');
  });

  test('should have correct structure with format and dimensions sections', () => {
    render(<ExportImageFormWrapper />);

    expect(
      screen.getByRole('radiogroup', { name: /domains.plots.export.format/i }),
    ).toBeInTheDocument();

    expect(screen.getByText('domains.plots.export.ratio')).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /width/i })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /height/i })).toBeInTheDocument();
  });

  test('should pass validateRatio function to width field', () => {
    const mockValidateRatio = jest.fn((): true | string => true);

    render(<ExportImageFormWrapper validateRatio={mockValidateRatio} />);

    expect(screen.getByRole('spinbutton', { name: /width/i })).toBeInTheDocument();
  });

  test('should pass validateRatio function to height field', () => {
    const mockValidateRatio = jest.fn((): true | string => true);

    render(<ExportImageFormWrapper validateRatio={mockValidateRatio} />);

    expect(screen.getByRole('spinbutton', { name: /height/i })).toBeInTheDocument();
  });

  test('should render all required form elements', () => {
    render(<ExportImageFormWrapper />);

    expect(
      screen.getByRole('radiogroup', { name: /domains.plots.export.format/i }),
    ).toBeInTheDocument();

    const widthInput = screen.getByRole('spinbutton', { name: /width/i });
    const heightInput = screen.getByRole('spinbutton', { name: /height/i });

    expect(widthInput).toBeInTheDocument();
    expect(heightInput).toBeInTheDocument();
  });

  test('should validate width field when value changes', async () => {
    const user = userEvent.setup();
    const mockValidateRatio = jest.fn((): true => true);
    let triggerValidation!: () => Promise<boolean>;

    render(
      <ExportImageFormWrapper
        validateRatio={mockValidateRatio}
        onTriggerReady={(trigger) => {
          triggerValidation = trigger;
        }}
      />,
    );

    const widthInput = screen.getByRole('spinbutton', { name: /width/i });
    await user.clear(widthInput);
    await user.type(widthInput, '1000');

    await act(async () => {
      await triggerValidation();
    });

    expect(mockValidateRatio).toHaveBeenCalledWith(1000, 'width');
  });

  test('should validate height field when value changes', async () => {
    const user = userEvent.setup();
    const mockValidateRatio = jest.fn((): true => true);
    let triggerValidation!: () => Promise<boolean>;

    render(
      <ExportImageFormWrapper
        validateRatio={mockValidateRatio}
        onTriggerReady={(trigger) => {
          triggerValidation = trigger;
        }}
      />,
    );

    const heightInput = screen.getByRole('spinbutton', { name: /height/i });
    await user.clear(heightInput);
    await user.type(heightInput, '750');

    await act(async () => {
      await triggerValidation();
    });

    expect(mockValidateRatio).toHaveBeenCalledWith(750, 'height');
  });
});
