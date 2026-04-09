// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { ReactElement, ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router-dom';
import { BREADCRUMBS } from '../../config/routes.const';
import { CrudPageWrapper } from '../../crud/CrudPageWrapper';
import { DataLayerIdProvider } from '../../context/DataLayerIdContext';
import { PlotsFormData as PLFormData, PlotsModel as PLModel } from '../../models/plots.model';
import PlotsFilter from './PlotsFilter';
import { PlotsFormAdapter } from './PlotsForm';
import DataList from './PlotsList';

const DOMAIN = 'plots';

const Plots = function PlotsComponent(): ReactElement {
  const { dataLayerId } = useParams();
  const location = useLocation();
  const { t } = useTranslation();

  const dataLayerName = location.state?.dataLayerName;
  const plotsPath = `dataLayers/${dataLayerId}/plots`;
  const plotsPathUrl = `/dataLayers/${dataLayerId}/plots`;

  const parentBreadcrumbs = useMemo(
    () => [
      {
        label: t(BREADCRUMBS.DATALAYERS.label),
        path: BREADCRUMBS.DATALAYERS.path,
      },
      {
        label: dataLayerName,
        path: BREADCRUMBS.DATALAYERS.path,
      },
    ],
    [t, dataLayerName],
  );

  const pageTitle = useMemo(() => t('domains.plots.home', { dataLayerName }), [t, dataLayerName]);

  const contextWrapper = (children: ReactNode): ReactElement => (
    <DataLayerIdProvider initialDataLayerId={dataLayerId ?? null}>{children}</DataLayerIdProvider>
  );

  return (
    <CrudPageWrapper<PLModel, PLFormData>
      domain={plotsPath}
      domainKey={`domains.${DOMAIN}`}
      breadcrumb={{
        label: BREADCRUMBS.PLOTS.label,
        path: plotsPathUrl,
      }}
      components={{
        Filters: PlotsFilter,
        List: DataList,
        FormComponent: PlotsFormAdapter,
      }}
      parentBreadcrumbs={parentBreadcrumbs}
      pageTitleOverride={pageTitle}
      contextWrapper={contextWrapper}
    />
  );
};

export default Plots;
