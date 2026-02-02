// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { Box } from '@mui/material';
import React, { useContext, useEffect, useState, useRef } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { arrayMove } from '@dnd-kit/sortable';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
import { createUniqueNameValidator } from '../../../components/Forms/validations/useUniqueNameValidator';
import { ApiServiceContext } from '../../../context/ApiServiceContext';
import useValidateUniqueHook from '../../../hooks/useValidateUnique';
import { IApiService } from '../../../services/api/IApiService';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { ReportsModel, ReportsFormData } from '../../../models/reports.model';
import ReportsFormGeneral from './ReportsFormGeneral';
import ReportsFormLayers from './layers/ReportsFormLayers';
import ReportsFormPlots from './plots/ReportsFormPlots';
import ReportsFormFrequency from './ReportsFormFrequency';
import useAvailableMapItems from '../../../hooks/useAvailableMapItems';
import useSelectedMapItems from '../../../hooks/useSelectedMapItems';
import { transformDataSources, parseRRULE } from '../utils/reportsUtils';
import FormHeader from '../../../components/Forms/FormHeader';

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
  const TRANSLATION_PREFIX = 'domains.reports';
  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUniqueHook<ReportsModel>({
    apiService,
    resourceName: `maps/${mapId}/reports`,
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const { allMapsLoading, mapImage, availableLayers, availablePlots } = useAvailableMapItems(mapId);

  const [mapErrors] = useState<MapError[]>([]);
  const lastValidatedName = useRef<string | null>(null);
  const lastNameValidationResult = useRef<boolean | string>(true);
  const lastInitialDataId = useRef<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    trigger,
    getValues,
    setValue,
    formState: { isSubmitting, dirtyFields },
  } = useForm<ReportsFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      scope: initialData?.scope ?? 'PRIVATE',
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

  const selectedLayerItems = useSelectedMapItems(watchedLayers, availableLayers);
  const selectedPlotItems = useSelectedMapItems(watchedPlots, availablePlots);

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as ReportsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    const currentDataId =
      (initialData as ReportsFormData & { id?: string })?.id ?? initialData?.name ?? '';

    if (
      initialData &&
      availableLayers.length > 0 &&
      availablePlots.length > 0 &&
      lastInitialDataId.current !== currentDataId
    ) {
      reset({
        name: initialData.name ?? '',
        description: initialData.description ?? '',
        scope: initialData.scope ?? 'PRIVATE',
        layers: transformDataSources(initialData.layers),
        plots: transformDataSources(initialData.plots),
        frecuency: initialData.frecuency,
      });
      lastInitialDataId.current = currentDataId;
    }
  }, [initialData, reset, availableLayers, availablePlots]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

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

    onSubmit(transformedData);
  };

  const validateName = async (value: string): Promise<boolean | string> => {
    if (value === lastValidatedName.current) return lastNameValidationResult.current;

    const baseValidator = createUniqueNameValidator(
      validator,
      t(`${TRANSLATION_PREFIX}.errors.nameExists`),
      t('common.apiError'),
    );

    try {
      const result = await baseValidator(value);
      lastValidatedName.current = value;
      lastNameValidationResult.current = result;
      return result;
    } catch (error) {
      return error instanceof Error && error.message === 'API_CONNECTION_ERROR'
        ? t('common.apiConnectionError')
        : t('common.apiError');
    }
  };

  return (
    <Box component="form" data-testid="reports-form">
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
        validateName={validateName}
        mapImage={mapImage}
        isLoadingMap={allMapsLoading}
        initialData={initialData}
        isReadOnly={isReadOnly}
      />

      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
        <Box sx={{ flex: 1, minWidth: 0, width: '100%' }} data-testid={'report-form-layers'}>
          <ReportsFormLayers
            control={control}
            initialLayers={initialData?.layers ?? []}
            watchedLayers={watchedLayers}
            availableLayers={availableLayers}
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
            availablePlots={availablePlots}
            selectedPlotItems={selectedPlotItems}
            mapErrors={mapErrors}
            onSelectionChange={handlePlotsSelectionChange}
            onReorderPlots={handleReorderPlots}
            onRemovePlot={handleRemovePlot}
            isReadOnly={isReadOnly}
          />
        </Box>
      </Box>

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
        />
      )}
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
            ? parseRRULE(initialData.frecuency)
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
