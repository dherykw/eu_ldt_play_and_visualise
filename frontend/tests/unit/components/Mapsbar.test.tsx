import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Mapsbar, { mapsbarItems } from '../../../src/components/MapsBar/Mapsbar';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { User } from '../../../src/models/user.model';
import { ACCESS_PERMISSIONS } from '../../../src/config/routes.const';

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

const mockUseActiveSession = useActiveSession as jest.Mock;

describe('Mapsbar', () => {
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
        roles: [ACCESS_PERMISSIONS.ADMIN, ACCESS_PERMISSIONS.TECHNICIAN, ACCESS_PERMISSIONS.USER],
      } as User,
    });
  });

  it('Admin User sees all Mapsbar links', () => {
    render(
      <MemoryRouter>
        <Mapsbar />
      </MemoryRouter>,
    );

    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();

    mapsbarItems.forEach((item) => {
      expect(screen.getByTestId(item.testId)).toBeInTheDocument();
      expect(screen.getByText(item.translationKey)).toBeInTheDocument();
    });

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(mapsbarItems.length);
  });

  it('Technician User sees all Mapsbar links', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Technician User',
        preferred_username: 'technician.user',
        given_name: 'Technician',
        family_name: 'User',
        email: 'technician.user@example.com',
        roles: [ACCESS_PERMISSIONS.TECHNICIAN, ACCESS_PERMISSIONS.USER],
      } as User,
    });
    render(
      <MemoryRouter>
        <Mapsbar />
      </MemoryRouter>,
    );

    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();

    mapsbarItems.forEach((item) => {
      expect(screen.getByTestId(item.testId)).toBeInTheDocument();
      expect(screen.getByText(item.translationKey)).toBeInTheDocument();
    });

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(mapsbarItems.length);
  });

  it('User with only "User" role sees no Mapsbar links', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Regular User',
        preferred_username: 'regular.user',
        given_name: 'Regular',
        family_name: 'User',
        email: 'regular.user@example.com',
        roles: [ACCESS_PERMISSIONS.USER],
      } as User,
    });
    render(
      <MemoryRouter>
        <Mapsbar />
      </MemoryRouter>,
    );

    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();

    mapsbarItems.forEach((item) => {
      expect(screen.queryByTestId(item.testId)).not.toBeInTheDocument();
      expect(screen.queryByText(item.translationKey)).not.toBeInTheDocument();
    });

    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('No User sees no Mapsbar links', () => {
    mockUseActiveSession.mockReturnValue({
      user: null,
    });
    render(
      <MemoryRouter>
        <Mapsbar />
      </MemoryRouter>,
    );
    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('User with Empty Roles sees no Mapsbar links', () => {
    mockUseActiveSession.mockReturnValue({
      user: {
        sub: 'test-sub',
        email_verified: true,
        name: 'Empty Roles User',
        preferred_username: 'empty.user',
        given_name: 'Empty',
        family_name: 'User',
        email: 'empty.user@example.com',
        roles: [],
      } as User,
    });
    render(
      <MemoryRouter>
        <Mapsbar />
      </MemoryRouter>,
    );
    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
  });

  it('applies active-link class to active NavLink', () => {
    mapsbarItems.forEach((activeLink) => {
      const { unmount } = render(
        <MemoryRouter initialEntries={[activeLink.to]}>
          <Mapsbar />
        </MemoryRouter>,
      );

      const activeNavLinkElement = screen.getByRole('link', {
        name: activeLink.translationKey,
        current: 'page',
      });

      expect(activeNavLinkElement).toHaveClass('active-link');

      mapsbarItems.forEach((link) => {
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
});
