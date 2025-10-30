// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { useEffect } from 'react';
import { useBreadcrumb } from '../../context/BreadcrumbContext';

export const Dashboard = function Dashboard() {
  const { setBreadcrumbs } = useBreadcrumb();

  useEffect(() => {
    setBreadcrumbs([]);
  }, [setBreadcrumbs]);

  return <div>Dashboard</div>;
};

export default Dashboard;
