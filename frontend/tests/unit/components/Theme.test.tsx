// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import '@testing-library/jest-dom';
import theme from '../../../src/theme/theme';

describe('Theme Configuration', () => {
  it('should create a valid MUI theme object', () => {
    expect(theme).toBeDefined();
    expect(theme.palette).toBeDefined();
    expect(theme.typography).toBeDefined();
    expect(theme.components).toBeDefined();
  });

  it('should include custom app theme extensions', () => {
    expect(theme.app).toBeDefined();
    expect(theme.app).toHaveProperty('PVButton');
    expect(theme.app).toHaveProperty('DataGrid');
    expect(theme.app).toHaveProperty('TablePagination');
  });

  it('should have the correct palette configuration', () => {
    expect(theme.palette.primary?.main).toBe('#004494');
    expect(theme.palette.secondary?.main).toBe('#FBE186');
  });
});
