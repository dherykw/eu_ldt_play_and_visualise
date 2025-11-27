// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import {request, APIRequestContext} from '@playwright/test';
import {getToken, returnCsrf} from "../../acceptance_setup/getToken";
import {dirname} from 'path';
import {fileURLToPath} from 'url';
// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
export const __dirname = dirname(__filename);

const RAW_API_URL = process.env.API_URL || process.env.BACKEND_URL || process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
export const baseURL = `${RAW_API_URL.replace(/\/$/, '')}/api`;

export async function newApiContext(): Promise<APIRequestContext> {
    const headers: Record<string, string> = {};
    try {
        const tokens = await getToken();
        const token = tokens && tokens.access_token;
        const csrf = await returnCsrf(token);
        const csrfCookie = csrf.headers['set-cookie'];
        const csrfToken = csrf.data.csrfToken;
        if (token) {
            headers['Accept'] = '*/*';
            headers['Connection'] = 'keep-alive';
            headers['cookie'] = `access_token=${token};${csrfCookie}`
            headers['Authorization'] = `Bearer ${token}`;
            headers['X-CSRF-Token'] = csrfToken;
        }
    } catch {
        console.log("No token found");
    }
    return await request.newContext({baseURL: `${baseURL}`, extraHTTPHeaders: headers});
}
