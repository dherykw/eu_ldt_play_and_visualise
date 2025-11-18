// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, waitFor } from '@testing-library/react';
import { AppConfigProvider, useAppConfigContext } from '../../../src/context/AppConfigContext';

const mockFetch = jest.fn();
global.fetch = mockFetch;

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
  let envBackup: NodeJS.ProcessEnv;

  beforeEach(() => {
    mockFetch.mockClear();
  });

  afterEach(() => {
    Object.defineProperty(process, 'env', {
      value: envBackup,
      configurable: true,
      writable: true,
    });
  });

  describe('in production environment', () => {
    beforeEach(() => {
      envBackup = process.env;
      Object.defineProperty(process, 'env', {
        value: { ...envBackup, NODE_ENV: 'production' },
        configurable: true,
        writable: true,
      });
    });

    it('should fetch setup.json and provide config', async () => {
      const mockConfig = { apiBaseUrl: 'http://prod.api/api' };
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
      expect(mockFetch).toHaveBeenCalledWith('/setup.json');

      await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
      expect(getByTestId('config')).toHaveTextContent(mockConfig.apiBaseUrl);
      expect(queryByTestId('error')).not.toBeInTheDocument();
    });
  });

  describe('in development environment', () => {
    beforeEach(() => {
      envBackup = process.env;
      Object.defineProperty(process, 'env', {
        value: { ...envBackup, NODE_ENV: 'development' },
        configurable: true,
        writable: true,
      });
    });

    it('should load config from setup.local.json if it exists', async () => {
      const mockLocalConfig = { apiBaseUrl: 'http://local.api/api' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockLocalConfig,
      });

      const { getByTestId, queryByTestId } = render(
        <AppConfigProvider>
          <TestComponent />
        </AppConfigProvider>,
      );

      expect(getByTestId('loading')).toBeInTheDocument();
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith('/setup.local.json');

      await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
      expect(getByTestId('config')).toHaveTextContent(mockLocalConfig.apiBaseUrl);
      expect(queryByTestId('error')).not.toBeInTheDocument();
    });

    it('should fall back to setup.json if setup.local.json is not found', async () => {
      const mockDefaultConfig = { apiBaseUrl: 'http://default.api/api' };
      mockFetch
        .mockResolvedValueOnce({ ok: false, status: 404 })
        .mockResolvedValueOnce({ ok: true, json: async () => mockDefaultConfig });

      const { getByTestId, queryByTestId } = render(
        <AppConfigProvider>
          <TestComponent />
        </AppConfigProvider>,
      );

      expect(getByTestId('loading')).toBeInTheDocument();
      await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenCalledWith('/setup.local.json');
      expect(mockFetch).toHaveBeenCalledWith('/setup.json');
      expect(getByTestId('config')).toHaveTextContent(mockDefaultConfig.apiBaseUrl);
      expect(queryByTestId('error')).not.toBeInTheDocument();
    });
  });

  describe('general behavior', () => {
    it('should handle fetch error and provide fallback config', async () => {
      mockFetch.mockRejectedValueOnce(new TypeError('Network error'));
      const { getByTestId, queryByTestId } = render(
        <AppConfigProvider>
          <TestComponent />
        </AppConfigProvider>,
      );

      expect(getByTestId('loading')).toBeInTheDocument();
      await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
      expect(getByTestId('config')).toHaveTextContent('http://localhost:3000/api');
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
      await waitFor(() => expect(queryByTestId('loading')).not.toBeInTheDocument());
      expect(queryByTestId('config')).not.toBeInTheDocument();
      expect(getByTestId('error')).toHaveTextContent('Something went wrong');
    });

    it('should only trigger load logic once even with multiple consumers', async () => {
      const mockConfig = { apiBaseUrl: 'http://localhost:8080/api' };
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => mockConfig });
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
      expect(mockFetch).toHaveBeenCalledTimes(1);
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
});
