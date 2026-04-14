// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { createCrudPageConfig } from '../../../src/crud/createCrudPageConfig';
import { CrudPageConfig } from '../../../src/crud/types';
import { FiltersProps, ListProps } from '../../../src/crud/CrudView';
import { FormComponentRenderProps } from '../../../src/components/Forms/FormManager';

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

const mockFiltersComponent: React.ComponentType<FiltersProps> = () => null;
const mockListComponent: React.ComponentType<ListProps<TestModel>> = () => null;
const mockFormComponent: React.ComponentType<FormComponentRenderProps<TestFormData>> = () => null;

describe('createCrudPageConfig', () => {
  it('should apply default values and preserve provided config', () => {
    const config: CrudPageConfig<TestModel, TestFormData> = {
      domain: 'test',
      domainKey: 'domains.test',
      breadcrumb: {
        label: 'Test',
        path: '/test',
      },
      components: {
        Filters: mockFiltersComponent,
        List: mockListComponent,
        FormComponent: mockFormComponent,
      },
    };

    const result = createCrudPageConfig(config);

    expect(result).toEqual({
      domain: 'test',
      domainKey: 'domains.test',
      breadcrumb: {
        label: 'Test',
        path: '/test',
      },
      components: {
        Filters: mockFiltersComponent,
        List: mockListComponent,
        FormComponent: mockFormComponent,
      },
      viewMode: 'list',
      hasKanbanView: false,
      pagination: {
        enableServerPagination: true,
        initialPage: 1,
        initialPageSize: 10,
      },
    });
  });
});
