import '@testing-library/jest-dom';
import { getByRole, render } from '@testing-library/react';
import App from '../../../src/components/App';

describe('App Component', () => {
  const { container } = render(<App />);

  test('Renders the button', () => {
    const button = getByRole(container, 'button');
    expect(button).toBeVisible();
  });
});
