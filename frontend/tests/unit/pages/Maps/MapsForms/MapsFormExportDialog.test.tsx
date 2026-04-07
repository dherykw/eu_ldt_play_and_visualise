// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import { MapsFormExportDialog } from '../../../../../src/pages/Maps/MapsForms/MapsFormExportDialog';

describe('MapsFormExportDialog', () => {
  const mockOnSubmit = jest.fn();
  const mockOnClose = jest.fn();

  it('should render export button enabled when not exporting', () => {
    render(
      <MapsFormExportDialog
        isOpen={true}
        isExporting={false}
        exportError={null}
        onSubmit={mockOnSubmit}
        onClose={mockOnClose}
      />,
    );

    expect(screen.getByText('domains.maps.export.name')).not.toBeDisabled();
  });

  it('should render exporting button disabled when exporting', () => {
    render(
      <MapsFormExportDialog
        isOpen={true}
        isExporting={true}
        exportError={null}
        onSubmit={mockOnSubmit}
        onClose={mockOnClose}
      />,
    );

    expect(screen.getByText('domains.maps.export.exporting')).toBeDisabled();
  });
});
