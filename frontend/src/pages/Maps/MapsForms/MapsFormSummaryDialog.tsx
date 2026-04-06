// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import React from 'react';
import MapSummary from '../../../components/MapSummary/MapSummary';
import { MapPlot, MapLayer } from '../../../models/maps.model';

interface MapsFormSummaryDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly mapName: string;
  readonly mapStyle: string | undefined;
  readonly mapScope: string;
  readonly plots: MapPlot[];
  readonly layers: MapLayer[];
  readonly municipalities: string[];
}

export function MapsFormSummaryDialog({
  isOpen,
  onClose,
  mapName,
  mapStyle,
  mapScope,
  plots,
  layers,
  municipalities,
}: Readonly<MapsFormSummaryDialogProps>): React.ReactElement {
  return (
    <MapSummary
      open={isOpen}
      onClose={onClose}
      mapName={mapName}
      mapStyle={mapStyle ?? ''}
      mapScope={mapScope}
      plots={plots}
      layers={layers}
      municipalities={municipalities}
    />
  );
}
