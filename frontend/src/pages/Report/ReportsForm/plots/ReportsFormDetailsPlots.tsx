// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import { LayerItem } from '../../../../models/reports.model';
import ReportsFormDetailsItemsList from '../shared/ReportsFormDetailsItemsList';

interface ReportsFormDetailsPlotsProps {
  readonly selectedPlotItems: LayerItem[];
}

function ReportsFormDetailsPlots({
  selectedPlotItems,
}: ReportsFormDetailsPlotsProps): React.ReactElement {
  return (
    <ReportsFormDetailsItemsList
      items={selectedPlotItems}
      titleKey="domains.reports.sections.plots"
    />
  );
}

export default ReportsFormDetailsPlots;
