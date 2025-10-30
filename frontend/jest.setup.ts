// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Fernando Navarro Páez
*   Luis Aviles
*   Elena Mengual Mesa
*   Víctor Joaquín Ruipérez Oya
*/
import '@testing-library/jest-dom';
import crypto from 'crypto';

const stableT = (key: string) => key;
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: stableT, // Use the stable reference
    i18n: {
      changeLanguage: () => new Promise(() => {}),
      // you can add other i18n properties here if your component relies on them
    },
  }),
}));

if (typeof global.TextEncoder === 'undefined') {
  const util = require('util');
  global.TextEncoder = util.TextEncoder;
  global.TextDecoder = util.TextDecoder;
}
jest.mock('@mui/material/ButtonBase/TouchRipple', () => ({
  __esModule: true,
  default: () => null,
}));

Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: () => crypto.randomUUID(),
  },
});