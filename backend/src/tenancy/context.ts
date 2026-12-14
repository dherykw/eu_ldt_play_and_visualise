// SPDX-License-Identifier: EUPL-1.2
import { AsyncLocalStorage } from 'node:async_hooks';
import { validate } from 'uuid';

export interface MunicipalActor {
  subject: string;
  memberships: string[];
  roles: string[];
  permissions: string[];
}

export interface MunicipalScope {
  actor: MunicipalActor | null;
  municipalityIds: string[];
  selected: string | null;
}

export const requestMunicipality = new AsyncLocalStorage<{ scope?: MunicipalScope }>();

export function resolveMunicipalScope(actor: MunicipalActor | null, selected?: string): MunicipalScope {
  const memberships = actor?.memberships ?? [];
  if (selected !== undefined && (!validate(selected) || !memberships.includes(selected.toLowerCase()))) {
    throw new Error('Municipal membership required');
  }
  return {
    actor,
    municipalityIds: selected === undefined ? memberships : [selected.toLowerCase()],
    selected: selected?.toLowerCase() ?? null,
  };
}

export function currentMunicipalScope(): MunicipalScope | undefined {
  return requestMunicipality.getStore()?.scope;
}

export function canWriteMunicipalMap(municipalities: { id: string }[]): boolean {
  const scope = currentMunicipalScope();
  if (!scope) return true;
  return municipalities.some(({ id }) => scope.municipalityIds.includes(id)) &&
    municipalities.every(({ id }) => scope.actor?.memberships.includes(id));
}
