// SPDX-License-Identifier: EUPL-1.2
import type { FastifyRequest } from 'fastify';
import type { Transaction } from 'sequelize';
import { validate } from 'uuid';
import { UserMunicipality } from '../models/userMunicipality.model.js';
import { authProvider } from '../providers/provider-resolver.js';

export function municipalityMembershipEnabled(): boolean {
  return process.env.MUNICIPALITY_ACCESS_MODE === 'membership';
}

export async function municipalityActor(request: FastifyRequest): Promise<string> {
  const token = request.cookies.access_token ?? (
    municipalityMembershipEnabled() ? request.headers?.authorization?.match(/^Bearer (\S+)$/i)?.[1] : undefined
  );
  const { userInfo } = await authProvider.getUserInfo(token);
  const subject = userInfo?.sub;
  if (municipalityMembershipEnabled() && (typeof subject !== 'string' || !validate(subject))) {
    throw new Error('Forbidden access: identity has no valid municipal subject');
  }
  return subject;
}

export async function municipalityIdsFor(subject: string): Promise<string[]> {
  const memberships = await UserMunicipality.findAll({ where: { user_id: subject } });
  return memberships.map((member) => member.getDataValue('municipality_id'));
}

export async function assertMunicipalityMember(
  subject: string,
  municipalityId: string,
  transaction?: Transaction,
): Promise<void> {
  const member = await UserMunicipality.findOne({
    where: { user_id: subject, municipality_id: municipalityId },
    ...(transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {}),
  });
  if (!member) throw new Error('Forbidden access: municipal membership required');
}

export async function grantMunicipality(
  subject: string,
  municipalityId: string,
  transaction: Transaction,
): Promise<void> {
  await UserMunicipality.create({ user_id: subject, municipality_id: municipalityId }, { transaction });
}
