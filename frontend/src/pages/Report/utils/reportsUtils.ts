// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import { MapLayer, MapPlot, MapsModel } from '../../../models/maps.model';
import { LayerItem, ReportsFormData } from '../../../models/reports.model';
import { UseFormGetValues, UseFormTrigger, FieldNamesMarkedBoolean } from 'react-hook-form';
import { TFunction } from 'i18next';
import dayjs from 'dayjs';
import validateTimeNotInPast from '../../../components/Forms/validations/validateTimeNotInPast';
import {
  validateMonthlyEndDate,
  validateWeeklyEndDate,
  validateCustomEndDate,
  validateRecurringTimeExecution,
} from './reportsValidations';

interface FieldsClearingStrategy {
  shouldClearDays: boolean;
  shouldClearMonth: boolean;
}

export function triggerRelatedValidations(
  getValues: UseFormGetValues<ReportsFormData>,
  trigger: UseFormTrigger<ReportsFormData>,
): void {
  const endDate = getValues('frecuency.endDate');
  if (endDate) {
    trigger('frecuency.endDate');
  }
  const time = getValues('frecuency.time');
  if (time) {
    trigger('frecuency.time');
  }
}

export function getFieldsClearingStrategy(
  freqType: string,
  currentDaysOfWeek: string[],
  currentMonthDay: string,
): FieldsClearingStrategy {
  const hasDaysOfWeek = currentDaysOfWeek.length > 0;
  const hasMonthDay = !!currentMonthDay;

  switch (freqType) {
    case 'ONE_TIME':
      return {
        shouldClearDays: hasDaysOfWeek,
        shouldClearMonth: hasMonthDay,
      };
    case 'WEEKLY':
    case 'CUSTOM':
      return {
        shouldClearDays: false,
        shouldClearMonth: hasMonthDay,
      };
    case 'MONTHLY':
    default:
      return {
        shouldClearDays: false,
        shouldClearMonth: false,
      };
  }
}

export function hasDirtyFrequencyFields(
  dirtyFields?: Partial<Readonly<FieldNamesMarkedBoolean<ReportsFormData>>>,
): boolean {
  if (!dirtyFields?.frecuency) return false;
  const isDirty = Object.values(dirtyFields.frecuency).some(Boolean);
  return isDirty;
}

export function combineTimeWithDate(time: string, startDate: string): string {
  const timeValue = dayjs(time);
  const refDate = dayjs(startDate);
  const combined = refDate
    .hour(timeValue.hour())
    .minute(timeValue.minute())
    .second(timeValue.second());
  return combined.toISOString();
}

export function getHelperTextKey(isMultiple: boolean): string {
  return isMultiple ? 'selectDays' : 'selectDay';
}

export function validateTimePickerValue(
  timeVal: string | null,
  startDate: string | null,
  freqType: string,
  daysOfWeek: string[],
  monthDay: string,
  endDate: string | null,
  hasDirty: boolean,
  t: TFunction,
): boolean | string {
  if (!hasDirty) {
    return true;
  }

  if (!startDate || !dayjs(startDate).isSame(dayjs(), 'day')) {
    return true;
  }

  if (validateTimeNotInPast(timeVal, startDate)) {
    return true;
  }

  return validateRecurringTimeExecution(freqType, daysOfWeek, monthDay, endDate, t);
}

export function validateEndDateValue(
  endDate: string | null,
  startDate: string | null,
  freqType: string,
  monthDay: number,
  monthlyStrategy: 'SKIP' | 'LAST_DAY',
  daysOfWeek: string[],
  hasDirty: boolean,
  t: TFunction,
): boolean | string {
  if (!hasDirty) {
    return true;
  }

  if (!endDate) {
    return true;
  }

  if (!startDate) {
    return true;
  }

  if (freqType === 'MONTHLY') {
    return validateMonthlyEndDate(startDate, endDate, monthDay, monthlyStrategy, t);
  }

  if (freqType === 'WEEKLY') {
    return validateWeeklyEndDate(startDate, endDate, daysOfWeek, t);
  }

  if (freqType === 'CUSTOM') {
    return validateCustomEndDate(startDate, endDate, daysOfWeek, t);
  }

  return true;
}

const extractMapItems = (
  items: (MapLayer | MapPlot)[] | null | undefined,
  defaultName: string = 'Unnamed Item',
): LayerItem[] => {
  if (!items || !Array.isArray(items)) return [];
  return items.map((item) => ({
    id: 'layerId' in item && item.layerId ? item.layerId : item.id,
    name: item.configuration?.name ?? ('name' in item ? item.name : undefined) ?? defaultName,
  }));
};

export function extractMapLayers(map: MapsModel): LayerItem[] {
  return extractMapItems(map.layers, 'Unnamed Layer');
}

export function extractMapPlots(map: MapsModel): LayerItem[] {
  return extractMapItems(map.plots, 'Unnamed Plot');
}

export function transformDataSources(
  sources: (string | { id: string | number })[] | undefined,
): string[] {
  if (!sources || !Array.isArray(sources)) return [];

  return sources
    .filter((source): source is string | { id: string | number } => {
      if (!source) return false;
      if (typeof source === 'string' || typeof source === 'number') return true;
      const isValidObject = typeof source === 'object' && source !== null && 'id' in source;
      const hasValidId = isValidObject && source.id !== null && source.id !== undefined;
      return hasValidId;
    })
    .map((source) => {
      if (typeof source === 'object' && 'id' in source) {
        return String(source.id);
      }
      return String(source);
    });
}
