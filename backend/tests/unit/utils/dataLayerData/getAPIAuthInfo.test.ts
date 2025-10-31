import { beforeEach, describe, expect, it, vi, Mock } from 'vitest';
import { SecurityType } from '../../../../src/types/dataSource.types';
import { getAPIAuthInfo } from '../../../../src/utils/dataLayerData/getAPIAuthInfo';
import { BaseAuthProvider } from '../../../../src/providers/auth-base.provider';

vi.mock('../../../../src/providers/auth-base.provider', () => ({
  BaseAuthProvider: {
    getClientCredentialsToken: vi.fn(),
  },
}));

describe('getAPIAuthInfo', () => {
  const mockSecurityConfigOther = {
    security_type_id: SecurityType.OTHER,
    headers: [{ key: 'x-api-key-other', value: 'test-key-other' }],
  };

  const mockSecurityConfigEuLdt = {
    security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
    headers: [{ key: 'x-api-key-ldt', value: 'test-key-ldt' }],
  };

  const mockSecurityConfigExternalOauth2 = {
    security_type_id: SecurityType.EXTERNAL_OAUTH2,
    auth_server: 'http://external-oauth.com',
    client_id: 'external-client',
    client_secret: 'external-secret',
    headers: [{ key: 'x-api-key-ext', value: 'test-key-ext' }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OAUTH2_BASE_URL = 'http://eu-ldt-auth.eu';
    process.env.OAUTH2_REALM = 'eu-ldt-realm';
    process.env.OAUTH2_SERVICE_CLIENT_ID = 'eu-ldt-client';
    process.env.OAUTH2_SERVICE_CLIENT_SECRET = 'eu-ldt-secret';
  });

  it('should return provided headers for SecurityType.OTHER', async () => {
    const result = await getAPIAuthInfo(mockSecurityConfigOther);
    expect(result.headers).toEqual({ 'x-api-key-other': 'test-key-other' });
    expect(result.errors).toEqual([]);
  });

  it('should return empty headers and no errors for SecurityType.OTHER if no headers are provided', async () => {
    const configWithoutHeaders = { security_type_id: SecurityType.OTHER };
    const result = await getAPIAuthInfo(configWithoutHeaders);
    expect(result.headers).toEqual({});
    expect(result.errors).toEqual([]);
  });

  it('should obtain token for SecurityType.EU_LDT_IDENTITY_MANAGEMENT', async () => {
    const testToken = `eu-ldt-token-${Date.now()}`;
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockResolvedValue(
      testToken
    );

    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt);

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      'http://eu-ldt-auth.eu/realms/eu-ldt-realm',
      'eu-ldt-client',
      'eu-ldt-secret',
      { 'x-api-key-ldt': 'test-key-ldt' }
    );

    expect(result.headers).toEqual({
      Authorization: `Bearer ${testToken}`,
      Cookie: `access_token=${testToken}`,
    });
    expect(result.errors).toEqual([]);
  });

  it('should return error for SecurityType.EU_LDT_IDENTITY_MANAGEMENT if environment variables are missing', async () => {
    delete process.env.OAUTH2_BASE_URL;
    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt);
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Missing authServer, realm, clientId, or clientSecret for EU_LDT_IDENTITY_MANAGEMENT authentication.'
    );
  });

  it('should return error for SecurityType.EU_LDT_IDENTITY_MANAGEMENT if token retrieval fails', async () => {
    const errorMessage = 'EU LDT Identity Management server error';
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockRejectedValue(
      new Error(errorMessage)
    );

    const result = await getAPIAuthInfo(mockSecurityConfigEuLdt);

    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      `Failed to obtain token for EU_LDT_IDENTITY_MANAGEMENT: ${errorMessage}`
    );
  });

  it('should obtain token for SecurityType.EXTERNAL_OAUTH2', async () => {
    const testToken = `external-token-${Date.now()}`;
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockResolvedValue(
      testToken
    );

    const result = await getAPIAuthInfo(mockSecurityConfigExternalOauth2);

    expect(BaseAuthProvider.getClientCredentialsToken).toHaveBeenCalledWith(
      'http://external-oauth.com',
      'external-client',
      'external-secret',
      { 'x-api-key-ext': 'test-key-ext' }
    );

    expect(result.headers).toEqual({ Authorization: `Bearer ${testToken}` });
    expect(result.errors).toEqual([]);
  });

  it('should return error for SecurityType.EXTERNAL_OAUTH2 if authServer, clientId, or clientSecret are missing', async () => {
    const configMissingAuthServer = {
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      client_id: 'external-client',
      client_secret: 'external-secret',
    };
    const result = await getAPIAuthInfo(configMissingAuthServer);
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Missing authServer, clientId, or clientSecret for EXTERNAL_OAUTH2 authentication.'
    );
  });

  it('should return error for SecurityType.EXTERNAL_OAUTH2 if token retrieval fails', async () => {
    const errorMessage = 'External OAuth server error';
    (BaseAuthProvider.getClientCredentialsToken as Mock).mockRejectedValue(
      new Error(errorMessage)
    );

    const result = await getAPIAuthInfo(mockSecurityConfigExternalOauth2);

    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      `Failed to obtain token for EXTERNAL_OAUTH2: ${errorMessage}`
    );
  });

  it('should return error for unsupported security type', async () => {
    const unsupportedConfig = {
      security_type_id: 'UNSUPPORTED_TYPE' as SecurityType,
    };
    const result = await getAPIAuthInfo(unsupportedConfig);
    expect(result.headers).toEqual({});
    expect(result.errors).toContain(
      'Unsupported security type: UNSUPPORTED_TYPE'
    );
  });
});
