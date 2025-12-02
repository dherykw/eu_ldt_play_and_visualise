// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';
import { MapsModel, MapLayer, MapPlot } from '../models/maps.model';
import { LayerItem, ReportsFormData } from '../models/reports.model';

const extractMapItems = (
  items: (MapLayer | MapPlot)[] | null | undefined,
  useDirectId: boolean = false,
  defaultName: string = 'Unnamed Item',
): LayerItem[] => {
  if (!items || !Array.isArray(items)) return [];
  return items.map((item) => ({
    id: useDirectId ? item.id : (item.configuration?.key ?? item.id),
    name: item.configuration?.name ?? ('name' in item ? item.name : undefined) ?? defaultName,
  }));
};

export function extractMapLayers(map: MapsModel): LayerItem[] {
  return extractMapItems(map.layers, false, 'Unnamed Layer');
}

export function extractMapPlots(map: MapsModel): LayerItem[] {
  return extractMapItems(map.plots, true, 'Unnamed Plot');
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

export const parseRRULE = (rruleString: string | undefined): ReportsFormData['frecuency'] => {
  const result: ReportsFormData['frecuency'] = {
    freqType: 'ONE_TIME',
    startDate: null,
    endDate: null,
    time: null,
    daysOfWeek: [],
    monthDay: '',
    monthlyStrategy: 'SKIP',
  };

  if (!rruleString) return result;

  if (!rruleString.includes('RRULE:')) {
    const dtStartRegex = /DTSTART=([^;]+)/;
    const dtStartMatch = dtStartRegex.exec(rruleString);
    if (dtStartMatch) {
      const startDate = dtStartMatch[1];
      result.freqType = 'ONE_TIME';
      result.startDate = startDate;
      result.time = startDate;
    }
    return result;
  }

  const parts = rruleString.split(';');
  const params = parts.reduce(
    (acc, part) => {
      let key: string;
      let val: string;
      if (part.startsWith('RRULE:')) {
        [key, val] = part.replace('RRULE:', '').split('=') as [string, string];
      } else {
        [key, val] = part.split('=') as [string, string];
      }
      if (key && val) {
        acc[key] = val;
      }
      return acc;
    },
    {} as Record<string, string>,
  );

  if (params.FREQ) result.freqType = params.FREQ as 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
  if (params.DTSTART) {
    result.startDate = params.DTSTART;
    result.time = params.DTSTART;
  }
  if (params.UNTIL) result.endDate = params.UNTIL;

  if (params.BYDAY) {
    result.daysOfWeek = params.BYDAY.split(',');
    if (result.daysOfWeek.length > 1 && result.freqType === 'WEEKLY') {
      result.freqType = 'CUSTOM';
    }
  }

  if (params.BYMONTHDAY) {
    result.monthDay = params.BYMONTHDAY;
  }
  if (params['X-MONTHLY-STRATEGY']) {
    result.monthlyStrategy = params['X-MONTHLY-STRATEGY'] as 'SKIP' | 'LAST_DAY';
  }

  return result;
};

function getDtStartUTC(frecuency: ReportsFormData['frecuency']): string {
  if (!frecuency.startDate) return '';
  let dateBase = dayjs(frecuency.startDate);
  let targetHour = dateBase.hour();
  let targetMinute = dateBase.minute();
  const targetSecond = 0;

  if (frecuency.time) {
    const timeObj = dayjs(frecuency.time);
    targetHour = timeObj.hour();
    targetMinute = timeObj.minute();
  }
  dateBase = dateBase.hour(targetHour).minute(targetMinute).second(targetSecond);
  return dateBase.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
}

function getWeeklyDtStartUTC(frecuency: ReportsFormData['frecuency']): string {
  if (!frecuency.startDate) return '';
  let dateBase = dayjs(frecuency.startDate);
  let targetHour = dateBase.hour();
  let targetMinute = dateBase.minute();

  if (frecuency.time) {
    const timeObj = dayjs(frecuency.time);
    targetHour = timeObj.hour();
    targetMinute = timeObj.minute();
  }
  dateBase = dateBase.hour(targetHour).minute(targetMinute).second(0);

  const dayMap: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

  if (frecuency.daysOfWeek.length === 1) {
    const selectedDayStr = frecuency.daysOfWeek[0];
    const selectedDayIdx = dayMap[selectedDayStr];

    if (dateBase.day() !== selectedDayIdx) {
      dateBase = dateBase.day(selectedDayIdx);
      if (dateBase.isBefore(dayjs(frecuency.startDate))) {
        dateBase = dateBase.add(1, 'week');
      }
    }
  }
  return dateBase.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
}

function buildStandardRule(
  freq: string,
  dtStart: string,
  frecuency: ReportsFormData['frecuency'],
): string {
  let rule = `RRULE:FREQ=${freq};DTSTART=${dtStart}`;

  if (freq === 'WEEKLY' && frecuency.daysOfWeek.length > 0) {
    rule += `;BYDAY=${frecuency.daysOfWeek.join(',')}`;
  }

  if (freq === 'MONTHLY' && frecuency.monthDay) {
    rule += `;BYMONTHDAY=${frecuency.monthDay}`;
    const monthDayNum = Number(frecuency.monthDay);
    if (monthDayNum >= 29 && monthDayNum <= 31 && frecuency.monthlyStrategy) {
      rule += `;X-MONTHLY-STRATEGY=${frecuency.monthlyStrategy}`;
    }
  }

  if (frecuency.endDate) {
    const endOfDay = dayjs(frecuency.endDate).hour(23).minute(59).second(59);
    const until = endOfDay.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
    rule += `;UNTIL=${until}`;
  }
  return rule;
}

function buildCustomRule(dtStart: string, frecuency: ReportsFormData['frecuency']): string {
  let rule = `RRULE:FREQ=WEEKLY;DTSTART=${dtStart}`;
  if (frecuency.daysOfWeek && frecuency.daysOfWeek.length > 0) {
    rule += `;BYDAY=${frecuency.daysOfWeek.join(',')}`;
  }
  if (frecuency.endDate) {
    const endOfDay = dayjs(frecuency.endDate).hour(23).minute(59).second(59);
    const until = endOfDay.utc().format('YYYY-MM-DDTHH:mm:ss[Z]');
    rule += `;UNTIL=${until}`;
  }
  return rule;
}

const validateScheduleForFrequency = (frecuency: ReportsFormData['frecuency']): boolean => {
  if (!frecuency?.startDate || !dayjs(frecuency.startDate).isValid()) {
    return false;
  }

  switch (frecuency.freqType) {
    case 'WEEKLY':
    case 'CUSTOM':
      return Boolean(frecuency.daysOfWeek && frecuency.daysOfWeek.length > 0);
    case 'MONTHLY':
      return Boolean(frecuency.monthDay);
    case 'ONE_TIME':
      return true;
    default:
      return false;
  }
};

const generateRRULEByFrequency = (frecuency: ReportsFormData['frecuency']): string => {
  switch (frecuency.freqType) {
    case 'ONE_TIME': {
      const dtStart = getDtStartUTC(frecuency);
      return dtStart ? `DTSTART=${dtStart}` : '';
    }
    case 'WEEKLY': {
      const dtStart = getWeeklyDtStartUTC(frecuency);
      return dtStart ? buildStandardRule(frecuency.freqType, dtStart, frecuency) : '';
    }
    case 'MONTHLY': {
      const dtStart = getDtStartUTC(frecuency);
      return dtStart ? buildStandardRule(frecuency.freqType, dtStart, frecuency) : '';
    }
    case 'CUSTOM': {
      const dtStart = getDtStartUTC(frecuency);
      return dtStart ? buildCustomRule(dtStart, frecuency) : '';
    }
    default:
      return '';
  }
};

export const generateRRULE = (frecuency: ReportsFormData['frecuency']): string => {
  try {
    if (!validateScheduleForFrequency(frecuency)) {
      return '';
    }

    return generateRRULEByFrequency(frecuency);
  } catch {
    // Return empty string for invalid data
    return '';
  }
};
