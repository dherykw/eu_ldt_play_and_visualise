// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { CSSProperties } from 'react';

type VariantKeys<Props> = Props[keyof Props] & string;

type ModifierKeys<Props> = {
  [K in keyof Props]: Props[K] extends boolean | undefined ? K : never;
}[keyof Props];

export interface AppComponentTheme<
  Props extends { variants: Record<string, unknown>; modifiers: Record<string, unknown> },
> {
  base: CSSProperties;
  variants: Record<VariantKeys<Props['variants']>, CSSProperties>;
  modifiers: Record<ModifierKeys<Props['modifiers']>, CSSProperties>;
}
