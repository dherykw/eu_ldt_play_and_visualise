import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { Outlet } from 'react-router-dom';
import MainRouter from '../../src/MainRouter';

jest.mock('../../src/guards/AuthGuard', () => ({
    __esModule: true,
    default: () => <Outlet />
  }));

describe('MainRouter', () => {
  it('renders the children content', () => {
    render(
      <MainRouter>
        <div>Child Content</div>
      </MainRouter>
    );
    expect(screen.getByText('Child Content')).toBeInTheDocument();
  });

  it('renders the 404 error page', () => {
    window.history.pushState({}, 'Not Found', '/not-found');
    render(
      <MainRouter>
        <div>Child Content</div>
      </MainRouter>
    );
    expect(screen.getByText(/404/i)).toBeInTheDocument();
  });

  it('renders the 500 error page', () => {
    window.history.pushState({}, 'Internal Server Error', '/internal-server-error');
    render(
      <MainRouter>
        <div>Child Content</div>
      </MainRouter>
    );
    expect(screen.getByText(/500/i)).toBeInTheDocument();
  });
});
