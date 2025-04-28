import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import AppScaffold from '../../../src/components/AppScaffold/AppScaffold';

jest.mock(
  '../../../src/components/AppScaffold/components/Toolbar/Toolbar',
  () =>
    function ToolbarMock() {
    return <div>Toolbar Mock</div>;
  },
);

jest.mock(
  '../../../src/components/AppScaffold/components/Breadcrumb/Breadcrumb',
  () =>
    function BreadcrumbMock() {
    return <div>Breadcrumb Mock</div>;
  },
);

jest.mock(
  '../../../src/components/AppScaffold/components/Sidebar/Sidebar',
  () =>
    function SidebarMock() {
    return <div>Sidebar Mock</div>;
  },
);

jest.mock(
  '../../../src/components/AppScaffold/AppRouter',
  () =>
    function AppRouterMock() {
    return <div>AppRouter Mock</div>;
  },
);

describe('AppScaffold component', () => {
  it('renders without crashing and displays main sections', () => {
    render(<AppScaffold />);

    expect(screen.getByText('Toolbar Mock')).toBeInTheDocument();
    expect(screen.getByText('Breadcrumb Mock')).toBeInTheDocument();
    expect(screen.getByText('Sidebar Mock')).toBeInTheDocument();
    expect(screen.getByText('AppRouter Mock')).toBeInTheDocument();

    expect(document.querySelector('.app-scaffold-container')).toBeInTheDocument();
    expect(document.querySelector('.wrapper')).toBeInTheDocument();
    expect(document.querySelector('.app-container')).toBeInTheDocument();
  });
});
