import dotenv from 'dotenv';
import {
  AuthProvider,
  AuthTokens,
} from '../interfaces/auth-provider.interface';

dotenv.config();

export class KeycloakAuthProvider implements AuthProvider {
  private readonly keycloakBaseUrl = process.env.KEYCLOAK_URL!;
  private readonly clientId = process.env.KEYCLOAK_CLIENT_ID!;
  private readonly clientSecret = process.env.KEYCLOAK_CLIENT_SECRET!;
  private readonly redirectUri = process.env.REDIRECT_URL!;
  private readonly realm = process.env.KEYCLOAK_REALM!;

  async getUserInfo(accessToken: string): Promise<any> {
    console.log('Access Token:', this.keycloakBaseUrl);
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

    const userInfo = await response.json();

    return userInfo;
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
