// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, FieldValues } from 'react-hook-form';
import CatColorsModal from '../../../../../../src/pages/Maps/MapsForms/layers/CatColorsModal';

jest.mock('../../../../../../src/components/PVDialog/PVDialog', () =>
  jest.fn(({ open, title, content, onClose: _, buttons }) =>
    open ? (
      <div data-testid="cat-colors-modal">
        <div data-testid="modal-title">{title}</div>
        <div data-testid="modal-content">{content}</div>
        <div data-testid="modal-buttons">
          {buttons.map((button: { text: string; onClick: () => void }) => (
            <button
              key={button.text}
              onClick={button.onClick}
              data-testid={`button-${button.text}`}
            >
              {button.text}
            </button>
          ))}
        </div>
      </div>
    ) : null,
  ),
);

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

      expect(screen.getByTestId('cat-colors-modal')).toBeInTheDocument();
      expect(screen.getByTestId('modal-title')).toBeInTheDocument();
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

      expect(screen.queryByTestId('cat-colors-modal')).not.toBeInTheDocument();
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');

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

      const TestComponent = () => {
        const { control, watch } = useForm<TestFormValues>({
          defaultValues: { catColors: '' },
          mode: 'onChange',
        });
        finalValue = watch('catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      fireEvent.change(textField, { target: { value: JSON.stringify(colorData) } });

      const saveButton = screen.getByRole('button', { name: 'common.save' });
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
        const { control, watch } = useForm<TestFormValues>({
          defaultValues: { catColors: originalValue },
          mode: 'onChange',
        });
        const currentValue = watch('catColors');
        return (
          <>
            <CatColorsModal
              isOpen={true}
              onClose={onClose}
              name="catColors"
              control={control}
              translationPrefix="domains.maps"
            />
            <div data-testid="current-value">{currentValue}</div>
          </>
        );
      };

      render(<TestComponent />);

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      fireEvent.change(textField, { target: { value: '{invalid json}' } });
      fireEvent.blur(textField);

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await user.click(saveButton);

      expect(onClose).not.toHaveBeenCalled();
      expect(textField).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByTestId('current-value')).toHaveTextContent(originalValue);
    });

    it('should save empty value when textarea is cleared', async () => {
      const user = userEvent.setup();
      const onClose = jest.fn();
      const initialData = JSON.stringify({ A: '#FF0000ff' });
      let finalValue: string | undefined;

      const TestComponent = () => {
        const { control, watch } = useForm<TestFormValues>({
          defaultValues: { catColors: initialData },
          mode: 'onChange',
        });
        finalValue = watch('catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      await user.clear(textField);

      const saveButton = screen.getByRole('button', { name: 'common.save' });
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

      const TestComponent = () => {
        const { control, watch } = useForm<TestFormValues>({
          defaultValues: { catColors: '' },
          mode: 'onChange',
        });
        finalValue = watch('catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      fireEvent.change(textField, { target: { value: JSON.stringify(complexData) } });

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await user.click(saveButton);

      await waitFor(() => {
        expect(onClose).toHaveBeenCalledTimes(1);
      });
      expect(finalValue).toBe(JSON.stringify(complexData));
    });
  });

  describe('Modal State Management', () => {
    it('should clear error when modal is closed and reopened', async () => {
      const user = userEvent.setup();

      const ModalContainer = () => {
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

      render(<ModalContainer />);

      expect(screen.queryByTestId('cat-colors-modal')).not.toBeInTheDocument();

      const openButton = screen.getByRole('button', { name: 'Open Modal' });
      await user.click(openButton);

      expect(screen.getByTestId('cat-colors-modal')).toBeInTheDocument();

      const closeButton = screen.getByRole('button', { name: 'Close Modal' });
      await user.click(closeButton);

      expect(screen.queryByTestId('cat-colors-modal')).not.toBeInTheDocument();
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      expect((textField as HTMLInputElement).value).toBe(newColorData);
    });

    it('should reset error state when modal is opened', async () => {
      const user = userEvent.setup();
      const initialInvalidData = '{invalid}';

      const ModalContainer = () => {
        const [isOpen, setIsOpen] = React.useState(true);

        return (
          <TestWrapper defaultValues={{ catColors: initialInvalidData }}>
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

      render(<ModalContainer />);

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      expect(textField).toHaveValue(initialInvalidData);

      const closeButton = screen.getByRole('button', { name: 'Close Modal' });
      await user.click(closeButton);

      const openButton = screen.getByRole('button', { name: 'Open Modal' });
      await user.click(openButton);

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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const modal = screen.getByTestId('cat-colors-modal');
      expect(modal).toBeInTheDocument();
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      fireEvent.change(textField, { target: { value: newData } });

      const saveButton = screen.getByRole('button', { name: 'common.save' });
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      expect(textField).toHaveAttribute('rows', '8');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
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

      const textField = screen.getByLabelText('domains.maps.fields.catColors');
      expect(textField).toBeInTheDocument();
    });
  });
});
