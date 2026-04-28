// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import PVPasswordField from '../../../../src/components/Forms/PVPasswordField';

interface TestFormData {
  password: string;
}

function TestWrapper() {
  const { control } = useForm<TestFormData>({
    defaultValues: { password: '' },
  });

  return (
    <PVPasswordField<TestFormData>
      name="password"
      control={control}
      label="Password"
      placeholder="Enter password"
    />
  );
}

describe('PVPasswordField', () => {
  it('toggles password visibility when icon button is clicked', () => {
    render(<TestWrapper />);

    const input = screen.getByLabelText('Password');
    const toggleButton = screen.getByRole('button', { name: /password/i });

    expect(input.getAttribute('type')).toBe('password');

    fireEvent.click(toggleButton);
    expect(input.getAttribute('type')).toBe('text');

    fireEvent.click(toggleButton);
    expect(input.getAttribute('type')).toBe('password');
  });

  it('preserves input value when toggling visibility', () => {
    render(<TestWrapper />);

    const input = screen.getByLabelText('Password');
    const toggleButton = screen.getByRole('button', { name: /password/i });

    fireEvent.change(input, { target: { value: 'mySecretPassword123' } });
    expect(input).toHaveValue('mySecretPassword123');

    fireEvent.click(toggleButton);
    expect(input).toHaveValue('mySecretPassword123');

    fireEvent.click(toggleButton);
    expect(input).toHaveValue('mySecretPassword123');
  });

  it('preserves cursor position when toggling visibility', async () => {
    render(<TestWrapper />);

    const input = screen.getByLabelText('Password');
    const toggleButton = screen.getByRole('button', { name: /password/i });

    fireEvent.change(input, { target: { value: 'myPassword123' } });

    if (input instanceof HTMLInputElement) {
      input.setSelectionRange(5, 5);

      expect(input.selectionStart).toBe(5);
      expect(input.selectionEnd).toBe(5);

      fireEvent.click(toggleButton);

      await waitFor(() => {
        expect(input.selectionStart).toBe(5);
        expect(input.selectionEnd).toBe(5);
      });
    }
  });

  it('prevents default mouseDown behavior on toggle button', () => {
    render(<TestWrapper />);

    const input = screen.getByLabelText('Password');
    const toggleButton = screen.getByRole('button', { name: /password/i });

    act(() => {
      input.focus();
    });
    expect(input).toHaveFocus();

    fireEvent.mouseDown(toggleButton);
    expect(input).toHaveFocus();
  });
});
