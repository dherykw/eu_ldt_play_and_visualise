// SPDX-License-Identifier: EUPL-1.2
import { Navigate, Route } from 'react-router-dom';
import { APP_ROUTES } from '../config/routes.const';
import { BatchExecutionsProvider } from '../components/PVBatchGeneral/BatchExecutionsContext';
import { BatchPlotProvider } from '../components/PVBatchGeneral/BatchPlotContext';
import { ReadOnlyProvider } from '../context/ReadOnlyContext';
import AuthGuard from '../guards/AuthGuard';
import Assets from '../pages/Assets/Assets';
import DataLayers from '../pages/DataLayers/DataLayers';
import DataSources from '../pages/DataSources/DataSources';
import Instances from '../pages/Instances/Instances';
import LogRevision from '../pages/LogRevision/LogRevision';
import MapsVisualisation from '../pages/Maps/Maps';
import Municipalities from '../pages/Municipalities/Municipalities';
import Plots from '../pages/Plots/Plots';
import Reports from '../pages/Report/Reports';

function ReadOnlyMapsVisualisation({ isEmbedded }: { readonly isEmbedded: boolean }) {
  return (
    <ReadOnlyProvider isEmbedded={isEmbedded}>
      <BatchExecutionsProvider>
        <BatchPlotProvider>
          <MapsVisualisation />
        </BatchPlotProvider>
      </BatchExecutionsProvider>
    </ReadOnlyProvider>
  );
}

export function legacyRoutes() {
  return (
    <>
      <Route
        path={APP_ROUTES.MAPS}
        element={<Navigate to={APP_ROUTES.MAPS_VISUALISATION} replace />}
      />
      <Route
        path={APP_ROUTES.MAPS_VISUALISATION}
        element={<ReadOnlyMapsVisualisation isEmbedded={false} />}
      />
      <Route
        path={`${APP_ROUTES.MAPS_VISUALISATION}/:id`}
        element={<ReadOnlyMapsVisualisation isEmbedded={false} />}
      />
      <Route path={APP_ROUTES.REPORTS} element={<Reports />} />
      <Route path={APP_ROUTES.ALL_REPORTS} element={<Reports />} />
      <Route path={APP_ROUTES.INSTANCES} element={<Instances />} />
      <Route path={APP_ROUTES.INSTANCES_ALL} element={<Instances />} />
      <Route element={<AuthGuard />}>
        <Route path={APP_ROUTES.DATASOURCES} element={<DataSources />} />
        <Route path={APP_ROUTES.MUNICIPALITIES} element={<Municipalities />} />
        <Route path={APP_ROUTES.DATALAYERS} element={<DataLayers />} />
        <Route path="/dataLayers/:dataLayerId/plots" element={<Plots />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/log-revision" element={<LogRevision />} />
      </Route>
    </>
  );
}

export function legacyEmbedRoute() {
  return (
    <Route
      path={`${APP_ROUTES.EMBED_MAPS_VISUALISATION}/:id`}
      element={<ReadOnlyMapsVisualisation isEmbedded />}
    />
  );
}
