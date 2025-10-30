// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { createRef } from 'react';
import setupFocusTimer from '../../../../src/components/AppScaffold/setupFocusTimer';

describe('setupFocusTimer', () => {
  it('should focus the main content element if it exists', () => {
    const mainContentRef = createRef<HTMLElement>();
    mainContentRef.current = document.createElement('main');
    document.body.appendChild(mainContentRef.current);

    const focusSpy = jest.spyOn(mainContentRef.current, 'focus');

    setupFocusTimer(mainContentRef);

    // Wait for the setTimeout to execute
    setTimeout(() => {
      expect(focusSpy).toHaveBeenCalled();
    }, 0);
  });

  it('should not focus the main content element if it does not exist', () => {
    const mainContentRef = createRef<HTMLElement>();
    const focusSpy = jest.spyOn(document.body, 'focus');

    setupFocusTimer(mainContentRef);

    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('should focus the main content element if article exists but has no focusable elements', (done) => {
    const mainContentRef = createRef<HTMLElement>();
    mainContentRef.current = document.createElement('main');
    document.body.appendChild(mainContentRef.current);
    mainContentRef.current.focus = jest.fn();

    const articleElement = document.createElement('article');
    articleElement.classList.add('main-page-article');
    mainContentRef.current.appendChild(articleElement);

    setupFocusTimer(mainContentRef);

    // Wait for the setTimeout to execute
    setTimeout(() => {
      expect(mainContentRef.current?.focus).toHaveBeenCalled();
      done();
    }, 0);
  });

  it('should focus the first focusable element in article if it exists', (done) => {
    const mainContentRef = createRef<HTMLElement>();
    mainContentRef.current = document.createElement('main');
    document.body.appendChild(mainContentRef.current);

    const articleElement = document.createElement('article');
    articleElement.classList.add('main-page-article');
    mainContentRef.current.appendChild(articleElement);

    const focusableElement = document.createElement('button');
    articleElement.appendChild(focusableElement);
    focusableElement.focus = jest.fn();

    setupFocusTimer(mainContentRef);

    setTimeout(() => {
      expect(focusableElement.focus).toHaveBeenCalled();
      done();
    }, 0);
  });
});
