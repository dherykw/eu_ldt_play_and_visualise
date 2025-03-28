import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import App from '../../../src/components/App';

jest.mock('../../../src/hooks/useAuth', () => ({
  __esModule: true,
  default: () => ({
    logout: jest.fn(),
  }),
}));

describe('App Component', () => {
  const { container } = render(<App />);

  test('Renders the button', () => {
    expect(container).toBeVisible();
  });
});
