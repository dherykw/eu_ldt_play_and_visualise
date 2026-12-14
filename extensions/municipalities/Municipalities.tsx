// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { ReactElement } from 'react';
import { BREADCRUMBS } from '@ldt-pv/extension-host';
import { CrudPageManager } from '@ldt-pv/extension-host';
import { MunicipalitiesModel as MUModel } from '@ldt-pv/extension-host';
import MunicipalitiesFilter from './MunicipalitiesFilter';
import {
  MunicipalitiesFormData as MUFormData,
  MunicipalitiesFormAdapter,
} from './MunicipalitiesForm';
import DataList from './MunicipalitiesList';

const DOMAIN = 'municipalities';

const Municipalities = function MunicipalitiesComponent(): ReactElement {
  return (
    <CrudPageManager<MUModel, MUFormData>
      domain={DOMAIN}
      domainKey={`domains.${DOMAIN}`}
      breadcrumb={BREADCRUMBS.MUNICIPALITIES}
      components={{
        Filters: MunicipalitiesFilter,
        List: DataList,
        FormComponent: MunicipalitiesFormAdapter,
      }}
    />
  );
};

export default Municipalities;
