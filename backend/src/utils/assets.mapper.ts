interface AssetData {
  id: string;
  name: string;
  type: string;
  owner: string;
  created_at: Date;
  last_modified: Date;
  deleted: boolean;
}

interface Asset {
  dataValues: AssetData;
}

interface AssetResponse {
  id: string;
  name: string;
  type: string;
  owner: string;
  created_at: string;
  last_modified: string;
  deleted: boolean;
}

export function toAssetsListResponse(assets: Asset[]): AssetResponse[] {
  return assets.map((asset) => ({
    id: asset.dataValues.id,
    name: asset.dataValues.name,
    type: asset.dataValues.type,
    owner: asset.dataValues.owner,
    created_at: asset.dataValues.created_at.toISOString(),
    last_modified: asset.dataValues.last_modified.toISOString(),
    deleted: asset.dataValues.deleted,
  }));
}
