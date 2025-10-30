// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import LogRevision from '../../../src/pages/LogRevision/LogRevision';

describe('LogRevision component', () => {
  it('should render without crashing', () => {
    render(<LogRevision />);
    expect(screen.getByText('Log Revision')).toBeInTheDocument();
  });
});
