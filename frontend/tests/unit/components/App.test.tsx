import '@testing-library/jest-dom';
import { getByRole, render } from '@testing-library/react';
import App from '../../../src/components/App';

describe('App Component', () => {
  const { container } = render(<App />);
  jest.mock('react-i18next', () => ({
    useTranslation: () => ({
      t: (key: string) => (key === 'count_is_zero' ? 'count' : key),
    }),
  }));

  test('Renders the button', () => {
    const button = getByRole(container, 'button');
    expect(button).toBeVisible();
  });
});
