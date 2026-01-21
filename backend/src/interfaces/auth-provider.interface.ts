// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
}
export interface AuthProvider {
  getLoginUrl(): Promise<string>;
  exchangeCodeForTokens(code: string): Promise<AuthTokens>;
  refreshToken(refreshToken: string): Promise<AuthTokens>;
  tokenExchange(subjectToken: string): Promise<AuthTokens>;
  logout(idToken: string): Promise<void>;
  getUserInfo(code: any): Promise<any>;
}
