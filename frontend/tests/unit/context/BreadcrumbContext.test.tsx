// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
// src/contexts/BreadcrumbContext.test.tsx
import { renderHook, act, render, fireEvent } from '@testing-library/react';
import React, { ReactNode } from 'react';
import {
  useBreadcrumb,
  BreadcrumbProvider,
  BreadcrumbContextType,
} from '../../../src/context/BreadcrumbContext';
import { Crumb } from '../../../src/config/interfaces';

// Helper to create a wrapper component with the Provider
const createWrapper = (initialBreadcrumbs?: Crumb[]): React.FC<{ children: ReactNode }> => {
  function Wrapper({ children }: { readonly children: ReactNode }) {
    return (
      <BreadcrumbProvider initialBreadcrumbs={initialBreadcrumbs}>{children}</BreadcrumbProvider>
    );
  }
  return Wrapper;
};

describe('useBreadcrumb Hook', () => {
  // Hook throws error when used outside of a BreadcrumbProvider
  it('should throw an error if used outside of a BreadcrumbProvider', () => {
    // We directly test that calling the hook without a provider throws the expected error.
    // renderHook will execute the hook. If it throws, Jest's toThrowError will catch it.
    // No need to mock or check console.error for this test's purpose.
    expect(() => renderHook(() => useBreadcrumb())).toThrowError(
      'useBreadcrumb must be used within a BreadcrumbProvider',
    );
  });

  // Hook returns initial breadcrumbs provided by the Provider
  it('should return initial breadcrumbs from the provider', () => {
    const initialCrumbs: Crumb[] = [{ label: 'Home', path: '/' }];
    const wrapper = createWrapper(initialCrumbs);

    const { result } = renderHook(() => useBreadcrumb(), { wrapper });

    expect(result.current.breadcrumbs).toEqual(initialCrumbs);
  });

  // Hook returns empty array if no initial breadcrumbs are provided
  it('should return an empty array for breadcrumbs by default', () => {
    const wrapper = createWrapper(); // No initial breadcrumbs

    const { result } = renderHook(() => useBreadcrumb(), { wrapper });

    expect(result.current.breadcrumbs).toEqual([]);
  });

  // setBreadcrumbs function updates the breadcrumbs
  it('should allow updating breadcrumbs via setBreadcrumbs', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useBreadcrumb(), { wrapper });

    const newCrumbs: Crumb[] = [
      { label: 'Home', path: '/' },
      { label: 'Products', path: '/products' },
    ];

    act(() => {
      result.current.setBreadcrumbs(newCrumbs);
    });

    expect(result.current.breadcrumbs).toEqual(newCrumbs);
  });

  // setBreadcrumbs can clear breadcrumbs
  it('should allow clearing breadcrumbs by setting an empty array', () => {
    const initialCrumbs: Crumb[] = [{ label: 'Initial', path: '/initial' }];
    const wrapper = createWrapper(initialCrumbs);
    const { result } = renderHook(() => useBreadcrumb(), { wrapper });

    expect(result.current.breadcrumbs).toEqual(initialCrumbs);

    act(() => {
      result.current.setBreadcrumbs([]);
    });

    expect(result.current.breadcrumbs).toEqual([]);
  });

  // Check if the setBreadcrumbs function reference is stable
  it('should provide a stable setBreadcrumbs function reference', () => {
    const wrapper = createWrapper();
    const { result, rerender } = renderHook(() => useBreadcrumb(), { wrapper });

    const firstSetBreadcrumbsRef = result.current.setBreadcrumbs;

    rerender();

    expect(result.current.setBreadcrumbs).toBe(firstSetBreadcrumbsRef);
  });
});

describe('BreadcrumbProvider Component', () => {
  interface TestConsumerProps {
    onMount?: (context: BreadcrumbContextType) => void;
  }

  function TestConsumer({ onMount }: TestConsumerProps): React.ReactElement {
    const contextValue = useBreadcrumb();
    React.useEffect(() => {
      if (onMount) {
        onMount(contextValue);
      }
    }, [contextValue, onMount]);
    return (
      <div>
        <span data-testid="breadcrumbs-output">{JSON.stringify(contextValue.breadcrumbs)}</span>
        <button
          type="button"
          onClick={() => contextValue.setBreadcrumbs([{ label: 'Updated', path: '/updated' }])}
        >
          Update
        </button>
      </div>
    );
  }

  it('should provide initial breadcrumbs to children', () => {
    const initialCrumbs: Crumb[] = [{ label: 'Test', path: '/test' }];
    const { getByTestId } = render(
      <BreadcrumbProvider initialBreadcrumbs={initialCrumbs}>
        <TestConsumer />
      </BreadcrumbProvider>,
    );

    expect(JSON.parse(getByTestId('breadcrumbs-output').textContent ?? '[]')).toEqual(
      initialCrumbs,
    );
  });

  it('should provide an empty array if no initial breadcrumbs are given', () => {
    const { getByTestId } = render(
      <BreadcrumbProvider>
        <TestConsumer />
      </BreadcrumbProvider>,
    );
    expect(JSON.parse(getByTestId('breadcrumbs-output').textContent ?? '[]')).toEqual([]);
  });

  it('should allow children to update breadcrumbs via setBreadcrumbs from context', () => {
    const { getByTestId, getByText } = render(
      <BreadcrumbProvider>
        <TestConsumer />
      </BreadcrumbProvider>,
    );

    act(() => {
      fireEvent.click(getByText('Update'));
    });

    const expectedCrumbs: Crumb[] = [{ label: 'Updated', path: '/updated' }];
    expect(JSON.parse(getByTestId('breadcrumbs-output').textContent ?? '[]')).toEqual(
      expectedCrumbs,
    );
  });

  it('setBreadcrumbs function provided by context should have a stable reference', (done) => {
    let firstContext: BreadcrumbContextType | null = null;
    let secondContext: BreadcrumbContextType | null = null;

    function ConsumerForStability(): null {
      const ctx = useBreadcrumb();
      if (!firstContext) {
        firstContext = ctx;
      } else if (!secondContext) {
        secondContext = ctx;
      }
      return null;
    }

    const { rerender } = render(
      <BreadcrumbProvider>
        <ConsumerForStability />
      </BreadcrumbProvider>,
    );

    // Rerender to simulate a change that could affect the provider or its children
    rerender(
      <BreadcrumbProvider>
        <ConsumerForStability />
      </BreadcrumbProvider>,
    );

    // Wait a cycle so that effects can run if necessary
    // (although here there are no direct effects that require waiting for the reference)
    // but it's good to ensure that React has processed the renders
    setTimeout(() => {
      expect(firstContext).not.toBeNull();
      expect(secondContext).not.toBeNull();
      if (firstContext && secondContext) {
        expect(firstContext.setBreadcrumbs).toBe(secondContext.setBreadcrumbs);
      }
      done();
    }, 0);
  });
});
