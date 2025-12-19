// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar, { sidebarItems } from '../../../src/components/Sidebar/Sidebar';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { User } from '../../../src/models/user.model';

jest.mock('../../../src/config/routes.const', () => ({
  APP_ROUTES: {
    MAPS: '/custom-maps-path',
    MAPS_VISUALISATION: '/custom-maps-path',
    MUNICIPALITIES: '/municipalities',
    DATASOURCES: '/datasources',
    DATALAYERS: '/datalayers',
    PLOTS: '/plots',
    ALL_REPORTS: '/reports',
  },
  ACCESS_PERMISSIONS: {
    ADMIN: 'Admin',
    TECHNICIAN: 'Technician',
  },
}));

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

  it('Admin User sees all sidebar links', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();
    expect(screen.getByText('sidebar.municipalities')).toBeInTheDocument();
    expect(screen.getByText('sidebar.reports')).toBeInTheDocument();
    expect(screen.getByText('sidebar.datasources')).toBeInTheDocument();
    expect(screen.getByText('maps.datalayers')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(5);
  });

  it('Regular User sees no sidebar links', () => {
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
    expect(screen.queryByText('sidebar.maps')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.municipalities')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
    expect(screen.queryByText('maps.datalayers')).not.toBeInTheDocument();
    const links = screen.queryAllByRole('link');
    expect(links).toHaveLength(0);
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
      });
      expect(activeNavLinkElement).toHaveClass('active-link');

      const inactiveLinks = sidebarItems.filter((link) => link.to !== activeLink.to);

      inactiveLinks.forEach((link) => {
        if (
          // eslint-disable-next-line operator-linebreak
          activeLink.translationKey === 'maps.datalayers' &&
          link.translationKey === 'sidebar.maps'
        ) {
          return;
        }

        const elements = screen.queryAllByRole('link', { name: link.translationKey });
        elements.forEach((element) => {
          expect(element).not.toHaveClass('active-link');
        });
      });
      unmount();
    });
  });

  it('applies active-link class to Maps link when navigating to PLOTS route', () => {
    render(
      <MemoryRouter initialEntries={['/plots']}>
        <Sidebar />
      </MemoryRouter>,
    );
    const mapsLink = screen.getByRole('link', { name: 'sidebar.maps' });
    expect(mapsLink).toHaveClass('active-link');
  });

  it('applies active-link class to Maps link via fallback logic (includes maps & reports) when startsWith fails', () => {
    render(
      <MemoryRouter initialEntries={['/legacy/maps/123/reports']}>
        <Sidebar />
      </MemoryRouter>,
    );
    const mapsLink = screen.getByRole('link', { name: 'sidebar.maps' });
    expect(mapsLink).toHaveClass('active-link');
  });

  it('applies active-link class to Maps link when navigating to a standard report sub-route', () => {
    render(
      <MemoryRouter initialEntries={['/custom-maps-path/123/reports']}>
        <Sidebar />
      </MemoryRouter>,
    );
    const mapsLink = screen.getByRole('link', { name: 'sidebar.maps' });
    expect(mapsLink).toHaveClass('active-link');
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

  it('Technician User sees only Technician sidebar links', () => {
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
    expect(screen.getByText('sidebar.maps')).toBeInTheDocument();
    expect(screen.getByText('sidebar.reports')).toBeInTheDocument();
    expect(screen.getByText('maps.datalayers')).toBeInTheDocument();
    expect(screen.queryByText('sidebar.municipalities')).not.toBeInTheDocument();
    expect(screen.queryByText('sidebar.datasources')).not.toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(3);
  });
});
