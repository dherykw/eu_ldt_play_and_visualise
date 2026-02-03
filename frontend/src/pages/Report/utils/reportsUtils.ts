// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import dayjs from 'dayjs';
import { MapLayer, MapPlot, MapsModel } from '../../../models/maps.model';
import { LayerItem, ReportsFormData } from '../../../models/reports.model';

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
const parseCompactDate = (compactDate: string): string => {
  if (compactDate.includes('-')) {
    return compactDate;
  }

  const year = compactDate.substring(0, 4);
  const month = compactDate.substring(4, 6);
  const day = compactDate.substring(6, 8);
  const hour = compactDate.substring(9, 11);
  const minute = compactDate.substring(11, 13);
  const second = compactDate.substring(13, 15);

  return `${year}-${month}-${day}T${hour}:${minute}:${second}Z`;
};

const parseDtStartLine = (line: string, params: Record<string, string>): void => {
  params.DTSTART = line.substring(8);
};

const parseRRuleLine = (line: string, params: Record<string, string>): void => {
  const rrulePart = line.substring(6);
  const parts = rrulePart.split(';');
  for (const part of parts) {
    const [key, val] = part.split('=') as [string, string];
    if (key && val) {
      params[key] = val;
    }
  }
};

const parseLegacyFormat = (line: string, params: Record<string, string>): void => {
  const parts = line.split(';');
  for (const part of parts) {
    const cleanPart = part.startsWith('RRULE:') ? part.replace('RRULE:', '') : part;
    const [key, val] = cleanPart.split('=') as [string, string];
    if (key && val) {
      params[key] = val;
    }
  }
};

const parseRRuleString = (rruleString: string): Record<string, string> => {
  const lines = rruleString.split(/\r?\n/);
  const params: Record<string, string> = {};

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    if (trimmedLine.startsWith('DTSTART:')) {
      parseDtStartLine(trimmedLine, params);
    } else if (trimmedLine.startsWith('RRULE:')) {
      parseRRuleLine(trimmedLine, params);
    } else if (trimmedLine.includes('=')) {
      parseLegacyFormat(trimmedLine, params);
    }
  }

  return params;
};

const buildOneTimeResult = (dtStart: string): ReportsFormData['frecuency'] => {
  const startDate = parseCompactDate(dtStart);
  return {
    freqType: 'ONE_TIME',
    startDate,
    endDate: null,
    time: startDate,
    daysOfWeek: [],
    monthDay: '',
    monthlyStrategy: 'SKIP',
  };
};

const applyFrequencyParams = (
  result: ReportsFormData['frecuency'],
  params: Record<string, string>,
): void => {
  if (params.FREQ) {
    result.freqType = params.FREQ as 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
  }
  if (params.DTSTART) {
    const startDate = parseCompactDate(params.DTSTART);
    result.startDate = startDate;
    result.time = startDate;
  }
  if (params.UNTIL) {
    result.endDate = parseCompactDate(params.UNTIL);
  }
  if (params.BYDAY) {
    result.daysOfWeek = params.BYDAY.split(',');
  }
  if (result.freqType === 'WEEKLY' && (params.WKST === 'MO' || result.daysOfWeek.length > 1)) {
    result.freqType = 'CUSTOM';
  }
  if (params.BYMONTHDAY) {
    const monthDayValue = params.BYMONTHDAY;
    if (monthDayValue === '-1') {
      result.monthDay = '31';
      result.monthlyStrategy = 'LAST_DAY';
    } else {
      result.monthDay = monthDayValue;
    }
  }
  if (params['X-MONTHLY-STRATEGY']) {
    result.monthlyStrategy = params['X-MONTHLY-STRATEGY'] as 'SKIP' | 'LAST_DAY';
  }
};

export const parseRRULE = (rruleString: string | undefined): ReportsFormData['frecuency'] => {
  const defaultResult: ReportsFormData['frecuency'] = {
    freqType: 'ONE_TIME',
    startDate: null,
    endDate: null,
    time: null,
    daysOfWeek: [],
    monthDay: '',
    monthlyStrategy: 'SKIP',
  };

  if (!rruleString) return defaultResult;

  const params = parseRRuleString(rruleString);

  if (params.FREQ === 'DAILY' && params.COUNT === '1' && params.DTSTART) {
    return buildOneTimeResult(params.DTSTART);
  }

  const result = { ...defaultResult };
  applyFrequencyParams(result, params);

  return result;
};

function formatDateCompact(date: dayjs.Dayjs): string {
  return date.format('YYYYMMDDTHHmmss[Z]');
}

