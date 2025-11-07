// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MapsExport from '../../../../../src/pages/Maps/MapsExport/MapsExport.js';
import {
  IMAGE_TYPE,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../../../../../src/utils/mapsExportConst.js';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock(
  '../../../../../src/pages/Maps/MapsExport/MapsExportMapAsImage',
  () =>
    // eslint-disable-next-line implicit-arrow-linebreak
    function MockedMapsExportMapAsImage() {
      return <div data-testid="maps-export-map-as-image" />;
    },
);

jest.mock(
  '../../../../../src/pages/Maps/MapsExport/MapsExportMapAsData',
  () =>
    // eslint-disable-next-line implicit-arrow-linebreak
    function MockedMapsExportMapAsData() {
      return <div data-testid="maps-export-map-as-data" />;
    },
);

const mockHandleSubmit = jest.fn((callback) => (event: { preventDefault: () => void }) => {
  event.preventDefault();
  callback({
    format: IMAGE_TYPE.PNG,
    ratio: RATIO_TYPE.ORIGINAL,
    resolution: RESOLUTION_TYPE.ONEX,
    addLegend: false,
  });
});

jest.mock('react-hook-form', () => ({
  ...jest.requireActual('react-hook-form'),
  useForm: () => ({
    handleSubmit: mockHandleSubmit,
    control: {},
    setValue: jest.fn(),
    getValues: jest.fn(),
  }),
}));

describe('MapsExport', () => {
  beforeEach(() => {
    mockHandleSubmit.mockClear();
  });

  it('renders correctly and shows the image tab by default', () => {
    render(<MapsExport onSubmit={jest.fn()} />);

    const imageTabButton = screen.getByRole('button', { name: 'domains.maps.export.image' });
    const dataTabButton = screen.getByRole('button', { name: 'domains.maps.export.data' });

    expect(imageTabButton).toBeInTheDocument();
    expect(dataTabButton).toBeInTheDocument();
    expect(imageTabButton).toHaveStyle('font-weight: 500');
    expect(dataTabButton).not.toHaveStyle('font-weight: 700');
    expect(screen.getByTestId('maps-export-map-as-image')).toBeInTheDocument();
    expect(screen.queryByTestId('maps-export-map-as-data')).not.toBeInTheDocument();
  });

  it('switches to the data tab on click and back', async () => {
    const user = userEvent.setup();
    render(<MapsExport onSubmit={jest.fn()} />);

    const imageTabButton = screen.getByRole('button', { name: 'domains.maps.export.image' });
    const dataTabButton = screen.getByRole('button', { name: 'domains.maps.export.data' });

    expect(imageTabButton).toHaveStyle('font-weight: 500');
    expect(dataTabButton).toHaveStyle('font-weight: 500');

    await user.click(dataTabButton);

    expect(dataTabButton).toHaveStyle('font-weight: 500');
    expect(imageTabButton).toHaveStyle('font-weight: 500');
    expect(screen.queryByTestId('maps-export-map-as-image')).not.toBeInTheDocument();
    expect(screen.queryByTestId('maps-export-map-as-data')).toBeInTheDocument();

    await user.click(imageTabButton);

    expect(imageTabButton).toHaveStyle('font-weight: 500');
    expect(dataTabButton).toHaveStyle('font-weight: 500');
    expect(screen.getByTestId('maps-export-map-as-image')).toBeInTheDocument();
    expect(screen.queryByTestId('maps-export-map-as-data')).not.toBeInTheDocument();
  });

  it('calls onSubmit with the form data when the form is submitted', async () => {
    const onSubmitMock = jest.fn();
    render(<MapsExport onSubmit={onSubmitMock} />);

    const form = screen.getByTestId('map-export-form');
    fireEvent.submit(form);

    await waitFor(() => {
      expect(onSubmitMock).toHaveBeenCalledTimes(1);
      expect(onSubmitMock).toHaveBeenCalledWith({
        format: IMAGE_TYPE.PNG,
        ratio: RATIO_TYPE.ORIGINAL,
        resolution: RESOLUTION_TYPE.ONEX,
        addLegend: false,
      });
    });
  });
});
