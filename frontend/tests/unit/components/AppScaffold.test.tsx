// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AppScaffold from '../../../src/components/AppScaffold/AppScaffold';
import { useActiveSession } from '../../../src/context/ActiveSessionContext';
import { AppConfigProvider } from '../../../src/context/AppConfigContext';

jest.mock('../../../src/hooks/useAuth', () => jest.fn(() => ({ loading: false, user: null })));

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(() => ({ user: null })),
}));

jest.mock('../../../src/components/CookieBanner/CookiePreferencesButton', () => {
  function CookiePreferencesButtonMock({ onClick }: { readonly onClick: () => void }) {
    return <button onClick={onClick}>Cookie Preferences</button>;
  }
  return CookiePreferencesButtonMock;
});

jest.mock('@mui/material', () => ({
  ...jest.requireActual('@mui/material'),
  useMediaQuery: jest.fn(() => true),
}));

jest.mock('../../../src/components/Toolbar/Toolbar', () => {
  function ToolbarMock() {
    return <div>Toolbar Mock</div>;
  }
  return ToolbarMock;
});

jest.mock('../../../src/components/Breadcrumb/Breadcrumb', () => {
  function BreadcrumbMock({ onToggleSidebar }: { readonly onToggleSidebar: () => void }) {
    return (
      <div>
        Breadcrumb Mock <button onClick={onToggleSidebar}>Toggle Sidebar</button>
      </div>
    );
  }
  return BreadcrumbMock;
});

jest.mock('../../../src/components/Sidebar/Sidebar', () => {
  function SidebarMock() {
    return <div>Sidebar Mock</div>;
  }
  return SidebarMock;
});

function MockDataSources() {
  return (
    <article className="main-page-article">
      <div>Main content of the page</div>
    </article>
  );
}

describe('AppScaffold component', () => {
  let setTimeoutSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders without crashing and displays main sections', () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold onOpenCookiePreferences={jest.fn()} />
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Toolbar Mock')).toBeInTheDocument();
    expect(screen.getByText('Breadcrumb Mock')).toBeInTheDocument();
    expect(screen.getByText('Sidebar Mock')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('attaches mainContentRef to the app-scaffold-container and executes setTimeout', () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold onOpenCookiePreferences={jest.fn()} />
        </AppConfigProvider>
      </MemoryRouter>,
    );

    const appScaffoldContainer = screen.getByRole('main');
    expect(appScaffoldContainer).toBeInTheDocument();
    expect(appScaffoldContainer).toBeInstanceOf(HTMLElement);

    // Mock the focus method
    const focusMock = jest.fn();
    appScaffoldContainer.focus = focusMock;

    // Fast-forward until all timers have been executed
    jest.advanceTimersByTime(0); // Advance timers by the delay specified in setTimeout

    // Now you can assert that the code inside setTimeout has been executed
    expect(focusMock).toHaveBeenCalled();
  });

  it('attaches mainContentRef to the app-scaffold-container and executes setTimeout, including article', async () => {
    render(
      <MemoryRouter initialEntries={['/test']}>
        <AppConfigProvider>
          <AppScaffold onOpenCookiePreferences={jest.fn()} />
          <Routes>
            <Route path="/test" element={<MockDataSources />} />
          </Routes>
        </AppConfigProvider>
      </MemoryRouter>,
    );

    // Wait for the article content to be rendered
    await screen.findByText('Main content of the page');

    // Fast-forward until all timers have been executed
    jest.runAllTimers();

    const appScaffoldContainer = screen.getByRole('main');
    expect(appScaffoldContainer).toBeInTheDocument();
    expect(appScaffoldContainer).toBeInstanceOf(HTMLElement);

    expect(setTimeoutSpy).toHaveBeenCalled();
  });

  it('toggles sidebar visibility when onToggleSidebar is called', async () => {
    const user = userEvent.setup({ delay: null });

    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold onOpenCookiePreferences={jest.fn()} />
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Sidebar Mock')).toBeInTheDocument();

    const toggleButton = screen.getByText('Toggle Sidebar');
    await user.click(toggleButton);

    expect(screen.queryByText('Sidebar Mock')).not.toBeInTheDocument();

    await user.click(toggleButton);

    expect(screen.getByText('Sidebar Mock')).toBeInTheDocument();
  });

  it('uses location.pathname as outletKey when resetTimestamp is not present', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/test-path']}>
        <AppConfigProvider>
          <Routes>
            <Route path="/test-path" element={<AppScaffold onOpenCookiePreferences={jest.fn()} />}>
              <Route index element={<div>Test Content</div>} />
            </Route>
          </Routes>
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(container).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('uses pathname with resetTimestamp as outletKey when resetTimestamp is present', () => {
    const resetTimestamp = Date.now();
    const { container } = render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/test-path',
            state: { resetTimestamp },
          },
        ]}
      >
        <AppConfigProvider>
          <Routes>
            <Route path="/test-path" element={<AppScaffold onOpenCookiePreferences={jest.fn()} />}>
              <Route index element={<div>Test Content with Timestamp</div>} />
            </Route>
          </Routes>
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(container).toBeInTheDocument();
    expect(screen.getByText('Test Content with Timestamp')).toBeInTheDocument();
  });

  it('shows CookiePreferencesButton when user is logged in', () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: { id: '1', name: 'Test User' } });

    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold onOpenCookiePreferences={jest.fn()} />
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Cookie Preferences')).toBeInTheDocument();
  });

  it('hides CookiePreferencesButton when user is not logged in', () => {
    (useActiveSession as jest.Mock).mockReturnValue({ user: null });

    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold onOpenCookiePreferences={jest.fn()} />
        </AppConfigProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Cookie Preferences')).not.toBeInTheDocument();
  });
});
