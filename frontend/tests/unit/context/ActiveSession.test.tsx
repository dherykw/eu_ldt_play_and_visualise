import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { ActiveSessionProvider, useActiveSession } from '../../../src/context/ActiveSessionContext';

function TestComponent() {
  const { expiredActiveSession, setExpiredActiveSession } = useActiveSession();

  return (
    <div>
      <span>Session expired: {expiredActiveSession ? 'Yes' : 'No'}</span>
      <button type="button" onClick={() => setExpiredActiveSession(true)}>
        Expire Session
      </button>
    </div>
  );
}

describe('ActiveSessionContext', () => {
  test('should have initial expiredActiveSession as false', () => {
    render(
      <ActiveSessionProvider>
        <TestComponent />
      </ActiveSessionProvider>,
    );

    expect(screen.getByText(/Session expired: No/)).toBeInTheDocument();
  });

  test('should update expiredActiveSession when setExpiredActiveSession is called', () => {
    render(
      <ActiveSessionProvider>
        <TestComponent />
      </ActiveSessionProvider>,
    );

    fireEvent.click(screen.getByText('Expire Session'));

    expect(screen.getByText(/Session expired: Yes/)).toBeInTheDocument();
  });
});
