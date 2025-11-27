// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLDTToken } from '../../../../src/utils/dataLayerData/getLDTToken';
import { BaseAuthProvider } from '../../../../src/providers/auth-base.provider';
import { SecurityConfiguration } from '../../../../src/models/securityConfiguration.model';

describe('getLDTToken', () => {
  const mockSecurityConfig: SecurityConfiguration = {} as SecurityConfiguration;
  const mockSetupHeaders = { 'x-mock-header': 'mock-value' };
  let mockErrors: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    mockErrors = [];
    vi.stubEnv('OAUTH2_BASE_URL', 'https://mock-auth.com');
    vi.stubEnv('OAUTH2_REALM', 'mock-realm');
    vi.stubEnv('OAUTH2_SERVICE_CLIENT_ID', 'mock-client-id');
    vi.stubEnv('OAUTH2_SERVICE_CLIENT_SECRET', 'mock-client-secret');
  });

  it('should successfully return Authorization and Cookie headers with a valid token', async () => {
    const mockToken = `mockAccessToken123-${Date.now()}`;
    vi.spyOn(
      BaseAuthProvider,
      'getClientCredentialsToken'
    ).mockResolvedValueOnce(mockToken);

    const result = await getLDTToken(
      mockSecurityConfig,
      mockSetupHeaders,
      mockErrors
    );

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      `${process.env.OAUTH2_BASE_URL}/realms/${process.env.OAUTH2_REALM}`,
      process.env.OAUTH2_SERVICE_CLIENT_ID,
      process.env.OAUTH2_SERVICE_CLIENT_SECRET,
      mockSetupHeaders
    );
    expect(result).toEqual({
      Authorization: `Bearer ${mockToken}`,
      Cookie: `access_token=${mockToken}`,
    });
    expect(mockErrors).toEqual([]);
  });

  it('should return an empty object and add an error if OAUTH2_BASE_URL is missing', async () => {
    vi.stubEnv('OAUTH2_BASE_URL', undefined as any);

    const result = await getLDTToken(
      mockSecurityConfig,
      mockSetupHeaders,
      mockErrors
    );

    expect(BaseAuthProvider.getClientCredentialsToken).not.toHaveBeenCalled();
    expect(result).toEqual({});
    expect(mockErrors).toContain(
      'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should return an empty object and add an error if OAUTH2_REALM is missing', async () => {
    vi.stubEnv('OAUTH2_REALM', undefined as any);

    const result = await getLDTToken(
      mockSecurityConfig,
      mockSetupHeaders,
      mockErrors
    );

    expect(BaseAuthProvider.getClientCredentialsToken).not.toHaveBeenCalled();
    expect(result).toEqual({});
    expect(mockErrors).toContain(
      'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should return an empty object and add an error if OAUTH2_SERVICE_CLIENT_ID is missing', async () => {
    vi.stubEnv('OAUTH2_SERVICE_CLIENT_ID', undefined as any);

    const result = await getLDTToken(
      mockSecurityConfig,
      mockSetupHeaders,
      mockErrors
    );

    expect(BaseAuthProvider.getClientCredentialsToken).not.toHaveBeenCalled();
    expect(result).toEqual({});
    expect(mockErrors).toContain(
      'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should return an empty object and add an error if OAUTH2_SERVICE_CLIENT_SECRET is missing', async () => {
    vi.stubEnv('OAUTH2_SERVICE_CLIENT_SECRET', undefined as any);

    const result = await getLDTToken(
      mockSecurityConfig,
      mockSetupHeaders,
      mockErrors
    );

    expect(BaseAuthProvider.getClientCredentialsToken).not.toHaveBeenCalled();
    expect(result).toEqual({});
    expect(mockErrors).toContain(
      'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should return an empty object and add an error if token retrieval fails', async () => {
    const errorMessage = 'Network error';
    vi.spyOn(
      BaseAuthProvider,
      'getClientCredentialsToken'
    ).mockRejectedValueOnce(new Error(errorMessage));

    const result = await getLDTToken(
      mockSecurityConfig,
      mockSetupHeaders,
      mockErrors
    );

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      `${process.env.OAUTH2_BASE_URL}/realms/${process.env.OAUTH2_REALM}`,
      process.env.OAUTH2_SERVICE_CLIENT_ID,
      process.env.OAUTH2_SERVICE_CLIENT_SECRET,
      mockSetupHeaders
    );
    expect(result).toEqual({});
    expect(mockErrors).toContain(
      `Failed to obtain token for EU_LDT_IDENTITY_MANAGEMENT: ${errorMessage}`
    );
  });
});
