// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorMessageInline from '../../../src/components/ErrorMessageInline';
import { MapError } from '../../../src/components/Maps/maps.interfaces';
import { CustomError } from '../../../src/services/api/IApiService';

describe('ErrorMessageInline', () => {
  it('renders null when no errors are provided', () => {
    const { container } = render(<ErrorMessageInline errors={[]} displayMessage="Test message" />);
    expect(container.firstChild).toBeNull();
  });

  it('renders the display message and tooltip with error message when errors are present', async () => {
    const mockError: MapError = {
      id: 'test-error',
      type: 'map',
      error: new CustomError('Detailed error message', 'TEST_ERROR_CODE'),
    };
    const displayMessage = 'Something went wrong';

    render(<ErrorMessageInline errors={[mockError]} displayMessage={displayMessage} />);

    expect(screen.getByText(displayMessage)).toBeInTheDocument();
    expect(screen.getByTestId('error-message-inline')).toBeInTheDocument();

    // Hover over the info icon to reveal the tooltip
    await act(async () => {
      await userEvent.hover(screen.getByTestId('error-message-inline').querySelector('button')!);
    });
    expect(await screen.findByText('Detailed error message')).toBeInTheDocument();
  });

  it('renders null when errors is undefined', () => {
    const { container } = render(
      <ErrorMessageInline
        errors={undefined as unknown as MapError[]}
        displayMessage="Test message"
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders null when errors is null', () => {
    const { container } = render(
      <ErrorMessageInline errors={null as unknown as MapError[]} displayMessage="Test message" />,
    );
    expect(container.firstChild).toBeNull();
  });
});
