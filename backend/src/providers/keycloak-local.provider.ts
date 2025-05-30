import { BaseAuthProvider } from './auth-base.provider';

export class KeycloakAuthProvider extends BaseAuthProvider {
  private pathRole: string = 'resource_access.tool1.roles';

  async getUserInfo(accessToken: string): Promise<any> {
    const userInfoEndpoint = `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/userinfo`;
    const response = await fetch(userInfoEndpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch user info: ${errorText}`);
    }

    const decodedPayload = JSON.parse(
      Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf-8')
    );

    const roles =
      this.pathRole
        .split('.')
        .reduce((acc, key) => acc?.[key], decodedPayload) ?? [];
    return { userInfo: await response.json(), roles };
  }

  async getLoginUrl(): Promise<string> {
    return (
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/auth` +
      `?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(this.redirectUri)}` +
      `&response_type=code&scope=openid&state=12345&nonce=67890`
    );
  }
}
