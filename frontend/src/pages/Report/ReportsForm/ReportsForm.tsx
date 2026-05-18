// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { arrayMove } from '@dnd-kit/sortable';
import { Box } from '@mui/material';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import utc from 'dayjs/plugin/utc';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';

import FormHeader from '../../../components/Forms/FormHeader';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import UnsavedChangesGuard from '../../../components/Forms/UnsavedChangesGuard';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import useAvailableMapItems from '../../../hooks/useAvailableMapItems';
import useSelectedMapItems from '../../../hooks/useSelectedMapItems';
import useValidateUniqueHook from '../../../hooks/useValidateUnique';
import { ReportsFormData, ReportsModel } from '../../../models/reports.model';
import { IApiService } from '../../../services/api/IApiService';
import { parseRRULE } from '../utils/reportsRules';
import { transformDataSources } from '../utils/reportsUtils';
import ReportsFormLayers from './layers/ReportsFormLayers';
import ReportsFormPlots from './plots/ReportsFormPlots';
import ReportsFormFrequency from './ReportsFormFrequency';
import ReportsFormGeneral from './ReportsFormGeneral';
import { MapScopeEnum } from '../../../models/maps.model';

dayjs.extend(utc);
dayjs.extend(customParseFormat);

interface ReportsFormProps {
  readonly initialData?: Partial<ReportsFormData>;
  readonly onSubmit: (data: ReportsFormData) => void;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: ReportsFormData) => void;
  readonly formTitle: string;
  readonly isReadOnly?: boolean;
}

function ReportsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
  formTitle,
  isReadOnly = false,
}: ReportsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { mapId: mapIdFromUrl } = useParams<{ mapId: string }>();
  const mapId = mapIdFromUrl ?? (initialData as ReportsFormData & { map_id?: string })?.map_id;
  const reportId = (initialData as Partial<ReportsModel>)?.id;
  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const [reportData, setReportData] = useState<ReportsModel | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);

  useEffect(() => {
    if (mapId && reportId) {
      const fetchReport = async () => {
        setIsLoadingReport(true);
        try {
          const data = await apiService.request<ReportsModel>(
            `maps/${mapId}/reports/${reportId}`,
            'GET',
          );
          setReportData(data);
        } catch {
          setReportData(null);
        } finally {
          setIsLoadingReport(false);
        }
      };
      void fetchReport();
    }
  }, [mapId, reportId, apiService]);

  const { validator, isValidating, ErrorUniqueSnackbar, currentErrorMessage } =
    useValidateUniqueHook<ReportsModel>({
      apiService,
      resourceName: `maps/${mapId}/reports`,
      fieldName: 'name',
      initialValue: initialData?.name,
      isEditContext,
      serverErrorMessage: t('common.serverError'),
      connectionErrorMessage: t('common.fetchError'),
    });

  const shouldFetchMap = !reportId;
  const { allMapsLoading, mapImage, availableLayers, availablePlots } = useAvailableMapItems(
    shouldFetchMap ? mapId : null,
  );

  const effectiveMapImage = reportData?.map?.map_image ?? mapImage;
  const effectiveAvailableLayers = useMemo(
    () =>
      reportData?.map?.layers
        ? reportData.map.layers.map((layer) => ({
            id: layer.layerId,
            name: layer.configuration.name,
          }))
        : availableLayers,
    [reportData?.map?.layers, availableLayers],
  );
  const effectiveAvailablePlots = useMemo(
    () =>
      reportData?.map?.plots
        ? reportData.map.plots.map((plot) => ({
            id: plot.id,
            name: plot.configuration.name,
          }))
        : availablePlots,
    [reportData?.map?.plots, availablePlots],
  );
  const effectiveLoading = reportId ? isLoadingReport : allMapsLoading;

  const readOnlyRestrictedRead = useMemo(
    () => (reportData ?? initialData)?.restricted_read,
    [reportData, initialData],
  );
  const readOnlyRestrictedWrite = useMemo(
    () => (reportData ?? initialData)?.restricted_write,
    [reportData, initialData],
  );

  const [mapErrors] = useState<MapError[]>([]);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    trigger,
    getValues,
    setValue,
    formState: { isSubmitting, dirtyFields, isValid },
  } = useForm<ReportsFormData>({
    mode: 'all',
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
      restricted_read: initialData?.restricted_read ?? [],
      restricted_write: initialData?.restricted_write ?? [],
      layers: transformDataSources(initialData?.layers),
      plots: transformDataSources(initialData?.plots),
      frecuency: initialData?.frecuency ?? {
        freqType: 'ONE_TIME',
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    },
  });

  const freqType = watch('frecuency.freqType');
  const watchedLayers = watch('layers');
  const watchedPlots = watch('plots');
  const watchedStartDate = watch('frecuency.startDate');
  const watchedMonthDay = watch('frecuency.monthDay');
  const watchedEndDate = watch('frecuency.endDate');

  const selectedLayerItems = useSelectedMapItems(watchedLayers, effectiveAvailableLayers);
  const selectedPlotItems = useSelectedMapItems(watchedPlots, effectiveAvailablePlots);

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as ReportsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    if (
      initialData &&
      effectiveAvailableLayers.length > 0 &&
      effectiveAvailablePlots.length > 0 &&
      !isLoading
    ) {
      const dataToUse = reportData ?? initialData;
      reset({
        name: initialData.name ?? '',
        description: initialData.description ?? '',
        scope: initialData.scope ?? 'PRIVATE',
        restricted_read: dataToUse.restricted_read ?? [],
        restricted_write: dataToUse.restricted_write ?? [],
        layers: transformDataSources(initialData.layers),
        plots: transformDataSources(initialData.plots),
        frecuency: initialData.frecuency,
      });
    }
  }, [initialData, reportData, reset, effectiveAvailableLayers, effectiveAvailablePlots]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean =
    actualIsSubmitting || isDisabledByEditState || isValidating || !isValid;

  const handleValidateBeforeSave = async (): Promise<boolean> => trigger();

  const handleLayersSelectionChange = (selectedIds: (string | number)[]) => {
    setValue('layers', selectedIds.map(String), { shouldDirty: true });
  };
  const handleReorderLayers = (activeId: string, overId: string) => {
    const currentLayers = getValues('layers') ?? [];
    const activeIndex = currentLayers.indexOf(activeId);
    const overIndex = currentLayers.indexOf(overId);
    if (activeIndex !== -1 && overIndex !== -1 && activeIndex !== overIndex) {
      const reordered = arrayMove(currentLayers, activeIndex, overIndex);
      setValue('layers', reordered, { shouldDirty: true });
    }
  };
  const handleRemoveLayer = (layerId: string) => {
    const current = getValues('layers') ?? [];
    const updated = current.filter((id) => id !== layerId);
    setValue('layers', updated, { shouldDirty: true });
  };

  const handlePlotsSelectionChange = (selectedIds: (string | number)[]) => {
    setValue('plots', selectedIds.map(String), { shouldDirty: true });
  };
  const handleReorderPlots = (activeId: string, overId: string) => {
    const currentPlots = getValues('plots') ?? [];
    const activeIndex = currentPlots.indexOf(activeId);
    const overIndex = currentPlots.indexOf(overId);
    if (activeIndex !== -1 && overIndex !== -1 && activeIndex !== overIndex) {
      const reordered = arrayMove(currentPlots, activeIndex, overIndex);
      setValue('plots', reordered, { shouldDirty: true });
    }
  };
  const handleRemovePlot = (plotId: string) => {
    const current = getValues('plots') ?? [];
    const updated = current.filter((id) => id !== plotId);
    setValue('plots', updated, { shouldDirty: true });
  };

  const handleFormSubmit: SubmitHandler<ReportsFormData> = (data) => {
    const transformedLayers = transformDataSources(data.layers);
    const transformedPlots = transformDataSources(data.plots);

    const transformedData = {
      ...data,
      layers: transformedLayers,
      plots: transformedPlots,
    };

    if (data.scope !== MapScopeEnum.RESTRICTED) {
      delete transformedData.restricted_read;
      delete transformedData.restricted_write;
    }
    onSubmit(transformedData);
  };

  return (
    <Box component="form" data-testid="reports-form">
      <ErrorUniqueSnackbar />
      {formTitle && (
        <FormHeader
          formTitle={formTitle}
          onCancel={onCancel}
          onSave={handleSubmit(handleFormSubmit)}
          isLoading={actualIsSubmitting}
          isSubmitDisabled={isSubmitDisabled}
          onValidate={handleValidateBeforeSave}
        />
      )}

      <ReportsFormGeneral
        control={control}
        validator={validator}
        currentErrorMessage={currentErrorMessage}
        mapImage={effectiveMapImage}
        isLoadingMap={effectiveLoading}
        initialData={initialData}
        isReadOnly={isReadOnly}
        readOnlyRestrictedRead={readOnlyRestrictedRead}
        readOnlyRestrictedWrite={readOnlyRestrictedWrite}
      />

      {!isReadOnly && (
        <ReportsFormFrequency
          control={control}
          getValues={getValues}
          setValue={setValue}
          trigger={trigger}
          freqType={freqType}
          watchedStartDate={watchedStartDate}
          watchedMonthDay={watchedMonthDay}
          watchedEndDate={watchedEndDate}
          isReadOnly={isReadOnly}
          dirtyFields={dirtyFields}
        />
      )}

      <Box
        sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'column', md: 'row' } }}
      >
        <Box sx={{ flex: 1, minWidth: 0, width: '100%' }} data-testid={'report-form-layers'}>
          <ReportsFormLayers
            control={control}
            initialLayers={initialData?.layers ?? []}
            watchedLayers={watchedLayers}
            availableLayers={effectiveAvailableLayers}
            selectedLayerItems={selectedLayerItems}
            mapErrors={mapErrors}
            onSelectionChange={handleLayersSelectionChange}
            onReorderLayers={handleReorderLayers}
            onRemoveLayer={handleRemoveLayer}
            isReadOnly={isReadOnly}
          />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0, width: '100%' }} data-testid={'report-form-plots'}>
          <ReportsFormPlots
            control={control}
            initialPlots={initialData?.plots ?? []}
            watchedPlots={watchedPlots}
            availablePlots={effectiveAvailablePlots}
            selectedPlotItems={selectedPlotItems}
            mapErrors={mapErrors}
            onSelectionChange={handlePlotsSelectionChange}
            onReorderPlots={handleReorderPlots}
            onRemovePlot={handleRemovePlot}
            isReadOnly={isReadOnly}
          />
        </Box>
      </Box>
      <UnsavedChangesGuard isDirty={Object.keys(dirtyFields).length > 0 && !isReadOnly} />
    </Box>
  );
}

ReportsForm.defaultProps = {
  initialData: { name: '', description: '', scope: 'PRIVATE', layers: [], plots: [] },
  onChange: () => {},
};

export function ReportsFormAdapter(props: Readonly<FormComponentRenderProps<ReportsFormData>>) {
  const { initialData, onSubmit, onCancel, isLoading, formTitle } = props;

  const convertedInitialData: Partial<ReportsFormData> | undefined = initialData
    ? {
        ...initialData,
        frecuency:
          typeof initialData.frecuency === 'string'
            ? (parseRRULE(initialData.frecuency) ?? undefined)
            : initialData.frecuency,
      }
    : undefined;

  const isReadOnly = !formTitle;

  return (
    <ReportsForm
      initialData={convertedInitialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      formTitle={formTitle}
      isReadOnly={isReadOnly}
    />
  );
}

export default ReportsForm;
