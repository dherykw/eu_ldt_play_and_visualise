import { CookiePolicy } from '@models/cookiePolicy.model.js';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.js';

export class CookiesPolicyService {
  static async createUserCookiesPolicy(
    cookiePolicy: CreateUserCookiesPolicyBody[]
  ) {
    try {
      await CookiePolicy.bulkCreate(cookiePolicy);
      return cookiePolicy;
    } catch (error) {
      throw new Error(`Error creating cookie policy: ${error}`);
    }
  }

  static async getUserCookiesPolicy(userId: string) {
    try {
      const cookiePolicy = await CookiePolicy.findOne({
        where: { user_id: userId },
        raw: true,
      });
      return cookiePolicy;
    } catch (error) {
      throw new Error(`Error retrieving cookie policy: ${error}`);
    }
  }
}
