import { Cookie } from '../models/cookie.model.js';

export class CookiesService {
  static async getCookies() {
    try {
      const cookies = await Cookie.findAll();
      return cookies;
    } catch (error) {
      throw new Error(`Error retrieving cookies: ${error}`);
    }
  }
}
