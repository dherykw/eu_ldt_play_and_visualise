// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import { getUCSToken } from '../../../../src/utils/dataLayerData/getUCSToken';

describe('getUCSToken', () => {
  const mockUcsUrl =
    'https://test.com/api/v1/experiment-executions/874e725b-236e-4159-888c-c7b41f68ed53';
  const expectUcsCsrfUrl = 'https://test.com/api/v1/csrf-token';
  const mockAccessToken = `mockAccessToken123${Date.now()}`;
  const mockAuthHeaders = { Authorization: `Bearer ${mockAccessToken}` };

  let mockGetDataFromAPI: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDataFromAPI = vi.fn();
  });

  it('should successfully return a CSRF token when access_token is present and API call succeeds', async () => {
    const mockCsrfToken = 'mockCsrfToken456';
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode(
        JSON.stringify({ csrfToken: mockCsrfToken })
      ).buffer,
      headers: { 'set-cookie': 'mockUcsCookie123' },
      errors: [],
    });

    const { csrfToken, errors } = await getUCSToken(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockAuthHeaders
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBe(mockCsrfToken);
    expect(errors).toEqual([]);
  });

  it('should return an error if Authorization header is missing', async () => {
    const authHeadersWithoutToken = {};
    const { csrfToken, errors } = await getUCSToken(
      mockUcsUrl,
      mockGetDataFromAPI,
      authHeadersWithoutToken
    );

    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      'Missing Authorization header for CSRF handshake.'
    );
  });

  it('should return an error if getDataFromAPIImpl returns errors', async () => {
    const apiErrors = ['API call failed'];
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: null,
      headers: {},
      errors: apiErrors,
    });

    const { csrfToken, errors } = await getUCSToken(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockAuthHeaders
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors).toEqual(apiErrors);
  });

  it('should return an error if CSRF token is not found in the API response body', async () => {
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode(
        JSON.stringify({ someOtherField: 'value' })
      ).buffer,
      headers: {},
      errors: [],
    });

    const { csrfToken, errors } = await getUCSToken(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockAuthHeaders
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      'Failed to extract CSRF token from handshake response.'
    );
  });

  it('should return an error if the API response body is not valid JSON', async () => {
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: new TextEncoder().encode('invalid json').buffer,
      headers: {},
      errors: [],
    });

    const { csrfToken, errors } = await getUCSToken(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockAuthHeaders
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain(
      'An unexpected error occurred during CSRF handshake: SyntaxError: Unexpected token'
    );
  });

  it('should return an error for unexpected exceptions during the handshake process', async () => {
    const unexpectedError = new Error('Something went wrong');
    mockGetDataFromAPI.mockRejectedValueOnce(unexpectedError);

    const { csrfToken, errors } = await getUCSToken(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockAuthHeaders
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      `An unexpected error occurred during CSRF handshake: ${String(unexpectedError)}`
    );
  });
});
