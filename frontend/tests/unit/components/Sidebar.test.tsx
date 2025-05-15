import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../../../src/components/Sidebar/Sidebar';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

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
});
