import {
  AuthProvider,
  AuthTokens,
} from '../interfaces/auth-provider.interface';

export class KeycloakAuthProvider implements AuthProvider {
  //   private keycloakBaseUrl = process.env.OAUTH2_OAUTH_ISSUER!;
  //   private clientId = process.env.OAUTH2_CLIENT_ID!;
  //   private clientSecret = process.env.OAUTH2_CLIENT_SECRET!;
  //   private redirectUri = process.env.OAUTH2_CALLBACK_URL!;

  private keycloakBaseUrl = 'http://localhost:9080';
  private clientId = 'admin-client';
  private clientSecret = 'admin-secret';
  private redirectUri = 'http://localhost:3000/api/auth/callback';
  private realm = 'LDT';

  async getUserInfo(accessToken: string): Promise<any> {
    const userInfoEndpoint = `${this.keycloakBaseUrl}/realms/${this.realm}/protocol/openid-connect/userinfo`;
    const response = await fetch(userInfoEndpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to fetch user info: ${error}`);
    }

    return response.json();
  }

  async getLoginUrl(): Promise<string> {
    const loginUrl =
      `${this.keycloakBaseUrl}/realms/${this.realm}/protocol/openid-connect/auth` +
      `?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(this.redirectUri)}` +
      `&response_type=code&scope=openid&state=12345&nonce=67890`;

    console.log('Login URL:', loginUrl);
    return loginUrl;
  }

  async exchangeCodeForTokens(code: string): Promise<AuthTokens> {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
    });

    const response = await fetch(
      `${this.keycloakBaseUrl}/realms/${this.realm}/protocol/openid-connect/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      }
    );

    if (!response.ok) {
      throw new Error('Failed to exchange code for tokens');
    }

    const tokens = await response.json();
    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      idToken: tokens.id_token,
    };
  }

  //   async refreshToken(refreshToken: string): Promise<AuthTokens> {
  //     const body = new URLSearchParams({
  //       grant_type: 'refresh_token',
  //       refresh_token: refreshToken,
  //       client_id: this.clientId,
  //       client_secret: this.clientSecret,
  //     });

  //     const response = await fetch(
  //       `${this.keycloakBaseUrl}/protocol/openid-connect/token`,
  //       {
  //         method: 'POST',
  //         headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  //         body,
  //       }
  //     );

  //     if (!response.ok) {
  //       throw new Error('Failed to refresh token');
  //     }

  //     const tokens = await response.json();
  //     return {
  //       accessToken: tokens.access_token,
  //       refreshToken: tokens.refresh_token,
  //       idToken: tokens.id_token,
  //     };
  //   }

  async logout(idToken: string): Promise<void> {
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      id_token_hint: idToken,
    });

    const response = await fetch(
      `${this.keycloakBaseUrl}/realms/${this.realm}/protocol/openid-connect/logout`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      }
    );

    if (!response.ok) {
      throw new Error('Failed to logout');
    }
  }
}
