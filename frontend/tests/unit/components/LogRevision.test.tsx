import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import LogRevision from '../../../src/components/pages/LogRevision/LogRevision';


describe('LogRevision component', () => {
  it('should render without crashing', () => {
    render(<LogRevision />);
    expect(screen.getByText('Log Revision')).toBeInTheDocument();
  });
});
