// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, renderHook } from '@testing-library/react';
import {
  ActiveSessionProvider,
  useActiveSession,
  ActiveSessionContext,
} from '../../../src/context/ActiveSessionContext';
import { User } from '../../../src/models/user.model';

function TestComponent() {
  const { expiredActiveSession, setExpiredActiveSession, user, setUser } = useActiveSession();

  return (
    <div>
      <span data-testid="session-status">
        Session expired: {expiredActiveSession ? 'Yes' : 'No'}
      </span>
      <button type="button" onClick={() => setExpiredActiveSession(true)}>
        Expire Session
      </button>
      <span data-testid="user-status">User: {user ? user.name : 'null'}</span>
      <button
        type="button"
        onClick={() => {
          const testUser: User = {
            sub: '1',
            email_verified: true,
            name: 'Test User',
            preferred_username: 'testuser',
            given_name: 'Test',
            family_name: 'User',
            email: 'test@example.com',
            roles: ['User'],
            permissions: ['read', 'write'],
          };
          setUser(testUser);
        }}
      >
        Set User
      </button>
      <button type="button" onClick={() => setUser(null)}>
        Clear User
      </button>
    </div>
  );
}

describe('ActiveSessionContext', () => {
  let useContextSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    useContextSpy = jest.spyOn(React, 'useContext').mockImplementation((context) => {
      if (context === ActiveSessionContext) {
        return null;
      }
      return jest.requireActual('react').useContext(context);
    });
  });

  afterEach(() => {
    useContextSpy.mockRestore();
  });

  it('should have initial expiredActiveSession as false', () => {
    useContextSpy.mockRestore();
    render(
      <ActiveSessionProvider>
        <TestComponent />
      </ActiveSessionProvider>,
    );

    expect(screen.getByTestId('session-status')).toHaveTextContent('Session expired: No');
  });

  it('should update expiredActiveSession when setExpiredActiveSession is called', () => {
    useContextSpy.mockRestore();
    render(
      <ActiveSessionProvider>
        <TestComponent />
      </ActiveSessionProvider>,
    );

    fireEvent.click(screen.getByText('Expire Session'));

    expect(screen.getByTestId('session-status')).toHaveTextContent('Session expired: Yes');
  });

  it('should have initial user as null', () => {
    useContextSpy.mockRestore();
    render(
      <ActiveSessionProvider>
        <TestComponent />
      </ActiveSessionProvider>,
    );

    expect(screen.getByTestId('user-status')).toHaveTextContent('User: null');
  });

  it('should update user when setUser is called', () => {
    useContextSpy.mockRestore();
    render(
      <ActiveSessionProvider>
        <TestComponent />
      </ActiveSessionProvider>,
    );

    fireEvent.click(screen.getByText('Set User'));

    expect(screen.getByTestId('user-status')).toHaveTextContent('User: Test User');

    fireEvent.click(screen.getByText('Clear User'));

    expect(screen.getByTestId('user-status')).toHaveTextContent('User: null');
  });

  it('should throw an error if useActiveSession is used outside ActiveSessionProvider', () => {
    expect(() => renderHook(() => useActiveSession())).toThrow(
      'useActiveSession must be used within an ActiveSessionProvider',
    );
  });
});
