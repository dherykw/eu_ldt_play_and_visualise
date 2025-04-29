import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import AccountMenu from '../../../src/components/AccountMenu/AccountMenu';

jest.mock('../../../src/config/config.const', () => 'https://mock-api-url');

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock(
  '../../../src/components/LogoutDialog/LogoutDialog',
  () =>
    function MockLogoutDialog(props: any) {
    return props.open ? (
        <div data-testid="logout-dialog">
        <button onClick={props.onConfirm}>Confirmar</button>
        <button onClick={props.onCancel}>Cancelar</button>
      </div>
    ) : null;
  },
);

jest.mock('../../../src/services/auth.service', () => ({
  logout: jest.fn(),
}));

describe('AccountMenu', () => {
  const handleClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders menu items and calls handlers on click', () => {
    const button = document.createElement('button');
    document.body.appendChild(button);

    render(<AccountMenu anchorEl={button} handleClose={handleClose} />);

    expect(screen.getByText('toolbar.menus.account.settings')).toBeInTheDocument();
    expect(screen.getByText('toolbar.menus.account.settings')).toBeVisible();

    fireEvent.click(screen.getByText('toolbar.menus.account.logout'));
    expect(handleClose).toHaveBeenCalled();
  });

  test('menu is hidden when anchorEl is null', () => {
    render(<AccountMenu anchorEl={null} handleClose={handleClose} />);

    const menuElement = screen.queryByText('toolbar.menus.account.settings');
    expect(menuElement).not.toBeVisible();
  });
});
