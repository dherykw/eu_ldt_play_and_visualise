import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Toolbar from '../../../src/components/Toolbar/Toolbar';

jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => 'logo.svg');

const mockHandleClose = jest.fn();

jest.mock('../../../src/components/AccountMenu/AccountMenu', () => {
  function AccountMenuMock({
    anchorEl,
    handleClose,
  }: {
    anchorEl: HTMLElement | null;
    handleClose: () => void;
  }) {
    mockHandleClose.mockImplementation(handleClose);
    return anchorEl ? <div data-testid="account-menu">Mocked AccountMenu</div> : null;
  }
  return AccountMenuMock;
});

describe('Toolbar', () => {
  test('renders toolbar elements', () => {
    render(<Toolbar />);
    expect(screen.getByAltText('EU LDT Toolbox')).toBeInTheDocument();
    expect(screen.getByText('toolbar.buttons.tools')).toBeInTheDocument();
  });

  test('opens account menu on user icon click', () => {
    render(<Toolbar />);
    const userIcon = screen.getByLabelText('toolbar.buttons.account');
    act(() => {
      fireEvent.click(userIcon);
    });
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();
  });

  test('AccountMenu is not visible initially', () => {
    render(<Toolbar />);
    expect(screen.queryByTestId('account-menu')).not.toBeInTheDocument();
  });

  test('closes account menu after opening', () => {
    render(<Toolbar />);
    const accountButton = screen.getByLabelText('toolbar.buttons.account');

    // Open the menu
    act(() => {
      fireEvent.click(accountButton);
    });
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();

    // Simulate closing the menu by calling the captured handleClose
    act(() => {
      mockHandleClose();
    });

    // Assert that the menu is no longer in the document
    expect(screen.queryByTestId('account-menu')).not.toBeInTheDocument();
  });

  test('renders toolbar elements with data-testid attributes', () => {
    render(<Toolbar />);
    expect(screen.getByTestId('toolbar')).toBeInTheDocument();
    expect(screen.getByTestId('eu-ldt-toolbox')).toBeInTheDocument();
    expect(screen.getByTestId('tools-button')).toBeInTheDocument();
    expect(screen.getByTestId('settings-button')).toBeInTheDocument();
    expect(screen.getByTestId('help-button')).toBeInTheDocument();
    expect(screen.getByTestId('notifications-button')).toBeInTheDocument();
    expect(screen.getByTestId('account-button')).toBeInTheDocument();
  });

  test('clicks on tools button', () => {
    render(<Toolbar />);
    const toolsButton = screen.getByText('toolbar.buttons.tools');
    act(() => {
      fireEvent.click(toolsButton);
    });
  });

  test('clicks on settings button', () => {
    render(<Toolbar />);
    const settingsButton = screen.getByLabelText('toolbar.buttons.settings');
    act(() => {
      fireEvent.click(settingsButton);
    });
  });

  test('clicks on help button', () => {
    render(<Toolbar />);
    const helpButton = screen.getByLabelText('toolbar.buttons.help');
    act(() => {
      fireEvent.click(helpButton);
    });
  });

  test('clicks on notifications button', () => {
    render(<Toolbar />);
    const notificationsButton = screen.getByLabelText('toolbar.buttons.notifications');
    act(() => {
      fireEvent.click(notificationsButton);
    });
  });
});
