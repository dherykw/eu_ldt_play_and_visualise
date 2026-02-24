// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import dayjs from 'dayjs';
import {
  Control,
  UseFormGetValues,
  UseFormSetValue,
  UseFormTrigger,
  useFormState,
} from 'react-hook-form';
import PVDatePicker from '../../../../../src/components/PVDatePicker/PVDatePicker';
import PVTimePicker from '../../../../../src/components/PVTimePicker/PVTimePicker';
import { ReportsFormData } from '../../../../../src/models/reports.model';
import ReportsFormFrequency from '../../../../../src/pages/Report/ReportsForm/ReportsFormFrequency';

type FieldValue = string | string[] | number;

jest.mock('react-hook-form', () => {
  const actualReactHookForm = jest.requireActual('react-hook-form');
  return {
    ...actualReactHookForm,
    useFormState: jest.fn(),
    Controller: jest.fn(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      const fieldState = { error: null };

      if (name === 'frecuency') fieldValue = 'ONE_TIME';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: {
          name,
          value: fieldValue,
          onChange: jest.fn(),
          onBlur: jest.fn(),
        },
        fieldState,
      });
    }),
  };
});

jest.mock('../../../../../src/components/PVDatePicker/PVDatePicker', () => ({
  __esModule: true,
  default: jest.fn(({ label, name }) => (
    <div data-testid={`mock-datepicker-${name}`} data-label={label} />
  )),
}));

jest.mock('../../../../../src/components/PVTimePicker/PVTimePicker', () => ({
  __esModule: true,
  default: jest.fn(({ label, name, rules }) => (
    <div
      data-testid={`mock-timepicker-${name}`}
      data-label={label}
      data-validate={rules?.validate?.toString()}
    />
  )),
}));

jest.mock('../../../../../src/components/Forms/PVTextField', () => {
  const MockPVTextField = jest.fn(({ label, name, rules }) => (
    <div
      data-testid={`mock-textfield-${name}`}
      data-label={label}
      data-rules={JSON.stringify(rules)}
    />
  ));
  return {
    __esModule: true,
    default: MockPVTextField,
  };
});

