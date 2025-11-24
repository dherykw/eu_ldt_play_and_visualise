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
import { useValidateUnique } from '../../../hooks/useValidateUnique';
import { IApiService } from '../../../services/api/IApiService';
import { MapsModel } from '../../../models/maps.model';
import useList from '../../../hooks/useList';
import { MapError } from '../../../components/Maps/maps.interfaces';
import {
  ReportsModel,
  ReportsFormData,
  LayerItem,
  RawMapLayer,
  RawMapPlot,
} from '../../../models/reports.model';
import ReportsFormGeneral from './ReportsFormGeneral';
import ReportsFormLayers from './layers/ReportsFormLayers';
import ReportsFormPlots from './plots/ReportsFormPlots';
import ReportsFormFrequency from './ReportsFormFrequency';

dayjs.extend(utc);
dayjs.extend(customParseFormat);

interface ReportsFormProps {
  readonly initialData?: Partial<ReportsFormData>;
  readonly onSubmit: SubmitHandler<ReportsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: ReportsFormData) => void;
}

const extractMapLayers = (map: MapsModel): LayerItem[] => {
  if (!map.layers || !Array.isArray(map.layers)) return [];
  return (map.layers as unknown as RawMapLayer[]).map((l) => ({
    id: l.id,
    name: l.configuration?.name ?? l.name ?? 'Unnamed Layer',
  }));
};

const extractMapPlots = (map: MapsModel): LayerItem[] => {
  if (!map.plots || !Array.isArray(map.plots)) return [];
  return (map.plots as unknown as RawMapPlot[]).map((p) => ({
    id: p.id,
    name: p.configuration?.name ?? 'Unnamed Plot',
  }));
};

const parseRRULE = (
  rruleString: string | undefined,
): {
  freq: string;
  schedule: ReportsFormData['schedule'];
} => {
  const result = {
    freq: 'ONE_TIME',
    schedule: {
      startDate: null as string | null,
      endDate: null as string | null,
      time: null as string | null,
      daysOfWeek: [] as string[],
      monthDay: '' as number | string,
      monthlyStrategy: 'SKIP' as 'SKIP' | 'LAST_DAY',
    },
  };

  if (!rruleString) return result;

  if (!rruleString.includes('RRULE:')) {
    const dtStartRegex = /DTSTART=([^;]+)/;
    const dtStartMatch = dtStartRegex.exec(rruleString);
    if (dtStartMatch) {
      result.freq = 'ONE_TIME';
      const [startDate] = dtStartMatch.splice(1);
      result.schedule.startDate = startDate;
      result.schedule.time = startDate;
    }
    return result;
  }

  const parts = rruleString.split(';');
  const params = parts.reduce(
    (acc, part) => {
      let key;
      let val;
      if (part.startsWith('RRULE:')) {
        [key, val] = part.replace('RRULE:', '').split('=');
      } else {
        [key, val] = part.split('=');
      }
      if (key && val) {
        acc[key] = val;
      }
      return acc;
    },
    {} as Record<string, string>,
  );

  if (params.FREQ) result.freq = params.FREQ;
  if (params.DTSTART) {
    result.schedule.startDate = params.DTSTART;
    result.schedule.time = params.DTSTART;
  }
  if (params.UNTIL) result.schedule.endDate = params.UNTIL;

  if (params.BYDAY) {
    result.schedule.daysOfWeek = params.BYDAY.split(',');
    if (result.schedule.daysOfWeek.length > 1 && result.freq === 'WEEKLY') {
      result.freq = 'CUSTOM';
    }
  }

  if (params.BYMONTHDAY) {
    result.schedule.monthDay = Number.parseInt(params.BYMONTHDAY, 10);
  }
  if (params['X-MONTHLY-STRATEGY']) {
    result.schedule.monthlyStrategy = params['X-MONTHLY-STRATEGY'] as 'SKIP' | 'LAST_DAY';
  }

  return result;
};

function getDtStartUTC(schedule: ReportsFormData['schedule']): string {
  if (!schedule.startDate) return '';
  let dateBase = dayjs(schedule.startDate);
  let targetHour = dateBase.hour();
  let targetMinute = dateBase.minute();
  const targetSecond = 0;

  if (schedule.time) {
    const timeObj = dayjs(schedule.time);
    targetHour = timeObj.hour();
    targetMinute = timeObj.minute();
  }
  dateBase = dateBase.hour(targetHour).minute(targetMinute).second(targetSecond);
  return dateBase.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
}

