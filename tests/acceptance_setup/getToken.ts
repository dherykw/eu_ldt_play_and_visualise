import axios from 'axios';
import * as dotenv from 'dotenv';
import {dirname} from 'path';
import {fileURLToPath} from 'url';
import * as fs from "fs";
// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({path: `${__dirname}/../acceptance/.env`});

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

// Usage example
export async function getToken() {
    const config: KeycloakConfig = {
        keycloakUrl: process.env.OAUTH2_BASE_URL,
        redirectUrl: process.env.OAUTH2_CALLBACK_URL,
        username: process.env.USERNAME || '',
        realm: process.env.OAUTH2_REALM,
        clientId: process.env.OAUTH2_CLIENT_ID,
        clientSecret: process.env.OAUTH2_CLIENT_SECRET, // Add your client secret here
        password: process.env.PASSWORD // In a real application, this should be collected securely
    };

    const keycloakAuth = new KeycloakAuth(config);

    try {
        const tokens = await keycloakAuth.authenticate();
        console.log('Authentication successful');
        fs.mkdirSync( `${__dirname}/temp/`, {recursive: true})
        fs.writeFileSync(`${__dirname}/temp/accessToken.txt`, tokens.access_token);
        fs.writeFileSync(`${__dirname}/temp/accessToken.json`, JSON.stringify(tokens));
        // await waitForFile("accessToken.txt");

    } catch (error) {
        console.error('Main error:', error);
    }
}