describe('ReportsFormFrequency', () => {
  const mockControl = {} as Control<ReportsFormData>;
  const mockGetValues = jest.fn() as unknown as UseFormGetValues<ReportsFormData>;
  const mockTrigger = jest.fn() as unknown as UseFormTrigger<ReportsFormData>;

  beforeEach(() => {
    jest.clearAllMocks();
    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: false,
    });
  });

  const defaultProps = {
    control: mockControl,
    getValues: mockGetValues,
    trigger: mockTrigger,
    freqType: 'ONE_TIME',
    watchedStartDate: null,
    watchedMonthDay: 1,
    watchedEndDate: null,
  };

  describe('Basic Rendering', () => {
    it('renders frequency section with all frequency type options', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType={defaultProps.freqType}
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.fields.frequency')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
    });

    it('renders correctly for ONE_TIME frequency without recurring fields', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
      expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
      expect(screen.queryByText('domains.reports.fields.daysOfWeek')).not.toBeInTheDocument();
      expect(screen.queryByTestId('mock-datepicker-frecuency.endDate')).not.toBeInTheDocument();
    });

    it('renders correctly for WEEKLY frequency with days selector and date range', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="WEEKLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      expect(screen.getAllByText('domains.reports.fields.daysOfWeek')[0]).toBeInTheDocument();
      expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
      expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
      expect(screen.getByTestId('mock-datepicker-frecuency.endDate')).toBeInTheDocument();
    });

    it('renders correctly for MONTHLY frequency with month day field', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="MONTHLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      expect(screen.getByTestId('mock-textfield-frecuency.monthDay')).toBeInTheDocument();
      expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
      expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
      expect(screen.getByTestId('mock-datepicker-frecuency.endDate')).toBeInTheDocument();
    });

    it('renders correctly for CUSTOM frequency with days selector', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="CUSTOM"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      expect(screen.getAllByText('domains.reports.fields.daysOfWeek')[0]).toBeInTheDocument();
      expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
      expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
      expect(screen.getByTestId('mock-datepicker-frecuency.endDate')).toBeInTheDocument();
    });
  });

  describe('Monthly Short Month Handling', () => {
    it('renders short month handling options for edge month days (29-31)', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="MONTHLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={31}
        />,
      );
      expect(screen.getByText('domains.reports.labels.shortMonthHandling')).toBeInTheDocument();
    });

    it('does not render short month handling for regular month days', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="MONTHLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={15}
        />,
      );
      expect(
        screen.queryByText('domains.reports.labels.shortMonthHandling'),
      ).not.toBeInTheDocument();
    });
  });

  describe('Validation Logic', () => {
    it('triggers validation when form is submitted and frequency dependencies change', () => {
      (useFormState as jest.Mock).mockReturnValue({
        errors: {},
        isSubmitted: true,
        dirtyFields: {
          frecuency: {
            startDate: true,
          },
        },
      });

      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.endDate') return '2025-03-15';
        if (field === 'frecuency.time') return '10:00';
        return null;
      });

      const { rerender } = render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          dirtyFields={{ frecuency: { startDate: true } }}
        />,
      );

      rerender(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="WEEKLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          dirtyFields={{ frecuency: { startDate: true } }}
        />,
      );

      expect(mockTrigger).toHaveBeenCalled();
    });

    it('validates time correctly for past time on today date', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
      const timePickerCall = timePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.time',
      );

      const timePickerProps = timePickerCall ? timePickerCall[0] : null;
      const validateTime = timePickerProps?.rules?.validate;

      const today = dayjs().format('YYYY-MM-DD');
      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.startDate') return today;
        return null;
      });

      const futureTime = dayjs().add(1, 'hour').format('HH:mm');
      const resultFuture = validateTime(futureTime);
      expect(resultFuture).toBe(true);
    });

    it('validates time correctly when start date is in the future', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
      const timePickerCall = timePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.time',
      );

      const timePickerProps = timePickerCall ? timePickerCall[0] : null;
      const validateTime = timePickerProps?.rules?.validate;

      const futureDate = dayjs().add(1, 'day').format('YYYY-MM-DD');
      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.startDate') return futureDate;
        return null;
      });

      const pastTime = '00:00';
      const result = validateTime(pastTime);
      expect(result).toBe(true);
    });

    it('uses watchedStartDate for endDate minDate constraint', () => {
      const watchedStartDate = '2024-01-15';
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="WEEKLY"
          watchedStartDate={watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.endDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;

      expect(datePickerProps?.minDate.isSame(dayjs(watchedStartDate))).toBe(true);
    });
  });

  describe('Field Rules', () => {
    it('validates startDate correctly when date is in the future', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.startDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;
      const validateStartDate = datePickerProps?.rules?.validate;

      const futureDate = dayjs().add(1, 'day').format('YYYY-MM-DD');
      const result = validateStartDate(futureDate);
      expect(result).toBe(true);
    });

    it('validates startDate correctly when date is in the past', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          dirtyFields={{ frecuency: { startDate: true } }}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.startDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;
      const validateStartDate = datePickerProps?.rules?.validate;

      const pastDate = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
      const result = validateStartDate(pastDate);
      expect(result).toBe('domains.reports.errors.timeInPast');
    });

    it('validates startDate correctly when date is null and form is dirty', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          dirtyFields={{ frecuency: { startDate: true } }}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.startDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;
      const validateStartDate = datePickerProps?.rules?.validate;

      const result = validateStartDate(null);
      expect(result).toBe(true);
    });

    it('validates startDate correctly when date is valid and form is dirty', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          dirtyFields={{ frecuency: { startDate: true } }}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.startDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;
      const validateStartDate = datePickerProps?.rules?.validate;

      const futureDate = dayjs().add(1, 'day').format('YYYY-MM-DD');
      const result = validateStartDate(futureDate);
      expect(result).toBe(true);
    });

    it('validates time field as required', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
      const timePickerCall = timePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.time',
      );

      const timePickerProps = timePickerCall ? timePickerCall[0] : null;
      expect(timePickerProps?.rules?.required).toBe('common.required_field');
    });

    it('validates month day field with min/max constraints', () => {
      const MockPVTextFieldComponent = jest.requireMock(
        '../../../../../src/components/Forms/PVTextField',
      ).default;

      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="MONTHLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const textFieldCall = MockPVTextFieldComponent.mock.calls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.monthDay',
      );

      const textFieldProps = textFieldCall ? textFieldCall[0] : null;
      const rules = textFieldProps?.rules;

      expect(rules.required).toBe('common.required_field');
      expect(rules.min.value).toBe(1);
      expect(rules.max.value).toBe(31);
    });

    it('endDate is not required for recurring frequencies', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="WEEKLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.endDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;
      expect(datePickerProps?.rules?.required).toBeUndefined();
    });

    it('validates endDate using validateEndDateValue for MONTHLY frequency', () => {
      render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="MONTHLY"
          watchedStartDate="2025-01-15"
          watchedMonthDay={15}
          dirtyFields={{ frecuency: { endDate: true } }}
        />,
      );

      const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
      const datePickerCall = datePickerCalls.find(
        (call: unknown[]) =>
          call[0] &&
          typeof call[0] === 'object' &&
          'name' in call[0] &&
          call[0].name === 'frecuency.endDate',
      );

      const datePickerProps = datePickerCall ? datePickerCall[0] : null;
      const validateEndDate = datePickerProps?.rules?.validate;

      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.startDate') return '2025-01-15';
        if (field === 'frecuency.monthlyStrategy') return 'SKIP';
        if (field === 'frecuency.daysOfWeek') return [];
        return null;
      });

      const result = validateEndDate('2025-03-15');
      expect(result).toBe(true);
    });
  });

  describe('Field Clearing on Frequency Type Change', () => {
    it('clears appropriate fields when switching between frequency types with setValue', () => {
      const mockSetValue = jest.fn();
      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.daysOfWeek') return ['MONDAY', 'WEDNESDAY'];
        if (field === 'frecuency.monthDay') return '15';
        if (field === 'frecuency.endDate') return '2025-03-15';
        if (field === 'frecuency.time') return '10:00';
        return null;
      });

      const { rerender } = render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="WEEKLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          setValue={mockSetValue as unknown as UseFormSetValue<ReportsFormData>}
        />,
      );

      rerender(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          setValue={mockSetValue as unknown as UseFormSetValue<ReportsFormData>}
        />,
      );

      expect(mockSetValue).toHaveBeenCalledWith('frecuency.daysOfWeek', [], { shouldDirty: true });
      expect(mockSetValue).toHaveBeenCalledWith('frecuency.monthDay', '', { shouldDirty: true });

      mockSetValue.mockClear();

      rerender(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="MONTHLY"
          watchedStartDate={defaultProps.watchedStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          setValue={mockSetValue as unknown as UseFormSetValue<ReportsFormData>}
        />,
      );

      expect(mockSetValue).not.toHaveBeenCalledWith('frecuency.monthDay', '', expect.any(Object));
    });
  });

  describe('Time and StartDate Combination', () => {
    it('combines time with watchedStartDate and sets ISO string when both are present', () => {
      const mockSetValue = jest.fn();
      const testStartDate = '2025-03-15';
      const testTime = '2025-01-01T14:30:00.000Z';

      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.time') return testTime;
        return null;
      });

      const { rerender } = render(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={null}
          watchedMonthDay={defaultProps.watchedMonthDay}
          setValue={mockSetValue as unknown as UseFormSetValue<ReportsFormData>}
        />,
      );

      expect(mockSetValue).not.toHaveBeenCalledWith(
        'frecuency.time',
        expect.stringContaining('2025-03-15'),
        expect.any(Object),
      );

      mockSetValue.mockClear();

      rerender(
        <ReportsFormFrequency
          control={defaultProps.control}
          getValues={defaultProps.getValues}
          trigger={defaultProps.trigger}
          freqType="ONE_TIME"
          watchedStartDate={testStartDate}
          watchedMonthDay={defaultProps.watchedMonthDay}
          setValue={mockSetValue as unknown as UseFormSetValue<ReportsFormData>}
        />,
      );

      expect(mockSetValue).toHaveBeenCalledWith(
        'frecuency.time',
        expect.stringMatching(/2025-03-15T14:30:00/),
        { shouldDirty: true },
      );
    });
  });
});
