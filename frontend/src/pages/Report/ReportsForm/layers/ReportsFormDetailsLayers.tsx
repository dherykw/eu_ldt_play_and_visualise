// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import { LayerItem } from '../../../../models/reports.model';
import ReportsFormDetailsItemsList from '../shared/ReportsFormDetailsItemsList';

interface ReportsFormDetailsLayersProps {
  readonly selectedLayerItems: LayerItem[];
}

function ReportsFormDetailsLayers({
  selectedLayerItems,
}: ReportsFormDetailsLayersProps): React.ReactElement {
  return (
    <ReportsFormDetailsItemsList
      items={selectedLayerItems}
      titleKey="domains.reports.sections.layers"
    />
  );
}

export default ReportsFormDetailsLayers;
