import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Assets from '../../../src/components/pages/Assets/Assets';


describe('Assets component', () => {
  it('should render without crashing', () => {
    render(<Assets />);
    expect(screen.getByText('Assets')).toBeInTheDocument();
  });
});
