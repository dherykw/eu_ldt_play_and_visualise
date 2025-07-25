import { Cookie } from '@models/cookie.model.js';
import { CookiePolicy } from '@models/cookiePolicy.model.js';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.js';

export async function createUserCookiesPolicyService(
  body: CreateUserCookiesPolicyBody[],
  userId: string
) {
  if (!userId || body.length === 0) {
    throw new Error('Invalid data');
  }

  // Validar que todos los cookie_ids existan
  const cookieIds = body.map((policy) => policy.cookie_id);
  const existingCookies = await Cookie.findAll({
    where: { id: cookieIds },
    attributes: ['id'],
  });

  const existingCookieIds = existingCookies.map((cookie) => cookie.id);
  const invalidCookieIds = cookieIds.filter(
    (cookieId) => !existingCookieIds.includes(cookieId)
  );

  if (invalidCookieIds.length > 0) {
    throw new Error('Cookie not found');
  }

  const cookiePolicies = body.map((policy) => ({
    ...policy,
    user_id: userId,
  }));

  const existingPolicy = await CookiePolicy.findOne({
    where: { user_id: userId },
  });

  if (existingPolicy) {
    throw new Error('Cookie policy already accepted for this user');
  }

  try {
    await CookiePolicy.bulkCreate(cookiePolicies);
    return cookiePolicies;
  } catch (error) {
    throw new Error(`Error creating cookie policies: ${error}`);
  }
}

export async function findCookiePolicyByUserIdService(userId: string) {
  if (!userId) {
    throw new Error('User ID is required');
  }

  const cookiePolicy = await CookiePolicy.findOne({
    where: { user_id: userId },
  });

  if (!cookiePolicy) {
    return null;
  }

  return cookiePolicy.dataValues;
}
