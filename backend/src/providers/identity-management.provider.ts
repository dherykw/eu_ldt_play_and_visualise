import { createHash, randomBytes } from 'crypto';
import { AuthTokens } from '../interfaces/auth-provider.interface';
import { BaseAuthProvider } from './auth-base.provider';

export class IdentityManagementAuthProvider extends BaseAuthProvider {
  private codeVerifier: string | null = null;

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

  /* eslint-disable class-methods-use-this */
  private generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    return { codeVerifier, codeChallenge };
  }

  async getLoginUrl(): Promise<string> {
    const { codeVerifier, codeChallenge } = this.generatePkcePair();
    this.codeVerifier = codeVerifier;

    return (
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/auth` +
      `?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(this.redirectUri)}` +
      `&response_type=code` +
      `&scope=openid` +
      `&code_challenge=${encodeURIComponent(codeChallenge)}` +
      `&code_challenge_method=S256`
    );
  }

  async exchangeCodeForTokens(
    code: string,
    providedCodeVerifier?: string
  ): Promise<AuthTokens> {
    let codeVerifier = providedCodeVerifier ?? this.codeVerifier;

    if (!codeVerifier) {
      const { codeVerifier: newVerifier } = this.generatePkcePair();
      codeVerifier = newVerifier;
    }

    return super.exchangeCodeForTokens(code, codeVerifier);
  }
}
