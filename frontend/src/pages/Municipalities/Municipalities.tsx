// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { ReactElement } from 'react';
import { BREADCRUMBS } from '../../config/routes.const';
import { CrudPageManager } from '../../crud/CrudPageManager';
import { MunicipalitiesModel as MUModel } from '../../models/municipalities.model';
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
