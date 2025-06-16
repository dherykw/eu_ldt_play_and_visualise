import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar, { sidebarItems } from '../../../src/components/Sidebar/Sidebar';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { User } from '../../../src/models/user.model';

// Mock del hook useActiveSession
jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

const mockUseActiveSession = useActiveSession as jest.Mock;

describe('Sidebar', () => {
  // Restablecer el mock antes de cada test
  beforeEach(() => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Test User',
        preferred_username: 'test.user',
        given_name: 'Test',
        family_name: 'User',
        email: 'test.user@example.com',
        roles: ['User', 'Admin'],
      } as User,
    });
  });

  test('renders all sidebar links with translated text when user has all roles', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    expect(screen.getByText('sidebar.dashboard')).toBeInTheDocument();
    expect(screen.getByText('sidebar.datasources')).toBeInTheDocument();
    expect(screen.getByText('sidebar.layout')).toBeInTheDocument();
    expect(screen.getByText('sidebar.apps')).toBeInTheDocument();
    expect(screen.getByText('sidebar.assets')).toBeInTheDocument();
    expect(screen.getByText('sidebar.log_revision')).toBeInTheDocument();
  });

  test('renders correct number of navigation links when user has all roles', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(6);
  });

  test('applies active-link class to active NavLink', () => {
    sidebarItems.forEach((activeLink) => {
      const { unmount } = render(
        <MemoryRouter initialEntries={[activeLink.to]}>
          <Sidebar />
        </MemoryRouter>,
      );

      const activeNavLinkElement = screen.getByRole('link', {
        name: activeLink.translationKey,
        current: 'page',
      });

      expect(activeNavLinkElement).toHaveClass('active-link');

      sidebarItems.forEach((link) => {
        if (link.to !== activeLink.to) {
          const inactiveNavLinkElements = screen.queryAllByRole('link', {
            name: link.translationKey,
          });

          const actualInactiveLinks = inactiveNavLinkElements.filter(
            (element) => element !== activeNavLinkElement,
          );

          actualInactiveLinks.forEach((element) => {
            expect(element).not.toHaveClass('active-link');
          });
        }
      });
      unmount();
    });
  });

  test('renders "Data Sources" link when user has "Admin" role', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Test Admin',
        preferred_username: 'test.admin',
        given_name: 'Test',
        family_name: 'Admin',
        email: 'test.admin@example.com',
        roles: ['Admin', 'User'],
      } as User,
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByText('sidebar.datasources')).toBeInTheDocument();
  });

  test('does not render "Data Sources" link when user does not have "Admin" role', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Test User',
        preferred_username: 'test.user',
        given_name: 'Test',
        family_name: 'User',
        email: 'test.user@example.com',
        roles: ['User'],
      } as User,
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
  });

  test('does not render "Data Sources" link when user is null', () => {
    mockUseActiveSession.mockReturnValue({
      user: null,
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
  });

  test('does not render "Data Sources" link when user roles are empty', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Test User',
        preferred_username: 'test.user',
        given_name: 'Test',
        family_name: 'User',
        email: 'test.user@example.com',
        roles: [],
      } as User,
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
  });
});
