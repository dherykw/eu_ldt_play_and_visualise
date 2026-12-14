// SPDX-License-Identifier: EUPL-1.2
import { writeFile } from 'node:fs/promises'

const file = process.argv[2]
const { OAUTH2_CLIENT_SECRET, OAUTH2_CALLBACK_URL, PV_PILOT_PASSWORD_A, PV_PILOT_PASSWORD_B, PV_PILOT_PASSWORD_USER } = process.env
if (![file, OAUTH2_CLIENT_SECRET, OAUTH2_CALLBACK_URL, PV_PILOT_PASSWORD_A, PV_PILOT_PASSWORD_B, PV_PILOT_PASSWORD_USER].every(Boolean)) {
  throw new Error('Provide a destination, callback, client secret and passwords for the three test users')
}
const user = (username, givenName, role, value, id) => ({
  ...(id ? { id } : {}),
  username, firstName: givenName, lastName: 'Piloto', email: `${username}@example.invalid`,
  enabled: true, emailVerified: true, clientRoles: { tool1: [role] },
  credentials: [{ type: 'password', value, temporary: false }],
})
await writeFile(file, JSON.stringify({
  realm: 'pv-pilot', enabled: true, sslRequired: 'external',
  clients: [{
    clientId: 'tool1', enabled: true, protocol: 'openid-connect',
    publicClient: false, secret: OAUTH2_CLIENT_SECRET,
    standardFlowEnabled: true, directAccessGrantsEnabled: false,
    redirectUris: [OAUTH2_CALLBACK_URL],
  }],
  roles: { client: { tool1: [{ name: 'Admin' }, { name: 'User' }] } },
  users: [
    user('pv-admin-a', 'Municipio A', 'Admin', PV_PILOT_PASSWORD_A, process.env.PV_LOCAL_SUBJECT_A),
    user('pv-admin-b', 'Municipio B', 'Admin', PV_PILOT_PASSWORD_B, process.env.PV_LOCAL_SUBJECT_B),
    user('pv-usuario', 'Consulta', 'User', PV_PILOT_PASSWORD_USER, process.env.PV_LOCAL_SUBJECT_USER),
  ],
}), { mode: 0o600 })
