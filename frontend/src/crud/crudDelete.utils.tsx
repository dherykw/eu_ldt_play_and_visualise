// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { TFunction } from 'i18next';
import React from 'react';

export const getDeleteConfirmationContent = (
  t: TFunction,
  domainKey: string,
): React.ReactElement => (
  <>
    {t(`${domainKey}.delete_body`)}
    <br />
    {t(`${domainKey}.delete_body_warning`)}
  </>
);
