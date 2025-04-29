import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import Toolbar from '../../../src/components/Toolbar/Toolbar';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/assets/images/eu-ldt-toolbox.svg', () => 'logo.svg');

jest.mock(
  '../../../src/components/AccountMenu/AccountMenu',
  () =>
    function () {
    return <div data-testid="account-menu">Mocked AccountMenu</div>;
  },
);

describe('Toolbar', () => {
  test('renders toolbar elements', () => {
    render(<Toolbar />);
    expect(screen.getByAltText('EU LDT Toolbox')).toBeInTheDocument();
    expect(screen.getByText('toolbar.buttons.tools')).toBeInTheDocument();
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();
  });

  test('opens account menu on user icon click', () => {
    render(<Toolbar />);
    const userIcon = screen
      .getAllByRole('button')
      .find((btn) => btn.querySelector('svg[data-testid="AccountCircleOutlinedIcon"]') || true);
    fireEvent.click(userIcon!);
    expect(screen.getByTestId('account-menu')).toBeInTheDocument();
  });
});
