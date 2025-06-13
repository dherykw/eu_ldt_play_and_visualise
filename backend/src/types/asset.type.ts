export enum ActionType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
}

export enum RelationType {
  PARENT = 'PARENT',
  CHILD = 'CHILD',
}

export interface AssetLineage {
  asset_id: string;
  timestap: Date;
  relation: RelationType;
}

export interface AssetChange {
  user_id: string;
  timestap: Date;
  action: ActionType;
  fields?: string[];
}

export interface AssetBody {
  name: string;
  type: string;
  owner: string;
  lineage: AssetLineage[];
  change: AssetChange[];
}
