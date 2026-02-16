// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import 'node:http';

declare module 'node:http' {
  interface IncomingMessage {
    context?: Record<string, string>;
  }
}
