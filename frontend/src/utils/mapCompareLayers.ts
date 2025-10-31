// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import type { LayerConfig } from '../components/Maps/maps.interfaces';
import { toBool } from './mapLayerUtils';

export const mergeVisibilityFromCompare = (
  baseLayers: LayerConfig[],
  leftLayers: LayerConfig[],
  rightLayers: LayerConfig[],
): LayerConfig[] => {
  const rightByKey = new Map(rightLayers.map((l) => [l.configuration.key, l]));
  const leftByKey = new Map(leftLayers.map((l) => [l.configuration.key, l]));

  return baseLayers.map((base) => {
    const l = leftByKey.get(base.configuration.key);
    const r = rightByKey.get(base.configuration.key);

    const visibleLeft = l ? toBool(l.configuration.visibility) : false;
    const visibleRight = r ? toBool(r.configuration.visibility) : false;

    const visible = visibleLeft || visibleRight;

    return {
      ...base,
      configuration: {
        ...base.configuration,
        visibility: visible ? 'true' : 'false',
      },
    };
  });
};

export default mergeVisibilityFromCompare;