function getDtStartUTC(frecuency: ReportsFormData['frecuency']): string {
  if (!frecuency.startDate) return '';

  let dateBase = dayjs(frecuency.startDate);
  let targetHour = 0;
  let targetMinute = 0;
  const targetSecond = 0;

  if (frecuency.time) {
    const timeObj = dayjs(frecuency.time);
    targetHour = timeObj.hour();
    targetMinute = timeObj.minute();
  }

  dateBase = dateBase.hour(targetHour).minute(targetMinute).second(targetSecond);
  const utcDate = dateBase.utc();
  return formatDateCompact(utcDate);
}

function buildStandardRule(
  freq: string,
  dtStart: string,
  frecuency: ReportsFormData['frecuency'],
): string {
  let rule = `DTSTART:${dtStart}\nRRULE:FREQ=${freq}`;

  if (freq === 'WEEKLY') {
    rule += `;WKST=SU`;
    if (frecuency.daysOfWeek.length > 0) {
      rule += `;BYDAY=${frecuency.daysOfWeek.join(',')}`;
    }
  }

  if (freq === 'MONTHLY' && frecuency.monthDay) {
    const monthDayNum = Number(frecuency.monthDay);
    if (monthDayNum >= 29 && monthDayNum <= 31 && frecuency.monthlyStrategy === 'LAST_DAY') {
      rule += `;BYMONTHDAY=-1`;
    } else {
      rule += `;BYMONTHDAY=${frecuency.monthDay}`;
    }
  }

  if (frecuency.endDate) {
    const endOfDay = dayjs(frecuency.endDate).hour(23).minute(59).second(59);
    const until = formatDateCompact(endOfDay.utc());
    rule += `;UNTIL=${until}`;
  }
  return rule;
}

function buildCustomRule(dtStart: string, frecuency: ReportsFormData['frecuency']): string {
  let rule = `DTSTART:${dtStart}\nRRULE:FREQ=WEEKLY;WKST=MO`;
  if (frecuency.daysOfWeek && frecuency.daysOfWeek.length > 0) {
    rule += `;BYDAY=${frecuency.daysOfWeek.join(',')}`;
  }
  if (frecuency.endDate) {
    const endOfDay = dayjs(frecuency.endDate).hour(23).minute(59).second(59);
    const until = formatDateCompact(endOfDay.utc());
    rule += `;UNTIL=${until}`;
  }
  return rule;
}

function buildOneTimeRule(dtStart: string): string {
  return `DTSTART:${dtStart}\nRRULE:FREQ=DAILY;COUNT=1`;
}

const validateScheduleForFrequency = (frecuency: ReportsFormData['frecuency']): boolean => {
  if (!frecuency?.startDate || !dayjs(frecuency.startDate).isValid()) {
    return false;
  }

  switch (frecuency.freqType) {
    case 'WEEKLY':
      return (
        Boolean(frecuency.daysOfWeek && frecuency.daysOfWeek.length > 0) &&
        Boolean(frecuency.endDate && dayjs(frecuency.endDate).isValid())
      );
    case 'CUSTOM':
      return Boolean(frecuency.daysOfWeek && frecuency.daysOfWeek.length > 0);
    case 'MONTHLY':
      return (
        Boolean(frecuency.monthDay) &&
        Boolean(frecuency.endDate && dayjs(frecuency.endDate).isValid())
      );
    case 'ONE_TIME':
      return true;
    default:
      return false;
  }
};

export const generateRRULEByFrequency = (frecuency: ReportsFormData['frecuency']): string => {
  const dtStart = getDtStartUTC(frecuency);
  if (!dtStart) return '';

  const generators: Record<string, (dtStart: string) => string> = {
    ONE_TIME: (dtStart: string) => buildOneTimeRule(dtStart),
    WEEKLY: (dtStart: string) => buildStandardRule('WEEKLY', dtStart, frecuency),
    MONTHLY: (dtStart: string) => buildStandardRule('MONTHLY', dtStart, frecuency),
    CUSTOM: (dtStart: string) => buildCustomRule(dtStart, frecuency),
  };

  const generator = generators[frecuency.freqType];
  return generator ? generator(dtStart) : '';
};

export const generateRRULE = (frecuency: ReportsFormData['frecuency']): string => {
  try {
    if (!validateScheduleForFrequency(frecuency)) {
      return '';
    }

    return generateRRULEByFrequency(frecuency);
  } catch {
    return '';
  }
};
