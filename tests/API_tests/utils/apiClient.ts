import {request, APIRequestContext} from '@playwright/test';
import {getToken} from "../../acceptance_setup/getToken";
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
        if (token) {
            headers['cookie'] = `access_token=${token}`
            headers['Authorization'] = `Bearer ${token}`;
        }
    } catch {
        console.log("No token found");
    }
    return await request.newContext({baseURL: `${baseURL}`, extraHTTPHeaders: headers});
}
