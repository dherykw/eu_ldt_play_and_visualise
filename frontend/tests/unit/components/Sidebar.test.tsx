import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../../../src/components/Sidebar/Sidebar';
import { APP_ROUTES } from '../../../src/config/routes.const';

describe('Sidebar', () => {
  test('renders all sidebar links with translated text', () => {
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

  test('renders correct number of navigation links', () => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(6);
  });
  test('applies active-link class to active NavLink', () => {
    const links = [
      {
        path: '/dashboard',
        testId: 'dashboard_sidebar_link',
        translationKey: 'sidebar.dashboard',
      },
      {
        path: APP_ROUTES.DATASOURCES,
        testId: 'datasources_sidebar_link',
        translationKey: 'sidebar.datasources',
      },
      {
        path: '/layout',
        testId: 'layout_sidebar_link',
        translationKey: 'sidebar.layout',
      },
      {
        path: '/apps',
        testId: 'apps_sidebar_link',
        translationKey: 'sidebar.apps',
      },
      {
        path: '/assets',
        testId: 'assets_sidebar_link',
        translationKey: 'sidebar.assets',
      },
      {
        path: '/log-revision',
        testId: 'log_revision_sidebar_link',
        translationKey: 'sidebar.log_revision',
      },
    ];

    links.forEach((activeLink) => {
      const { unmount } = render(
        <MemoryRouter initialEntries={[activeLink.path]}>
          <Sidebar />
        </MemoryRouter>,
      );

      const activeNavLinkElement = screen.getByRole('link', {
        name: activeLink.translationKey,
        current: 'page',
      });

      // Assert active link has the class
      expect(activeNavLinkElement).toHaveClass('active-link');

      // Assert other links do not have the class
      links.forEach((link) => {
        if (link.path !== activeLink.path) {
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
