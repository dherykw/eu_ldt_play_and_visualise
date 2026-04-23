// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { RouteGenericInterface } from 'fastify';

export enum ActionType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
}

export enum RelationType {
  PARENT = 'PARENT',
  CHILD = 'CHILD',
  USES = 'USES',
}

export enum AssetsType {
  MUNICIPALITY = 'Municipality',
  DATASOURCE = 'DataSource',
  DATALAYER = 'DataLayer',
  PLOT = 'Plot',
  MAP = 'Map',
  REPORT = 'Report',
}

export type RelationConfig = {
  relationName: string;
  relationType: RelationType;
};

export interface AssetLineageType {
  asset_id: string;
  relation: RelationType;
  timestap?: Date;
}

export interface AssetChangeType {
  user_id: string;
  action: ActionType;
  fields?: string[];
  timestap?: Date;
}

export interface AssetParams {
  id: string;
}

export interface AssetBody {
  name: string;
  type: string;
  owner: string;
  data_id: string;
  lineage: AssetLineageType[];
  change: AssetChangeType;
}

export interface AssetRoute extends RouteGenericInterface {
  Body: AssetBody;
  Params: AssetParams;
}

export interface AssetWithAssociations {
  dataValues: {
    id: string;
    name: string;
    type: string;
    owner: string;
    data_id: string;
    created_at: Date;
    last_modified: Date;
    deleted: boolean;
    is_hidden: boolean;
    AssetLineages?: AssetLineageType[];
    AssetChanges?: AssetChangeType[];
  };
}
