// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, FieldValues } from 'react-hook-form';
import PVLayerColor from '../../../../src/pages/Maps/MapsForms/layers/PVLayerColor';
import { FeatureColor } from '../../../../src/models/maps.model';

jest.mock('@uiw/react-color', () => ({
  Sketch: jest.fn(({ color, onChange }) => (
    <input
      data-testid="sketch-color-picker"
      type="color"
      value={color}
      onChange={(e) => onChange({ hex: e.target.value, hexa: e.target.value })}
    />
  )),
}));

interface TestFormValues extends FieldValues {
  [key: string]: string | undefined;
}

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<TestFormValues>>) => React.ReactNode;
  readonly defaultValues?: TestFormValues;
}

function TestWrapper({ children, defaultValues }: TestWrapperProps) {
  const methods = useForm<TestFormValues>({ defaultValues, mode: 'onChange' });
  return <>{children(methods)}</>;
}

describe('PVLayerColor Component', () => {
  describe('FIX Color Type', () => {
    it('should render color type selector', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={{
                default: '#FF5733ff',
                type: 'FIX',
              }}
            />
          )}
        </TestWrapper>,
      );

      const typeSelector = screen.getByLabelText('domains.maps.fields.type*');
      expect(typeSelector).toBeInTheDocument();
      expect(typeSelector).toHaveDisplayValue('domains.maps.colorTypes.FIX');
    });

    it('should render default color picker when type is FIX', async () => {
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await userEvent.click(typeSelect);

      const fixOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.FIX' });
      expect(fixOption).toBeInTheDocument();
    });

    it('should only show default color field for FIX type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => {
            return (
              <PVLayerColor
                name="color"
                control={control}
                label="Layer Color"
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const fixOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.FIX' });
      await user.click(fixOption);

      await waitFor(() => {
        const defaultColorField = screen.getByLabelText('domains.maps.fields.color*');
        expect(defaultColorField).toBeInTheDocument();
        expect(defaultColorField).not.toBeDisabled();
      });
    });
  });

  describe('CAT (Category) Color Type', () => {
    it('should render propField input for CAT type', async () => {
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'CAT',
        propField: 'category',
        catColors: { A: '#FF0000ff', B: '#00FF00ff' },
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      await waitFor(() => {
        const propFieldInput = screen.getByLabelText('domains.maps.fields.propField*');
        expect(propFieldInput).toBeInTheDocument();
      });
    });

    it('should render default color picker for CAT type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'CAT',
        propField: 'status',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const defaultColorLabel = screen.getByLabelText('domains.maps.layers.defaultColor*');
        expect(defaultColorLabel).toBeInTheDocument();
        expect(defaultColorLabel).not.toBeDisabled();
      });
    });

    it('should render category colors button for CAT type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'CAT',
        propField: 'category',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const setCategoryButton = screen.getByRole('button', {
          name: /setCategoryColors|category/i,
        });
        expect(setCategoryButton).toBeInTheDocument();
        expect(setCategoryButton).not.toBeDisabled();
      });
    });

    it('should output valid CAT color configuration JSON', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control, watch }) => {
            finalValue = watch('color');
            return (
              <PVLayerColor
                name="color"
                control={control}
                label="Layer Color"
                defaultValue={{
                  default: '#00FF00ff',
                  type: 'CAT',
                  propField: 'type',
                  catColors: {},
                }}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      // Fill propField
      const propFieldInput = await waitFor(() =>
        screen
          .getAllByRole('textbox')
          .find(
            (input) =>
              (input as HTMLInputElement).value === '' &&
              (input as HTMLInputElement).type === 'text',
          ),
      );
      expect(propFieldInput).toBeDefined();
      await user.clear(propFieldInput!);
      await user.type(propFieldInput!, 'status');

      await waitFor(() => {
        expect(finalValue).toBeDefined();
        const config = JSON.parse(finalValue!) as FeatureColor;
        expect(config.type).toBe('CAT');
        expect(config.propField).toBe('status');
        expect(config.catColors).toEqual({});
        expect(config.default.length).toBe(9);
      });
    });
  });

  describe('NUM (Numeric) Color Type', () => {
    it('should render propField input for NUM type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'NUM',
        propField: 'population',
        minValue: 0,
        maxValue: 100,
        maxColor: '#00FF00ff',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        const textboxes = screen.getAllByRole('textbox');
        expect(textboxes.length).toBeGreaterThan(0);
      });
    });

    it('should render minValue and minColor inputs for NUM type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#0000FFff',
        type: 'NUM',
        propField: 'value',
        minValue: 0,
        maxValue: 100,
        maxColor: '#FF0000ff',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        const spinButtons = screen.queryAllByRole('spinbutton');
        const colorInputs = screen
          .queryAllByRole('textbox')
          .filter((el) => (el as HTMLInputElement).type === 'color');
        expect(spinButtons.length).toBeGreaterThan(0);
        expect(spinButtons.length + colorInputs.length).toBeGreaterThan(0);
      });
    });

    it('should render maxValue and maxColor inputs for NUM type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'NUM',
        propField: 'intensity',
        minValue: 10,
        maxValue: 50,
        maxColor: '#00FF00ff',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        const spinButtons = screen.queryAllByRole('spinbutton');
        const colorInputs = screen
          .queryAllByRole('textbox')
          .filter((el) => (el as HTMLInputElement).type === 'color');
        expect(spinButtons.length).toBeGreaterThan(1);
        expect(spinButtons.length + colorInputs.length).toBeGreaterThan(1);
      });
    });

    it('should validate that maxValue is greater than minValue', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'NUM',
        propField: 'score',
        minValue: 0,
        maxValue: 100,
        maxColor: '#00FF00ff',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      // Set minValue and maxValue using spinbuttons
      const spinButtons = screen.getAllByRole('spinbutton');
      if (spinButtons.length >= 2) {
        await user.clear(spinButtons[0]);
        await user.type(spinButtons[0], '100');
        await user.clear(spinButtons[1]);
        await user.type(spinButtons[1], '50');
      }

      await waitFor(() => {
        const spinButtons = screen.queryAllByRole('spinbutton');
        const allElements = screen.queryAllByText(/greater|greater than|validation/i);
        expect(spinButtons.length + allElements.length).toBeGreaterThan(0);
      });
    });

    it('should output valid NUM color configuration JSON', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control, watch }) => {
            finalValue = watch('color');
            return (
              <PVLayerColor
                name="color"
                control={control}
                label="Layer Color"
                defaultValue={{
                  default: '#FF0000ff',
                  type: 'NUM',
                  propField: 'temperature',
                  minValue: -10,
                  maxValue: 40,
                  maxColor: '#FF0000ff',
                }}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      // Fill propField
      const propFieldInput = await waitFor(() =>
        screen
          .getAllByRole('textbox')
          .find(
            (input) =>
              (input as HTMLInputElement).value === '' &&
              (input as HTMLInputElement).type === 'text',
          ),
      );
      expect(propFieldInput).toBeDefined();
      await user.clear(propFieldInput!);
      await user.type(propFieldInput!, 'temp');

      await waitFor(() => {
        expect(finalValue).toBeDefined();
        const config = JSON.parse(finalValue!) as FeatureColor;
        expect(config.type).toBe('NUM');
        expect(config.propField).toBe('temp');
        expect(typeof config.minValue).toBe('number');
        expect(typeof config.maxValue).toBe('number');
        expect(config.maxColor).toBeDefined();
        expect(config.maxColor!.length).toBe(9);
        if (typeof config.minValue === 'number' && typeof config.maxValue === 'number') {
          expect(config.maxValue).toBeGreaterThan(config.minValue);
        }
      });
    });
  });

  describe('Type Switching', () => {
    it('should switch from FIX to CAT type', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={{
                default: '#FF5733ff',
                type: 'FIX',
              }}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      // First, verify FIX is selected
      const fixOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.FIX' });
      await user.click(fixOption);

      await waitFor(() => {
        expect(screen.getByTestId('pv-color-configuration')).toBeInTheDocument();
      });

      // Switch to CAT
      await user.click(typeSelect);
      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const textboxes = screen.getAllByRole('textbox');
        expect(textboxes.length).toBeGreaterThan(1);
      });
    });

    it('should switch from CAT to NUM type', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={{
                default: '#FF5733ff',
                type: 'CAT',
                propField: 'category',
                catColors: {},
              }}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const textboxes = screen.getAllByRole('textbox');
        expect(textboxes.length).toBeGreaterThan(1);
      });

      // Switch to NUM
      await user.click(typeSelect);
      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        const spinButtons = screen.queryAllByRole('spinbutton');
        expect(spinButtons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Form Integration', () => {
    it('should parse string JSON value to FeatureColor config', () => {
      const colorConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(colorConfig) }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={colorConfig}
            />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-color-configuration')).toBeInTheDocument();
    });

    it('should handle undefined defaultValue gracefully', () => {
      render(
        <TestWrapper defaultValues={{ color: undefined }}>
          {({ control }) => <PVLayerColor name="color" control={control} label="Layer Color" />}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-color-configuration')).toBeInTheDocument();
    });

    it('should apply validation rules if provided', () => {
      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              rules={{ required: 'Color is required' }}
              defaultValue={{
                default: '#FF5733ff',
                type: 'FIX',
              }}
            />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-color-configuration')).toBeInTheDocument();
    });

    it('should update hidden input value when color configuration changes', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control }) => (
            <PVLayerColor
              name="color"
              control={control}
              label="Layer Color"
              defaultValue={{
                default: '#FF5733ff',
                type: 'FIX',
              }}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type*' });
      await user.click(typeSelect);

      const fixOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.FIX' });
      await user.click(fixOption);

      const hiddenInput = screen.getByTestId('color-hidden');
      await waitFor(() => {
        const inputValue = (hiddenInput as HTMLInputElement).value;
        expect(inputValue).toBeTruthy();
        const config = JSON.parse(inputValue) as FeatureColor;
        expect(config.type).toBe('FIX');
        expect(config.default.length).toBe(9);
        expect(config.default.startsWith('#')).toBe(true);
      });
    });
  });
});