function getWeeklyDtStartUTC(schedule: ReportsFormData['schedule']): string {
  if (!schedule.startDate) return '';
  let dateBase = dayjs(schedule.startDate);
  let targetHour = dateBase.hour();
  let targetMinute = dateBase.minute();

  if (schedule.time) {
    const timeObj = dayjs(schedule.time);
    targetHour = timeObj.hour();
    targetMinute = timeObj.minute();
  }
  dateBase = dateBase.hour(targetHour).minute(targetMinute).second(0);

  const dayMap: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

  if (schedule.daysOfWeek.length === 1) {
    const selectedDayStr = schedule.daysOfWeek[0];
    const selectedDayIdx = dayMap[selectedDayStr];

    if (dateBase.day() !== selectedDayIdx) {
      dateBase = dateBase.day(selectedDayIdx);
      if (dateBase.isBefore(dayjs(schedule.startDate))) {
        dateBase = dateBase.add(1, 'week');
      }
    }
  }
  return dateBase.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
}

function buildStandardRule(
  freq: string,
  dtStart: string,
  schedule: ReportsFormData['schedule'],
): string {
  let rule = `RRULE:FREQ=${freq};DTSTART=${dtStart}`;

  if (freq === 'WEEKLY' && schedule.daysOfWeek.length > 0) {
    rule += `;BYDAY=${schedule.daysOfWeek.join(',')}`;
  }

  if (freq === 'MONTHLY' && schedule.monthDay) {
    rule += `;BYMONTHDAY=${schedule.monthDay}`;
    if (Number(schedule.monthDay) >= 29 && schedule.monthlyStrategy) {
      rule += `;X-MONTHLY-STRATEGY=${schedule.monthlyStrategy}`;
    }
  }

  if (schedule.endDate) {
    const endOfDay = dayjs(schedule.endDate).hour(23).minute(59).second(59);
    const until = endOfDay.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
    rule += `;UNTIL=${until}`;
  }
  return rule;
}

function buildCustomRule(dtStart: string, schedule: ReportsFormData['schedule']): string {
  let rule = `RRULE:FREQ=WEEKLY;DTSTART=${dtStart}`;
  if (schedule.daysOfWeek && schedule.daysOfWeek.length > 0) {
    rule += `;BYDAY=${schedule.daysOfWeek.join(',')}`;
  }
  if (schedule.endDate) {
    const endOfDay = dayjs(schedule.endDate).hour(23).minute(59).second(59);
    const until = endOfDay.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
    rule += `;UNTIL=${until}`;
  }
  return rule;
}

const generateRRULE = (data: ReportsFormData): string => {
  const { frecuency: freqType, schedule } = data;
  if (!schedule.startDate) return '';

  if (freqType === 'ONE_TIME') {
    const dtStart = getDtStartUTC(schedule);
    return `DTSTART=${dtStart}`;
  }
  if (freqType === 'WEEKLY') {
    const dtStart = getWeeklyDtStartUTC(schedule);
    return buildStandardRule(freqType, dtStart, schedule);
  }
  if (freqType === 'MONTHLY') {
    const dtStart = getDtStartUTC(schedule);
    return buildStandardRule(freqType, dtStart, schedule);
  }
  if (freqType === 'CUSTOM') {
    const dtStart = getDtStartUTC(schedule);
    return buildCustomRule(dtStart, schedule);
  }
  return '';
};

