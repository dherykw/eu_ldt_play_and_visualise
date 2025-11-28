// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
/* eslint-disable jsx-a11y/click-events-have-key-events */
/* eslint-disable jsx-a11y/no-static-element-interactions */
import { fireEvent, render, screen } from '@testing-library/react';
import { MapError } from '../../../../../../src/components/Maps/maps.interfaces';
import { CustomError } from '../../../../../../src/services/api';
import ReportsFormItem from '../../../../../../src/pages/Report/ReportsForm/shared/ReportsFormItem';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('@mui/icons-material/DragIndicatorOutlined', () => ({
  __esModule: true,
  default: () => <div data-testid="DragIndicatorOutlinedIcon" />,
}));

jest.mock('@mui/icons-material/RemoveCircleOutlineOutlined', () => ({
  __esModule: true,
  default: () => <div data-testid="RemoveCircleOutlineOutlinedIcon" />,
}));

describe('ReportsFormItem', () => {
  const mockOnRemove = jest.fn();
  const defaultProps = {
    name: 'Test Layer',
    onRemove: mockOnRemove,
    errors: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render correctly with a name prop', () => {
    render(
      <ReportsFormItem
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );
    expect(screen.getByText('Test Layer')).toBeInTheDocument();
    expect(screen.getByTestId('reports-form-layer-item')).toBeInTheDocument();
  });

  it('should call onRemove when the remove button is clicked', () => {
    render(
      <ReportsFormItem
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={defaultProps.errors}
      />,
    );

    const icons = screen.getAllByTestId('RemoveCircleOutlineOutlinedIcon');
    const removeButtonContainer = icons[0].parentElement;

    if (removeButtonContainer) {
      fireEvent.click(removeButtonContainer);
    }

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
  });

  it('should not display errors when errors array is empty', () => {
    render(
      <ReportsFormItem name={defaultProps.name} onRemove={defaultProps.onRemove} errors={[]} />,
    );
    expect(
      screen.queryByText('domains.reports.layers.errors.layerCannotBeDisplayed'),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('reports-form-layer-item-errors')).not.toBeInTheDocument();
  });

  it('should display error message when errors are provided', () => {
    const mockErrors: MapError[] = [
      {
        id: '1',
        type: 'layer',
        error: { message: 'Specific error message' } as unknown as CustomError,
      },
    ];

    render(
      <ReportsFormItem
        name={defaultProps.name}
        onRemove={defaultProps.onRemove}
        errors={mockErrors}
      />,
    );

    expect(
      screen.getByText('domains.reports.layers.errors.layerCannotBeDisplayed'),
    ).toBeInTheDocument();

    const errorContainer = screen.getByTestId('reports-form-layer-item-errors');
    expect(errorContainer).toBeInTheDocument();
  });

  it('should stop propagation when remove button is clicked', () => {
    const onRemove = jest.fn();
    const onClickParent = jest.fn();

    render(
      <div onClick={onClickParent}>
        <ReportsFormItem
          name={defaultProps.name}
          onRemove={onRemove}
          errors={defaultProps.errors}
        />
      </div>,
    );

    const icons = screen.getAllByTestId('RemoveCircleOutlineOutlinedIcon');
    const removeButtonContainer = icons[0].parentElement;

    if (removeButtonContainer) {
      fireEvent.click(removeButtonContainer);
    }

    expect(onRemove).toHaveBeenCalled();
    expect(onClickParent).not.toHaveBeenCalled();
  });
});
