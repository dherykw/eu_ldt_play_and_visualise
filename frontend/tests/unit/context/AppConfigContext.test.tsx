// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, waitFor } from '@testing-library/react';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';
import { CFG_PATH } from '../../../src/hooks/useAppConfig';

// Mock the fetch API
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Define TestComponent outside of test blocks

// Define TestComponent outside of test blocks
function TestComponent() {
  const { config, loading, error } = useAppConfigContext();
  return (
    <div>
      {loading && <span data-testid="loading">Loading...</span>}
      {error && <span data-testid="error">{error.message}</span>}
      {config && <span data-testid="config">{config.apiBaseUrl}</span>}
    </div>
  );
}

describe('AppConfigContext', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it('should provide config, loading, and error states', async () => {
    const mockConfig = { apiBaseUrl: 'http://localhost:8080/api' };
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockConfig,
    });

    const { getByTestId, queryByTestId } = render(
      <AppConfigProvider>
        <TestComponent />
      </AppConfigProvider>,
    );

    expect(getByTestId('loading')).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(CFG_PATH);

    await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
    expect(getByTestId('config')).toHaveTextContent(mockConfig.apiBaseUrl);
    expect(queryByTestId('error')).not.toBeInTheDocument();
  });

  it('should handle fetch error and provide fallback config', async () => {
    mockFetch.mockRejectedValueOnce(new TypeError('Network error'));

    const { getByTestId, queryByTestId } = render(
      <AppConfigProvider>
        <TestComponent />
      </AppConfigProvider>,
    );

    expect(getByTestId('loading')).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(1);

    await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
    expect(getByTestId('config')).toHaveTextContent('http://localhost:3000/api'); // Default fallback
    expect(queryByTestId('error')).not.toBeInTheDocument();
  });

  it('should handle fetch error and provide error state for non-TypeError', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Something went wrong'));

    const { getByTestId, queryByTestId } = render(
      <AppConfigProvider>
        <TestComponent />
      </AppConfigProvider>,
    );

    expect(getByTestId('loading')).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(1);

    await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
    expect(queryByTestId('config')).not.toBeInTheDocument();
    expect(getByTestId('error')).toHaveTextContent('Something went wrong');
  });

  it('should only fetch setup.json once even with multiple consumers', async () => {
    const mockConfig = { apiBaseUrl: 'http://localhost:8080/api' };
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockConfig,
    });

    function AnotherTestComponent() {
      const { config } = useAppConfigContext();
      return config ? <span data-testid="another-config">{config.apiBaseUrl}</span> : null;
    }

    const { getByTestId, queryByTestId } = render(
      <AppConfigProvider>
        <TestComponent />
        <AnotherTestComponent />
      </AppConfigProvider>,
    );

    expect(getByTestId('loading')).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(1); // Crucial check: fetch should only be called once

    await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
    expect(getByTestId('config')).toHaveTextContent(mockConfig.apiBaseUrl);
    expect(getByTestId('another-config')).toHaveTextContent(mockConfig.apiBaseUrl);
  });

  it('should throw an error if useAppConfigContext is used outside AppConfigProvider', () => {
    function TestComponentWrapper() {
      useAppConfigContext();
      return null;
    }

    expect(() => render(<TestComponentWrapper />)).toThrow(
      'useAppConfigContext must be used within an AppConfigProvider',
    );
  });
});
