// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import { getAPIAuthInfo } from '../../../../src/utils/dataLayerData/getAPIAuthInfo';
import { SecurityType } from '../../../../src/types/dataSource.types';
import { BaseAuthProvider } from '../../../../src/providers/auth-base.provider';
import { getLDTToken } from '../../../../src/utils/dataLayerData/getLDTToken';
import { SecurityConfiguration } from '../../../../src/models/securityConfiguration.model';
import { encryptSecret } from '../../../../src/utils/secretsUtils';

const TEST_MASTER_KEY = randomBytes(32).toString('hex');

vi.mock('../../../../src/providers/auth-base.provider');
vi.mock('../../../../src/utils/dataLayerData/getLDTToken');

describe('getAPIAuthInfo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('PRIVATE_MASTER_KEY', TEST_MASTER_KEY);
    process.env.OAUTH2_BASE_URL = 'https://localhost:8080';
    process.env.OAUTH2_REALM = 'test-realm';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('should call getLDTToken for EU_LDT_IDENTITY_MANAGEMENT security type', async () => {
    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
      headers: [{ key: 'x-test', value: 'test-value' }],
    } as SecurityConfiguration;

    const mockLDTTokenResult = {
      Authorization: 'Bearer ldt-token',
      Cookie: 'access_token=ldt-token',
    };
    (getLDTToken as Mock).mockResolvedValue(mockLDTTokenResult);

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(getLDTToken).toHaveBeenCalledWith(
      mockSecurityConfig,
      { 'x-test': 'test-value' },
      []
    );
    expect(headers).toEqual(mockLDTTokenResult);
    expect(errors).toEqual([]);
  });

  it('should return an error for EXTERNAL_OAUTH2 if auth_server, client_id, or client_secret are missing', async () => {
    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      headers: [],
    } as SecurityConfiguration;

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(BaseAuthProvider.getClientCredentialsToken).not.toHaveBeenCalled();
    expect(headers).toEqual({});
    expect(errors).toContain(
      'Missing authServer, clientId, or clientSecret for EXTERNAL_OAUTH2 authentication.'
    );
  });

  it('should successfully obtain a token for EXTERNAL_OAUTH2 and return headers', async () => {
    const plainSecret = 'external-secret';
    const encryptedSecret = encryptSecret(
      plainSecret,
      Buffer.from(TEST_MASTER_KEY, 'hex')
    );

    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      auth_server: 'http://external-auth.com',
      client_id: 'external-client',
      client_secret: encryptedSecret,
      headers: [{ key: 'x-external', value: 'external-value' }],
    } as SecurityConfiguration;

    const mockExternalToken = `external-bearer-token-${Date.now()}`;
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockResolvedValue(
      mockExternalToken
    );

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      'http://external-auth.com',
      'external-client',
      plainSecret,
      { 'x-external': 'external-value' },
      'openid'
    );
    expect(headers).toEqual({ Authorization: `Bearer ${mockExternalToken}` });
    expect(errors).toEqual([]);
  });

  it('should return an error if EXTERNAL_OAUTH2 fails to obtain a token', async () => {
    const plainSecret = 'external-secret';
    const encryptedSecret = encryptSecret(
      plainSecret,
      Buffer.from(TEST_MASTER_KEY, 'hex')
    );

    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      auth_server: 'http://external-auth.com',
      client_id: 'external-client',
      client_secret: encryptedSecret,
      headers: [],
    } as SecurityConfiguration;

    const errorMessage = 'Failed to get external token';
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockRejectedValue(
      new Error(errorMessage)
    );

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalled();
    expect(headers).toEqual({});
    expect(errors).toContain(
      `Failed to obtain token for EXTERNAL_OAUTH2: ${errorMessage}`
    );
  });

  it('should return headers from securityConfig.headers for OTHER security type', async () => {
    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: SecurityType.OTHER,
      headers: [{ key: 'x-custom', value: 'custom-value' }],
    } as SecurityConfiguration;

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(headers).toEqual({ 'x-custom': 'custom-value' });
    expect(errors).toEqual([]);
  });

  it('should return an error for unsupported security type', async () => {
    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: 'UNSUPPORTED_TYPE' as SecurityType,
      headers: [],
    } as SecurityConfiguration;

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(headers).toEqual({});
    expect(errors).toContain(`Unsupported security type: UNSUPPORTED_TYPE`);
  });

  it('should catch and return unexpected errors during authentication', async () => {
    const plainSecret = 'external-secret';
    const encryptedSecret = encryptSecret(
      plainSecret,
      Buffer.from(TEST_MASTER_KEY, 'hex')
    );

    const mockSecurityConfig: SecurityConfiguration = {
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      auth_server: 'http://external-auth.com',
      client_id: 'external-client',
      client_secret: encryptedSecret,
      headers: [],
    } as SecurityConfiguration;

    const unexpectedError = new Error('Something unexpected happened');
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockImplementation(
      () => {
        throw unexpectedError;
      }
    );

    const { headers, errors } = await getAPIAuthInfo(mockSecurityConfig);

    expect(headers).toEqual({});
    expect(errors).toContain(
      `Failed to obtain token for EXTERNAL_OAUTH2: ${unexpectedError.message}`
    );
  });
});
