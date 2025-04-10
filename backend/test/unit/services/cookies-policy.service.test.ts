import { describe, expect, test, vi } from 'vitest';
import { CookiesPolicy } from '../../../src/models/cookies-policy.model';
import { CookiesPolicyService } from '../../../src/services/cookies-policy.service';
import { CreateUserCookiesPolicyBody } from '../../../src/types/cookies-policy.types';

vi.mock('../../../src/models/cookies-policy.model');

describe('CookiesPolicyService', () => {
  test('Should create in the database the cookie policy accepted by the user', async () => {
    const mockData: CreateUserCookiesPolicyBody = {
      userId: '12345',
      date: new Date().toISOString(),
      content: 'I accept the cookie policies',
      municipalityId: '67890',
    };

    (CookiesPolicy.create as any).mockResolvedValue(mockData);

    const result = await CookiesPolicyService.createUserCookiesPolicy(mockData);
    expect(result).toEqual(mockData);
  });

  test('Should throw an error if creation fails', async () => {
    (CookiesPolicy.create as any).mockRejectedValue(new Error('DB Error'));

    await expect(
      CookiesPolicyService.createUserCookiesPolicy({
        userId: '12345',
        date: new Date().toISOString(),
        content: 'I accept the cookie policies',
        municipalityId: '67890',
      })
    ).rejects.toThrow('Error creating cookie policy: Error: DB Error');
  });
});

describe('CookiesPolicyService - getUserCookiesPolicy', () => {
  test('Should return cookie policy data for a given userId', async () => {
    const mockData = {
      user_id: '12345',
      municipality_id: '67890',
      content: 'I accept the cookie policies',
      date: new Date().toISOString(),
    };

    (CookiesPolicy.findOne as any).mockResolvedValue(mockData);

    const result = await CookiesPolicyService.getUserCookiesPolicy('12345');
    expect(result).toEqual(mockData);
  });

  test('Should throw an error if something fails', async () => {
    (CookiesPolicy.findOne as any).mockRejectedValue(new Error('DB Error'));

    await expect(
      CookiesPolicyService.getUserCookiesPolicy('12345')
    ).rejects.toThrow('Error retrieving cookie policy: Error: DB Error');
  });
});
