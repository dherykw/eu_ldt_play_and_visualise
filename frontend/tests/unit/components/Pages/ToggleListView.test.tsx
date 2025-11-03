// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen, fireEvent } from '@testing-library/react';
import ToggleListView from '../../../../src/components/Pages/ToggleListView';
import '@testing-library/jest-dom';

describe('ToggleListView', () => {
  it('renders with list view active', () => {
    const handleToggleView = jest.fn();
    render(<ToggleListView onToggleView={handleToggleView} currentView="list" />);

    const listViewButton = screen.getByLabelText('common.list_view');
    const kanbanViewButton = screen.getByLabelText('common.kanban_view');

    expect(listViewButton).toBeInTheDocument();
    expect(kanbanViewButton).toBeInTheDocument();

    expect(listViewButton).toBeDisabled();
    expect(kanbanViewButton).not.toBeDisabled();
  });

  it('renders with kanban view active', () => {
    const handleToggleView = jest.fn();
    render(<ToggleListView onToggleView={handleToggleView} currentView="kanban" />);

    const listViewButton = screen.getByLabelText('common.list_view');
    const kanbanViewButton = screen.getByLabelText('common.kanban_view');

    expect(listViewButton).toBeInTheDocument();
    expect(kanbanViewButton).toBeInTheDocument();

    expect(kanbanViewButton).toBeDisabled();
    expect(listViewButton).not.toBeDisabled();
  });

  it('calls onToggleView when the kanban view button is clicked from list view', () => {
    const handleToggleView = jest.fn();
    render(<ToggleListView onToggleView={handleToggleView} currentView="list" />);

    const kanbanViewButton = screen.getByLabelText('common.kanban_view');
    fireEvent.click(kanbanViewButton);
    expect(handleToggleView).toHaveBeenCalledTimes(1);
  });

  it('calls onToggleView when the list view button is clicked from kanban view', () => {
    const handleToggleView = jest.fn();
    render(<ToggleListView onToggleView={handleToggleView} currentView="kanban" />);

    const listViewButton = screen.getByLabelText('common.list_view');
    fireEvent.click(listViewButton);
    expect(handleToggleView).toHaveBeenCalledTimes(1);
  });

  it('does not call onToggleView when the active list view button is clicked', () => {
    const handleToggleView = jest.fn();
    render(<ToggleListView onToggleView={handleToggleView} currentView="list" />);

    const listViewButton = screen.getByLabelText('common.list_view');
    fireEvent.click(listViewButton);
    expect(handleToggleView).not.toHaveBeenCalled();
  });

  it('does not call onToggleView when the active kanban view button is clicked', () => {
    const handleToggleView = jest.fn();
    render(<ToggleListView onToggleView={handleToggleView} currentView="kanban" />);

    const kanbanViewButton = screen.getByLabelText('common.kanban_view');
    fireEvent.click(kanbanViewButton);
    expect(handleToggleView).not.toHaveBeenCalled();
  });
});
