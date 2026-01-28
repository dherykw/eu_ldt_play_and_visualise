// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { SecurityType, SourceType } from '../config/config.const';

export interface DataSourceModel {
  id: string;
  name: string;
  sourceConfiguration?: {
    type: SourceType;
    url?: string;
    headers?: { key: string; value: string }[];
  };
  securityConfiguration?: {
    type: SecurityType;
    authServer?: string;
    clientId?: string;
    clientSecret?: string;
    headers?: { key: string; value: string }[];
  };
}
