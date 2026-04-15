// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReportsModel } from '../../../../src/models/reports.model';
import ReportsList from '../../../../src/pages/Report/ReportsList';

const createMockReport = (overrides: Partial<ReportsModel> = {}): ReportsModel => ({
  id: '1',
  name: 'Report 1',
  description: 'Description 1',
  instances: 5,
  map_id: 'map1',
  owner_id: 'owner1',
  scope: 'PUBLIC',
  layers: [],
  plots: [],
  frecuency: '',
  createdAt: new Date('2025-01-01T00:00:00Z'),
  updatedAt: new Date('2025-01-02T00:00:00Z'),
  ...overrides,
});

describe('ReportsList', () => {
  const defaultActions = {
    onEdit: jest.fn(),
    onRemove: jest.fn(),
    onDetails: jest.fn(),
    onInstanceHistory: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays report names and descriptions', () => {
    const reports = [
      createMockReport({
        id: '1',
        name: 'Annual Sales Report',
        description: 'Sales data for 2025',
      }),
      createMockReport({
        id: '2',
        name: 'Quarterly Review',
        description: 'Q1 performance metrics',
      }),
    ];

    render(<ReportsList data={reports} actions={defaultActions} checkboxSelection={false} />);

    expect(screen.getByText('Annual Sales Report')).toBeInTheDocument();
    expect(screen.getByText('Quarterly Review')).toBeInTheDocument();
    expect(screen.getByText('Sales data for 2025')).toBeInTheDocument();
    expect(screen.getByText('Q1 performance metrics')).toBeInTheDocument();
  });

  it('calls onEdit when edit action is selected', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report' });

    render(<ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} />);

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    const editMenuItem = await screen.findByText('common.edit');
    await user.click(editMenuItem);

    expect(defaultActions.onEdit).toHaveBeenCalledWith(report);
    expect(defaultActions.onEdit).toHaveBeenCalledTimes(1);
  });

  it('calls onRemove when remove action is selected', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report' });

    render(<ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} />);

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    const removeMenuItem = await screen.findByText('common.remove');
    await user.click(removeMenuItem);

    expect(defaultActions.onRemove).toHaveBeenCalledWith(report);
    expect(defaultActions.onRemove).toHaveBeenCalledTimes(1);
  });

  it('calls onDetails when details action is selected', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report' });

    render(<ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} />);

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    const detailsMenuItem = await screen.findByText('common.details');
    await user.click(detailsMenuItem);

    expect(defaultActions.onDetails).toHaveBeenCalledWith(report);
    expect(defaultActions.onDetails).toHaveBeenCalledTimes(1);
  });

  it('calls onInstanceHistory when instance history action is selected', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report' });

    render(<ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} />);

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    const historyMenuItem = await screen.findByText('domains.reports.instance_history');
    await user.click(historyMenuItem);

    expect(defaultActions.onInstanceHistory).toHaveBeenCalledWith(report);
    expect(defaultActions.onInstanceHistory).toHaveBeenCalledTimes(1);
  });

  it('transforms MUI page index to application page number when page changes', async () => {
    const user = userEvent.setup();
    const handlePageChange = jest.fn();
    const reports = Array.from({ length: 25 }, (_, i) =>
      createMockReport({ id: `${i + 1}`, name: `Report ${i + 1}` }),
    );

    render(
      <ReportsList
        data={reports}
        actions={defaultActions}
        checkboxSelection={false}
        pagination={{ total: 25, page: 1, pageSize: 10, totalPages: 3 }}
        currentPageSize={10}
        onPageChange={handlePageChange}
      />,
    );

    const nextButton = screen.getByRole('button', { name: /next page/i });
    await user.click(nextButton);

    await waitFor(() => {
      expect(handlePageChange).toHaveBeenCalledWith(2);
    });
  });

  it('hides edit and remove actions when user has user role', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report' });

    render(
      <ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} isUserRole />,
    );

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    expect(screen.queryByText('common.edit')).not.toBeInTheDocument();
    expect(screen.queryByText('common.remove')).not.toBeInTheDocument();
    expect(screen.getByText('common.details')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.instance_history')).toBeInTheDocument();
  });

  it('hides instance history action when report has no instances', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report', instances: 0 });

    render(<ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} />);

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    expect(screen.getByText('common.details')).toBeInTheDocument();
    expect(screen.queryByText('domains.reports.instance_history')).not.toBeInTheDocument();
    expect(screen.getByText('common.edit')).toBeInTheDocument();
    expect(screen.getByText('common.remove')).toBeInTheDocument();
  });

  it('shows only details action when isUserRole and report has no instances', async () => {
    const user = userEvent.setup();
    const report = createMockReport({ id: '1', name: 'Test Report', instances: 0 });

    render(
      <ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} isUserRole />,
    );

    const actionButtons = screen.getAllByRole('button', { name: /more/i });
    await user.click(actionButtons[0]);

    expect(screen.getByText('common.details')).toBeInTheDocument();
    expect(screen.queryByText('domains.reports.instance_history')).not.toBeInTheDocument();
    expect(screen.queryByText('common.edit')).not.toBeInTheDocument();
    expect(screen.queryByText('common.remove')).not.toBeInTheDocument();
  });

  it('displays map name when showMapColumn is enabled and map exists', () => {
    const report = createMockReport({
      id: '1',
      name: 'Test Report',
      map: { name: 'Europe Map', scope: 'PUBLIC' },
    });

    render(
      <ReportsList
        data={[report]}
        actions={defaultActions}
        checkboxSelection={false}
        showMapColumn
      />,
    );

    expect(screen.getByText('Europe Map')).toBeInTheDocument();
  });

  it('displays dash when showMapColumn is enabled but map is missing', () => {
    const report = createMockReport({
      id: '1',
      name: 'Test Report',
      map: undefined,
    });

    render(
      <ReportsList
        data={[report]}
        actions={defaultActions}
        checkboxSelection={false}
        showMapColumn
      />,
    );

    const dashElements = screen.getAllByText('-');
    expect(dashElements.length).toBeGreaterThan(0);
  });

  it('displays description column when showMapColumn is false', () => {
    const report = createMockReport({
      id: '1',
      name: 'Test Report',
      description: 'Detailed report description',
    });

    render(
      <ReportsList
        data={[report]}
        actions={defaultActions}
        checkboxSelection={false}
        showMapColumn={false}
      />,
    );

    expect(screen.getByText('Detailed report description')).toBeInTheDocument();
  });

  it('renders empty grid when data is empty', () => {
    render(<ReportsList data={[]} actions={defaultActions} checkboxSelection={false} />);

    const grid = screen.getByRole('grid');
    expect(grid).toBeInTheDocument();
  });

  it('enables row selection when checkboxSelection is true', () => {
    const report = createMockReport({ id: '1', name: 'Test Report' });

    const { container } = render(
      <ReportsList data={[report]} actions={defaultActions} checkboxSelection />,
    );

    const checkboxes = container.querySelectorAll('input[type="checkbox"]');
    expect(checkboxes.length).toBeGreaterThan(0);
  });

  it('displays zero for undefined instances', () => {
    const report = createMockReport({
      id: '1',
      name: 'Test Report',
      instances: undefined,
    });

    render(<ReportsList data={[report]} actions={defaultActions} checkboxSelection={false} />);

    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('displays scope with lowercase transformation', () => {
    const publicReport = createMockReport({
      id: '1',
      name: 'Public Report',
      scope: 'PUBLIC',
    });
    const privateReport = createMockReport({
      id: '2',
      name: 'Private Report',
      scope: 'PRIVATE',
    });

    render(
      <ReportsList
        data={[publicReport, privateReport]}
        actions={defaultActions}
        checkboxSelection={false}
      />,
    );

    expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
    expect(screen.getByText('domains.reports.scope.private')).toBeInTheDocument();
  });
});
