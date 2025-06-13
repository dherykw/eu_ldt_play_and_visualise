import { AuthProvider } from '../interfaces/auth-provider.interface.js';
import { IdentityManagementAuthProvider } from './identity-management.provider.js';
import { KeycloakAuthProvider } from './keycloak-local.provider.js';

export const authProvider: AuthProvider =
  process.env.AUTH_PROVIDER === 'TOOL5'
    ? new IdentityManagementAuthProvider()
    : new KeycloakAuthProvider();
