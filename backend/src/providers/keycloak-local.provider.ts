// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Luis Aviles
 */
import { BaseAuthProvider } from './auth-base.provider.js';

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
