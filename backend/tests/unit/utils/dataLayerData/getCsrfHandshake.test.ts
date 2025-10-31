import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import { getCsrfHandshake } from '../../../../src/utils/dataLayerData/getCsrfHandshake';

describe('getCsrfHandshake', () => {
  const mockUcsUrl =
    'https://test.com/api/v1/experiment-executions/874e725b-236e-4159-888c-c7b41f68ed53';
  const expectUcsCsrfUrl = 'https://test.com/api/v1/csrf-token';
  const mockAccessToken = `mockAccessToken123${Date.now()}`;
  const mockCookieHeader = `some_cookie=some_value; access_token=${mockAccessToken}; another_cookie=another_value`;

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

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
    );

    expect(mockGetDataFromAPI).toHaveBeenCalledWith(expectUcsCsrfUrl, {
      Authorization: `Bearer ${mockAccessToken}`,
    });
    expect(csrfToken).toBe(mockCsrfToken);
    expect(errors).toEqual([]);
  });

  it('should return an error if access_token is missing from cookieHeader', async () => {
    const cookieWithoutAccessToken = 'other_cookie=value';
    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      cookieWithoutAccessToken
    );

    expect(mockGetDataFromAPI).not.toHaveBeenCalled();
    expect(csrfToken).toBeNull();
    expect(errors).toContain(
      'Missing access_token in cookieHeader for CSRF handshake.'
    );
  });

  it('should return an error if getDataFromAPIImpl returns errors', async () => {
    const apiErrors = ['API call failed'];
    mockGetDataFromAPI.mockResolvedValueOnce({
      body: null,
      headers: {},
      errors: apiErrors,
    });

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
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

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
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

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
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

    const { csrfToken, errors } = await getCsrfHandshake(
      mockUcsUrl,
      mockGetDataFromAPI,
      mockCookieHeader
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
