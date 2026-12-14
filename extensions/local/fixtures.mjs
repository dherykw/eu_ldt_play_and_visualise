// SPDX-License-Identifier: EUPL-1.2
import { writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { insertMunicipalityBBDD } from '../../backend/dist/services/municipality.service.js';

import { subjects } from './identities.mjs';

export async function seedMunicipalities(marker) {
  try {
    await access(marker);
    return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const geographicalBoundary = { minLatitude: 39.44, minLongitude: -0.42, maxLatitude: 39.52, maxLongitude: -0.32 };
  const names = ['Municipio local A', 'Municipio local B'];
  for (const [index, subject] of [subjects.a, subjects.b].entries()) {
    try {
      await insertMunicipalityBBDD({ name: names[index], region: 'Valencia', geographicalBoundary }, subject);
    } catch (error) {
      // An interrupted seed can have committed the first municipality.
      if (error.message !== 'Municipality name already exists') throw error;
    }
  }
  await writeFile(path.resolve(marker), 'ready\n', { flag: 'wx' });
}
