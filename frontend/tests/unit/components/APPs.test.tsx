import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import APPs from '../../../src/components/pages/APPs/APPs';


describe('APPs component', () => {
  it('should render without crashing', () => {
    render(<APPs />);
    expect(screen.getByText('APPs')).toBeInTheDocument();
  });
});
