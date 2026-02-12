// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Paez
 */
import { ReportSchedule } from '../../../models/reports.model';

type RRuleGenerator = (schedule: ReportSchedule) => string;
type RRuleParser = (rruleString: string) => ReportSchedule;

interface FrequencyStrategy {
  generate: RRuleGenerator;
  parse: RRuleParser;
}

const formatDateToRRule = (dateString: string): string => {
  const date = new Date(dateString);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
};

const parseRRuleDate = (rruleDate: string): string => {
  const year = rruleDate.substring(0, 4);
  const month = rruleDate.substring(4, 6);
  const day = rruleDate.substring(6, 8);
  const hours = rruleDate.substring(9, 11);
  const minutes = rruleDate.substring(11, 13);
  const seconds = rruleDate.substring(13, 15);
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.000Z`;
};

const calculateUntilDate = (endDate: string): string => {
  const originalDate = new Date(endDate);
  const originalHour = originalDate.getUTCHours();
  const date = new Date(endDate);
  date.setUTCDate(date.getUTCDate() + 1);
  date.setUTCHours(originalHour - 1, 59, 59, 0);
  return formatDateToRRule(date.toISOString());
};

const parseUntilDate = (untilDate: string): string => {
  const untilDateParsed = new Date(parseRRuleDate(untilDate));
  const untilHour = untilDateParsed.getUTCHours();
  const date = new Date(untilDateParsed);
  date.setUTCDate(date.getUTCDate() - 1);
  date.setUTCHours(untilHour + 1, 0, 0, 0);
  return date.toISOString();
};

const deriveStartDate = (timeString: string): string => {
  const date = new Date(timeString);
  date.setUTCDate(date.getUTCDate() - 1);
  date.setUTCHours(23, 0, 0, 0);
  return date.toISOString();
};

const generateOneTimeRRule = (schedule: ReportSchedule): string => {
  const dtstart = formatDateToRRule(schedule.time!);
  return `DTSTART:${dtstart}\nRRULE:FREQ=DAILY;COUNT=1`;
};

const parseOneTimeRRule = (rruleString: string): ReportSchedule => {
  const lines = rruleString.split('\n');
  const dtstartLine = lines.find((line) => line.startsWith('DTSTART:'));
  const dtstart = dtstartLine!.replace('DTSTART:', '');
  const time = parseRRuleDate(dtstart);

  return {
    freqType: 'ONE_TIME',
    startDate: deriveStartDate(time),
    endDate: null,
    time,
    daysOfWeek: [],
    monthDay: '',
    monthlyStrategy: 'SKIP',
  };
};

const generateWeeklyRRule = (schedule: ReportSchedule): string => {
  const dtstart = formatDateToRRule(schedule.time!);
  let rrule = 'FREQ=WEEKLY;WKST=SU';

  if (schedule.daysOfWeek.length > 0) {
    rrule += `;BYDAY=${schedule.daysOfWeek.join(',')}`;
  }

  if (schedule.endDate) {
    const until = calculateUntilDate(schedule.endDate);
    rrule += `;UNTIL=${until}`;
  }

  return `DTSTART:${dtstart}\nRRULE:${rrule}`;
};

const parseWeeklyRRule = (rruleString: string): ReportSchedule => {
  const lines = rruleString.split('\n');
  const dtstartLine = lines.find((line) => line.startsWith('DTSTART:'));
  const rruleLine = lines.find((line) => line.startsWith('RRULE:'));

  const dtstart = dtstartLine!.replace('DTSTART:', '');
  const time = parseRRuleDate(dtstart);

  const rruleParts = rruleLine!.replace('RRULE:', '').split(';');
  const rruleMap: Record<string, string> = {};
  rruleParts.forEach((part) => {
    const [key, value] = part.split('=');
    rruleMap[key] = value;
  });

  const daysOfWeek = rruleMap['BYDAY'] ? rruleMap['BYDAY'].split(',') : [];
  const endDate = rruleMap['UNTIL'] ? parseUntilDate(rruleMap['UNTIL']) : null;

  return {
    freqType: 'WEEKLY',
    startDate: deriveStartDate(time),
    endDate,
    time,
    daysOfWeek,
    monthDay: '',
    monthlyStrategy: 'SKIP',
  };
};

const generateMonthlyRRule = (schedule: ReportSchedule): string => {
  const dtstart = formatDateToRRule(schedule.time!);
  let rrule = 'FREQ=MONTHLY';

  if (schedule.monthlyStrategy === 'LAST_DAY') {
    rrule += ';BYMONTHDAY=-1';
  } else if (schedule.monthDay) {
    rrule += `;BYMONTHDAY=${schedule.monthDay}`;
  }

  if (schedule.endDate) {
    const until = calculateUntilDate(schedule.endDate);
    rrule += `;UNTIL=${until}`;
  }

  return `DTSTART:${dtstart}\nRRULE:${rrule}`;
};

const parseMonthlyRRule = (rruleString: string): ReportSchedule => {
  const lines = rruleString.split('\n');
  const dtstartLine = lines.find((line) => line.startsWith('DTSTART:'));
  const rruleLine = lines.find((line) => line.startsWith('RRULE:'));

  const dtstart = dtstartLine!.replace('DTSTART:', '');
  const time = parseRRuleDate(dtstart);

  const rruleParts = rruleLine!.replace('RRULE:', '').split(';');
  const rruleMap: Record<string, string> = {};
  rruleParts.forEach((part) => {
    const [key, value] = part.split('=');
    rruleMap[key] = value;
  });

  const byMonthDay = rruleMap['BYMONTHDAY'];
  const monthlyStrategy = byMonthDay === '-1' ? 'LAST_DAY' : 'SKIP';
  const monthDay = byMonthDay === '-1' ? '31' : byMonthDay || '';
  const endDate = rruleMap['UNTIL'] ? parseUntilDate(rruleMap['UNTIL']) : null;

  return {
    freqType: 'MONTHLY',
    startDate: deriveStartDate(time),
    endDate,
    time,
    daysOfWeek: [],
    monthDay,
    monthlyStrategy,
  };
};

const generateCustomRRule = (schedule: ReportSchedule): string => {
  const dtstart = formatDateToRRule(schedule.time!);
  let rrule = 'FREQ=WEEKLY;WKST=MO';

  if (schedule.daysOfWeek.length > 0) {
    rrule += `;BYDAY=${schedule.daysOfWeek.join(',')}`;
  }

  if (schedule.endDate) {
    const until = calculateUntilDate(schedule.endDate);
    rrule += `;UNTIL=${until}`;
  }

  return `DTSTART:${dtstart}\nRRULE:${rrule}`;
};

const parseCustomRRule = (rruleString: string): ReportSchedule => {
  const lines = rruleString.split('\n');
  const dtstartLine = lines.find((line) => line.startsWith('DTSTART:'));
  const rruleLine = lines.find((line) => line.startsWith('RRULE:'));

  const dtstart = dtstartLine!.replace('DTSTART:', '');
  const time = parseRRuleDate(dtstart);

  const rruleParts = rruleLine!.replace('RRULE:', '').split(';');
  const rruleMap: Record<string, string> = {};
  rruleParts.forEach((part) => {
    const [key, value] = part.split('=');
    rruleMap[key] = value;
  });

  const daysOfWeek = rruleMap['BYDAY'] ? rruleMap['BYDAY'].split(',') : [];
  const endDate = rruleMap['UNTIL'] ? parseUntilDate(rruleMap['UNTIL']) : null;

  return {
    freqType: 'CUSTOM',
    startDate: deriveStartDate(time),
    endDate,
    time,
    daysOfWeek,
    monthDay: '',
    monthlyStrategy: 'SKIP',
  };
};

const strategies: Record<ReportSchedule['freqType'], FrequencyStrategy> = {
  ONE_TIME: {
    generate: generateOneTimeRRule,
    parse: parseOneTimeRRule,
  },
  WEEKLY: {
    generate: generateWeeklyRRule,
    parse: parseWeeklyRRule,
  },
  MONTHLY: {
    generate: generateMonthlyRRule,
    parse: parseMonthlyRRule,
  },
  CUSTOM: {
    generate: generateCustomRRule,
    parse: parseCustomRRule,
  },
};

const parseRRuleMap = (rruleString: string): Record<string, string> | null => {
  const rruleLine = rruleString.split('\n').find((line) => line.startsWith('RRULE:'));
  if (!rruleLine) return null;

  const rruleParts = rruleLine.replace('RRULE:', '').split(';');
  const rruleMap: Record<string, string> = {};
  rruleParts.forEach((part) => {
    const [key, value] = part.split('=');
    rruleMap[key] = value;
  });

  return rruleMap;
};

const detectFreqType = (rruleString: string): ReportSchedule['freqType'] | null => {
  const rruleMap = parseRRuleMap(rruleString);
  if (!rruleMap) return null;

  const detectionRules: Record<
    ReportSchedule['freqType'],
    (map: Record<string, string>) => boolean
  > = {
    ONE_TIME: (map) => map['FREQ'] === 'DAILY' && map['COUNT'] === '1',
    WEEKLY: (map) => map['FREQ'] === 'WEEKLY' && map['WKST'] === 'SU',
    CUSTOM: (map) => map['FREQ'] === 'WEEKLY' && map['WKST'] === 'MO',
    MONTHLY: (map) => map['FREQ'] === 'MONTHLY',
  };

  return (
    (Object.keys(detectionRules) as ReportSchedule['freqType'][]).find((freqType) =>
      detectionRules[freqType](rruleMap),
    ) ?? null
  );
};

export const generateRRULE = (frecuency: ReportSchedule): string => {
  const result = strategies[frecuency.freqType].generate(frecuency);
  return result;
};

export const parseRRULE = (rruleString: string | undefined): ReportSchedule | null => {
  if (!rruleString) return null;
  const freqType = detectFreqType(rruleString);
  if (!freqType) return null;
  return strategies[freqType].parse(rruleString);
};
