import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import ErrorPage from '../../../src/pages/ErrorPage/ErrorPage';

describe('ErrorPage', () => {
  test('renders the error code', () => {
    const errorCode = 404;
    render(<ErrorPage code={errorCode} />);
    expect(screen.getByText(errorCode.toString())).toBeInTheDocument();
  });
});
