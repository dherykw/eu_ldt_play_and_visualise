import { beforeEach, describe, expect, it } from 'vitest';
import { KeycloakAuthProvider } from '../../../src/providers/keycloak-local.provider';

describe('KeycloakAuthProvider', () => {
  let provider: KeycloakAuthProvider;

  beforeEach(() => {
    provider = new KeycloakAuthProvider();

    (provider as any).baseUrl = 'https://auth.example.com';
    (provider as any).clientId = 'my-client-id';
    (provider as any).clientSecret = 'my-secret';
    (provider as any).redirectUri = 'https://myapp.com/callback';
    (provider as any).realm = 'myrealm';
  });

  it('should generate a correct login URL with required params', async () => {
    const url = await provider.getLoginUrl();

    expect(url).toContain(
      'https://auth.example.com/realms/myrealm/protocol/openid-connect/auth'
    );
    expect(url).toContain('client_id=my-client-id');
    expect(url).toContain('redirect_uri=https%3A%2F%2Fmyapp.com%2Fcallback');
    expect(url).toContain('response_type=code');
    expect(url).toContain('scope=openid');
    expect(url).toContain('state=12345');
    expect(url).toContain('nonce=67890');
  });

  it('should properly encode query parameters', async () => {
    (provider as any).redirectUri = 'https://myapp.com/callback?x=1&y=2';
    const url = await provider.getLoginUrl();

    expect(url).toContain(
      'redirect_uri=https%3A%2F%2Fmyapp.com%2Fcallback%3Fx%3D1%26y%3D2'
    );
  });
});
