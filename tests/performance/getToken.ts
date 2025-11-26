// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import axios from 'axios';
import * as dotenv from 'dotenv';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import * as fs from "fs";
// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({path: `${__dirname}/.env`});

interface KeycloakConfig {
  keycloakUrl: string;
  redirectUrl: string;
  username: string;
  realm: string;
  clientId: string;
  clientSecret: string; // Added client secret
  password: string;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
  token_type?: string;
  [key: string]: any;
}

class KeycloakAuth {
  private config: KeycloakConfig;

  constructor(config: KeycloakConfig) {
    this.config = config;
  }

  async authenticate(): Promise<TokenResponse> {
    try {
      const tokenUrl = `${this.config.keycloakUrl}/realms/${this.config.realm}/protocol/openid-connect/token`;

      // Include client authentication
      const params = new URLSearchParams({
        grant_type: 'password',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret, // Added client secret
        username: this.config.username,
        password: this.config.password,
        scope: 'openid'
      });

      const response = await axios.post<TokenResponse>(
          tokenUrl,
          params,
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded'
            }
          }
      );

      const { access_token } = response.data;

      if (!access_token) {
        throw new Error('No access token received');
      }
      return response.data;

    } catch (error: any) {
      if (error.response) {
        console.error('Authentication error:', {
          status: error.response.status,
          data: error.response.data
        });
      } else {
        console.error('Authentication error:', error.message);
      }
      throw error;
    }
  }

  async refreshToken(refreshToken: string): Promise<TokenResponse> {
    try {
      const tokenUrl = `${this.config.keycloakUrl}/realms/${this.config.realm}/protocol/openid-connect/token`;

      const params = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret, // Added client secret
        refresh_token: refreshToken
      });

      const response = await axios.post<TokenResponse>(
          tokenUrl,
          params,
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded'
            }
          }
      );

      return response.data;

    } catch (error) {
      console.error('Token refresh error:', error);
      throw error;
    }
  }
}

// Usage example
async function main() {
  const config: KeycloakConfig = {
    keycloakUrl: process.env.BASE_URL_KEYCLOAK,
    redirectUrl: process.env.CALLBACK_URL,
    username: process.env.USERNAME || '',
    realm: process.env.REALM,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET, // Add your client secret here
    password: process.env.PASSWORD // In a real application, this should be collected securely
  };

  const keycloakAuth = new KeycloakAuth(config);

  try {
    const tokens = await keycloakAuth.authenticate();
    console.log('Authentication successful');

    const {  refresh_token } = tokens;
    fs.writeFileSync(`${__dirname}/accessToken.txt`, tokens.access_token);
    fs.writeFileSync(`${__dirname}/accessToken.json`, JSON.stringify(tokens));
    if ( tokens.refresh_token) {
      console.log('Refreshing token...');
      await keycloakAuth.refreshToken(refresh_token);
      console.log('Token refreshed successfully');
    }
  } catch (error) {
    console.error('Main error:', error);
  }
}

main().catch(console.error);
