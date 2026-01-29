// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import React from 'react';
import styles from './LoadingSpinner.module.scss';

interface LoadingSpinnerProps {
  readonly visible: boolean;
  readonly message?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ visible, message }) => {
  if (!visible) return null;

  return (
    <div className={styles.spinnerContainer}>
      <div className={styles.spinner} />
      <p className={styles.message}>{message}</p>
    </div>
  );
};

export default LoadingSpinner;
