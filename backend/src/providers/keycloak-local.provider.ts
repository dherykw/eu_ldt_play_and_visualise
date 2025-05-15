import { BaseAuthProvider } from '../providers/auth-base.provider';

export class KeycloakAuthProvider extends BaseAuthProvider {
  async getLoginUrl(): Promise<string> {
    return (
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/auth` +
      `?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(this.redirectUri)}` +
      `&response_type=code&scope=openid&state=12345&nonce=67890`
    );
  }
}
