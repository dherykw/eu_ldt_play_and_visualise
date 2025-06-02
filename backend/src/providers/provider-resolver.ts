import { AuthProvider } from '../interfaces/auth-provider.interface';
import { IdentityManagementAuthProvider } from './identity-management.provider';
import { KeycloakAuthProvider } from './keycloak-local.provider';

export const authProvider: AuthProvider =
  process.env.AUTH_PROVIDER === 'TOOL5'
    ? new IdentityManagementAuthProvider()
    : new KeycloakAuthProvider();
