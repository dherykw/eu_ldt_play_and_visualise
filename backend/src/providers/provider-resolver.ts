// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Victor J. Ruiperez
 *   Diego Urseira
 */
import { AuthProvider } from '../interfaces/auth-provider.interface.js';
import { IdentityManagementAuthProvider } from './identity-management.provider.js';
import { KeycloakAuthProvider } from './keycloak-local.provider.js';

export const authProvider: AuthProvider =
  process.env.AUTH_PROVIDER === 'TOOL5'
    ? new IdentityManagementAuthProvider()
    : new KeycloakAuthProvider();
