// SPDX-License-Identifier: EUPL-1.2
import { describe, expect, it } from 'vitest';
import { canWriteMunicipalMap, requestMunicipality, resolveMunicipalScope, type MunicipalActor } from '../../../src/tenancy/context';

const a = '70c10d1c-4138-446b-8491-a5eba3798dc4';
const b = '8e553ecb-a531-47bd-9a7a-f7759f5232a3';
const actor: MunicipalActor = { subject: 'bca7dadc-b8db-4c72-99e9-f8423926ec80', memberships: [a], roles: ['Admin'], permissions: [] };

describe('municipal scope', () => {
  it('only accepts a selected municipality from verified membership', () => {
    expect(resolveMunicipalScope(actor, a)).toMatchObject({ municipalityIds: [a], selected: a });
    expect(() => resolveMunicipalScope(actor, b)).toThrow('Municipal membership required');
    expect(() => resolveMunicipalScope(null, a)).toThrow('Municipal membership required');
  });

  it('requires membership of every municipality before offering map editing', () => {
    requestMunicipality.run({ scope: resolveMunicipalScope(actor, a) }, () => {
      expect(canWriteMunicipalMap([{ id: a }])).toBe(true);
      expect(canWriteMunicipalMap([{ id: a }, { id: b }])).toBe(false);
      expect(canWriteMunicipalMap([])).toBe(false);
    });
  });

  it('preserves public access without granting any municipal permissions', () => {
    expect(resolveMunicipalScope(null)).toEqual({ actor: null, municipalityIds: [], selected: null });
    expect(resolveMunicipalScope(actor)).toMatchObject({ municipalityIds: [a], selected: null });
  });
});
