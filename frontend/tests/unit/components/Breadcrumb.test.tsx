import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useTranslation } from 'react-i18next';
import { useBreadcrumb } from '../../../src/context/BreadcrumbContext';
import { Breadcrumb } from '../../../src/components/Breadcrumb/Breadcrumb';

// --- Mocks ---
jest.mock('react-i18next', () => ({
  useTranslation: jest.fn(),
}));

jest.mock('../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: jest.fn(),
}));

const MOCK_IMAGE_FILENAME = 'play-and-visualize-mock.svg';
jest.mock('../../../src/assets/images/play-and-visualize.svg', () => 'play-and-visualize-mock.svg');

// jest.mock('../../../src/assets/images/play-and-visualize.svg', () => MOCK_IMAGE_FILENAME);

const ARROW_ICON_TEST_ID = 'arrow-back-icon';
jest.mock('@mui/icons-material/ArrowBack', () => () => <svg data-testid={ARROW_ICON_TEST_ID} />);

// --- Constants for tests ---
const HOME_LINK_ACCESSIBLE_NAME = /Play & Visualize/i;
const HOME_IMAGE_ALT_TEXT = 'Play & Visualize';
const HOME_PATH = '/';

const mockUseTranslation = useTranslation as jest.Mock;
const mockUseBreadcrumb = useBreadcrumb as jest.Mock;

describe('Breadcrumb Component', () => {
  beforeEach(() => {
    mockUseTranslation.mockReturnValue({
      t: (key: string) => key,
    });
    jest.clearAllMocks();
  });

  test('renders only home link when no breadcrumbs are provided', () => {
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: [] });
    render(<Breadcrumb />);

    const homeLink = screen.getByRole('link', { name: HOME_LINK_ACCESSIBLE_NAME });
    expect(homeLink).toBeInTheDocument();
    expect(homeLink).toHaveAttribute('href', HOME_PATH);

    const homeImage = screen.getByAltText(HOME_IMAGE_ALT_TEXT);
    expect(homeImage).toHaveAttribute('src', MOCK_IMAGE_FILENAME);
    // Behavior: Image has no extra margin when it's the only item
    expect(homeImage).toHaveStyle('margin-right: 0px');

    // Ensure no other breadcrumb-specific elements are rendered
    expect(screen.queryByTestId(ARROW_ICON_TEST_ID)).not.toBeInTheDocument();
  });

  test('renders home link and a single breadcrumb item (as non-link)', () => {
    const crumbs = [{ label: 'page1.label', path: '/page1' }];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });
    render(<Breadcrumb />);

    const homeImage = screen.getByAltText(HOME_IMAGE_ALT_TEXT);
    // Behavior: Image has margin when other breadcrumbs exist
    expect(homeImage).toHaveStyle('margin-right: 8px');

    // The last (and only) breadcrumb item should be text, not a link
    const breadcrumbText = screen.getByText(crumbs[0].label);
    expect(breadcrumbText).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: crumbs[0].label })).not.toBeInTheDocument();

    // Separator should be present
    expect(screen.getByTestId(ARROW_ICON_TEST_ID)).toBeInTheDocument();
  });

  test('renders multiple breadcrumbs with links for intermediate and text for last', () => {
    const crumbs = [
      { label: 'page1.label', path: '/page1' },
      { label: 'page2.label', path: '/page2' },
      { label: 'currentPage.label', path: '/page1/page2/current' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });
    render(<Breadcrumb />);

    const homeImage = screen.getByAltText(HOME_IMAGE_ALT_TEXT);
    expect(homeImage).toHaveStyle('margin-right: 8px');

    // Intermediate breadcrumbs should be links
    const link1 = screen.getByRole('link', { name: crumbs[0].label });
    expect(link1).toBeInTheDocument();
    expect(link1).toHaveAttribute('href', crumbs[0].path);

    const link2 = screen.getByRole('link', { name: crumbs[1].label });
    expect(link2).toBeInTheDocument();
    expect(link2).toHaveAttribute('href', crumbs[1].path);

    // Last breadcrumb should be text
    const currentPageText = screen.getByText(crumbs[2].label);
    expect(currentPageText).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: crumbs[2].label })).not.toBeInTheDocument();

    // Verify correct number of separators
    expect(screen.getAllByTestId(ARROW_ICON_TEST_ID)).toHaveLength(crumbs.length);
  });

  test('calls translation function for each breadcrumb label', () => {
    const mockT = jest.fn((key) => `translated-${key}`);
    mockUseTranslation.mockReturnValue({ t: mockT });

    const crumbs = [
      { label: 'label.first', path: '/first' },
      { label: 'label.second', path: '/second' },
    ];
    mockUseBreadcrumb.mockReturnValue({ breadcrumbs: crumbs });

    render(<Breadcrumb />);

    expect(mockT).toHaveBeenCalledWith(crumbs[0].label);
    expect(mockT).toHaveBeenCalledWith(crumbs[1].label);
    expect(screen.getByText(`translated-${crumbs[0].label}`)).toBeInTheDocument();
    expect(screen.getByText(`translated-${crumbs[1].label}`)).toBeInTheDocument();
  });

  test('uses the custom separator icon between items', () => {
    mockUseBreadcrumb.mockReturnValue({
      breadcrumbs: [{ label: 'test.page1', path: '/page1' }],
    });
    render(<Breadcrumb />);

    // The presence of the mocked icon (via its test-id) indicates the custom separator is used.
    expect(screen.getByTestId(ARROW_ICON_TEST_ID)).toBeInTheDocument();
  });
});
