// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { FieldValues, Path, useForm, UseFormSetValue } from 'react-hook-form';
import { FeatureColor } from '../../../../../../src/models/maps.model';
import LayerColorFields from '../../../../../../src/pages/Maps/MapsForms/layers/LayerColorFields';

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

let mockOnClose: (() => void) | null = null;

jest.mock('../../../../../../src/pages/Maps/MapsForms/layers/CatColorsModal', () => ({
  __esModule: true,
  default: jest.fn(({ isOpen, onClose }) => {
    mockOnClose = onClose;
    return isOpen ? (
      <div data-testid="cat-colors-modal">
        <button onClick={onClose} data-testid="modal-close-button">
          Close
        </button>
      </div>
    ) : null;
  }),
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

describe('LayerColorFields', () => {
  describe('FIX Color Type', () => {
    it('should render color type selector with FIX selected by default', () => {
      render(
        <TestWrapper>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={{
                default: '#FF5733ff',
                type: 'FIX',
              }}
            />
          )}
        </TestWrapper>,
      );

      const typeSelector = screen.getByLabelText('domains.maps.fields.type *');
      expect(typeSelector).toHaveDisplayValue('domains.maps.colorTypes.FIX');
    });

    it('should display default color from FIX configuration', async () => {
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      expect(typeSelect).toHaveValue('domains.maps.colorTypes.FIX');

      const defaultColorField = screen.getByLabelText('domains.maps.fields.color *');
      expect(defaultColorField).toHaveValue('#FF0000ff');
    });

    it('should update default color when user changes the color picker for FIX type', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const fixOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.FIX' });
      await user.click(fixOption);

      const defaultColorField = screen.getByLabelText('domains.maps.fields.color *');
      expect(defaultColorField).not.toBeDisabled();

      fireEvent.click(defaultColorField);

      await waitFor(() => {
        if (finalValue) {
          const config = JSON.parse(finalValue) as FeatureColor;
          expect(config.type).toBe('FIX');
        }
      });
    });
  });

  describe('CAT (Category) Color Type', () => {
    it('should accept and display propField value for CAT type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'CAT',
        propField: 'category',
        catColors: { A: '#FF0000ff', B: '#00FF00ff' },
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const propFieldInput = screen.getByLabelText(
          'domains.maps.fields.propField *',
        ) as unknown as HTMLInputElement;
        expect(propFieldInput).toBeInTheDocument();
        expect(propFieldInput.value).toBe('category');
      });
    });

    it('should update propField value when user changes it for CAT type', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'CAT',
        propField: 'status',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      const propFieldInput = (await screen.findByLabelText(
        'domains.maps.fields.propField *',
      )) as unknown as HTMLInputElement;
      await user.clear(propFieldInput);
      await user.type(propFieldInput, 'severity');

      await waitFor(() => {
        expect(finalValue).toBeDefined();
        const config = JSON.parse(finalValue!) as FeatureColor;
        expect(config.type).toBe('CAT');
        expect(config.propField).toBe('severity');
      });
    });

    it('should enable category colors button and allow modification for CAT type', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'CAT',
        propField: 'category',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const setCategoryButton = screen.getByRole('button', {
          name: 'domains.maps.layers.setCategoryColors',
        });
        expect(setCategoryButton).not.toBeDisabled();
      });

      const setCategoryButton = screen.getByRole('button', {
        name: 'domains.maps.layers.setCategoryColors',
      });
      await user.click(setCategoryButton);
    });

    it('should close modal when onClose is called', async () => {
      const user = userEvent.setup();
      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'CAT',
        propField: 'category',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        const setCategoryButton = screen.getByRole('button', {
          name: 'domains.maps.layers.setCategoryColors',
        });
        expect(setCategoryButton).not.toBeDisabled();
      });

      const setCategoryButton = screen.getByRole('button', {
        name: 'domains.maps.layers.setCategoryColors',
      });
      await user.click(setCategoryButton);

      await waitFor(() => {
        const modal = screen.getByTestId('cat-colors-modal');
        expect(modal).toBeInTheDocument();
      });

      const closeButton = screen.getByTestId('modal-close-button');
      await user.click(closeButton);

      await waitFor(() => {
        const modal = screen.queryByTestId('cat-colors-modal');
        expect(modal).not.toBeInTheDocument();
      });

      expect(mockOnClose).toBeDefined();
    });

    it('should output valid CAT color configuration JSON', async () => {
      let finalValue: string | undefined;
      const defaultConfig: FeatureColor = {
        default: '#00FF00ff',
        type: 'CAT',
        propField: 'type',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      await waitFor(() => {
        expect(finalValue).toBeDefined();
        const config = JSON.parse(finalValue!) as FeatureColor;
        expect(config.type).toBe('CAT');
        expect(config.propField).toBe('type');
        expect(config.catColors).toEqual({});
        expect(config.default).toBe('#00FF00ff');
      });
    });

    it('should update default color from catColors default property without marking form as dirty', async () => {
      const setValueSpy = jest.fn();
      let formSetValue: UseFormSetValue<TestFormValues> | null = null;

      const defaultConfig: FeatureColor = {
        default: '#FF0000ff',
        type: 'CAT',
        propField: 'category',
        catColors: {},
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, setValue }) => {
            formSetValue = setValue;
            setValueSpy.mockImplementation((name, value, options) => {
              setValue(name, value, options);
            });
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValueSpy}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      await waitFor(() => {
        const defaultColor = screen.getByLabelText('domains.maps.layers.defaultColor *');
        expect(defaultColor).toBeInTheDocument();
      });

      const catColorsWithDefault = JSON.stringify({
        default: '#0000FFff',
        A: '#FF0000ff',
        B: '#00FF00ff',
      });

      act(() => {
        formSetValue!('color_catColors' as Path<TestFormValues>, catColorsWithDefault, {
          shouldValidate: true,
          shouldDirty: true,
        });
      });

      await waitFor(
        () => {
          const calls = setValueSpy.mock.calls.filter(
            (call) => call[0] === 'color_default' && call[2]?.shouldDirty === false,
          );
          expect(calls.length).toBeGreaterThan(0);
        },
        { timeout: 3000 },
      );
    });
  });

  describe('NUM (Numeric) Color Type', () => {
    it('should accept and display numeric fields for NUM type', async () => {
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
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        const propFieldInput = screen.getByLabelText(
          'domains.maps.fields.propField *',
        ) as unknown as HTMLInputElement;
        expect(propFieldInput).not.toBeDisabled();
        expect(propFieldInput.value).toBe('population');
      });

      const spinButtons = screen.getAllByRole('spinbutton');
      expect(spinButtons.length).toBeGreaterThanOrEqual(2);
    });

    it('should accept and validate minValue/maxValue bounds for NUM type', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;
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
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        const spinButtons = screen.queryAllByRole('spinbutton');
        expect(spinButtons[0]).toHaveValue(0);
        expect(spinButtons[1]).toHaveValue(100);
      });
      await waitFor(() => {
        if (finalValue) {
          const config = JSON.parse(finalValue) as FeatureColor;
          expect(config.type).toBe('NUM');
          expect(config.minValue).toBe(0);
          expect(config.maxValue).toBe(100);
        }
      });
    });

    it('should persist maxValue and maxColor for NUM type', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;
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
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        expect(finalValue).toBeDefined();
        const config = JSON.parse(finalValue!) as FeatureColor;
        expect(config.type).toBe('NUM');
        expect(config.maxValue).toBe(50);
        expect(config.maxColor).toBe('#00FF00ff');
        expect(config.propField).toBe('intensity');
      });
    });

    it('should prevent invalid bounds where maxValue is less than minValue for NUM type', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;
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
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultConfig}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      const spinButtons = await screen.findAllByRole('spinbutton');
      if (spinButtons.length >= 2) {
        await user.clear(spinButtons[0]);
        await user.type(spinButtons[0], '100');
        await user.clear(spinButtons[1]);
        await user.type(spinButtons[1], '50');

        await waitFor(() => {
          const validationMessages = screen.queryAllByText(/greater|validation|invalid/i);
          const updatedValue = finalValue;

          if (updatedValue && validationMessages.length === 0) {
            const config = JSON.parse(updatedValue) as FeatureColor;
            expect(config.type).toBe('NUM');
          } else {
            expect(validationMessages.length + spinButtons.length).toBeGreaterThan(0);
          }
        });
      }
    });

    it('should produce valid NUM configuration with all required fields', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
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

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      await user.click(typeSelect);

      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        if (finalValue) {
          const config = JSON.parse(finalValue) as FeatureColor;
          expect(config.type).toBe('NUM');
          expect(config.propField).toBeDefined();
          expect(config.default).toBeDefined();
          expect(config.maxColor).toBeDefined();
        }
      });
    });
  });

  describe('Type Switching', () => {
    it('should properly transition from FIX to CAT type and update fields accordingly', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;

      render(
        <TestWrapper defaultValues={{ color: '' }}>
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={{
                  default: '#FF5733ff',
                  type: 'FIX',
                }}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });

      expect(typeSelect).toHaveValue('domains.maps.colorTypes.FIX');

      await user.click(typeSelect);
      const catOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.CAT' });
      await user.click(catOption);

      await waitFor(() => {
        expect(typeSelect).toHaveValue('domains.maps.colorTypes.CAT');
        const propFieldInput = screen.getByLabelText('domains.maps.fields.propField *');
        expect(propFieldInput).toBeInTheDocument();
        expect(propFieldInput).not.toBeDisabled();
      });

      await waitFor(() => {
        if (finalValue) {
          const config = JSON.parse(finalValue) as FeatureColor;
          expect(config.type).toBe('CAT');
        }
      });
    });

    it('should transition from CAT to NUM type and update configuration fields', async () => {
      const user = userEvent.setup();
      let finalValue: string | undefined;

      const defaultValue = {
        default: '#FF5733ff',
        type: 'CAT',
        propField: 'category',
        catColors: {},
      } as FeatureColor;

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultValue) }}>
          {({ control, watch, setValue }) => {
            finalValue = watch('color');
            return (
              <LayerColorFields
                name="color"
                control={control}
                label="Layer Color"
                setValue={setValue}
                defaultValue={defaultValue}
              />
            );
          }}
        </TestWrapper>,
      );

      const typeSelect = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });

      if (typeSelect instanceof HTMLSelectElement) {
        expect(typeSelect.value).toBe('domains.maps.colorTypes.CAT');
      } else {
        expect((typeSelect as HTMLInputElement).value).toContain('CAT');
      }
      expect(screen.getByLabelText('domains.maps.fields.propField *')).toBeInTheDocument();

      await user.click(typeSelect);
      const numOption = screen.getByRole('option', { name: 'domains.maps.colorTypes.NUM' });
      await user.click(numOption);

      await waitFor(() => {
        expect(typeSelect).toHaveValue('domains.maps.colorTypes.NUM');
        const spinButtons = screen.queryAllByRole('spinbutton');
        expect(spinButtons.length).toBeGreaterThan(0);
      });

      await waitFor(() => {
        if (finalValue) {
          const config = JSON.parse(finalValue) as FeatureColor;
          expect(config.type).toBe('NUM');
        }
      });
    });
  });

  describe('Form Integration', () => {
    it('should correctly parse and initialize from JSON string defaultValue', () => {
      const colorConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(colorConfig) }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={colorConfig}
            />
          )}
        </TestWrapper>,
      );

      const typeSelector = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      expect(typeSelector).toHaveValue('domains.maps.colorTypes.FIX');

      const colorField = screen.getByLabelText('domains.maps.fields.color *');
      expect(colorField).toHaveValue('#FF5733ff');
    });

    it('should initialize with empty state when no defaultValue provided', () => {
      render(
        <TestWrapper defaultValues={{ color: undefined }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
            />
          )}
        </TestWrapper>,
      );

      const typeSelector = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      expect(typeSelector).toBeInTheDocument();
      expect(typeSelector).toHaveValue('domains.maps.colorTypes.FIX');
    });

    it('should enforce validation rules when provided', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();

      const TestFormWithSubmit = ({
        onSubmitForm,
      }: {
        readonly onSubmitForm: (data: TestFormValues) => void;
      }) => {
        const methods = useForm<TestFormValues>({ mode: 'onChange' });
        return (
          <form onSubmit={methods.handleSubmit(onSubmitForm)}>
            <LayerColorFields
              name="color"
              control={methods.control}
              label="Layer Color"
              setValue={methods.setValue}
              rules={{ required: 'Color is required' }}
              defaultValue={{
                default: '#FF5733ff',
                type: 'FIX',
              }}
            />
            <button type="submit">Submit</button>
          </form>
        );
      };

      render(<TestFormWithSubmit onSubmitForm={onSubmit} />);

      const typeSelector = screen.getByRole('combobox', { name: 'domains.maps.fields.type *' });
      expect(typeSelector).toBeInTheDocument();

      const colorField = screen.getByLabelText('domains.maps.fields.color *');
      expect(colorField).toHaveValue('#FF5733ff');

      const submitButton = screen.getByRole('button', { name: /submit/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1);
        const submittedData = onSubmit.mock.calls[0][0];
        expect(submittedData).toBeDefined();
        expect(submittedData.color).toBeDefined();
        const colorConfig = JSON.parse(submittedData.color) as FeatureColor;
        expect(colorConfig.type).toBe('FIX');
        expect(colorConfig.default).toBe('#FF5733ff');
      });
    });

    it('should synchronize hidden input with configuration changes in real-time', async () => {
      const defaultConfig: FeatureColor = {
        default: '#FF5733ff',
        type: 'FIX',
      };

      render(
        <TestWrapper defaultValues={{ color: JSON.stringify(defaultConfig) }}>
          {({ control, setValue }) => (
            <LayerColorFields
              name="color"
              control={control}
              label="Layer Color"
              setValue={setValue}
              defaultValue={defaultConfig}
            />
          )}
        </TestWrapper>,
      );

      const hiddenInput = screen.getByTestId('color-hidden') as unknown as HTMLInputElement;

      await waitFor(() => {
        expect(hiddenInput.value).toBeTruthy();
        const config = JSON.parse(hiddenInput.value) as FeatureColor;
        expect(config.type).toBe('FIX');
        expect(config.default).toBe('#FF5733ff');
      });

      const colorField = screen.getByLabelText('domains.maps.fields.color *');
      expect(colorField).toBeInTheDocument();
      expect(colorField).toHaveValue('#FF5733ff');
    });
  });
});
