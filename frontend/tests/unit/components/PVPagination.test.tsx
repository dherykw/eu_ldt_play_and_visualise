// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PVPagination from '../../../src/components/PVPagination/PVPagination';

describe('PVPagination', () => {
  const onPageChange = jest.fn();
  const onRowsPerPageChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders without crashing', () => {
    const { container } = render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(container.firstChild).toBeInTheDocument();
  });

  it('displays correct pagination information', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('1–10 common.of 100')).toBeInTheDocument();
  });

  it('displays correct pagination information for second page', () => {
    render(
      <PVPagination
        count={100}
        page={1}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('11–20 common.of 100')).toBeInTheDocument();
  });

  it('displays correct pagination information for last page', () => {
    render(
      <PVPagination
        count={100}
        page={9}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('91–100 common.of 100')).toBeInTheDocument();
  });

  it('shows rows per page label by default', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('common.rowsPerPage')).toBeInTheDocument();
  });

  it('shows rows per page options by default', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    expect(select).toHaveTextContent('10');
  });

  it('hides rows per page selector when hideRowsPerPage is true', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        hideRowsPerPage={true}
      />,
    );

    expect(screen.queryByText('common.rowsPerPage')).not.toBeInTheDocument();

    const select = screen.queryByRole('combobox');
    expect(select).not.toBeInTheDocument();
  });

  it('uses default rowsPerPageOptions when not provided', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const select = screen.getByRole('combobox');
    expect(select).toHaveTextContent('10');
  });

  it('uses custom rowsPerPageOptions when provided', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={12}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        rowsPerPageOptions={[6, 9, 12, 18]}
      />,
    );

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
  });

  it('calls onPageChange when next page button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnPageChange = jest.fn();

    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={mockOnPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const nextPageButton = screen.getByLabelText('Go to next page');
    await user.click(nextPageButton);

    expect(mockOnPageChange).toHaveBeenCalledTimes(1);
    expect(mockOnPageChange).toHaveBeenCalledWith(expect.anything(), 1);
  });

  it('calls onPageChange when previous page button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnPageChange = jest.fn();

    render(
      <PVPagination
        count={100}
        page={2}
        rowsPerPage={10}
        onPageChange={mockOnPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const prevPageButton = screen.getByLabelText('Go to previous page');
    await user.click(prevPageButton);

    expect(mockOnPageChange).toHaveBeenCalledTimes(1);
    expect(mockOnPageChange).toHaveBeenCalledWith(expect.anything(), 1);
  });

  it('disables previous page button when on first page', () => {
    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const prevPageButton = screen.getByLabelText('Go to previous page');
    expect(prevPageButton).toBeDisabled();
  });

  it('disables next page button when on last page', () => {
    render(
      <PVPagination
        count={100}
        page={9}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const nextPageButton = screen.getByLabelText('Go to next page');
    expect(nextPageButton).toBeDisabled();
  });

  it('calls onRowsPerPageChange when page size is changed', async () => {
    const user = userEvent.setup();
    const mockOnRowsPerPageChange = jest.fn();

    render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={mockOnRowsPerPageChange}
        rowsPerPageOptions={[5, 10, 20, 50]}
      />,
    );

    const select = screen.getByRole('combobox');
    await user.click(select);

    const option20 = screen.getByRole('option', { name: '20' });
    await user.click(option20);

    expect(mockOnRowsPerPageChange).toHaveBeenCalledTimes(1);
  });

  it('handles empty data (count = 0) correctly', () => {
    render(
      <PVPagination
        count={0}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    expect(screen.getByText('0–0 common.of 0')).toBeInTheDocument();

    const prevPageButton = screen.getByLabelText('Go to previous page');
    const nextPageButton = screen.getByLabelText('Go to next page');
    expect(prevPageButton).toBeDisabled();
    expect(nextPageButton).toBeDisabled();
  });

  it('handles single page of data correctly', () => {
    render(
      <PVPagination
        count={5}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    expect(screen.getByText('1–5 common.of 5')).toBeInTheDocument();

    const nextPageButton = screen.getByLabelText('Go to next page');
    expect(nextPageButton).toBeDisabled();
  });

  it('calculates last page items correctly', () => {
    render(
      <PVPagination
        count={95}
        page={9}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    expect(screen.getByText('91–95 common.of 95')).toBeInTheDocument();
  });

  it('applies custom variants for styling', () => {
    const { container } = render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        variants={{ scope: 'crud' }}
      />,
    );

    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders with component="div" as the root element', () => {
    const { container } = render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const toolbar = container.querySelector('[class*="MuiTablePagination-toolbar"]');
    expect(toolbar?.parentElement?.tagName.toLowerCase()).toBe('div');
  });

  it('displays correct page information with different rowsPerPage values', () => {
    const { rerender } = render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={20}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('1–20 common.of 100')).toBeInTheDocument();

    rerender(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={50}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('1–50 common.of 100')).toBeInTheDocument();
  });

  it('navigates through multiple pages correctly', async () => {
    const user = userEvent.setup();
    const mockOnPageChange = jest.fn();

    const { rerender } = render(
      <PVPagination
        count={100}
        page={0}
        rowsPerPage={10}
        onPageChange={mockOnPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    const nextPageButton = screen.getByLabelText('Go to next page');
    await user.click(nextPageButton);

    expect(mockOnPageChange).toHaveBeenCalledWith(expect.anything(), 1);

    rerender(
      <PVPagination
        count={100}
        page={1}
        rowsPerPage={10}
        onPageChange={mockOnPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );
    expect(screen.getByText('11–20 common.of 100')).toBeInTheDocument();

    await user.click(nextPageButton);
    expect(mockOnPageChange).toHaveBeenCalledWith(expect.anything(), 2);
  });

  it('handles large row counts correctly', () => {
    render(
      <PVPagination
        count={10000}
        page={0}
        rowsPerPage={50}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    expect(screen.getByText('1–50 common.of 10000')).toBeInTheDocument();
  });

  it('displays correct range when rowsPerPage is larger than count', () => {
    render(
      <PVPagination
        count={5}
        page={0}
        rowsPerPage={50}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    expect(screen.getByText('1–5 common.of 5')).toBeInTheDocument();
  });
});
