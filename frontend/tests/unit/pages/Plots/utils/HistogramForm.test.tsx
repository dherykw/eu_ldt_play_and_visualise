// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { useForm } from 'react-hook-form';
import PVNumberField from '../../../../../src/components/Forms/PVNumberField';
import PVSelect from '../../../../../src/components/Forms/PVSelect';
import { PlotsFormData } from '../../../../../src/models/plots.model';
import HistogramForm from '../../../../../src/pages/Plots/utils/histogram/HistogramForm';
import formatString from '../../../../../src/utils/formatString';

// Mock the form components
jest.mock('../../../../../src/components/Forms/PVNumberField');
jest.mock('../../../../../src/components/Forms/PVSelect');
jest.mock('../../../../../src/utils/formatString');

const mockedPVNumberField = PVNumberField as jest.MockedFunction<typeof PVNumberField>;
const mockedPVSelect = PVSelect as jest.MockedFunction<typeof PVSelect>;
const mockedFormatString = formatString as jest.MockedFunction<typeof formatString>;

// Setup mock implementations with proper label association
mockedPVSelect.mockImplementation(({ name, label, options }) => (
  <div data-testid={`pv-select-${name}`}>
    <label htmlFor={`select-${name}`}>{label}</label>
    <select id={`select-${name}`} data-testid={`select-${name}`}>
      {options.map((opt: { value: string; label: string }) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
));

mockedPVNumberField.mockImplementation(({ name, label }: { name: string; label: string }) => (
  <div data-testid={`pv-numberfield-${name}`}>
    <label htmlFor={`numberfield-${name}`}>{label}</label>
    <input id={`numberfield-${name}`} data-testid={`numberfield-${name}`} />
  </div>
));

mockedFormatString.mockImplementation((str: string) => str.charAt(0).toUpperCase() + str.slice(1));

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<PlotsFormData>>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm<PlotsFormData>();
  return <>{children(methods)}</>;
}

describe('HistogramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['energy', 'cost', 'temperature', 'humidity'];

  beforeEach(() => {
    mockedPVSelect.mockClear();
    mockedPVNumberField.mockClear();
    mockedFormatString.mockClear();
    mockT.mockClear();
  });

  describe('Rendering', () => {
    it('renders all form fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.frequencyType')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.histogramStyle')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.values')).toBeInTheDocument();
      expect(screen.getByTestId('pv-numberfield-configuration.interval')).toBeInTheDocument();
      expect(screen.getByTestId('pv-numberfield-configuration.minValue')).toBeInTheDocument();
      expect(screen.getByTestId('pv-numberfield-configuration.maxValue')).toBeInTheDocument();
    });

    it('translates all field labels correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.histogramType');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.histogramStyle');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.values');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.interval');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.minValue');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.maxValue');
    });
  });

  describe('Frequency Type field', () => {
    it('renders ABSOLUTE and RELATIVE options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.frequencyType');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(2);
      expect(options[0].value).toBe('ABSOLUTE');
      expect(options[1].value).toBe('RELATIVE');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const frequencyTypeCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.frequencyType',
      );

      expect(frequencyTypeCall?.[0]).toMatchObject({
        rules: {
          required: 'common.required_field',
        },
      });
    });
  });

  describe('Histogram Style field', () => {
    it('renders VERTICAL and HORIZONTAL options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.histogramStyle');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(2);
      expect(options[0].value).toBe('VERTICAL');
      expect(options[1].value).toBe('HORIZONTAL');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const histogramStyleCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.histogramStyle',
      );

      expect(histogramStyleCall?.[0]).toMatchObject({
        rules: {
          required: 'common.required_field',
        },
      });
    });
  });

  describe('Values field', () => {
    it('passes correct options from properties', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Energy');
      expect(options[1].textContent).toBe('Cost');
      expect(options[2].textContent).toBe('Temperature');
      expect(options[3].textContent).toBe('Humidity');
    });

    it('formats property names using formatString', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      mockProperties.forEach((prop) => {
        expect(mockedFormatString).toHaveBeenCalledWith(prop);
      });
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall?.[0]).toMatchObject({
        rules: {
          required: 'common.required_field',
        },
      });
    });

    it('handles empty properties array', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={[]} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      expect(select.querySelectorAll('option')).toHaveLength(0);
    });
  });

  describe('Interval field', () => {
    it('renders interval number field', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const intervalCall = mockedPVNumberField.mock.calls.find(
        (call: Parameters<typeof PVNumberField>) => call[0].name === 'configuration.interval',
      );

      expect(intervalCall?.[0]).toMatchObject({
        name: 'configuration.interval',
      });
    });
  });

  describe('Min/Max Value fields', () => {
    it('renders minValue number field', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const minValueCall = mockedPVNumberField.mock.calls.find(
        (call: Parameters<typeof PVNumberField>) => call[0].name === 'configuration.minValue',
      );

      expect(minValueCall?.[0]).toMatchObject({
        name: 'configuration.minValue',
      });
    });

    it('renders maxValue number field', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const maxValueCall = mockedPVNumberField.mock.calls.find(
        (call: Parameters<typeof PVNumberField>) => call[0].name === 'configuration.maxValue',
      );

      expect(maxValueCall?.[0]).toMatchObject({
        name: 'configuration.maxValue',
      });
    });
  });

  describe('Translation keys', () => {
    it('uses correct translation prefix', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith(expect.stringContaining('domains.plots'));
    });

    it('translates frequency type options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.selectValues.absoluteFrequency');
      expect(mockT).toHaveBeenCalledWith('domains.plots.selectValues.relativeFrequency');
    });

    it('translates histogram style options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.vertical');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.horizontal');
    });

    it('translates placeholders correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.style');
      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.values');
    });
  });
});

