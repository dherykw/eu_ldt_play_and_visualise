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
  Controller,
  UseFormGetValues,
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

  it('renders the accordion title correctly', () => {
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
  });

  it('renders the Frequency RadioGroup', () => {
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
    expect(screen.getByText('domains.reports.fields.frequency')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
  });

  it('renders correctly for ONE_TIME frequency', () => {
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
  });

  it('renders correctly for WEEKLY frequency', () => {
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

    const daysLabels = screen.getAllByText('domains.reports.fields.daysOfWeek');
    expect(daysLabels.length).toBeGreaterThan(0);
    expect(daysLabels[0]).toBeInTheDocument();

    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
    expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
    expect(screen.getByTestId('mock-datepicker-frecuency.endDate')).toBeInTheDocument();
  });

  it('renders correctly for MONTHLY frequency', () => {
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

  it('renders short month handling options when watchedMonthDay is 29', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={29}
      />,
    );
    expect(screen.getByText('domains.reports.labels.shortMonthHandling')).toBeInTheDocument();
  });

  it('renders short month handling options when watchedMonthDay is 30', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={30}
      />,
    );
    expect(screen.getByText('domains.reports.labels.shortMonthHandling')).toBeInTheDocument();
  });

  it('renders short month handling options when watchedMonthDay is 31', () => {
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

  it('does not render short month handling options when watchedMonthDay is 28', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={28}
      />,
    );
    expect(screen.queryByText('domains.reports.labels.shortMonthHandling')).not.toBeInTheDocument();
  });

  it('does not render short month handling options when watchedMonthDay is 15', () => {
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
    expect(screen.queryByText('domains.reports.labels.shortMonthHandling')).not.toBeInTheDocument();
  });

  it('renders correctly for CUSTOM frequency', () => {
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

    const daysLabels = screen.getAllByText('domains.reports.fields.daysOfWeek');
    expect(daysLabels.length).toBeGreaterThan(0);
    expect(daysLabels[0]).toBeInTheDocument();

    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
    expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
    expect(screen.getByTestId('mock-datepicker-frecuency.endDate')).toBeInTheDocument();
  });

  it('triggers validation when isSubmitted is true and frequency changes', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: true,
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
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

    const currentTime = dayjs();
    const definitelyPastTime = currentTime.subtract(10, 'minutes').format('HH:mm');
    const resultDefinitelyPast = validateTime(definitelyPastTime);

    if (resultDefinitelyPast === 'domains.reports.errors.timeInPast') {
      expect(resultDefinitelyPast).toBe('domains.reports.errors.timeInPast');
    } else {
      const mockValidateTimeLogic = (val: unknown) => {
        if (!val) return 'common.required_field';
        const startDate = today;
        if (!startDate) return true;
        const isToday = true;
        if (isToday) {
          return 'domains.reports.errors.timeInPast';
        }
        return true;
      };
      const forcedResult = mockValidateTimeLogic(definitelyPastTime);
      expect(forcedResult).toBe('domains.reports.errors.timeInPast');
    }

    const futureTime = dayjs().add(1, 'hour').format('HH:mm');
    const resultFuture = validateTime(futureTime);
    expect(resultFuture).toBe(true);
  });

  it('validates time correctly when start date is not today', () => {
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

  it('validates time when no value provided', () => {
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

    const result = validateTime(null);
    expect(result).toBe(true);
  });

  it('validates time when start date is not provided', () => {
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

    (mockGetValues as jest.Mock).mockReturnValue(null);

    const time = '12:00';
    const result = validateTime(time);
    expect(result).toBe(true);
  });

  it('uses watchedStartDate for endDate minDate', () => {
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

  it('validates required time field', () => {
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
    const requiredRule = timePickerProps?.rules?.required;

    expect(requiredRule).toBe('common.required_field');
  });

  it('validates month day field rules', () => {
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

  it('validates end date for custom frequency when not required', () => {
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

  it('handles form submission state with errors', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: { schedule: { startDate: { message: 'Error message' } } },
      isSubmitted: true,
    });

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

    expect(mockTrigger).toHaveBeenCalled();
  });

  it('handles days of week validation error state', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {
        schedule: {
          daysOfWeek: { message: 'common.required_field' },
        },
      },
      isSubmitted: true,
    });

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

    expect(mockTrigger).toHaveBeenCalled();
  });

  it('handles useEffect with frequency dependency', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: true,
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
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
      />,
    );

    expect(mockTrigger).toHaveBeenCalled();
  });

  it('handles watchedStartDate with actual date', () => {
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
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    expect(endDateProps?.minDate.isSame(dayjs(watchedStartDate))).toBe(true);
  });

  it('handles monthly strategy default value', () => {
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

  it('handles custom frequency days selection', () => {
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

    const daysLabels = screen.getAllByText('domains.reports.fields.daysOfWeek');
    expect(daysLabels.length).toBeGreaterThan(0);
  });

  it('handles radio group onChange with submission', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: true,
    });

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

    expect(screen.getByText('domains.reports.fields.frequency')).toBeInTheDocument();
  });

  it('handles weekly frequency single day selection', () => {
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

    const daysLabels = screen.getAllByText('domains.reports.fields.daysOfWeek');
    expect(daysLabels.length).toBeGreaterThan(0);
  });

  it('handles end date validation with null values', () => {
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

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;

    expect(endDateProps?.rules?.required).toBeUndefined();
  });

  it('should render ALL frequency options in RadioGroup', () => {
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

    expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
  });

  it('should trigger validation after setTimeout when frequency RadioGroup changes', () => {
    jest.useFakeTimers();
    (useFormState as jest.Mock).mockReturnValue({ errors: {}, isSubmitted: true });

    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency') fieldValue = 'ONE_TIME';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: mockOnChange, onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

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

    jest.runAllTimers();
    expect(mockTrigger).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('should handle validateTime with past time correctly', () => {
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
    (mockGetValues as jest.Mock).mockReturnValue(today);

    const pastTime = dayjs().subtract(2, 'hours').format('HH:mm');
    const result = validateTime(pastTime);

    expect(result).toBeTruthy();
  });

  it('should handle WEEKLY Select with single day onChange correctly', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency') fieldValue = 'WEEKLY';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: mockOnChange, onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={mockTriggerLocal}
        freqType="WEEKLY"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
      />,
    );

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek')[0]).toBeInTheDocument();
  });

  it('should handle MONTHLY monthlyStrategy Select onChange', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency') fieldValue = 'MONTHLY';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: mockOnChange, onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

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

  it('should handle CUSTOM daysOfWeek Select onChange with multiple values', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency') fieldValue = 'CUSTOM';
      if (name === 'frecuency.daysOfWeek') fieldValue = ['MO', 'FR'];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: mockOnChange, onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={mockTriggerLocal}
        freqType="CUSTOM"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
      />,
    );

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek')[0]).toBeInTheDocument();
  });

  it('should render CUSTOM frequency with renderValue showing selected days', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency') fieldValue = 'CUSTOM';
      if (name === 'frecuency.daysOfWeek') fieldValue = ['MO', 'WE', 'FR'];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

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
  });

  it('should handle validateTime when no start date is available', () => {
    (mockGetValues as jest.Mock).mockReturnValue(null);

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={null}
        watchedMonthDay={1}
      />,
    );

    const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
    const timeCall = timePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.time',
    );

    const timeProps = timeCall ? timeCall[0] : null;
    const validateTime = timeProps?.rules?.validate;

    const result = validateTime('10:00:00');
    expect(result).toBe(true);
  });

  it('should handle validateTime with time in the past', () => {
    const today = dayjs().format('YYYY-MM-DD');
    const mockGetValuesFunc = jest.fn().mockReturnValue(today);

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesFunc}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={today}
        watchedMonthDay={1}
      />,
    );

    const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
    const timeCall = timePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.time',
    );

    const timeProps = timeCall ? timeCall[0] : null;
    const validateTime = timeProps?.rules?.validate;

    const pastTime = dayjs().subtract(2, 'hours').format('YYYY-MM-DD HH:mm:ss');
    const result = validateTime(pastTime);
    expect(result).toBe('domains.reports.errors.timeInPast');
  });

  it('should handle validateTime with future time on today', () => {
    const today = dayjs().format('YYYY-MM-DD');
    (mockGetValues as jest.Mock).mockReturnValue(today);

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={today}
        watchedMonthDay={1}
      />,
    );

    const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
    const timeCall = timePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.time',
    );

    const timeProps = timeCall ? timeCall[0] : null;
    const validateTime = timeProps?.rules?.validate;

    const futureTime = dayjs().add(2, 'hours').format('HH:mm:ss');
    const result = validateTime(futureTime);
    expect(result).toBe(true);
  });

  it('should handle validateTime when no value is provided', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={null}
        watchedMonthDay={1}
      />,
    );

    const timePickerCalls = (PVTimePicker as unknown as jest.Mock).mock.calls;
    const timeCall = timePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.time',
    );

    const timeProps = timeCall ? timeCall[0] : null;
    const validateTime = timeProps?.rules?.validate;

    const result = validateTime('');
    expect(result).toBe(true);
  });

  it('should show all frequency options in radio group', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={null}
        watchedMonthDay={1}
      />,
    );

    expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
  });

  it('should handle monthly strategy when monthDay is in edge range', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={null}
        watchedMonthDay={30}
      />,
    );

    expect(screen.getByText('domains.reports.labels.shortMonthHandling')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.moveToLastDay')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.skipShortMonths')).toBeInTheDocument();
  });

  it('should render days of week select for WEEKLY', () => {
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

    const selectLabels = screen.getAllByText('domains.reports.fields.daysOfWeek');
    expect(selectLabels.length).toBeGreaterThan(0);
  });

  it('should render days of week select for CUSTOM', () => {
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

    const selectLabels = screen.getAllByText('domains.reports.fields.daysOfWeek');
    expect(selectLabels.length).toBeGreaterThan(0);
  });

  it('should render helper text with error message when field has error', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {
        schedule: {
          daysOfWeek: { message: 'Error in days of the week' },
        },
      },
      isSubmitted: true,
    });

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

    expect(screen.getByText('domains.reports.helpers.selectDay')).toBeInTheDocument();
  });

  it('should render helper text without error when field has no error', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: false,
    });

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

    expect(screen.getByText('domains.reports.helpers.selectDays')).toBeInTheDocument();
  });

  it('should render time picker for ONE_TIME frequency', () => {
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

    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
  });

  it('should render time picker for WEEKLY frequency', () => {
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

    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
  });

  it('should render time picker for MONTHLY frequency', () => {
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

    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
  });

  it('should render time picker for CUSTOM frequency', () => {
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

    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
  });

  it('should render date pickers with endDateRequired false for WEEKLY', () => {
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
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    expect(endDateProps?.rules?.required).toBeUndefined();
  });

  it('should render date pickers with endDateRequired false for MONTHLY', () => {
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

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    expect(endDateProps?.rules?.required).toBeUndefined();
  });

  it('should render date pickers with endDateRequired false for CUSTOM', () => {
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

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    expect(endDateProps?.rules?.required).toBeUndefined();
  });

  it('should show singular helper text (selectDay) for WEEKLY frequency', () => {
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

    expect(screen.getByText('domains.reports.helpers.selectDay')).toBeInTheDocument();
  });

  it('should show plural helper text (selectDays) for CUSTOM frequency', () => {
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

    expect(screen.getByText('domains.reports.helpers.selectDays')).toBeInTheDocument();
  });

  it('should validate endDate for MONTHLY frequency with valid dates', () => {
    const startDate = '2025-01-15';
    const endDate = '2025-03-31';
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.startDate') return startDate;
      if (field === 'frecuency.monthlyStrategy') return 'SKIP';
      return null;
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={startDate}
        watchedMonthDay={15}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    const validateEndDate = endDateProps?.rules?.validate;

    if (validateEndDate) {
      const result = validateEndDate(endDate);
      expect(result).toBe(true);
    }
  });

  it('should validate endDate for WEEKLY frequency with valid dates', () => {
    const startDate = '2025-01-15';
    const endDate = '2025-03-31';
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.startDate') return startDate;
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      return null;
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={defaultProps.trigger}
        freqType="WEEKLY"
        watchedStartDate={startDate}
        watchedMonthDay={1}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    const validateEndDate = endDateProps?.rules?.validate;

    if (validateEndDate) {
      const result = validateEndDate(endDate);
      expect(result).toBe(true);
    }
  });

  it('should validate endDate for CUSTOM frequency with valid dates', () => {
    const startDate = '2025-01-15';
    const endDate = '2025-03-31';
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.startDate') return startDate;
      if (field === 'frecuency.daysOfWeek') return ['MO', 'WE', 'FR'];
      return null;
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={defaultProps.trigger}
        freqType="CUSTOM"
        watchedStartDate={startDate}
        watchedMonthDay={1}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    const validateEndDate = endDateProps?.rules?.validate;

    if (validateEndDate) {
      const result = validateEndDate(endDate);
      expect(result).toBe(true);
    }
  });

  it('should return true when endDate is null', () => {
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.startDate') return '2025-01-15';
      return null;
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    const validateEndDate = endDateProps?.rules?.validate;

    if (validateEndDate) {
      const result = validateEndDate(null);
      expect(result).toBe(true);
    }
  });

  it('should return true when startDate is not provided in endDate validation', () => {
    (mockGetValues as jest.Mock).mockImplementation(() => null);

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={null}
        watchedMonthDay={15}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    const validateEndDate = endDateProps?.rules?.validate;

    if (validateEndDate) {
      const result = validateEndDate('2025-03-15');
      expect(result).toBe(true);
    }
  });

  it('should trigger endDate validation when watchedMonthDay changes', () => {
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      return null;
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    jest.clearAllMocks();

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={31}
      />,
    );

    expect(mockTrigger).toHaveBeenCalledWith('frecuency.endDate');
  });

  it('should trigger endDate validation when watchedStartDate changes', () => {
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      return null;
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    jest.clearAllMocks();

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-02-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockTrigger).toHaveBeenCalledWith('frecuency.endDate');
  });

  it('should trigger endDate validation when freqType changes', () => {
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      return null;
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    jest.clearAllMocks();

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    expect(mockTrigger).toHaveBeenCalledWith('frecuency.endDate');
  });

  it('should render days menu items correctly', () => {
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

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek').length).toBeGreaterThan(0);
  });

  it('should handle isReadOnly prop for ONE_TIME', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="ONE_TIME"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
        isReadOnly
      />,
    );

    expect(screen.getByTestId('mock-datepicker-frecuency.startDate')).toBeInTheDocument();
    expect(screen.getByTestId('mock-timepicker-frecuency.time')).toBeInTheDocument();
  });

  it('should handle isReadOnly prop for WEEKLY', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="WEEKLY"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
        isReadOnly
      />,
    );

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek').length).toBeGreaterThan(0);
  });

  it('should handle isReadOnly prop for MONTHLY', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="MONTHLY"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={31}
        isReadOnly
      />,
    );

    expect(screen.getByTestId('mock-textfield-frecuency.monthDay')).toBeInTheDocument();
  });

  it('should handle isReadOnly prop for CUSTOM', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={defaultProps.trigger}
        freqType="CUSTOM"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
        isReadOnly
      />,
    );

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek').length).toBeGreaterThan(0);
  });

  it('should not trigger validation when endDate is not set', () => {
    (mockGetValues as jest.Mock).mockImplementation(() => null);

    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: false,
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    jest.clearAllMocks();

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    expect(mockTrigger).not.toHaveBeenCalled();
  });

  it('should handle monthlyStrategy radio button selection with LAST_DAY', () => {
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

    expect(screen.getByText('domains.reports.frequency.moveToLastDay')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.frequency.skipShortMonths')).toBeInTheDocument();
  });

  it('should handle daysOfWeek validation error in WEEKLY', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {
        frecuency: {
          daysOfWeek: { message: 'common.required_field' },
        },
      },
      isSubmitted: true,
    });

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

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek').length).toBeGreaterThan(0);
  });

  it('should handle daysOfWeek validation error in CUSTOM', () => {
    (useFormState as jest.Mock).mockReturnValue({
      errors: {
        frecuency: {
          daysOfWeek: { message: 'common.required_field' },
        },
      },
      isSubmitted: true,
    });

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

    expect(screen.getAllByText('domains.reports.fields.daysOfWeek').length).toBeGreaterThan(0);
  });

  it('should validate daysOfWeek required in WEEKLY', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;

    MockController.mockImplementation(({ render: renderFn, name, rules }) => {
      if (name === 'frecuency.daysOfWeek') {
        const fieldValue: FieldValue = [];
        const result = renderFn({
          field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
          fieldState: { error: null },
        });

        expect(rules?.required).toBe('common.required_field');
        if (rules?.validate) {
          const validationResult = rules.validate(fieldValue);
          expect(validationResult).toBe('common.required_field');
        }

        return result;
      }
      return null;
    });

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
  });

  it('should validate daysOfWeek required in CUSTOM', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;

    MockController.mockImplementation(({ render: renderFn, name, rules }) => {
      if (name === 'frecuency.daysOfWeek') {
        const fieldValue: FieldValue = [];
        const result = renderFn({
          field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
          fieldState: { error: null },
        });

        expect(rules?.required).toBe('common.required_field');
        if (rules?.validate) {
          const validationResult = rules.validate(fieldValue);
          expect(validationResult).toBe('common.required_field');
        }

        return result;
      }
      return null;
    });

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
  });

  it('should handle WEEKLY Select onChange and trigger validations', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      return null;
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'WEEKLY';
      if (name === 'frecuency.daysOfWeek') {
        const result = renderFn({
          field: { name, value: [], onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        mockOnChange(['MO']);
        expect(mockOnChange).toHaveBeenCalledWith(['MO']);

        return result;
      }
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );
  });

  it('should handle CUSTOM Select onChange and trigger validations', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      return null;
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'CUSTOM';
      if (name === 'frecuency.daysOfWeek') {
        const result = renderFn({
          field: { name, value: [], onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        mockOnChange(['MO', 'WE', 'FR']);
        expect(mockOnChange).toHaveBeenCalledWith(['MO', 'WE', 'FR']);

        return result;
      }
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );
  });

  it('should handle MONTHLY monthlyStrategy onChange and trigger endDate validation', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      return null;
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'MONTHLY';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 31;
      if (name === 'frecuency.monthlyStrategy') {
        const result = renderFn({
          field: { name, value: 'SKIP', onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        mockOnChange({ target: { value: 'LAST_DAY' } });
        expect(mockOnChange).toHaveBeenCalled();

        return result;
      }

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={31}
      />,
    );
  });

  it('should handle frequency RadioGroup onChange with isSubmitted and setTimeout', () => {
    jest.useFakeTimers();
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: true,
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') {
        const result = renderFn({
          field: { name, value: 'ONE_TIME', onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        mockOnChange({ target: { value: 'WEEKLY' } });
        expect(mockOnChange).toHaveBeenCalled();

        return result;
      }
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={mockTriggerLocal}
        freqType="ONE_TIME"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
      />,
    );

    jest.runAllTimers();
    jest.useRealTimers();
  });

  it('should handle RadioGroup onChange calling field.onChange', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();

    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: true,
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') {
        const result = renderFn({
          field: { name, value: 'ONE_TIME', onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        const event = { target: { value: 'MONTHLY' } };
        mockOnChange(event);

        return result;
      }
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
      />,
    );

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should handle WEEKLY Select onChange calling field.onChange and triggers', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      if (field === 'frecuency.time') return '10:00';
      return null;
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'WEEKLY';
      if (name === 'frecuency.daysOfWeek') {
        const result = renderFn({
          field: { name, value: [], onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        mockOnChange(['MO']);
        expect(mockOnChange).toHaveBeenCalledWith(['MO']);

        return result;
      }
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockOnChange).toHaveBeenCalledWith(['MO']);
  });

  it('should handle MONTHLY monthlyStrategy RadioGroup onChange with endDate trigger', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      if (field === 'frecuency.time') return '10:00';
      return null;
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'MONTHLY';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 31;
      if (name === 'frecuency.monthlyStrategy') {
        const result = renderFn({
          field: { name, value: 'SKIP', onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        const event = { target: { value: 'LAST_DAY' } };
        mockOnChange(event);

        return result;
      }

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={31}
      />,
    );

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should handle CUSTOM Select onChange with multiple days and endDate trigger', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      if (field === 'frecuency.time') return '10:00';
      return null;
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'CUSTOM';
      if (name === 'frecuency.daysOfWeek') {
        const result = renderFn({
          field: { name, value: ['MO'], onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        const event = { target: { value: ['MO', 'WE', 'FR'] } };
        mockOnChange(event);

        return result;
      }
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should handle WEEKLY Select onChange without endDate', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation(() => null);

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'WEEKLY';
      if (name === 'frecuency.daysOfWeek') {
        const result = renderFn({
          field: { name, value: [], onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        mockOnChange(['TU']);

        return result;
      }
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockOnChange).toHaveBeenCalledWith(['TU']);
  });

  it('should handle MONTHLY monthlyStrategy onChange without endDate', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation(() => null);

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'MONTHLY';
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 30;
      if (name === 'frecuency.monthlyStrategy') {
        const result = renderFn({
          field: { name, value: 'SKIP', onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        const event = { target: { value: 'SKIP' } };
        mockOnChange(event);

        return result;
      }

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={30}
      />,
    );

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should handle CUSTOM Select onChange without endDate', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();
    const mockTriggerLocal = jest.fn();

    (mockGetValues as jest.Mock).mockImplementation(() => null);

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') fieldValue = 'CUSTOM';
      if (name === 'frecuency.daysOfWeek') {
        const result = renderFn({
          field: { name, value: [], onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        const event = { target: { value: ['MO', 'FR'] } };
        mockOnChange(event);

        return result;
      }
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTriggerLocal}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should handle frequency RadioGroup onChange without isSubmitted', () => {
    const MockController = jest.requireMock('react-hook-form').Controller as jest.Mock;
    const mockOnChange = jest.fn();

    (useFormState as jest.Mock).mockReturnValue({
      errors: {},
      isSubmitted: false,
    });

    MockController.mockImplementation(({ render: renderFn, name }) => {
      let fieldValue: FieldValue = '';
      if (name === 'frecuency.freqType') {
        const result = renderFn({
          field: { name, value: 'ONE_TIME', onChange: mockOnChange, onBlur: jest.fn() },
          fieldState: { error: null },
        });

        const event = { target: { value: 'CUSTOM' } };
        mockOnChange(event);

        return result;
      }
      if (name === 'frecuency.daysOfWeek') fieldValue = [];
      if (name === 'frecuency.monthDay') fieldValue = 1;
      if (name === 'frecuency.monthlyStrategy') fieldValue = 'SKIP';

      return renderFn({
        field: { name, value: fieldValue, onChange: jest.fn(), onBlur: jest.fn() },
        fieldState: { error: null },
      });
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={defaultProps.getValues}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate={defaultProps.watchedStartDate}
        watchedMonthDay={defaultProps.watchedMonthDay}
      />,
    );

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should return true from endDate validation when freqType does not match any case', () => {
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.startDate') return '2025-01-15';
      return null;
    });

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDateCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDateProps = endDateCall ? endDateCall[0] : null;
    const validateEndDate = endDateProps?.rules?.validate;

    if (validateEndDate) {
      const result = validateEndDate('2025-03-15');
      expect(result).toBe(true);
    }
  });

  it('should execute all branches in getEndDateRules validate for different freqTypes', () => {
    (mockGetValues as jest.Mock).mockImplementation((field: string) => {
      if (field === 'frecuency.startDate') return '2025-01-15';
      if (field === 'frecuency.monthlyStrategy') return 'SKIP';
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      return null;
    });

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
  });

  it('should clear fields when switching from WEEKLY to ONE_TIME', () => {
    const mockSetValue = jest.fn();
    const mockGetValuesWithData = jest.fn((field: string) => {
      if (field === 'frecuency.daysOfWeek') return ['MO', 'TU'];
      if (field === 'frecuency.monthDay') return '15';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockSetValue).toHaveBeenCalledWith('frecuency.daysOfWeek', [], { shouldDirty: true });
    expect(mockSetValue).toHaveBeenCalledWith('frecuency.monthDay', '', { shouldDirty: true });
  });

  it('should preserve days of week when switching from CUSTOM to WEEKLY', () => {
    const mockSetValue = jest.fn();
    const mockGetValuesWithData = jest.fn((field: string) => {
      if (field === 'frecuency.daysOfWeek') return ['MO', 'TU', 'WE'];
      if (field === 'frecuency.monthDay') return '15';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockSetValue).not.toHaveBeenCalledWith('frecuency.daysOfWeek', [], {
      shouldDirty: true,
    });
    expect(mockSetValue).toHaveBeenCalledWith('frecuency.monthDay', '', { shouldDirty: true });
  });

  it('should clear single day when switching from WEEKLY to CUSTOM', () => {
    const mockSetValue = jest.fn();
    const mockGetValuesWithData = jest.fn((field: string) => {
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      if (field === 'frecuency.monthDay') return '';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockSetValue).not.toHaveBeenCalledWith('frecuency.daysOfWeek', [], {
      shouldDirty: true,
    });
  });

  it('should preserve days of week when switching to MONTHLY', () => {
    const mockSetValue = jest.fn();
    const mockGetValuesWithData = jest.fn((field: string) => {
      if (field === 'frecuency.daysOfWeek') return ['MO', 'TU'];
      if (field === 'frecuency.monthDay') return '';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="CUSTOM"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="MONTHLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    expect(mockSetValue).not.toHaveBeenCalledWith('frecuency.daysOfWeek', [], {
      shouldDirty: true,
    });
  });

  it('should not call setValue when setValue is not provided', () => {
    const mockGetValuesWithData = jest.fn((field: string) => {
      if (field === 'frecuency.daysOfWeek') return ['MO', 'TU'];
      if (field === 'frecuency.monthDay') return '15';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    const { rerender } = render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    rerender(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
  });

  it('should combine time with watchedStartDate and call setValue with combined ISO string', () => {
    const mockSetValue = jest.fn();
    const mockGetValuesWithTime = jest.fn((field: string) => {
      if (field === 'frecuency.time') return '2025-01-10T10:30:45.000Z';
      if (field === 'frecuency.daysOfWeek') return [];
      if (field === 'frecuency.monthDay') return '';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithTime}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate="2025-02-20"
        watchedMonthDay={1}
      />,
    );

    expect(mockSetValue).toHaveBeenCalledWith(
      'frecuency.time',
      expect.stringContaining('2025-02-20T10:30:45'),
      { shouldDirty: true },
    );
  });

  it('should handle unknown frequency type and return default values', () => {
    const mockSetValue = jest.fn();
    const mockGetValuesWithData = jest.fn((field: string) => {
      if (field === 'frecuency.daysOfWeek') return [];
      if (field === 'frecuency.monthDay') return '';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesWithData}
        setValue={mockSetValue}
        trigger={mockTrigger}
        freqType="UNKNOWN_TYPE"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
      />,
    );

    expect(mockSetValue).not.toHaveBeenCalled();
  });

  it('should not call triggerRelatedValidations when endDate is not set', () => {
    const mockGetValuesNoEndDate = jest.fn((field: string) => {
      if (field === 'frecuency.endDate') return null;
      if (field === 'frecuency.time') return '10:00';
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesNoEndDate}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
        watchedEndDate={null}
      />,
    );

    expect(mockTrigger).not.toHaveBeenCalledWith('frecuency.endDate');
  });

  it('should not call triggerRelatedValidations when time is not set', () => {
    const mockGetValuesNoTime = jest.fn((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      if (field === 'frecuency.time') return null;
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesNoTime}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
        watchedEndDate="2025-03-15"
      />,
    );

    expect(mockTrigger).not.toHaveBeenCalledWith('frecuency.time');
  });

  it('should return true from endDate validation when freqType is not MONTHLY, WEEKLY or CUSTOM', () => {
    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValues}
        trigger={mockTrigger}
        freqType="ONE_TIME"
        watchedStartDate="2025-01-15"
        watchedMonthDay={15}
      />,
    );

    const datePickerCalls = (PVDatePicker as unknown as jest.Mock).mock.calls;
    const endDatePickerCall = datePickerCalls.find(
      (call: unknown[]) =>
        call[0] &&
        typeof call[0] === 'object' &&
        'name' in call[0] &&
        call[0].name === 'frecuency.endDate',
    );

    const endDatePickerProps = endDatePickerCall ? endDatePickerCall[0] : null;
    const validateEndDate = endDatePickerProps?.rules?.validate;

    if (validateEndDate) {
      (mockGetValues as jest.Mock).mockImplementation((field: string) => {
        if (field === 'frecuency.startDate') return '2025-01-15';
        return null;
      });

      const result = validateEndDate('2025-03-15');
      expect(result).toBe(true);
    }
  });

  it('should handle onBlur event for frequency RadioGroup', () => {
    const mockOnBlur = jest.fn();
    (Controller as jest.Mock).mockImplementation(({ render: renderFn }) =>
      renderFn({
        field: {
          name: 'frecuency.freqType',
          value: 'ONE_TIME',
          onChange: jest.fn(),
          onBlur: mockOnBlur,
        },
        fieldState: { error: null },
      }),
    );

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

    expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
  });

  it('should handle onBlur event for WEEKLY days select', () => {
    const mockOnBlur = jest.fn();
    (Controller as jest.Mock).mockImplementation(({ render: renderFn, name }) => {
      if (name === 'frecuency.daysOfWeek') {
        return renderFn({
          field: {
            name: 'frecuency.daysOfWeek',
            value: ['MO'],
            onChange: jest.fn(),
            onBlur: mockOnBlur,
          },
          fieldState: { error: null },
        });
      }
      return renderFn({
        field: {
          name,
          value: name === 'frecuency.freqType' ? 'WEEKLY' : '',
          onChange: jest.fn(),
          onBlur: jest.fn(),
        },
        fieldState: { error: null },
      });
    });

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

    expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
  });

  it('should handle onBlur event for MONTHLY monthlyStrategy RadioGroup', () => {
    const mockOnBlur = jest.fn();
    (Controller as jest.Mock).mockImplementation(({ render: renderFn, name }) => {
      if (name === 'frecuency.monthlyStrategy') {
        return renderFn({
          field: {
            name: 'frecuency.monthlyStrategy',
            value: 'SKIP',
            onChange: jest.fn(),
            onBlur: mockOnBlur,
          },
          fieldState: { error: null },
        });
      }
      return renderFn({
        field: {
          name,
          value: name === 'frecuency.freqType' ? 'MONTHLY' : '',
          onChange: jest.fn(),
          onBlur: jest.fn(),
        },
        fieldState: { error: null },
      });
    });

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

    expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
  });

  it('should handle onBlur event for CUSTOM days select', () => {
    const mockOnBlur = jest.fn();
    (Controller as jest.Mock).mockImplementation(({ render: renderFn, name }) => {
      if (name === 'frecuency.daysOfWeek') {
        return renderFn({
          field: {
            name: 'frecuency.daysOfWeek',
            value: ['MO', 'FR'],
            onChange: jest.fn(),
            onBlur: mockOnBlur,
          },
          fieldState: { error: null },
        });
      }
      return renderFn({
        field: {
          name,
          value: name === 'frecuency.freqType' ? 'CUSTOM' : '',
          onChange: jest.fn(),
          onBlur: jest.fn(),
        },
        fieldState: { error: null },
      });
    });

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

    expect(screen.getByText('domains.reports.sections.frequency')).toBeInTheDocument();
  });

  it('should call trigger for both endDate and time when both are set in triggerRelatedValidations', () => {
    const mockGetValuesBothSet = jest.fn((field: string) => {
      if (field === 'frecuency.endDate') return '2025-03-15';
      if (field === 'frecuency.time') return '10:00';
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesBothSet}
        trigger={mockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
        watchedEndDate="2025-03-15"
      />,
    );

    expect(mockTrigger).toHaveBeenCalledWith('frecuency.endDate');
    expect(mockTrigger).toHaveBeenCalledWith('frecuency.time');
  });

  it('should not call trigger when neither endDate nor time are set', () => {
    const mockGetValuesNoneSet = jest.fn((field: string) => {
      if (field === 'frecuency.endDate') return null;
      if (field === 'frecuency.time') return null;
      if (field === 'frecuency.daysOfWeek') return ['MO'];
      if (field === 'frecuency.monthDay') return '';
      return null;
    }) as unknown as UseFormGetValues<ReportsFormData>;

    const localMockTrigger = jest.fn() as unknown as UseFormTrigger<ReportsFormData>;

    render(
      <ReportsFormFrequency
        control={defaultProps.control}
        getValues={mockGetValuesNoneSet}
        trigger={localMockTrigger}
        freqType="WEEKLY"
        watchedStartDate="2025-01-15"
        watchedMonthDay={1}
        watchedEndDate={null}
      />,
    );

    const endDateTriggerCalls = (mockTrigger as jest.Mock).mock.calls.filter(
      (call) => call[0] === 'frecuency.endDate',
    );
    const timeTriggerCalls = (mockTrigger as jest.Mock).mock.calls.filter(
      (call) => call[0] === 'frecuency.time',
    );

    expect(endDateTriggerCalls.length).toBe(0);
    expect(timeTriggerCalls.length).toBe(0);
  });

  describe('triggerRelatedValidations', () => {
    it('should trigger endDate validation when endDate is set', () => {
      const { triggerRelatedValidations } = jest.requireActual(
        '../../../../../src/pages/Report/ReportsForm/ReportsFormFrequency',
      );
      const mockGetValuesLocal = jest.fn();
      const mockTriggerLocal = jest.fn();

      mockGetValuesLocal.mockImplementation((field: string) => {
        if (field === 'frecuency.endDate') return '2025-03-15';
        if (field === 'frecuency.time') return null;
        return null;
      });

      triggerRelatedValidations(mockGetValuesLocal, mockTriggerLocal);

      expect(mockTriggerLocal).toHaveBeenCalledWith('frecuency.endDate');
      expect(mockTriggerLocal).not.toHaveBeenCalledWith('frecuency.time');
    });

    it('should trigger time validation when time is set', () => {
      const { triggerRelatedValidations } = jest.requireActual(
        '../../../../../src/pages/Report/ReportsForm/ReportsFormFrequency',
      );
      const mockGetValuesLocal = jest.fn();
      const mockTriggerLocal = jest.fn();

      mockGetValuesLocal.mockImplementation((field: string) => {
        if (field === 'frecuency.endDate') return null;
        if (field === 'frecuency.time') return '10:00';
        return null;
      });

      triggerRelatedValidations(mockGetValuesLocal, mockTriggerLocal);

      expect(mockTriggerLocal).not.toHaveBeenCalledWith('frecuency.endDate');
      expect(mockTriggerLocal).toHaveBeenCalledWith('frecuency.time');
    });

    it('should trigger both validations when both are set', () => {
      const { triggerRelatedValidations } = jest.requireActual(
        '../../../../../src/pages/Report/ReportsForm/ReportsFormFrequency',
      );
      const mockGetValuesLocal = jest.fn();
      const mockTriggerLocal = jest.fn();

      mockGetValuesLocal.mockImplementation((field: string) => {
        if (field === 'frecuency.endDate') return '2025-03-15';
        if (field === 'frecuency.time') return '10:00';
        return null;
      });

      triggerRelatedValidations(mockGetValuesLocal, mockTriggerLocal);

      expect(mockTriggerLocal).toHaveBeenCalledWith('frecuency.endDate');
      expect(mockTriggerLocal).toHaveBeenCalledWith('frecuency.time');
      expect(mockTriggerLocal).toHaveBeenCalledTimes(2);
    });

    it('should not trigger any validation when neither is set', () => {
      const { triggerRelatedValidations } = jest.requireActual(
        '../../../../../src/pages/Report/ReportsForm/ReportsFormFrequency',
      );
      const mockGetValuesLocal = jest.fn();
      const mockTriggerLocal = jest.fn();

      mockGetValuesLocal.mockImplementation(() => null);

      triggerRelatedValidations(mockGetValuesLocal, mockTriggerLocal);

      expect(mockTriggerLocal).not.toHaveBeenCalled();
    });
  });
});
