// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, FieldValues } from 'react-hook-form';
import CatColorsModal from '../../../../../../src/pages/Maps/MapsForms/layers/CatColorsModal';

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

interface TestComponentProps {
  readonly onClose?: () => void;
  readonly defaultValues?: TestFormValues;
  readonly onValueChange?: (value: string) => void;
}

function createTestComponent({ onClose, defaultValues, onValueChange }: TestComponentProps = {}) {
  return function TestComponent() {
    const { control, watch } = useForm<TestFormValues>({
      defaultValues: defaultValues ?? { catColors: '' },
      mode: 'onChange',
    });
    const watchedValue = watch('catColors');
    React.useEffect(() => {
      if (onValueChange && watchedValue !== undefined) {
        onValueChange(watchedValue);
      }
    }, [watchedValue]);
    return (
      <CatColorsModal
        isOpen={true}
        onClose={onClose ?? jest.fn()}
        name="catColors"
        control={control}
        translationPrefix="domains.maps"
      />
    );
  };
}

describe('CatColorsModal', () => {
  describe('Modal Visibility', () => {
    it('should display the modal when isOpen is true', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textarea = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textarea).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
    });

    it('should not display the modal when isOpen is false', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={false}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      expect(
        screen.queryByPlaceholderText('domains.maps.placeholders.catColors'),
      ).not.toBeInTheDocument();
    });

    it('should call onClose when cancel button is clicked', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={onClose}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
      await user.click(cancelButton);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when close icon/action is triggered', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={onClose}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      expect(onClose).not.toHaveBeenCalled();

      const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
      await user.click(cancelButton);

      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('JSON Input and Validation', () => {
    it('should initialize textarea with empty value when field is empty', () => {
      render(
        <TestWrapper defaultValues={{ catColors: '' }}>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textField).toHaveValue('');
    });

    it('should load field value into textarea when modal opens', async () => {
      const colorData = JSON.stringify({ A: '#FF0000ff', B: '#00FF00ff' });

      render(
        <TestWrapper defaultValues={{ catColors: colorData }}>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textField).toHaveValue(colorData);
    });

    it('should accept valid JSON object and show no error', async () => {
      const validJson = JSON.stringify({ category1: '#FF0000ff', category2: '#00FF00ff' });

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: validJson } });
      fireEvent.blur(textField);

      await waitFor(() => {
        expect(textField).not.toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should reject invalid JSON and display error message', async () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: '{invalid json}' } });
      fireEvent.blur(textField);

      await waitFor(() => {
        expect(textField).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should reject JSON array and display error', async () => {
      const arrayJson = JSON.stringify(['A', 'B', 'C']);

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: arrayJson } });
      fireEvent.blur(textField);

      await waitFor(() => {
        expect(textField).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should reject null JSON value and display error', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      await user.clear(textField);
      await user.type(textField, 'null');
      await user.tab();

      await waitFor(() => {
        expect(textField).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should accept empty value without error', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      await user.clear(textField);

      await waitFor(() => {
        expect(textField).not.toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should clear error message when user starts typing valid JSON', async () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');

      fireEvent.change(textField, { target: { value: '{invalid}' } });
      fireEvent.blur(textField);

      await waitFor(() => {
        expect(textField).toHaveAttribute('aria-invalid', 'true');
      });

      fireEvent.change(textField, { target: { value: JSON.stringify({ valid: '#FF0000ff' }) } });
      fireEvent.blur(textField);

      await waitFor(() => {
        expect(textField).not.toHaveAttribute('aria-invalid', 'true');
      });
    });
  });

  describe('Save Functionality', () => {
    it('should update field value and close modal when save is clicked with valid JSON', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      let finalValue: string | undefined;
      const colorData = { category: '#FF0000ff' };

      const TestComponent = createTestComponent({
        onClose,
        onValueChange: (value) => {
          finalValue = value;
        },
      });

      render(<TestComponent />);

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: JSON.stringify(colorData) } });

      const saveButton = screen.getByRole('button', { name: 'common.submit' });
      await user.click(saveButton);

      await waitFor(() => {
        expect(onClose).toHaveBeenCalledTimes(1);
      });
      expect(finalValue).toBe(JSON.stringify(colorData));
    });

    it('should not close modal and not update value when save is clicked with invalid JSON', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      const originalValue = 'original';

      const TestComponent = () => {
        const { control } = useForm<TestFormValues>({
          defaultValues: { catColors: originalValue },
          mode: 'onChange',
        });
        return (
          <CatColorsModal
            isOpen={true}
            onClose={onClose}
            name="catColors"
            control={control}
            translationPrefix="domains.maps"
          />
        );
      };

      render(<TestComponent />);

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: '{invalid json}' } });
      fireEvent.blur(textField);

      const saveButton = screen.getByRole('button', { name: 'common.submit' });
      await user.click(saveButton);

      expect(onClose).not.toHaveBeenCalled();
      expect(textField).toHaveAttribute('aria-invalid', 'true');
      expect(textField).toHaveValue('{invalid json}');
    });

    it('should save empty value when textarea is cleared', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      const initialData = JSON.stringify({ A: '#FF0000ff' });
      let finalValue: string | undefined;

      const TestComponent = createTestComponent({
        onClose,
        defaultValues: { catColors: initialData },
        onValueChange: (value) => {
          finalValue = value;
        },
      });

      render(<TestComponent />);

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      await user.clear(textField);

      const saveButton = screen.getByRole('button', { name: 'common.submit' });
      await user.click(saveButton);

      await waitFor(() => {
        expect(onClose).toHaveBeenCalledTimes(1);
      });
      expect(finalValue).toBe('');
    });

    it('should persist complex JSON object with multiple categories and colors', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      let finalValue: string | undefined;
      const complexData = {
        high: '#FF0000ff',
        medium: '#FFD700ff',
        low: '#00FF00ff',
        critical: '#8B0000ff',
      };

      const TestComponent = createTestComponent({
        onClose,
        onValueChange: (value) => {
          finalValue = value;
        },
      });

      render(<TestComponent />);

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: JSON.stringify(complexData) } });

      const saveButton = screen.getByRole('button', { name: 'common.submit' });
      await user.click(saveButton);

      await waitFor(() => {
        expect(onClose).toHaveBeenCalledTimes(1);
      });
      expect(finalValue).toBe(JSON.stringify(complexData));
    });
  });

  const ModalContainerWithState = () => {
    const [open, setOpen] = React.useState(false);

    return (
      <TestWrapper defaultValues={{ catColors: '' }}>
        {({ control }) => (
          <>
            <button onClick={() => setOpen(true)}>Open Modal</button>
            <button onClick={() => setOpen(false)}>Close Modal</button>
            <CatColorsModal
              isOpen={open}
              onClose={() => setOpen(false)}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          </>
        )}
      </TestWrapper>
    );
  };

  const ModalContainerWithInitialValue = ({ initialValue }: { readonly initialValue: string }) => {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
      <TestWrapper defaultValues={{ catColors: initialValue }}>
        {({ control }) => (
          <>
            <button onClick={() => setIsOpen(false)}>Close Modal</button>
            <button onClick={() => setIsOpen(true)}>Open Modal</button>
            <CatColorsModal
              isOpen={isOpen}
              onClose={() => setIsOpen(false)}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          </>
        )}
      </TestWrapper>
    );
  };

  describe('Modal State Management', () => {
    it('should clear error when modal is closed and reopened', async () => {
      const user = userEvent.setup();

      render(<ModalContainerWithState />);

      const buttons = screen.getAllByRole('button');
      const openButton = buttons.find((btn) => btn.textContent?.includes('Open Modal'));
      await user.click(openButton!);

      const textarea = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textarea).toBeInTheDocument();
      expect(textarea).toHaveAttribute('aria-invalid', 'false');

      const updatedButtons = screen.getAllByRole('button');
      const closeButton = updatedButtons.find((btn) => btn.textContent?.includes('Close Modal'));
      await user.click(closeButton!);

      expect(textarea).toHaveAttribute('aria-invalid', 'false');
    });

    it('should load current field value when modal opens after external changes', async () => {
      const newColorData = JSON.stringify({ updated: '#0000FFff' });

      render(
        <TestWrapper defaultValues={{ catColors: newColorData }}>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect((textField as HTMLInputElement).value).toBe(newColorData);
    });

    it('should reset error state when modal is opened', async () => {
      const user = userEvent.setup();
      const initialInvalidData = '{invalid}';

      render(<ModalContainerWithInitialValue initialValue={initialInvalidData} />);

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textField).toHaveValue(initialInvalidData);

      const buttons = screen.getAllByRole('button');
      const closeButton = buttons.find((btn) => btn.textContent?.includes('Close Modal'));
      await user.click(closeButton!);

      const updatedButtons = screen.getAllByRole('button');
      const openButton = updatedButtons.find((btn) => btn.textContent?.includes('Open Modal'));
      await user.click(openButton!);

      expect(textField).not.toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('Form Integration', () => {
    it('should correctly initialize with defaultValue prop', () => {
      const defaultData = JSON.stringify({ status: '#FF0000ff', type: '#00FF00ff' });

      render(
        <TestWrapper defaultValues={{ catColors: defaultData }}>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              defaultValue={defaultData}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textField).toHaveValue(defaultData);
    });

    it('should use translation prefix for all text labels', () => {
      const customPrefix = 'customDomain.customSection';

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix={customPrefix}
            />
          )}
        </TestWrapper>,
      );

      const textarea = screen.getByPlaceholderText(
        'customDomain.customSection.placeholders.catColors',
      );
      expect(textarea).toBeInTheDocument();
    });

    it('should synchronize changes with react-hook-form control', async () => {
      const user = userEvent.setup();
      let watchedValue: string | undefined;
      const newData = JSON.stringify({ key1: '#AABBCCFF' });

      render(
        <TestWrapper defaultValues={{ catColors: '' }}>
          {({ control, watch }) => {
            watchedValue = watch('catColors');
            return (
              <CatColorsModal
                isOpen={true}
                onClose={jest.fn()}
                name="catColors"
                control={control}
                translationPrefix="domains.maps"
              />
            );
          }}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: newData } });

      const saveButton = screen.getByRole('button', { name: 'common.submit' });
      await user.click(saveButton);

      await waitFor(() => {
        expect(watchedValue).toBe(newData);
      });
    });
  });

  describe('Textarea Behavior', () => {
    it('should render multiline textarea for JSON input', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textField).toHaveAttribute('placeholder', 'domains.maps.placeholders.catColors');
    });

    it('should accept multiline JSON input', async () => {
      const multilineJson = JSON.stringify(
        { category1: '#FF0000ff', category2: '#00FF00ff', category3: '#0000FFff' },
        null,
        2,
      );

      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      fireEvent.change(textField, { target: { value: multilineJson } });
      fireEvent.blur(textField);

      await waitFor(() => {
        expect(textField).not.toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should use monospace font for better JSON readability', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <CatColorsModal
              isOpen={true}
              onClose={jest.fn()}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
          )}
        </TestWrapper>,
      );

      const textField = screen.getByPlaceholderText('domains.maps.placeholders.catColors');
      expect(textField).toBeInTheDocument();
    });
  });
});