describe('HistogramForm PVNumberField integration', () => {
  // We need to restore the real modules for this suite
  let realPVNumberField: typeof import('../../../../../src/components/Forms/PVNumberField').default;
  let realPVSelect: typeof import('../../../../../src/components/Forms/PVSelect').default;
  let realFormatString: typeof import('../../../../../src/utils/formatString').default;

  beforeAll(async () => {
    realPVNumberField = jest.requireActual('../../../../../src/components/Forms/PVNumberField')
      .default as typeof realPVNumberField;
    realPVSelect = jest.requireActual('../../../../../src/components/Forms/PVSelect')
      .default as typeof realPVSelect;
    realFormatString = jest.requireActual('../../../../../src/utils/formatString')
      .default as typeof realFormatString;
  });

  beforeEach(() => {
    (PVNumberField as unknown as jest.Mock).mockImplementation((props: Record<string, unknown>) =>
      React.createElement(realPVNumberField, props as never),
    );
    (PVSelect as unknown as jest.Mock).mockImplementation((props: Record<string, unknown>) =>
      React.createElement(realPVSelect, props as never),
    );
    (formatString as unknown as jest.Mock).mockImplementation((str: string) =>
      realFormatString(str),
    );
  });

  const mockT = (key: string) => key;
  const mockProperties = ['energy', 'cost'];

  function renderHistogramForm(defaultValues?: Partial<PlotsFormData>) {
    function Wrapper() {
      const methods = useForm<PlotsFormData>({
        mode: 'all',
        defaultValues: {
          name: '',
          plotType: 'HISTOGRAM',
          configuration: {
            frequencyType: 'ABSOLUTE',
            histogramStyle: 'VERTICAL',
            values: 'energy',
            interval: '',
            minValue: '',
            maxValue: '',
            ...defaultValues?.configuration,
          },
        },
      });
      return (
        <HistogramForm
          control={methods.control}
          t={mockT}
          properties={mockProperties}
          data={null}
        />
      );
    }
    return render(<Wrapper />);
  }

  describe('Interval field', () => {
    it('renders as a spinbutton', () => {
      renderHistogramForm();
      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      expect(input).toBeInTheDocument();
    });

    it('allows typing valid numbers', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      await user.type(input, '50');
      expect(input).toHaveValue('50');
    });

    it('blocks non-numeric characters', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      await user.type(input, 'abc');
      expect(input).toHaveValue('');
    });

    it('shows validation error for values exceeding 6 decimal places', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      await user.type(input, '1.1234567');
      fireEvent.blur(input);

      await waitFor(() => {
        expect(input).toHaveAccessibleDescription('common.invalid');
      });
    });

    it('increments value using spinbutton increment button', async () => {
      const user = userEvent.setup();
      renderHistogramForm({ configuration: { interval: '5' } } as Partial<PlotsFormData>);

      const incrementButtons = screen.getAllByLabelText('increment');
      // The first spinbutton is the interval field
      await user.click(incrementButtons[0]);

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      expect(input).toHaveValue('6');
    });

    it('decrements value using spinbutton decrement button', async () => {
      const user = userEvent.setup();
      renderHistogramForm({ configuration: { interval: '5' } } as Partial<PlotsFormData>);

      const decrementButtons = screen.getAllByLabelText('decrement');
      await user.click(decrementButtons[0]);

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      expect(input).toHaveValue('4');
    });

    it('accepts a valid number without showing errors', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      await user.type(input, '25');
      fireEvent.blur(input);

      await waitFor(() => {
        expect(screen.queryByText('common.invalid')).not.toBeInTheDocument();
        expect(screen.queryByText('common.interval_out_of_range')).not.toBeInTheDocument();
      });
    });

    it('allows decimal numbers with up to 6 decimal places', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.interval',
      });
      await user.type(input, '3.14');
      fireEvent.blur(input);

      await waitFor(() => {
        expect(screen.queryByText('common.invalid')).not.toBeInTheDocument();
      });
    });
  });

  describe('MinValue field', () => {
    it('renders as a spinbutton', () => {
      renderHistogramForm();
      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      expect(input).toBeInTheDocument();
    });

    it('allows typing negative numbers', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      await user.type(input, '-10.5');
      expect(input).toHaveValue('-10.5');
    });

    it('blocks non-numeric characters', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      await user.type(input, 'xyz');
      expect(input).toHaveValue('');
    });

    it('shows validation error for values exceeding 6 decimal places', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      await user.type(input, '1.1234567');
      fireEvent.blur(input);

      await waitFor(() => {
        expect(input).toHaveAccessibleDescription('common.invalid');
      });
    });

    it('increments value using spinbutton controls', async () => {
      const user = userEvent.setup();
      renderHistogramForm({ configuration: { minValue: '0' } } as Partial<PlotsFormData>);

      const incrementButtons = screen.getAllByLabelText('increment');
      // minValue is the second number field
      await user.click(incrementButtons[1]);

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      expect(input).toHaveValue('1');
    });

    it('accepts empty value without showing errors', async () => {
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      expect(input).toHaveValue('');

      await waitFor(() => {
        expect(screen.queryByText('common.invalid')).not.toBeInTheDocument();
      });
    });
  });

  describe('MaxValue field', () => {
    it('renders as a spinbutton', () => {
      renderHistogramForm();
      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.maxValue',
      });
      expect(input).toBeInTheDocument();
    });

    it('allows typing positive numbers', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.maxValue',
      });
      await user.type(input, '100');
      expect(input).toHaveValue('100');
    });

    it('shows validation error for values exceeding 6 decimal places', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.maxValue',
      });
      await user.type(input, '99.1234567');
      fireEvent.blur(input);

      await waitFor(() => {
        expect(input).toHaveAccessibleDescription('common.invalid');
      });
    });

    it('decrements value using spinbutton controls', async () => {
      const user = userEvent.setup();
      renderHistogramForm({ configuration: { maxValue: '100' } } as Partial<PlotsFormData>);

      const decrementButtons = screen.getAllByLabelText('decrement');
      // maxValue is the third number field
      await user.click(decrementButtons[2]);

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.maxValue',
      });
      expect(input).toHaveValue('99');
    });

    it('allows negative numbers', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.maxValue',
      });
      await user.type(input, '-5');
      expect(input).toHaveValue('-5');
    });
  });

  describe('Partial state error suppression', () => {
    it('does not show error for a minus sign while still typing in minValue', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      await user.type(input, '-');

      expect(screen.queryByText('common.invalid')).not.toBeInTheDocument();
    });

    it('does not show error for a trailing decimal while typing in maxValue', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.maxValue',
      });
      await user.type(input, '5.');

      expect(screen.queryByText('common.invalid')).not.toBeInTheDocument();
    });

    it('shows error after blur if minValue is just a minus sign', async () => {
      const user = userEvent.setup();
      renderHistogramForm();

      const input = screen.getByRole('spinbutton', {
        name: 'domains.plots.fields.minValue',
      });
      await user.type(input, '-');
      fireEvent.blur(input);

      await waitFor(() => {
        expect(input).toHaveAccessibleDescription('common.invalid');
      });
    });
  });
});
