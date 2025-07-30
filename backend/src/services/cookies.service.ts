import { Cookie } from '../models/cookie.model.js';

export async function findCookiesService() {
  try {
    const cookies = await Cookie.findAll();
    return cookies;
  } catch (error) {
    throw new Error(`Error retrieving cookies: ${error}`);
  }
}
