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

type RRuleParseResult = {
  freq: string;
  schedule: ReportsFormData['schedule'];
};

export const parseRRULE = (rruleString: string | undefined): RRuleParseResult => {
  const result: RRuleParseResult = {
    freq: 'ONE_TIME',
    schedule: {
      startDate: null,
      endDate: null,
      time: null,
      daysOfWeek: [],
      monthDay: '',
      monthlyStrategy: 'SKIP',
    },
  };

  if (!rruleString) return result;

  if (!rruleString.includes('RRULE:')) {
    const dtStartRegex = /DTSTART=([^;]+)/;
    const dtStartMatch = dtStartRegex.exec(rruleString);
    if (dtStartMatch) {
      const startDate = dtStartMatch[1];
      result.freq = 'ONE_TIME';
      result.schedule.startDate = startDate;
      result.schedule.time = startDate;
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
    result.schedule.monthDay = params.BYMONTHDAY;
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
    const monthDayNum = Number(schedule.monthDay);
    if (monthDayNum >= 29 && monthDayNum <= 31 && schedule.monthlyStrategy) {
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

const validateScheduleForFrequency = (
  freqType: string,
  schedule: ReportsFormData['schedule'],
): boolean => {
  if (!schedule?.startDate || !dayjs(schedule.startDate).isValid()) {
    return false;
  }

  switch (freqType) {
    case 'WEEKLY':
    case 'CUSTOM':
      return Boolean(schedule.daysOfWeek && schedule.daysOfWeek.length > 0);
    case 'MONTHLY':
      return Boolean(schedule.monthDay);
    case 'ONE_TIME':
      return true;
    default:
      return false;
  }
};

const generateRRULEByFrequency = (
  freqType: string,
  schedule: ReportsFormData['schedule'],
): string => {
  switch (freqType) {
    case 'ONE_TIME': {
      const dtStart = getDtStartUTC(schedule);
      return dtStart ? `DTSTART=${dtStart}` : '';
    }
    case 'WEEKLY': {
      const dtStart = getWeeklyDtStartUTC(schedule);
      return dtStart ? buildStandardRule(freqType, dtStart, schedule) : '';
    }
    case 'MONTHLY': {
      const dtStart = getDtStartUTC(schedule);
      return dtStart ? buildStandardRule(freqType, dtStart, schedule) : '';
    }
    case 'CUSTOM': {
      const dtStart = getDtStartUTC(schedule);
      return dtStart ? buildCustomRule(dtStart, schedule) : '';
    }
    default:
      return '';
  }
};

export const generateRRULE = (data: ReportsFormData): string => {
  try {
    const { frecuency: freqType, schedule } = data;

    if (!validateScheduleForFrequency(freqType, schedule)) {
      return '';
    }

    return generateRRULEByFrequency(freqType, schedule);
  } catch {
    // Return empty string for invalid data
    return '';
  }
};
