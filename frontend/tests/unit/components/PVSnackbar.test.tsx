// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PVSnackbar from '../../../src/components/PVSnackbar/PVSnackbar';

jest.useFakeTimers();

describe('PVSnackbar', () => {
  it('renders success snackbar with message', () => {
    render(<PVSnackbar severity="success" message="Operation successful" />);
    expect(screen.getByText('Operation successful')).toBeInTheDocument();
    expect(screen.getByTestId('CheckCircleIcon')).toBeInTheDocument();
  });

  it('renders error snackbar with message', () => {
    render(<PVSnackbar severity="error" message="Something went wrong" />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByTestId('ErrorIcon')).toBeInTheDocument();
  });

  it('renders warning snackbar with message', () => {
    render(<PVSnackbar severity="warning" message="Warning issued" />);
    expect(screen.getByText('Warning issued')).toBeInTheDocument();
    expect(screen.getByTestId('WarningIcon')).toBeInTheDocument();
  });

  it('renders info snackbar with message', () => {
    render(<PVSnackbar severity="info" message="Just so you know" />);
    expect(screen.getByText('Just so you know')).toBeInTheDocument();
    expect(screen.getByTestId('InfoIcon')).toBeInTheDocument();
  });

  it('closes snackbar on close button click', async () => {
    render(<PVSnackbar severity="info" message="Close me" />);
    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);
    await waitFor(() => {
      expect(screen.queryByText('Close me')).not.toBeInTheDocument();
    });
  });

  it('auto hides after 6000ms', async () => {
    act(() => {
      render(<PVSnackbar severity="info" message="Auto hide test" />);
    });
    expect(screen.getByText('Auto hide test')).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(6000);
    });
    await waitFor(() => {
      expect(screen.queryByText('Auto hide test')).not.toBeInTheDocument();
    });
  });

  it('does not close snackbar on clickaway', async () => {
    render(<PVSnackbar severity="info" message="Clickaway test" />);
    const snackbar = screen.getByText('Clickaway test');
    fireEvent.click(snackbar); // Simulate a clickaway event on the snackbar itself
    await waitFor(() => {
      expect(screen.getByText('Clickaway test')).toBeInTheDocument();
    });
  });
});
