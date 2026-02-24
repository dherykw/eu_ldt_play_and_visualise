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
import { useTranslation } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import Sidebar, { sidebarItems } from '../../../src/components/Sidebar/Sidebar';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { User } from '../../../src/models/user.model';

const mockUseTranslation = useTranslation as jest.Mock;

jest.mock('react-i18next', () => ({
  useTranslation: jest.fn(),
}));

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
    mockUseTranslation.mockReturnValue({
      t: (key: string) => key,
      i18n: { changeLanguage: () => new Promise(() => {}) },
    });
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

  it('marks active item with data-active attribute', () => {
    sidebarItems.forEach((activeLink) => {
      const { unmount } = render(
        <MemoryRouter initialEntries={[activeLink.to]}>
          <Sidebar />
        </MemoryRouter>,
      );

      expect(screen.getByTestId(activeLink.testId)).toHaveAttribute('data-active', 'true');

      const inactiveLinks = sidebarItems.filter((link) => link.to !== activeLink.to);

      inactiveLinks.forEach((link) => {
        if (
          // eslint-disable-next-line operator-linebreak
          activeLink.translationKey === 'maps.datalayers' &&
          link.translationKey === 'sidebar.maps'
        ) {
          return;
        }

        expect(screen.getByTestId(link.testId)).not.toHaveAttribute('data-active', 'true');
      });
      unmount();
    });
  });

  it('marks Maps item as active when navigating to PLOTS route', () => {
    render(
      <MemoryRouter initialEntries={['/plots']}>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('maps_sidebar_link')).toHaveAttribute('data-active', 'true');
  });

  it('marks Maps item as active via fallback logic (includes maps & reports) when startsWith fails', () => {
    render(
      <MemoryRouter initialEntries={['/legacy/maps/123/reports']}>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('maps_sidebar_link')).toHaveAttribute('data-active', 'true');
  });

  it('marks Maps item as active when navigating to a standard report sub-route', () => {
    render(
      <MemoryRouter initialEntries={['/custom-maps-path/123/reports']}>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('maps_sidebar_link')).toHaveAttribute('data-active', 'true');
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

  it('renders multiword labels with line-clamp span', () => {
    mockUseTranslation.mockReturnValueOnce({
      t: (key: string) => (key === 'sidebar.maps' ? 'Data Maps' : key),
      i18n: { changeLanguage: () => new Promise(() => {}) },
    });
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    const multiwordSpan = screen.getByText('Data Maps');
    expect(multiwordSpan).toHaveStyle({ display: '-webkit-box' });
  });

  it('does not wrap short single-word labels in a multiword span', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    const mapsSpan = screen.getByText('sidebar.maps');
    expect(mapsSpan).not.toHaveStyle({ display: '-webkit-box' });
  });

  it('renders a Tooltip for long single-word labels (>=14 chars)', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    const municipalitiesSpan = screen.getByText('sidebar.municipalities');
    expect(municipalitiesSpan).toBeInTheDocument();
    expect(municipalitiesSpan).toHaveStyle({ whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
  });

  it('does not apply tooltip to short single-word labels (<14 chars)', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    const mapsSpan = screen.getByText('sidebar.maps');
    expect(mapsSpan).toBeInTheDocument();
    expect(mapsSpan).toHaveStyle({ whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
  });
});
