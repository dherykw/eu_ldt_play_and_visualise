// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { RefObject } from 'react';

const FOCUSABLE_ELEMENTS_SELECTOR = [
  'a[href]:not([disabled])',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  'details summary',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const setupFocusTimer = (mainContentRef: RefObject<HTMLElement | null>) => {
  if (mainContentRef.current) {
    const currentMainElement = mainContentRef.current;
    // Optional: Focus for screen reader
    currentMainElement.focus();

    const timerId: ReturnType<typeof setTimeout> = setTimeout(() => {
      if (mainContentRef.current) {
        const pageArticleElement = mainContentRef.current.querySelector<HTMLElement>(
          'article.main-page-article',
        );

        if (pageArticleElement) {
          // Find first focusable element inside article.
          const firstFocusableElementInArticle = pageArticleElement.querySelector<HTMLElement>(
            FOCUSABLE_ELEMENTS_SELECTOR,
          );

          if (firstFocusableElementInArticle) {
            firstFocusableElementInArticle.focus();
          } else {
            // Fallback: focus article if no focusable elements (requires tabindex="-1").
            // Or, refocus <main>.
            currentMainElement.focus();
          }
        } else {
          // Fallback: focus <main> if article not found.
          currentMainElement.focus();
        }
      }
    }, 0); // Delay for Outlet DOM render.

    return () => {
      clearTimeout(timerId);
    };
  }
  return undefined;
};

export default setupFocusTimer;