function transformDataSources(sources: (string | { id: string | number })[] | undefined): string[] {
  return (
    sources?.map((source) => {
      if (typeof source === 'object' && source !== null && 'id' in source) {
        return String(source.id);
      }
      return String(source);
    }) ?? []
  );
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

  const { validator, isValidating } = useValidateUnique<ReportsModel>({
    apiService,
    resourceName: `maps/${mapId}/reports`,
    fieldName: 'name',
    initialValue: initialData?.name,
    isEditContext,
  });

  const {
    data: allMapsData,
    loading: allMapsLoading,
    setTrigger: setMapsTrigger,
  } = useList<MapsModel>(apiService, 'maps');

  const [mapImage, setMapImage] = useState<string | null>(null);

  const [availableLayers, setAvailableLayers] = useState<LayerItem[]>([]);
  const [selectedLayerItems, setSelectedLayerItems] = useState<LayerItem[]>([]);

  const [availablePlots, setAvailablePlots] = useState<LayerItem[]>([]);
  const [selectedPlotItems, setSelectedPlotItems] = useState<LayerItem[]>([]);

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

  useEffect(() => {
    if (!allMapsLoading && allMapsData && mapId) {
      const currentMap = allMapsData.find((map) => map.id === mapId);
      if (currentMap) {
        if (currentMap.map_image) {
          setMapImage(currentMap.map_image);
        }
        setAvailableLayers(extractMapLayers(currentMap));
        setAvailablePlots(extractMapPlots(currentMap));
      }
    }
  }, [allMapsData, allMapsLoading, mapId]);

  useEffect(() => {
    setMapsTrigger(Date.now());
  }, [setMapsTrigger]);

  useEffect(() => {
    if (watchedLayers && availableLayers.length > 0) {
      const layerMap = new Map(availableLayers.map((layer) => [layer.id, layer]));
      const selectedItems = watchedLayers
        .map((layerId) => layerMap.get(layerId))
        .filter((layer): layer is LayerItem => layer !== undefined);
      setSelectedLayerItems(selectedItems);
    } else if (watchedLayers && watchedLayers.length === 0) {
      setSelectedLayerItems([]);
    }
  }, [watchedLayers, availableLayers]);

  useEffect(() => {
    if (watchedPlots && availablePlots.length > 0) {
      const plotMap = new Map(availablePlots.map((plot) => [plot.id, plot]));
      const selectedItems = watchedPlots
        .map((plotId) => plotMap.get(plotId))
        .filter((plot): plot is LayerItem => plot !== undefined);
      setSelectedPlotItems(selectedItems);
    } else if (watchedPlots && watchedPlots.length === 0) {
      setSelectedPlotItems([]);
    }
  }, [watchedPlots, availablePlots]);

  useEffect(() => {
    const subscription = watch((value) => {
      if (onChange) {
        onChange(value as ReportsFormData);
      }
    });
    return () => subscription.unsubscribe();
  }, [onChange, watch]);

  useEffect(() => {
    if (initialData) {
      const parsedData = parseRRULE(initialData.frecuency);
      reset({
        name: initialData.name ?? '',
        description: initialData.description ?? '',
        scope: initialData.scope ?? 'PRIVATE',
        layers: transformDataSources(initialData.layers),
        plots: transformDataSources(initialData.plots),
        frecuency: parsedData.freq,
        schedule: parsedData.schedule,
      });
    }
  }, [initialData, reset]);

  const actualIsSubmitting: boolean = isSubmitting || isLoading;
  const isDisabledByEditState: boolean = !Object.keys(dirtyFields).length;
  const isSubmitDisabled: boolean = actualIsSubmitting || isDisabledByEditState || isValidating;

  const handleValidateBeforeSave = async (): Promise<boolean> => trigger();

  const handleLayersSelectionChange = (selectedIds: (string | number)[]) => {
    setValue('layers', selectedIds.map(String), { shouldDirty: true });
  };
  const handleReorderLayers = (activeId: string, overId: string) => {
    const currentLayers = getValues('layers') || [];
    const activeIndex = currentLayers.indexOf(activeId);
    const overIndex = currentLayers.indexOf(overId);
    if (activeIndex !== -1 && overIndex !== -1 && activeIndex !== overIndex) {
      const reordered = arrayMove(currentLayers, activeIndex, overIndex);
      setValue('layers', reordered, { shouldDirty: true });
      const reorderedItems = arrayMove(selectedLayerItems, activeIndex, overIndex);
      setSelectedLayerItems(reorderedItems);
    }
  };
  const handleRemoveLayer = (layerId: string) => {
    const current = getValues('layers') || [];
    const updated = current.filter((id) => id !== layerId);
    setValue('layers', updated, { shouldDirty: true });
  };

  const handlePlotsSelectionChange = (selectedIds: (string | number)[]) => {
    setValue('plots', selectedIds.map(String), { shouldDirty: true });
  };
  const handleReorderPlots = (activeId: string, overId: string) => {
    const currentPlots = getValues('plots') || [];
    const activeIndex = currentPlots.indexOf(activeId);
    const overIndex = currentPlots.indexOf(overId);
    if (activeIndex !== -1 && overIndex !== -1 && activeIndex !== overIndex) {
      const reordered = arrayMove(currentPlots, activeIndex, overIndex);
      setValue('plots', reordered, { shouldDirty: true });
      const reorderedItems = arrayMove(selectedPlotItems, activeIndex, overIndex);
      setSelectedPlotItems(reorderedItems);
    }
  };
  const handleRemovePlot = (plotId: string) => {
    const current = getValues('plots') || [];
    const updated = current.filter((id) => id !== plotId);
    setValue('plots', updated, { shouldDirty: true });
  };

  const handleFormSubmit: SubmitHandler<ReportsFormData> = (data) => {
    const rruleString = generateRRULE(data);
    const transformedData = {
      ...data,
      frecuency: rruleString,
    };
    onSubmit(transformedData);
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
  // eslint-disable-next-line react/jsx-props-no-spreading
  return <ReportsForm {...props} />;
}

export default ReportsForm;
