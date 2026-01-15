// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import PVConfirmDeleteWrapper from '../../../../src/components/Forms/PVConfirmDeleteWrapper';
import { DependencyResponse } from '../../../../src/types/dependencies.types';

// Mock the PVCollapsibleTableWrapper component
jest.mock('../../../../src/components/PVCollapsibleTable/PVCollapsibleTableWrapper', () => ({
  __esModule: true,
  default: () => <div data-testid="collapsible-table-wrapper">Table Wrapper</div>,
}));

describe('PVConfirmDeleteWrapper', () => {
  const defaultProps = {
    open: true,
    title: 'Confirm Deletion',
    content: 'Are you sure you want to delete this item?',
    onCancel: jest.fn(),
    onConfirm: jest.fn(),
    domain: 'dataSources',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly when open is true without dependencies', () => {
    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} dependencies={null} />);

    expect(screen.getByText((content) => content.includes(defaultProps.title))).toBeInTheDocument();
    expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
  });

  it('does not render when open is false', () => {
    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} open={false} dependencies={null} />);

    expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();
  });

  it('calls onCancel when cancel button is clicked', () => {
    const onCancel = jest.fn();
    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} onCancel={onCancel} dependencies={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when confirm button is clicked', () => {
    const onConfirm = jest.fn();
    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} onConfirm={onConfirm} dependencies={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'delete.buttons.confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders with collapsible table when dependencies are present', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: '1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01',
        updated_at: '2024-01-02',
        DataLayers: [],
      },
    };

    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} dependencies={mockDependencies} />);

    expect(screen.getByTestId('collapsible-table-wrapper')).toBeInTheDocument();
    expect(screen.getByText(/delete.dependenciesTable.information/)).toBeInTheDocument();
  });

  it('renders original content when dependencies are empty', () => {
    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} dependencies={null} />);

    expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
    expect(screen.queryByTestId('collapsible-table-wrapper')).not.toBeInTheDocument();
  });

  it('sets expanded to true when dependencies are present', () => {
    const mockDependencies: DependencyResponse = {
      DataSource: {
        id: '1',
        name: 'Test Data Source',
        actions: 'disassociate',
        created_at: '2024-01-01',
        updated_at: '2024-01-02',
      },
    };

    // eslint-disable-next-line react/jsx-props-no-spreading
    render(<PVConfirmDeleteWrapper {...defaultProps} dependencies={mockDependencies} />);

    expect(screen.getByTestId('collapsible-table-wrapper')).toBeInTheDocument();
  });

  it('renders with custom data-testid when provided', () => {
    const customTestId = 'custom-confirm-delete';
    render(
      // eslint-disable-next-line react/jsx-props-no-spreading
      <PVConfirmDeleteWrapper {...defaultProps} data-testid={customTestId} dependencies={null} />,
    );

    expect(screen.getByText((content) => content.includes(defaultProps.title))).toBeInTheDocument();
  });
});
