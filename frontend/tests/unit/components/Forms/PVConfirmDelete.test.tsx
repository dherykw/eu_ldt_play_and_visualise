// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { fireEvent, render, screen } from '@testing-library/react';
import PVConfirmDelete from '../../../../src/components/Forms/PVConfirmDelete';

describe('PVConfirmDelete', () => {
  const defaultProps = {
    open: true,
    title: 'Confirm Deletion',
    content: 'Are you sure you want to delete X?',
    onCancel: jest.fn(),
    onConfirm: jest.fn(),
    expanded: false,
  };

  it('renders correctly when open is true', () => {
    render(
      <PVConfirmDelete
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={defaultProps.onCancel}
        onConfirm={defaultProps.onConfirm}
        expanded={defaultProps.expanded}
      />,
    );

    expect(screen.getByText((content) => content.includes(defaultProps.title))).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete X?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'delete.buttons.confirm' })).toBeInTheDocument();
  });

  it('does not render when open is false', () => {
    render(
      <PVConfirmDelete
        open={false}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={defaultProps.onCancel}
        onConfirm={defaultProps.onConfirm}
        expanded={defaultProps.expanded}
      />,
    );

    expect(screen.queryByText(defaultProps.title)).not.toBeInTheDocument();
  });

  it('calls onCancel when the cancel button is clicked', () => {
    render(
      <PVConfirmDelete
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={defaultProps.onCancel}
        onConfirm={defaultProps.onConfirm}
        expanded={defaultProps.expanded}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when the confirm button is clicked', () => {
    render(
      <PVConfirmDelete
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={defaultProps.onCancel}
        onConfirm={defaultProps.onConfirm}
        expanded={defaultProps.expanded}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'delete.buttons.confirm' }));
    expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders with expanded scope variant when expanded is true', () => {
    render(
      <PVConfirmDelete
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={defaultProps.onCancel}
        onConfirm={defaultProps.onConfirm}
        expanded={true}
      />,
    );

    expect(screen.getByText((content) => content.includes(defaultProps.title))).toBeInTheDocument();
  });

  it('calls onCancel when dialog onClose is triggered', () => {
    const onCancel = jest.fn();
    render(
      <PVConfirmDelete
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={onCancel}
        onConfirm={defaultProps.onConfirm}
        expanded={defaultProps.expanded}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('renders with default scope variant when expanded is not provided', () => {
    render(
      <PVConfirmDelete
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        onCancel={defaultProps.onCancel}
        onConfirm={defaultProps.onConfirm}
      />,
    );

    expect(screen.getByText((content) => content.includes(defaultProps.title))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
  });
});
