// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import axios from 'axios';
import * as dotenv from 'dotenv';
import {dirname} from 'path';
import {fileURLToPath} from 'url';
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
    clientSecret: string;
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

            const {access_token} = response.data;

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
}

export async function returnGeneratedToken(username: string, password: string) {
    const config: KeycloakConfig = {
        keycloakUrl: process.env.OAUTH2_BASE_URL,
        redirectUrl: process.env.OAUTH2_CALLBACK_URL,
        realm: process.env.OAUTH2_REALM,
        clientId: process.env.OAUTH2_CLIENT_ID,
        clientSecret: process.env.OAUTH2_CLIENT_SECRET,
        username,
        password
    };

    const keycloakAuth = new KeycloakAuth(config);

    try {
        return await keycloakAuth.authenticate();
    } catch (error) {
        console.error('Main error:', error);
    }
}
