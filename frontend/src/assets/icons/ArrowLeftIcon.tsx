// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { useTheme } from '@mui/material';

function ArrowLeftIcon() {
  const theme = useTheme();
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="8" height="12" viewBox="0 0 8 12" fill="none">
      <path
        d="M7.41 10.59L2.83 6L7.41 1.41L6 0L0 6L6 12L7.41 10.59Z"
        fill={theme.palette.primary.main}
      />
    </svg>
  );
}

export default ArrowLeftIcon;
