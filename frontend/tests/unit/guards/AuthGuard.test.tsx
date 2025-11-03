// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Anthony Leon
 */
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import AuthGuard from '../../../src/guards/AuthGuard';
import useAuth from '../../../src/hooks/useAuth';

const outletText = 'Mock Outlet';

jest.mock('../../../src/config/config.const', () => ({
  __esModule: true,
  default: 'https://mocked-api.com',
}));

jest.mock('../../../src/hooks/useAuth');

jest.mock('react-router-dom', () => ({
  Outlet: jest.fn(() => <div>{outletText}</div>),
}));

describe('AuthGuard', () => {
  test('should render Outlet when user is authenticated', () => {
    (useAuth as jest.Mock).mockReturnValue({ user: {} });

    const { getByText } = render(<AuthGuard />);

    expect(getByText(outletText)).toBeInTheDocument();
  });

  test('should render null when user is not authenticated', () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null });

    const { container } = render(<AuthGuard />);

    expect(container.firstChild).toBeNull();
  });
});
