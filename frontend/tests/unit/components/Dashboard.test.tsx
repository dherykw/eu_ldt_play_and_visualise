import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Dashboard from '../../../src/components/pages/Dashboard/Dashboard';


describe('Dashboard component', () => {
  it('should render without crashing', () => {
    render(<Dashboard />);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});
