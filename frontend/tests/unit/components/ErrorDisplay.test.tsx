// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import ErrorDisplay from '../../../src/components/ErrorDisplay/ErrorDisplay';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('ErrorDisplay Component', () => {
  const mockReload = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(globalThis, 'location', {
      value: {
        reload: mockReload,
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders error message correctly', () => {
    const errorMessage = 'Test error message';
    render(<ErrorDisplay errorMessage={errorMessage} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  test('renders error icon', () => {
    const errorMessage = 'Test error';
    render(<ErrorDisplay errorMessage={errorMessage} />);

    const errorIcon = screen.getByTestId('ErrorIcon');
    expect(errorIcon).toBeInTheDocument();
  });

  test('renders retry button with correct text', () => {
    const errorMessage = 'Test error';
    render(<ErrorDisplay errorMessage={errorMessage} />);

    const retryButton = screen.getByRole('button', { name: 'errorBoundary.retryButton' });
    expect(retryButton).toBeInTheDocument();
  });

  test('calls globalThis.location.reload when retry button is clicked', () => {
    const errorMessage = 'Test error';
    render(<ErrorDisplay errorMessage={errorMessage} />);

    const retryButton = screen.getByRole('button', { name: 'errorBoundary.retryButton' });
    fireEvent.click(retryButton);

    expect(mockReload).toHaveBeenCalledTimes(1);
  });

  test('retry button has correct data-testid', () => {
    const errorMessage = 'Test error';
    render(<ErrorDisplay errorMessage={errorMessage} />);

    const retryButton = screen.getByTestId('filter-container-remove-button');
    expect(retryButton).toBeInTheDocument();
  });

  test('displays centered layout', () => {
    const errorMessage = 'Test error';
    const { container } = render(<ErrorDisplay errorMessage={errorMessage} />);

    const boxElement = container.querySelector('.MuiBox-root');
    expect(boxElement).toBeInTheDocument();
  });

  test('renders with long error message', () => {
    const longErrorMessage =
      'This is a very long error message that should still be displayed correctly in the component without breaking the layout or causing any issues';
    render(<ErrorDisplay errorMessage={longErrorMessage} />);

    expect(screen.getByText(longErrorMessage)).toBeInTheDocument();
  });

  test('renders with empty error message', () => {
    const emptyMessage = '';
    render(<ErrorDisplay errorMessage={emptyMessage} />);

    const retryButton = screen.getByRole('button', { name: 'errorBoundary.retryButton' });
    expect(retryButton).toBeInTheDocument();
  });
});
