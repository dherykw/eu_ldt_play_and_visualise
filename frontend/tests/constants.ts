// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Anthony Leon
 */
import { User } from '../src/models/user.model';

export const MOCK_USER: User = {
  sub: 'ee829b0b-27d3-4921-b893-ff517fab123b',
  email_verified: true,
  name: 'Anthony Leon',
  preferred_username: 'anthony',
  given_name: 'Anthony',
  family_name: 'Leon',
  email: 'anthony.leon@nunsys.com',
  roles: ['Admin'],
  permissions: ['resource_access.tool1.roles.test', 'resource_access.tool1.roles.Admin'],
};

export default MOCK_USER;
