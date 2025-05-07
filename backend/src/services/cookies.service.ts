import { Cookie } from '../models/cookie.model.ts';

export class CookiesService {
  static async getCookies(request: any) {
    try {
      const cookies = await Cookie.findAll();
      return cookies;
    } catch (error) {
      throw new Error(`Error retrieving cookies: ${error}`);
    }
  }
}
