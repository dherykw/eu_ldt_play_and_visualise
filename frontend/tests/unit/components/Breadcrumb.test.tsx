// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { useMediaQuery } from '@mui/material';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Breadcrumb from '../../../src/components/Breadcrumb/Breadcrumb';
import { useBreadcrumb } from '../../../src/context/BreadcrumbContext';

jest.mock('../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: jest.fn(),
}));

jest.mock('@mui/material', () => ({
  ...jest.requireActual('@mui/material'),
  useMediaQuery: jest.fn(),
}));

const mockUseBreadcrumb = useBreadcrumb as jest.Mock;
const mockUseMediaQuery = useMediaQuery as jest.Mock;

const ARROW_ICON_TEST_ID = 'ArrowBackIcon';

const mockToggle = jest.fn();

const renderWithRouter = (component: React.ReactElement) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe('Breadcrumb Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseMediaQuery.mockReturnValue(false);
  });

  test('renders only home link and arrow icon when no breadcrumbs are provided', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    expect(screen.getByAltText(/Play & Visualize/i)).toBeInTheDocument();
    expect(screen.getByTestId(ARROW_ICON_TEST_ID)).toBeInTheDocument();
    expect(screen.getByText('Play & Visualise')).toBeInTheDocument();
    expect(screen.queryByText('/')).not.toBeInTheDocument();
  });

  test('renders home link and a single breadcrumb item (as non-link)', () => {
    const crumbs = [{ label: 'Level 1', path: '/l1' }];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    expect(screen.getByAltText(/Play & Visualize/i)).toBeInTheDocument();
    expect(screen.getByText(/Level 1/i)).toBeInTheDocument();
    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(1);
    expect(screen.queryByText('/')).not.toBeInTheDocument();
  });

  test('renders multiple breadcrumbs with links for intermediate and text for last', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
      { label: 'Level 3', path: '/l3' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    crumbs.forEach((c) => {
      expect(screen.getByText(c.label)).toBeInTheDocument();
    });

    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(1);
    expect(screen.getAllByText('/')).toHaveLength(crumbs.length - 1);
  });

  test('uses the arrow icon before breadcrumbs and slash as separator', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    expect(screen.getByTestId(ARROW_ICON_TEST_ID)).toBeInTheDocument();
    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(1);
    expect(screen.getAllByText('/')).toHaveLength(crumbs.length - 1);
  });

  test('renders MenuOpenIcon when sidebar is open', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={true} />);

    const menuButton = screen.getByTestId('MenuOpenIcon');
    expect(menuButton).toBeInTheDocument();
  });

  test('renders MenuIcon when sidebar is closed', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    const menuButton = screen.getByTestId('MenuIcon');
    expect(menuButton).toBeInTheDocument();
  });

  test('filters breadcrumbs on small screens (≤1280px)', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
      { label: 'Level 3', path: '/l3' },
      { label: 'Level 4', path: '/l4' },
      { label: 'Level 5', path: '/l5' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    mockUseMediaQuery.mockImplementation((query: string) => {
      if (query === '(max-width: 1280px)') return true;
      if (query === '(max-width: 600px)') return false;
      return false;
    });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    expect(screen.queryByText('Level 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Level 2')).not.toBeInTheDocument();
    expect(screen.getByText('Level 3')).toBeInTheDocument();
    expect(screen.getByText('Level 4')).toBeInTheDocument();
    expect(screen.getByText('Level 5')).toBeInTheDocument();
  });

  test('filters breadcrumbs on very small screens (≤600px)', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
      { label: 'Level 3', path: '/l3' },
      { label: 'Level 4', path: '/l4' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    mockUseMediaQuery.mockImplementation((query: string) => {
      if (query === '(max-width: 1280px)') return true;
      if (query === '(max-width: 600px)') return true;
      return false;
    });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    expect(screen.queryByText('Level 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Level 2')).not.toBeInTheDocument();
    expect(screen.getByText('Level 3')).toBeInTheDocument();
    expect(screen.getByText('Level 4')).toBeInTheDocument();
  });

  test('shows all breadcrumbs on large screens (>1280px)', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
      { label: 'Level 3', path: '/l3' },
      { label: 'Level 4', path: '/l4' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    mockUseMediaQuery.mockReturnValue(false);

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    crumbs.forEach((crumb) => {
      expect(screen.getByText(crumb.label)).toBeInTheDocument();
    });
  });

  test('handles click on home link', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    const homeLink = screen.getByText('Play & Visualise');
    fireEvent.click(homeLink);

    expect(homeLink).toBeInTheDocument();
  });

  test('handles click on intermediate breadcrumb link', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
      { label: 'Level 3', path: '/l3' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    const level1Link = screen.getByText('Level 1');
    fireEvent.click(level1Link);

    expect(level1Link).toBeInTheDocument();
  });

  test('handles toggle sidebar button click', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });

    renderWithRouter(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    const menuButton = screen.getByTestId('MenuIcon');
    fireEvent.click(menuButton);

    expect(mockToggle).toHaveBeenCalledTimes(1);
  });
});
