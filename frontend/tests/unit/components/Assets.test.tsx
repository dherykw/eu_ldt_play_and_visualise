// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Assets from '../../../src/pages/Assets/Assets';

describe('Assets component', () => {
  it('should render without crashing', () => {
    render(<Assets />);
    expect(screen.getByText('Assets')).toBeInTheDocument();
  });
});
