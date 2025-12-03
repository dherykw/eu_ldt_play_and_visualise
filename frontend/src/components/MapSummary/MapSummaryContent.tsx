// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
interface MapSummaryContentProps {
  readonly isLoading: boolean;
  readonly data: unknown[];
  readonly error: string | null;
  readonly translation: (key: string) => string;
}

export default function MapSummaryContent({
  isLoading,
  error,
  data,
  translation,
}: MapSummaryContentProps) {
  return (
  );
}
