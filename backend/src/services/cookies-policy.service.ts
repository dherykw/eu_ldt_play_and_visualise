import { CookiesPolicy } from '../models/cookies-policy.model.ts';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.ts';

export class CookiesPolicyService {
  static async createUserCookiesPolicy(
    cookiePolicy: CreateUserCookiesPolicyBody
  ) {
    try {
      const mappedCookiePolicy = {
        user_id: cookiePolicy.userId,
        municipality_id: cookiePolicy.municipalityId,
        content: cookiePolicy.content,
        date: new Date(cookiePolicy.date),
      };
      await CookiesPolicy.create(mappedCookiePolicy);
      return cookiePolicy;
    } catch (error) {
      throw new Error(`Error creating cookie policy: ${error}`);
    }
  }

  static async getUserCookiesPolicy(userId: string) {
    try {
      const cookiePolicy = await CookiesPolicy.findOne({
        where: { user_id: userId },
        raw: true,
      });
      return cookiePolicy;
    } catch (error) {
      throw new Error(`Error retrieving cookie policy: ${error}`);
    }
  }
}
