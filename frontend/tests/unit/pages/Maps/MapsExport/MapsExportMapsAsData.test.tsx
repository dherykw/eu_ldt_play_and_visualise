// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import MapsExportMapAsData from '../../../../../src/pages/Maps/MapsExport/MapsExportMapAsData';
import { DATA_TYPE, MapsExportFormData } from '../../../../../src/utils/mapsExportConst';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

function TestWrapper() {
  const { control } = useForm<MapsExportFormData>({
    defaultValues: {
      format: DATA_TYPE.GEOJSON,
    },
  });

  return <MapsExportMapAsData control={control} />;
}

describe('MapsExportMapAsData', () => {
  it('It should render correctly with only the "GeoJSON" option selected.', () => {
    render(<TestWrapper />);

    const radioGroup = screen.getByRole('radiogroup', {
      name: 'domains.maps.export.format',
    });
    expect(radioGroup).toBeInTheDocument();

    const geojsonOption = screen.getByLabelText(DATA_TYPE.GEOJSON);
    expect(geojsonOption).toBeInTheDocument();

    expect(geojsonOption).toBeChecked();

    const allRadioOptions = screen.getAllByRole('radio');
    expect(allRadioOptions).toHaveLength(1);
  });
});
