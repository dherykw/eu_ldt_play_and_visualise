// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PVDialog from '../../../../src/components/PVDialog/PVDialog';

describe('PVDialog', () => {
  const defaultProps = {
    open: true,
    title: 'Test Title',
    content: 'Test Content',
    buttons: [
      {
        text: 'Button 1',
        onClick: jest.fn(),
        variants: { type: 'primary' as const, scope: 'dialog' as const },
      },
      {
        text: 'Button 2',
        onClick: jest.fn(),
        variants: { type: 'secondary' as const, scope: 'dialog' as const },
      },
    ],
  };

  it('renders the dialog with title and content', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        variants={{ scope: 'confirm' }}
      />,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('renders buttons correctly', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        variants={{ scope: 'confirm' }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Button 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Button 2' })).toBeInTheDocument();
  });

  it('renders icon when dialogIcon is provided', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        dialogIcon={<WarningAmberOutlinedIcon data-testid="warning-icon" />}
        variants={{ scope: 'confirm' }}
      />,
    );
    expect(screen.getByTestId('warning-icon')).toBeInTheDocument();
  });

  it('does not render icon when dialogIcon is omitted', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        variants={{ scope: 'confirm' }}
      />,
    );
    expect(screen.queryByTestId('warning-icon')).not.toBeInTheDocument();
  });

  it('applies defaultProps correctly', () => {
    render(
      <PVDialog open title="Test" variants={{ scope: 'confirm' }} content="Content" buttons={[]} />,
    );
    expect(PVDialog.defaultProps.dialogIcon).toBeNull();
  });

  it('renders close button when onClose is provided', () => {
    const onCloseMock = jest.fn();
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        variants={{ scope: 'confirm' }}
        onClose={onCloseMock}
      />,
    );
    const closeButton = screen.getByRole('button', { name: 'close' });
    expect(closeButton).toBeInTheDocument();
  });

  it('does not render close button when onClose is not provided', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        variants={{ scope: 'confirm' }}
      />,
    );
    const closeButton = screen.queryByRole('button', { name: 'close' });
    expect(closeButton).not.toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const onCloseMock = jest.fn();
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={defaultProps.buttons}
        variants={{ scope: 'confirm' }}
        onClose={onCloseMock}
      />,
    );
    const closeButton = screen.getByRole('button', { name: 'close' });
    await user.click(closeButton);
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it('does not render DialogActions when buttons array is empty', () => {
    render(
      <PVDialog
        open={defaultProps.open}
        title={defaultProps.title}
        content={defaultProps.content}
        buttons={[]}
        variants={{ scope: 'confirm' }}
      />,
    );
    const actionButtons = screen.queryAllByTestId('no-records-action');
    expect(actionButtons).toHaveLength(0);
  });
});
