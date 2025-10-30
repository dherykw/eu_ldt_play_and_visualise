// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Luis Aviles
 */
import { createHash, randomBytes } from 'node:crypto';
import { AuthTokens } from '../interfaces/auth-provider.interface.js';
import { BaseAuthProvider } from './auth-base.provider.js';

export class IdentityManagementAuthProvider extends BaseAuthProvider {
  private codeVerifier: string | null = null;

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
