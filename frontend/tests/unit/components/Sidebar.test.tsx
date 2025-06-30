import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar, { sidebarItems } from '../../../src/components/Sidebar/Sidebar';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { User } from '../../../src/models/user.model';

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

const mockUseActiveSession = useActiveSession as jest.Mock;

describe('Sidebar', () => {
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

  it('Admin User sees all links', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    expect(screen.getByText('sidebar.dashboard')).toBeInTheDocument();
    expect(screen.getByText('sidebar.municipalities')).toBeInTheDocument();
    expect(screen.getByText('sidebar.datasources')).toBeInTheDocument();
    expect(screen.getByText('sidebar.datalayers')).toBeInTheDocument();
    expect(screen.getByText('sidebar.layout')).toBeInTheDocument();
    expect(screen.getByText('sidebar.apps')).toBeInTheDocument();
    expect(screen.getByText('sidebar.assets')).toBeInTheDocument();
    expect(screen.getByText('sidebar.log_revision')).toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(8);
  });

  it('Regular User sees only "User" required links', () => {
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

    expect(screen.getByText('sidebar.dashboard')).toBeInTheDocument();
    expect(screen.getByText('sidebar.apps')).toBeInTheDocument();

    expect(screen.queryByText('sidebar.municipalities')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.datalayers')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.layout')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.assets')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.log_revision')).not.toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
  });

  it('applies active-link class to active NavLink', () => {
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

  it('No User sees no links', () => {
    mockUseActiveSession.mockReturnValue({
      user: null,
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('User with Empty Roles sees no links', () => {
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
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('Technician User sees only "User" and "Technician" required links', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Technician User',
        preferred_username: 'technician.user',
        given_name: 'Technician',
        family_name: 'User',
        email: 'technician.user@example.com',
        roles: ['Technician', 'User'],
      } as User,
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    expect(screen.getByText('sidebar.dashboard')).toBeInTheDocument();
    expect(screen.getByText('sidebar.apps')).toBeInTheDocument();
    expect(screen.getByText('sidebar.datalayers')).toBeInTheDocument();

    expect(screen.queryByText('sidebar.municipalities')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.layout')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.assets')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.log_revision')).not.toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(3);
  });
});
