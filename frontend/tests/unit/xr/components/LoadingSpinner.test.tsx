// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import LoadingSpinner from '../../../../src/xr/components/LoadingSpinner';

describe('LoadingSpinner', () => {
  describe('visibility control', () => {
    it('should not render DOM when visible is false', () => {
      const { container } = render(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });

    it('should render DOM when visible is true', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      expect(container.firstChild).not.toBeNull();
    });

    it('should display spinner container element', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      const spinnerContainer = container.querySelector('div[class*="spinnerContainer"]');
      expect(spinnerContainer).toBeInTheDocument();
    });

    it('should toggle from hidden to visible', () => {
      const { rerender, container } = render(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();

      rerender(<LoadingSpinner visible={true} />);
      expect(container.firstChild).not.toBeNull();
    });

    it('should toggle from visible to hidden', () => {
      const { rerender, container } = render(<LoadingSpinner visible={true} />);
      expect(container.firstChild).not.toBeNull();

      rerender(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('DOM structure', () => {
    it('should render spinner element inside container', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      const spinner = container.querySelector('div[class*="spinner"]');
      expect(spinner).toBeInTheDocument();
    });

    it('should render message paragraph element', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      const message = container.querySelector('p[class*="message"]');
      expect(message).toBeInTheDocument();
    });

    it('should have correct hierarchy of elements', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      const spinnerContainer = container.querySelector('div[class*="spinnerContainer"]');
      const spinner = spinnerContainer?.querySelector('div[class*="spinner"]');
      const message = spinnerContainer?.querySelector('p[class*="message"]');

      expect(spinnerContainer).toBeInTheDocument();
      expect(spinner).toBeInTheDocument();
      expect(message).toBeInTheDocument();
    });

    it('should contain at least two div elements when visible', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      const divs = container.querySelectorAll('div');
      expect(divs.length).toBeGreaterThanOrEqual(2);
    });

    it('should not render any elements when hidden', () => {
      const { container } = render(<LoadingSpinner visible={false} />);
      const allElements = container.querySelectorAll('*');
      expect(allElements.length).toBe(0);
    });
  });

  describe('prop variations', () => {
    it('should render with visible true prop', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      expect(container.firstChild).not.toBeNull();
    });

    it('should not render with visible false prop', () => {
      const { container } = render(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });

    it('should work with message prop provided', () => {
      const { container } = render(<LoadingSpinner visible={true} message="Loading scene..." />);
      const message = container.querySelector('p[class*="message"]');
      expect(message).toBeInTheDocument();
    });

    it('should work without message prop', () => {
      const { container } = render(<LoadingSpinner visible={true} />);
      const message = container.querySelector('p[class*="message"]');
      expect(message).toBeInTheDocument();
    });

    it('should maintain structure with various message values', () => {
      const messages = ['Loading...', 'Processing', 'Initializing XR', ''];
      messages.forEach((msg) => {
        const { container } = render(<LoadingSpinner visible={true} message={msg} />);
        const spinnerContainer = container.querySelector('div[class*="spinnerContainer"]');
        const spinner = spinnerContainer?.querySelector('div[class*="spinner"]');
        const paragraph = spinnerContainer?.querySelector('p[class*="message"]');

        expect(spinnerContainer).toBeInTheDocument();
        expect(spinner).toBeInTheDocument();
        expect(paragraph).toBeInTheDocument();
      });
    });
  });

  describe('dynamic state transitions', () => {
    it('should handle multiple visibility toggles', () => {
      const { rerender, container } = render(<LoadingSpinner visible={true} />);
      expect(container.firstChild).not.toBeNull();

      rerender(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();

      rerender(<LoadingSpinner visible={true} />);
      expect(container.firstChild).not.toBeNull();

      rerender(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });

    it('should update message while remaining visible', () => {
      const { rerender, container } = render(
        <LoadingSpinner visible={true} message="Initializing..." />,
      );
      expect(container.querySelector('p[class*="message"]')).toBeInTheDocument();

      rerender(<LoadingSpinner visible={true} message="Processing..." />);
      expect(container.querySelector('p[class*="message"]')).toBeInTheDocument();

      rerender(<LoadingSpinner visible={true} message="Finalizing..." />);
      expect(container.querySelector('p[class*="message"]')).toBeInTheDocument();
    });

    it('should update message while hidden', () => {
      const { rerender, container } = render(
        <LoadingSpinner visible={false} message="Message 1" />,
      );
      expect(container.firstChild).toBeNull();

      rerender(<LoadingSpinner visible={false} message="Message 2" />);
      expect(container.firstChild).toBeNull();
    });

    it('should clean DOM when transitioning to hidden', () => {
      const { rerender, container } = render(<LoadingSpinner visible={true} />);
      const initialChildren = container.querySelectorAll('*').length;
      expect(initialChildren).toBeGreaterThan(0);

      rerender(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('real-world XR scenarios', () => {
    it('should show during XR scene initialization', () => {
      const { rerender, container } = render(
        <LoadingSpinner visible={true} message="Initializing XR scene..." />,
      );
      expect(container.querySelector('div[class*="spinnerContainer"]')).toBeInTheDocument();
      expect(container.querySelector('p[class*="message"]')).toBeInTheDocument();

      rerender(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });

    it('should persist across rapid visibility changes', () => {
      const { rerender, container } = render(<LoadingSpinner visible={true} />);

      for (let i = 0; i < 10; i++) {
        rerender(<LoadingSpinner visible={false} />);
        expect(container.firstChild).toBeNull();

        rerender(<LoadingSpinner visible={true} />);
        expect(container.firstChild).not.toBeNull();
      }
    });

    it('should display without issues when switching messages during load', () => {
      const { rerender, container } = render(
        <LoadingSpinner visible={true} message="Loading assets..." />,
      );
      const spinnerContainer = container.querySelector('div[class*="spinnerContainer"]');
      expect(spinnerContainer).toBeInTheDocument();

      rerender(<LoadingSpinner visible={true} message="Building scene..." />);
      expect(container.querySelector('div[class*="spinnerContainer"]')).toBeInTheDocument();

      rerender(<LoadingSpinner visible={true} message="Rendering..." />);
      expect(container.querySelector('div[class*="spinnerContainer"]')).toBeInTheDocument();

      rerender(<LoadingSpinner visible={false} />);
      expect(container.firstChild).toBeNull();
    });
  });
});
