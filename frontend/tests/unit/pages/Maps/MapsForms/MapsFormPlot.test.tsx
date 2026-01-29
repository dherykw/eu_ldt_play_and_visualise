// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { useForm } from 'react-hook-form';
import { PlotFormData } from '../../../../../src/models/maps.model';
import MapsFormPlot from '../../../../../src/pages/Maps/MapsForms/MapsFormPlot';

// Mock i18next
jest.mock('i18next', () => ({
  t: (key: string) => key,
}));

// Mock PVDataSelect
jest.mock('../../../../../src/components/PVDataSelect/PVDataSelect', () => {
  return function MockPVDataSelect({
    name,
    label,
  }: {
    readonly name: string;
    readonly label: string;
  }) {
    return (
      <div data-testid={`pv-data-select-${name}`}>
        <label>{label}</label>
      </div>
    );
  };
});

// Mock PVButton
jest.mock('../../../../../src/components/PVButton/PVButton', () => {
  return function MockPVButton({
    children,
    onClick,
    modifiers,
  }: {
    readonly children: React.ReactNode;
    readonly onClick: () => void;
    readonly modifiers?: { readonly disabled: boolean };
  }) {
    return (
      <button onClick={onClick} disabled={modifiers?.disabled} data-testid="pv-button">
        {children}
      </button>
    );
  };
});

interface TestComponentProps {
  readonly hasChanges?: boolean;
  readonly isValid?: boolean;
  readonly onCancel?: () => void;
  readonly onSubmit?: () => Promise<void>;
}

function TestComponent({
  hasChanges = false,
  isValid = false,
  onCancel = jest.fn(),
  onSubmit = jest.fn().mockResolvedValue(undefined),
}: TestComponentProps) {
  const { control } = useForm<PlotFormData>({
    mode: 'onChange',
    defaultValues: {
      id: '',
      configuration: {},
    },
  });

  return (
    <MapsFormPlot
      control={control}
      onCancel={onCancel}
      onSubmit={onSubmit}
      selectedPlotIds={[]}
      hasChanges={hasChanges}
      isValid={isValid}
    />
  );
}

describe('MapsFormPlot', () => {
  it('should render the form with data layer select', () => {
    render(<TestComponent />);

    expect(screen.getByTestId('pv-data-select-dataLayerId')).toBeInTheDocument();
  });

  it('should render cancel and confirm buttons', () => {
    render(<TestComponent />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveTextContent('common.cancel');
    expect(buttons[1]).toHaveTextContent('common.confirm');
  });

  it('should disable confirm button when hasChanges is false and isValid is false', () => {
    render(<TestComponent hasChanges={false} isValid={false} />);

    const confirmButton = screen.getAllByRole('button')[1];
    expect(confirmButton).toBeDisabled();
  });

  it('should disable confirm button when hasChanges is true but isValid is false', () => {
    render(<TestComponent hasChanges={true} isValid={false} />);

    const confirmButton = screen.getAllByRole('button')[1];
    expect(confirmButton).toBeDisabled();
  });

  it('should disable confirm button when isValid is true but hasChanges is false', () => {
    render(<TestComponent hasChanges={false} isValid={true} />);

    const confirmButton = screen.getAllByRole('button')[1];
    expect(confirmButton).toBeDisabled();
  });

  it('should enable confirm button when both hasChanges and isValid are true', () => {
    render(<TestComponent hasChanges={true} isValid={true} />);

    const confirmButton = screen.getAllByRole('button')[1];
    expect(confirmButton).not.toBeDisabled();
  });

  it('should call onCancel when cancel button is clicked', async () => {
    const onCancel = jest.fn();
    const user = userEvent.setup();

    render(<TestComponent onCancel={onCancel} />);

    const cancelButton = screen.getAllByRole('button')[0];
    await user.click(cancelButton);
    expect(onCancel).toHaveBeenCalled();
  });

  it('should call onSubmit when confirm button is clicked and enabled', async () => {
    const onSubmit = jest.fn();
    const user = userEvent.setup();

    render(<TestComponent hasChanges={true} isValid={true} onSubmit={onSubmit} />);

    const confirmButton = screen.getAllByRole('button')[1];
    await user.click(confirmButton);
    expect(onSubmit).toHaveBeenCalled();
  });

  it('should render two buttons for cancel and confirm actions', () => {
    render(<TestComponent />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
  });
});
