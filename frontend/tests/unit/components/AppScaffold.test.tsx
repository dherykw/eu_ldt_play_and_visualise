import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppScaffold from '../../../src/components/AppScaffold/AppScaffold.tsx';
import { Routes, Route } from 'react-router-dom';
import { AppConfigProvider } from '../../../src/context/AppConfigContext';

jest.mock(
  '../../../src/components/Toolbar/Toolbar',
  () =>
    function ToolbarMock() {
    return <div>Toolbar Mock</div>;
  },
);

jest.mock(
  '../../../src/components/Breadcrumb/Breadcrumb',
  () =>
    function BreadcrumbMock() {
    return <div>Breadcrumb Mock</div>;
  },
);

jest.mock(
  '../../../src/components/Sidebar/Sidebar',
  () =>
    function SidebarMock() {
    return <div>Sidebar Mock</div>;
  },
);

describe('AppScaffold component', () => {
  let setTimeoutSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    setTimeoutSpy = jest.spyOn(window, 'setTimeout');
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders without crashing and displays main sections', () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold />
        </AppConfigProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Toolbar Mock')).toBeInTheDocument();
    expect(screen.getByText('Breadcrumb Mock')).toBeInTheDocument();
    expect(screen.getByText('Sidebar Mock')).toBeInTheDocument();
    expect(document.querySelector('.app-scaffold-container')).toBeInTheDocument();
    expect(document.querySelector('.wrapper')).toBeInTheDocument();
    expect(document.querySelector('.app-container')).toBeInTheDocument();
  });

  it('attaches mainContentRef to the app-scaffold-container and executes setTimeout', () => {
    render(
      <MemoryRouter>
        <AppConfigProvider>
          <AppScaffold />
        </AppConfigProvider>
      </MemoryRouter>
    );

    const appScaffoldContainer = document.querySelector('.app-scaffold-container') as HTMLElement;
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
    const MockDataSources = () => (
      <article className="main-page-article">
        <div>Main content of the page</div>
      </article>
    );

    render(
      <MemoryRouter initialEntries={['/test']}>
        <AppConfigProvider>
          <AppScaffold />
          <Routes>
            <Route path="/test" element={<MockDataSources />} />
          </Routes>
        </AppConfigProvider>
      </MemoryRouter>
    );

    // Wait for the article content to be rendered
    await screen.findByText('Main content of the page');

    // Fast-forward until all timers have been executed
    jest.runAllTimers();

    const appScaffoldContainer = document.querySelector('.app-scaffold-container') as HTMLElement;
    expect(appScaffoldContainer).toBeInTheDocument();
    expect(appScaffoldContainer).toBeInstanceOf(HTMLElement);

    expect(setTimeoutSpy).toHaveBeenCalled();
  });
});
