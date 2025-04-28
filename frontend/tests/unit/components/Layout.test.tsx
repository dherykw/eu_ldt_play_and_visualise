import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Layout from '../../../src/components/pages/Layout/Layout';


describe('Layout component', () => {
  it('should render without crashing', () => {
    render(<Layout />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });
});
