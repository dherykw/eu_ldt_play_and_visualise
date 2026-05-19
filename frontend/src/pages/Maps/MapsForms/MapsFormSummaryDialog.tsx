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
import { MapLayer, MapPlot } from '../../../models/maps.model';
import { MunicipalitiesModel } from '../../../models/municipalities.model';

interface MapsFormSummaryDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly mapName: string;
  readonly mapStyleId: string;
  readonly mapStyleName: string | undefined;
  readonly mapScope: string;
  readonly plots: MapPlot[];
  readonly layers: MapLayer[];
  readonly municipalities: MunicipalitiesModel[];
  readonly isUserLoggedInAndHasRole: boolean;
}

export function MapsFormSummaryDialog({
  isOpen,
  onClose,
  mapName,
  mapStyleName,
  mapStyleId,
  mapScope,
  plots,
  layers,
  municipalities,
  isUserLoggedInAndHasRole,
}: Readonly<MapsFormSummaryDialogProps>): React.ReactElement {
  return (
    <MapSummary
      open={isOpen}
      onClose={onClose}
      mapName={mapName}
      mapStyleName={mapStyleName}
      mapStyleId={mapStyleId}
      mapScope={mapScope}
      plots={plots}
      layers={layers}
      municipalities={municipalities}
      isUserLoggedInAndHasRole={isUserLoggedInAndHasRole}
    />
  );
}
