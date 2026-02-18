// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Paez
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Diego Urseira
 */
import dotenv from 'dotenv';
import { URLSearchParams } from 'node:url';
import {
  AuthProvider,
  AuthTokens,
} from '../interfaces/auth-provider.interface.js';
import { Roles } from '../types/roles.enum.js';

dotenv.config();

const getBestRole = (roles: string[]): string[] => {
  const roleHierarchy = [Roles.ADMIN, Roles.TECHNICIAN, Roles.USER];
  const bestRole = roleHierarchy.find((role) =>
    roles.some((r) => r.toLowerCase() === role.toLowerCase())
  );
  return bestRole ? [bestRole] : [];
};

export abstract class BaseAuthProvider implements AuthProvider {
  protected readonly baseUrl: string;

  protected readonly clientId: string;

  protected readonly clientSecret: string;

  protected readonly redirectUri: string;

  protected readonly realm: string;

  protected readonly pathRole = 'resource_access.tool1.roles';

  constructor() {
    this.baseUrl = process.env.OAUTH2_BASE_URL!;
    this.clientId = process.env.OAUTH2_CLIENT_ID!;
    this.clientSecret = process.env.OAUTH2_CLIENT_SECRET!;
    this.redirectUri = process.env.OAUTH2_CALLBACK_URL!;
    this.realm = process.env.OAUTH2_REALM!;
  }

  protected async tryFetchUserInfo(accessToken: string): Promise<boolean> {
    const userInfoUrl = `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/userinfo`;

    try {
      const response = await fetch(userInfoUrl, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  protected async tryFetchIntrospect(accessToken: string): Promise<boolean> {
    const introspectUrl = `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/token/introspect`;

    const params = new URLSearchParams({
      token: accessToken,
      client_id: this.clientId,
      client_secret: this.clientSecret,
    });

    try {
      const response = await fetch(introspectUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data = await response.json();

      return response.ok && data?.active;
    } catch {
      return false;
    }
  }

  async getUserInfo(accessToken: string): Promise<any> {
    let isValid = await this.tryFetchUserInfo(accessToken);

    if (!isValid) {
      isValid = await this.tryFetchIntrospect(accessToken);
    }

    if (!isValid) {
      throw new Error(`Failed to fetch user info`);
    }

    const decodedPayload = JSON.parse(
      Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf-8')
    );

    const roles =
      this.pathRole
        .split('.')
        .reduce((acc, key) => acc?.[key], decodedPayload) ?? [];
    return { userInfo: decodedPayload, roles: getBestRole(roles) };
  }

  abstract getLoginUrl(): Promise<string>;

  async exchangeCodeForTokens(
    code: string,
    codeVerifier?: string
  ): Promise<AuthTokens> {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
    });

    if (codeVerifier) {
      body.append('code_verifier', codeVerifier);
    }

    const response = await fetch(
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/token`,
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

  async logout(idToken: string): Promise<void> {
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      id_token_hint: idToken,
    });

    const response = await fetch(
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/logout`,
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

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.clientId,
      client_secret: this.clientSecret,
    });

    const response = await fetch(
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to refresh token: ${error}`);
    }

    const tokens = await response.json();
    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      idToken: tokens.id_token,
    };
  }

  async tokenExchange(subjectToken: string): Promise<AuthTokens> {
    const body = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
      subject_token: subjectToken,
      subject_token_type: 'urn:ietf:params:oauth:token-type:access_token',
      client_id: this.clientId,
      client_secret: this.clientSecret,
      audience: this.clientId,
      requested_token_type: 'urn:ietf:params:oauth:token-type:access_token',
    });

    const response = await fetch(
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to exchange token: ${error}`);
    }

    const tokens = await response.json();
    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      idToken: tokens.id_token,
    };
  }

  static async getClientCredentialsToken(
    authServer: string,
    clientId: string,
    clientSecret: string,
    headers: object = {},
    scope: string = ''
  ): Promise<string> {
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope,
    });

    const mergedHeaders = {
      'Content-Type': 'application/x-www-form-urlencoded',
      ...headers,
    };

    const response = await fetch(
      `${authServer}/protocol/openid-connect/token`,
      {
        method: 'POST',
        headers: mergedHeaders,
        body,
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to obtain client credentials token: ${error}`);
    }

    const tokens = await response.json();
    if (!tokens.access_token) {
      throw new Error('Access token not found in response');
    }
    return tokens.access_token;
  }
}
