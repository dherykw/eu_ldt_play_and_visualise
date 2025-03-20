import { CookiesPolicy } from '../models/cookies-policy.model';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types';

export class CookiesPolicyService {
  static async createUserCookiesPolicy(
    cookiePolicy: CreateUserCookiesPolicyBody
  ) {
    try {
      const mappedCookiePolicy = {
        user_id: cookiePolicy.userId,
        municipality_id: cookiePolicy.municipalityId,
        content: cookiePolicy.content,
        date: cookiePolicy.date,
      };
      await CookiesPolicy.create(mappedCookiePolicy);
      return cookiePolicy;
    } catch (error) {
      throw new Error(`Error creating cookie policy: ${error}`);
    }
  }
}
