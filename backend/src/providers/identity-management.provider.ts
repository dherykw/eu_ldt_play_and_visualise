import { createHash, randomBytes } from 'crypto';
import dotenv from 'dotenv';
import {
  AuthProvider,
  AuthTokens,
} from '../interfaces/auth-provider.interface';

dotenv.config();

export class IdentityManagementAuthProvider implements AuthProvider {
  private readonly keycloakBaseUrl = process.env.IDENTITY_URL!;

  private readonly clientId = process.env.IDENTITY_CLIENT_ID!;

  private readonly clientSecret = process.env.IDENTITY_CLIENT_SECRET!;

  private readonly redirectUri = process.env.REDIRECT_URL!;

  private readonly realm = process.env.KEYCLOAK_REALM!;

  private codeVerifier: string | null = null;
  async getUserInfo(accessToken: string): Promise<any> {
    const userInfoEndpoint = `${this.keycloakBaseUrl}/realms/${this.realm}/protocol/openid-connect/userinfo`;
    console.log('getUserInfo - accessToken:', accessToken); // Depurar token
    console.log('getUserInfo - endpoint:', userInfoEndpoint); // Depurar URL

    try {
      const response = await fetch(userInfoEndpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        const errorDetails = {
          status: response.status,
          statusText: response.statusText,
          body: errorText || 'No error message provided',
        };
        console.error('getUserInfo - error details:', errorDetails);
        throw new Error(
          `Failed to fetch user info: ${JSON.stringify(errorDetails)}`
        );
      }

      const userInfo = await response.json();
      console.log('getUserInfo - userInfo:', userInfo); // Depurar respuesta
      return userInfo;
    } catch (error: any) {
      console.error('getUserInfo - fetch error:', error);
      throw new Error(`Failed to fetch user info: ${error.message}`);
    }
  }

  private generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
    const codeVerifier = randomBytes(32).toString('base64url');

    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    return { codeVerifier, codeChallenge };
  }

  async getLoginUrl(): Promise<string> {
    const { codeVerifier, codeChallenge } = this.generatePkcePair();
    console.log('codeVerifier', codeVerifier);
    this.codeVerifier = codeVerifier;
    const loginUrl =
      `${this.keycloakBaseUrl}/realms/${this.realm}/protocol/openid-connect/auth` +
      `?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(this.redirectUri)}` +
      `&response_type=code` +
      `&scope=openid` +
      // `&state=12345` +
      // `&nonce=67890` +
      `&code_challenge=${encodeURIComponent(codeChallenge)}` +
      `&code_challenge_method=S256`;

    console.log('loginUrl', loginUrl);

    return loginUrl;
  }

  async exchangeCodeForTokens(code: string): Promise<AuthTokens> {
    console.log('exchangeCodeForTokens2', code);

    if (!this.codeVerifier) {
      throw new Error('No codeVerifier available. Call getLoginUrl first.');
    }

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
      code_verifier: this.codeVerifier,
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
      const error = await response.text();
      throw new Error(`Failed to exchange code for tokens: ${error}`);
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
