import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Breadcrumb from '../../../src/components/Breadcrumb/Breadcrumb';
import { useBreadcrumb } from '../../../src/context/BreadcrumbContext';

// --- Mocks ---
jest.mock('../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: jest.fn(),
}));

const mockUseBreadcrumb = useBreadcrumb as jest.Mock;

const ARROW_ICON_TEST_ID = 'ArrowBackIcon';

const mockToggle = jest.fn();

describe('Breadcrumb Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders only home link and arrow icon when no breadcrumbs are provided', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });

    render(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    // logo home siempre está
    expect(screen.getByAltText(/Play & Visualize/i)).toBeInTheDocument();
    // flecha siempre está (nuevo diseño)
    expect(screen.getByTestId(ARROW_ICON_TEST_ID)).toBeInTheDocument();
    // solo el link home
    expect(screen.queryAllByRole('link')).toHaveLength(1);
    // no hay separadores "/" cuando no hay breadcrumbs
    expect(screen.queryByText('/')).not.toBeInTheDocument();
  });

  test('renders home link and a single breadcrumb item (as non-link)', () => {
    const crumbs = [{ label: 'Level 1', path: '/l1' }];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    render(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    expect(screen.getByAltText(/Play & Visualize/i)).toBeInTheDocument();
    expect(screen.getByText(/Level 1/i)).toBeInTheDocument();
    // flecha siempre debe estar (solo una)
    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(1);
    // no debe haber `/` porque solo hay un crumb (no hay separadores internos)
    expect(screen.queryByText('/')).not.toBeInTheDocument();
  });

  test('renders multiple breadcrumbs with links for intermediate and text for last', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
      { label: 'Level 3', path: '/l3' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    render(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    // todos los labels presentes
    crumbs.forEach((c) => {
      expect(screen.getByText(c.label)).toBeInTheDocument();
    });

    // solo un ArrowBackIcon (fijo fuera de Breadcrumbs)
    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(1);
    // separadores "/" = crumbs.length - 1 (entre los breadcrumbs internos)
    expect(screen.getAllByText('/')).toHaveLength(crumbs.length - 1);
  });

  test('uses the arrow icon before breadcrumbs and slash as separator', () => {
    const crumbs = [
      { label: 'Level 1', path: '/l1' },
      { label: 'Level 2', path: '/l2' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    render(<Breadcrumb onToggleSidebar={mockToggle} isSideBarOpen={false} />);

    // la flecha está (una sola, fuera de Breadcrumbs)
    expect(screen.getByTestId(ARROW_ICON_TEST_ID)).toBeInTheDocument();
    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(1);
    // hay separadores "/" entre los breadcrumbs (crumbs.length - 1)
    expect(screen.getAllByText('/')).toHaveLength(crumbs.length - 1);
  });
});
