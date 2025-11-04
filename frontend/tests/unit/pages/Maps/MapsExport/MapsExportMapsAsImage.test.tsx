// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import MapsExportMapAsImage from '../../../../../src/pages/Maps/MapsExport/MapsExportMapAsImage';
import {
  IMAGE_TYPE,
  MapsExportFormData,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../../../../../src/utils/mapsExportConst';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

function TestWrapper() {
  const { control, setValue, getValues } = useForm<MapsExportFormData>({
    defaultValues: {
      format: IMAGE_TYPE.PNG,
      ratio: RATIO_TYPE.SIXTEEN,
      resolution: RESOLUTION_TYPE.ONEX,
      addLegend: false,
      height: undefined,
      width: undefined,
    },
  });

  return <MapsExportMapAsImage control={control} setValue={setValue} getValues={getValues} />;
}

describe('MapsExportMapAsImage', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  beforeEach(() => {
    Object.defineProperty(globalThis.window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1920,
    });
    Object.defineProperty(globalThis.window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 1080,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis.window, 'innerWidth', {
      writable: true,
      value: originalInnerWidth,
    });
    Object.defineProperty(globalThis.window, 'innerHeight', {
      writable: true,
      value: originalInnerHeight,
    });
    jest.clearAllMocks();
  });

  it('renders all required fields correctly', () => {
    render(<TestWrapper />);

    expect(
      screen.getByRole('radiogroup', { name: 'domains.maps.export.format' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'domains.maps.export.ratio' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'domains.maps.export.resolution' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'domains.maps.export.legend' }),
    ).toBeInTheDocument();

    expect(screen.queryByLabelText('domains.maps.export.height')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('domains.maps.export.width')).not.toBeInTheDocument();
  });

  it('shows width and height fields when "Free" ratio is selected', async () => {
    render(<TestWrapper />);

    const freeRatioOption = screen.getByLabelText(RATIO_TYPE.FREE);
    await act(async () => {
      await userEvent.click(freeRatioOption);
    });

    await waitFor(() => {
      expect(screen.getByLabelText('domains.maps.export.height')).toBeInTheDocument();
      expect(screen.getByLabelText('domains.maps.export.width')).toBeInTheDocument();
    });
  });

  it('hides width and height fields when a ratio other than "Free" is selected', async () => {
    render(<TestWrapper />);
    const user = userEvent.setup();

    const freeRatioOption = screen.getByLabelText(RATIO_TYPE.FREE);
    await act(async () => {
      await user.click(freeRatioOption);
    });

    await waitFor(() => {
      expect(screen.getByLabelText('domains.maps.export.height')).toBeInTheDocument();
      expect(screen.getByLabelText('domains.maps.export.width')).toBeInTheDocument();
    });

    const sixteenNineRatioOption = screen.getByLabelText(RATIO_TYPE.SIXTEEN);
    await act(async () => {
      await user.click(sixteenNineRatioOption);
    });

    expect(screen.queryByLabelText('domains.maps.export.height')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('domains.maps.export.width')).not.toBeInTheDocument();
  });

  it('updates width when height is changed with "Free" ratio', async () => {
    render(<TestWrapper />);
    const user = userEvent.setup();

    const freeRatioOption = screen.getByLabelText(RATIO_TYPE.FREE);
    await act(async () => {
      await user.click(freeRatioOption);
    });

    const heightInput = screen.getByLabelText('domains.maps.export.height');
    const widthInput = screen.getByLabelText('domains.maps.export.width');

    await user.type(heightInput, '540');
    await waitFor(() => {
      expect(widthInput).toHaveValue(960);
    });
  });

  it('updates height when width is changed with "Free" ratio', async () => {
    render(<TestWrapper />);
    const user = userEvent.setup();

    const freeRatioOption = screen.getByLabelText(RATIO_TYPE.FREE);
    await act(async () => {
      await user.click(freeRatioOption);
    });

    const heightInput = screen.getByLabelText('domains.maps.export.height');
    const widthInput = screen.getByLabelText('domains.maps.export.width');

    await user.type(widthInput, '1280');
    await waitFor(() => {
      expect(heightInput).toHaveValue(720);
    });
  });

  it('does not update fields for invalid input', async () => {
    render(<TestWrapper />);
    const user = userEvent.setup();

    const freeRatioOption = screen.getByLabelText(RATIO_TYPE.FREE);
    await act(async () => {
      await user.click(freeRatioOption);
    });

    const heightInput = screen.getByLabelText('domains.maps.export.height');
    const widthInput = screen.getByLabelText('domains.maps.export.width');

    await user.type(heightInput, 'abc');
    await waitFor(() => {
      expect(widthInput).toHaveValue(null);
    });

    await user.type(widthInput, '0');
    await waitFor(() => {
      expect(heightInput).toHaveValue(null);
    });
  });
});
