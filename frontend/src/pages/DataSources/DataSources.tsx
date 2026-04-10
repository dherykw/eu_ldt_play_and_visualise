// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 *   Luis Avilés
 */
import { ReactElement } from 'react';
import { BREADCRUMBS } from '../../config/routes.const';
import { CrudPageManager } from '../../crud/CrudPageManager';
import { DataSourceModel as DSModel } from '../../models/datasources.model';
import { DataSourceFormAdapter, DataSourceFormData as DSFormData } from './DataSourceForm';
import DataList from './DataSourceList';
import DataSourcesFilter from './DataSourcesFilter';

const DOMAIN = 'dataSources';

const DataSources = function DataSourcesComponent(): ReactElement {
  return (
    <CrudPageManager<DSModel, DSFormData>
      domain={DOMAIN}
      domainKey={`domains.${DOMAIN}`}
      breadcrumb={BREADCRUMBS.DATASOURCES}
      components={{
        Filters: DataSourcesFilter,
        List: DataList,
        FormComponent: DataSourceFormAdapter,
      }}
    />
  );
};

export default DataSources;
