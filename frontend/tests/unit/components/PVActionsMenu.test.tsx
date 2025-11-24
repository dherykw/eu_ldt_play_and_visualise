// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import { TFunction } from 'i18next';
import PVActionsMenu, {
  createDefaultPVActions,
  PVActionsMenuItem,
} from '../../../src/components/PVDataGrid/PVActionsMenu';

interface MockModel {
  id: string;
  name: string;
}

describe('PVActionsMenu', () => {
  const mockRecord: MockModel = {
    id: '123',
    name: 'Test Record',
  };

  it('returns null when actions array is empty', () => {
    const { container } = render(<PVActionsMenu record={mockRecord} actions={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders the IconButton when actions are provided', () => {
    const mockAction: PVActionsMenuItem<MockModel> = {
      label: 'Test Action',
      icon: EditOutlinedIcon,
      onClick: jest.fn(),
    };
    render(<PVActionsMenu record={mockRecord} actions={[mockAction]} />);
    const iconButton = screen.getByLabelText('more');
    expect(iconButton).toBeInTheDocument();
  });

  it('opens the menu and renders menu items when IconButton is clicked', () => {
    const mockAction1: PVActionsMenuItem<MockModel> = {
      label: 'Action 1',
      icon: EditOutlinedIcon,
      onClick: jest.fn(),
    };
    const mockAction2: PVActionsMenuItem<MockModel> = {
      label: 'Action 2',
      icon: DeleteOutlinedIcon,
      onClick: jest.fn(),
    };
    render(<PVActionsMenu record={mockRecord} actions={[mockAction1, mockAction2]} />);

    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton);

    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(iconButton).toHaveAttribute('aria-expanded', 'true');

    expect(screen.getByText('Action 1')).toBeInTheDocument();
    expect(screen.getByText('Action 2')).toBeInTheDocument();
  });

  it('calls the correct action onClick handler and closes the menu', () => {
    const mockAction1Click = jest.fn();
    const mockAction2Click = jest.fn();
    const mockAction1: PVActionsMenuItem<MockModel> = {
      label: 'Action 1',
      icon: EditOutlinedIcon,
      onClick: mockAction1Click,
    };
    const mockAction2: PVActionsMenuItem<MockModel> = {
      label: 'Action 2',
      icon: DeleteOutlinedIcon,
      onClick: mockAction2Click,
    };
    render(<PVActionsMenu record={mockRecord} actions={[mockAction1, mockAction2]} />);

    fireEvent.click(screen.getByLabelText('more'));
    fireEvent.click(screen.getByText('Action 1'));

    expect(mockAction1Click).toHaveBeenCalledTimes(1);
    expect(mockAction1Click).toHaveBeenCalledWith(mockRecord);
    expect(mockAction2Click).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes the menu when clicking outside or pressing escape', () => {
    const mockAction: PVActionsMenuItem<MockModel> = {
      label: 'Test Action',
      icon: EditOutlinedIcon,
      onClick: jest.fn(),
    };
    render(<PVActionsMenu record={mockRecord} actions={[mockAction]} />);
    const iconButton = screen.getByLabelText('more');
    fireEvent.click(iconButton);
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();

    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('createDefaultPVActions', () => {
  const mockTFn = jest.fn((key: string) => key);
  const mockT = mockTFn as unknown as TFunction<'translation', undefined>;

  const mockOnEdit = jest.fn();
  const mockOnRemove = jest.fn();
  const mockOnReports = jest.fn();

  const mockRecord: MockModel = { id: '123', name: 'Test Record' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return an empty array when no callbacks are provided', () => {
    const actions = createDefaultPVActions(mockT);
    expect(actions).toEqual([]);
    expect(mockTFn).not.toHaveBeenCalled();
  });

  it('should return only the edit action when only onEdit is provided', () => {
    const actions = createDefaultPVActions(mockT, mockOnEdit);

    expect(actions).toHaveLength(1);
    expect(actions[0].label).toBe('common.edit');
    expect(actions[0].icon).toBe(EditOutlinedIcon);
    expect(actions[0].onClick).toBe(mockOnEdit);

    expect(mockTFn).toHaveBeenCalledWith('common.edit', 'Edit');
    expect(mockTFn).toHaveBeenCalledTimes(1);
  });

  it('should return only the remove action when only onRemove is provided', () => {
    const actions = createDefaultPVActions(mockT, undefined, mockOnRemove);

    expect(actions).toHaveLength(1);
    expect(actions[0].label).toBe('common.remove');
    expect(actions[0].icon).toBe(DeleteOutlinedIcon);
    expect(actions[0].onClick).toBe(mockOnRemove);

    expect(mockTFn).toHaveBeenCalledWith('common.remove', 'Remove');
    expect(mockTFn).toHaveBeenCalledTimes(1);
  });

  it('should return only the reports action when only onReports is provided', () => {
    const actions = createDefaultPVActions(mockT, undefined, undefined, mockOnReports);

    expect(actions).toHaveLength(1);
    expect(actions[0].label).toBe('common.reports');
    expect(actions[0].icon).toBe(AssignmentOutlinedIcon);
    expect(actions[0].onClick).toBe(mockOnReports);

    expect(mockTFn).toHaveBeenCalledWith('common.reports', 'Reports');
    expect(mockTFn).toHaveBeenCalledTimes(1);
  });

  it('should return edit, reports, and remove actions in correct order when all callbacks are provided', () => {
    const actions = createDefaultPVActions(mockT, mockOnEdit, mockOnRemove, mockOnReports);

    expect(actions).toHaveLength(3);

    expect(actions[0]).toMatchObject({
      label: 'common.edit',
      icon: EditOutlinedIcon,
      onClick: mockOnEdit,
    });

    expect(actions[1]).toMatchObject({
      label: 'common.reports',
      icon: AssignmentOutlinedIcon,
      onClick: mockOnReports,
    });

    expect(actions[2]).toMatchObject({
      label: 'common.remove',
      icon: DeleteOutlinedIcon,
      onClick: mockOnRemove,
    });

    expect(mockTFn).toHaveBeenCalledWith('common.edit', 'Edit');
    expect(mockTFn).toHaveBeenCalledWith('common.reports', 'Reports');
    expect(mockTFn).toHaveBeenCalledWith('common.remove', 'Remove');
    expect(mockTFn).toHaveBeenCalledTimes(3);
  });

  it('should call onEdit with the record when the edit action is invoked', () => {
    const actions = createDefaultPVActions(mockT, mockOnEdit, mockOnRemove, mockOnReports);
    actions[0].onClick(mockRecord);

    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnEdit).toHaveBeenCalledWith(mockRecord);
    expect(mockOnRemove).not.toHaveBeenCalled();
    expect(mockOnReports).not.toHaveBeenCalled();
  });

  it('should call onReports with the record when the reports action is invoked', () => {
    const actions = createDefaultPVActions(mockT, mockOnEdit, mockOnRemove, mockOnReports);
    actions[1].onClick(mockRecord);

    expect(mockOnReports).toHaveBeenCalledTimes(1);
    expect(mockOnReports).toHaveBeenCalledWith(mockRecord);
    expect(mockOnEdit).not.toHaveBeenCalled();
    expect(mockOnRemove).not.toHaveBeenCalled();
  });

  it('should call onRemove with the record when the remove action is invoked', () => {
    const actions = createDefaultPVActions(mockT, mockOnEdit, mockOnRemove, mockOnReports);
    actions[2].onClick(mockRecord);

    expect(mockOnRemove).toHaveBeenCalledTimes(1);
    expect(mockOnRemove).toHaveBeenCalledWith(mockRecord);
    expect(mockOnEdit).not.toHaveBeenCalled();
    expect(mockOnReports).not.toHaveBeenCalled();
  });
});
