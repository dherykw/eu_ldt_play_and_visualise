// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

export interface DocumentCreationData {
  content: Buffer;
}

export interface DocumentResponse {
  id: string;
  created_at: Date;
  content?: Buffer;
}
