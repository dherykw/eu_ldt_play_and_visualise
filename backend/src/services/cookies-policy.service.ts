// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Victor J. Ruiperez
 *   Pablo Bruixola
 */
import { Cookie } from '@models/cookie.model.js';
import { CookiePolicy } from '@models/cookiePolicy.model.js';
import { CreateUserCookiesPolicyBody } from '../types/cookies-policy.types.js';

async function validateCookieIds(cookieIds: string[]): Promise<void> {
  const existingCookies = await Cookie.findAll({
    where: { id: cookieIds },
    attributes: ['id'],
  });

  const existingCookieIds = new Set(
    existingCookies.map((cookie) => cookie?.dataValues?.id)
  );
  const invalidCookieIds = cookieIds.filter(
    (cookieId) => !existingCookieIds.has(cookieId)
  );

  if (invalidCookieIds.length > 0) {
    throw new Error('Cookie not found');
  }
}

export async function createUserCookiesPolicyService(
  body: CreateUserCookiesPolicyBody[],
  userId: string
) {
  if (!userId || body.length === 0) {
    throw new Error('Invalid data');
  }

  const existingPolicy = await CookiePolicy.findOne({
    where: { user_id: userId },
  });

  if (existingPolicy) {
    throw new Error('Cookie policy already accepted for this user');
  }

  const cookieIds = body.map((policy) => policy.cookie_id);
  await validateCookieIds(cookieIds);

  const acceptanceDateTime = new Date();
  const cookiePolicies = body.map((policy) => ({
    ...policy,
    acceptance_datetime: acceptanceDateTime,
    user_id: userId,
  }));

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

  const cookiePolicies = await CookiePolicy.findAll({
    where: { user_id: userId },
  });

  if (!cookiePolicies || cookiePolicies.length === 0) {
    return [];
  }

  return cookiePolicies.map((policy) => policy.dataValues);
}

export async function updateUserCookiesPolicyService(
  body: CreateUserCookiesPolicyBody[],
  userId: string
) {
  if (!userId || body.length === 0) {
    throw new Error('Invalid data');
  }

  const cookieIds = body.map((policy) => policy.cookie_id);
  await validateCookieIds(cookieIds);

  const existingPolicies = await CookiePolicy.findAll({
    where: { user_id: userId },
  });

  const existingCookieIds = new Set(
    existingPolicies.map((p) => p.dataValues.cookie_id)
  );
  const requestedCookieIds = new Set(cookieIds);

  const cookiesToDelete = existingPolicies
    .filter((p) => !requestedCookieIds.has(p.dataValues.cookie_id))
    .map((p) => p.dataValues.cookie_id);

  const cookiesToCreate = body.filter(
    (policy) => !existingCookieIds.has(policy.cookie_id)
  );

  try {
    if (cookiesToDelete.length > 0) {
      await CookiePolicy.destroy({
        where: {
          user_id: userId,
          cookie_id: cookiesToDelete,
        },
      });
    }

    if (cookiesToCreate.length > 0) {
      const cookiePoliciesToCreate = cookiesToCreate.map((policy) => ({
        ...policy,
        acceptance_datetime: new Date(),
        user_id: userId,
      }));
      await CookiePolicy.bulkCreate(cookiePoliciesToCreate);
    }

    const allPolicies = await CookiePolicy.findAll({
      where: { user_id: userId },
    });
    return allPolicies.map((p) => p.dataValues);
  } catch (error) {
    throw new Error(`Error updating cookie policies: ${error}`);
  }
}
