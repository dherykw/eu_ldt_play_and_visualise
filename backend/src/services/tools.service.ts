// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyRequest } from 'fastify';
import { authProvider } from '../providers/provider-resolver.js';

export class ToolsService {
  private readonly toolsListApiUrl: string | undefined;

  constructor() {
    this.toolsListApiUrl = process.env.TOOLS_LIST_API;
  }

  public async getTools(request: FastifyRequest): Promise<object | false> {
    if (!this.toolsListApiUrl) {
      return false;
    }

    const accessToken = request.cookies.access_token;
    if (!accessToken) {
      return false;
    }

    try {
      const { roles } = await authProvider.getUserInfo(accessToken);
      if (!roles || roles.length === 0) {
        return false;
      }
    } catch {
      return false;
    }

    try {
      const response = await fetch(this.toolsListApiUrl, {
        method: 'GET',
        headers: {
          Cookie: `access_token=${accessToken}`,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        return false;
      }

      return await response.json();
    } catch {
      return false;
    }
  }
}
