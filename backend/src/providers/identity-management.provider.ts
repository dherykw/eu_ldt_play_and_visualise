import { createHash, randomBytes } from 'crypto';
import { AuthTokens } from '../interfaces/auth-provider.interface';
import { BaseAuthProvider } from '../providers/auth-base.provider';

export class IdentityManagementAuthProvider extends BaseAuthProvider {
  private codeVerifier: string | null = null;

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
      console.warn(
        'No codeVerifier available, generating a new one. Ensure getLoginUrl was called.'
      );
      const { codeVerifier: newVerifier } = this.generatePkcePair();
      codeVerifier = newVerifier;
    }

    return super.exchangeCodeForTokens(code, codeVerifier);
  }
}
