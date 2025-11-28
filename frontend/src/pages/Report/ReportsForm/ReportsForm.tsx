// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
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

import FormButtons from '../../../components/Forms/FormButtons';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';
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
import { parseRRULE, generateRRULE, transformDataSources } from '../../../utils/reportsUtils';

dayjs.extend(utc);
dayjs.extend(customParseFormat);

interface ReportsFormProps {
  readonly initialData?: Partial<ReportsFormData>;
  readonly onSubmit: SubmitHandler<ReportsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: ReportsFormData) => void;
}

function ReportsForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  onChange,
}: ReportsFormProps): React.ReactElement {
  const { t } = useTranslation();
  const apiService: IApiService = useContext(ApiServiceContext)!;
  const { mapId } = useParams<{ mapId: string }>();
  const TRANSLATION_PREFIX = 'domains.reports';
  const isEditContext: boolean = !!initialData && 'name' in initialData;

  const { validator, isValidating } = useValidateUniqueHook<ReportsModel>({
    apiService,
    resourceName: `maps/${mapId}/reports`,
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const { allMapsLoading, mapImage, availableLayers, availablePlots } = useAvailableMapItems();

  const [mapErrors] = useState<MapError[]>([]);
  const lastValidatedName = useRef<string | null>(null);
  const lastNameValidationResult = useRef<boolean | string>(true);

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
      frecuency: initialData?.frecuency ?? 'ONE_TIME',
      schedule: {
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    },
  });

  const frequency = watch('frecuency');
  const watchedLayers = watch('layers');
  const watchedPlots = watch('plots');
  const watchedStartDate = watch('schedule.startDate');
  const watchedMonthDay = watch('schedule.monthDay');

  const selectedLayerItems = useSelectedMapItems(watchedLayers, availableLayers);
  const selectedPlotItems = useSelectedMapItems(watchedPlots, availablePlots);

  const convertUuidsToIds = (
    uuids: (string | { id: string | number })[] | undefined,
    availableItems: { id: string; name: string }[],
    useExactMatch: boolean = false,
  ): string[] => {
    if (!uuids || !Array.isArray(uuids) || uuids.length === 0) return [];
    if (!availableItems || !Array.isArray(availableItems) || availableItems.length === 0) return [];

    const transformedUuids = transformDataSources(uuids);
    return transformedUuids
      .filter((uuid): uuid is string => Boolean(uuid) && typeof uuid === 'string')
      .map((uuid) => {
        const matchingItem = useExactMatch
          ? availableItems.find((availItem) => availItem.id === uuid)
          : availableItems.find((availItem) => availItem.id.includes(uuid));
        return matchingItem ? matchingItem.id : uuid;
      });
  };

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as ReportsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    if (initialData && availableLayers.length > 0 && availablePlots.length > 0) {
      const parsedData = parseRRULE(initialData.frecuency);

      reset({
        name: initialData.name ?? '',
        description: initialData.description ?? '',
        scope: initialData.scope ?? 'PRIVATE',
        layers: convertUuidsToIds(initialData.layers, availableLayers, false),
        plots: convertUuidsToIds(initialData.plots, availablePlots, true),
        frecuency: parsedData.freq,
        schedule: parsedData.schedule,
      });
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
    try {
      const rruleString = generateRRULE(data);

      // Validar que hay datos mínimos requeridos
      if (!data.name?.trim()) {
        throw new Error('Name is required');
      }

      if (!data.schedule?.startDate) {
        throw new Error('Start date is required');
      }

      const transformedLayers = transformDataSources(data.layers);
      const transformedPlots = transformDataSources(data.plots);

      // Validar que hay al menos layers o plots
      if (transformedLayers.length === 0 && transformedPlots.length === 0) {
        throw new Error('At least one layer or plot must be selected');
      }

      const transformedData = {
        ...data,
        layers: transformedLayers,
        plots: transformedPlots,
        frecuency: rruleString,
      };

      onSubmit(transformedData);
    } catch (error) {
      // Re-throw the error to be handled by parent component
      throw new Error(
        `Report form submission failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  };

  const validateName = async (value: string): Promise<boolean | string> => {
    if (value === lastValidatedName.current) return lastNameValidationResult.current;
    try {
      const isUnique = await validator(value);
      const result = isUnique || t(`${TRANSLATION_PREFIX}.errors.nameExists`);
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
      <ReportsFormGeneral
        control={control}
        validateName={validateName}
        mapImage={mapImage}
        isLoadingMap={allMapsLoading}
      />

      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
        <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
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
          />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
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
          />
        </Box>
      </Box>

      <ReportsFormFrequency
        control={control}
        getValues={getValues}
        trigger={trigger}
        frequency={frequency}
        watchedStartDate={watchedStartDate}
        watchedMonthDay={watchedMonthDay}
      />

      <FormButtons
        onCancel={onCancel}
        onSave={handleSubmit(handleFormSubmit)}
        isLoading={actualIsSubmitting}
        isSubmitDisabled={isSubmitDisabled}
        onValidate={handleValidateBeforeSave}
      />
    </Box>
  );
}

ReportsForm.defaultProps = {
  initialData: { name: '', description: '', scope: 'PRIVATE', layers: [], plots: [] },
  onChange: () => {},
};

export function ReportsFormAdapter(props: Readonly<FormComponentRenderProps<ReportsFormData>>) {
  const { initialData, onSubmit, onCancel, isLoading, onChange } = props;

  return (
    <ReportsForm
      initialData={initialData}
      onSubmit={onSubmit}
      onCancel={onCancel}
      isLoading={isLoading}
      onChange={onChange}
    />
  );
}

export default ReportsForm;
