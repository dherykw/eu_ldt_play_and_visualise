// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { ReactElement, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHasExtension } from '../../extensions/DeploymentExtensions';
import { BREADCRUMBS } from '../../config/routes.const';
import { CrudPageManager } from '../../crud/CrudPageManager';
import { DataLayersFormData, DataLayerModel as DLModel } from '../../models/dataLayers.model';
import DataLayersFilter from './DataLayersFilter';
import { DataLayersFormAdapter } from './DataLayersForm';
import DataList from './DataLayersList';

const DOMAIN = 'dataLayers';

const DataLayers = function DataLayersComponent(): ReactElement {
  const navigate = useNavigate();
  const charts = useHasExtension('charts');

  const handlePlots = useCallback(
    (record: DLModel): void => {
      navigate(`/dataLayers/${record.id}/plots`, { state: { dataLayerName: record.name } });
    },
    [navigate],
  );

  const customHandlers = useMemo(
    () => (charts ? { onPlots: handlePlots } : undefined),
    [charts, handlePlots],
  );

  return (
    <CrudPageManager<DLModel, DataLayersFormData>
      domain={DOMAIN}
      domainKey={`domains.${DOMAIN}`}
      breadcrumb={BREADCRUMBS.DATALAYERS}
      components={{
        Filters: DataLayersFilter,
        List: DataList,
        FormComponent: DataLayersFormAdapter,
      }}
      customHandlers={customHandlers}
    />
  );
};

export default DataLayers;
