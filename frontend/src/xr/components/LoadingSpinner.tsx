import React from 'react';
import styles from './LoadingSpinner.module.scss';

interface LoadingSpinnerProps {
  readonly visible: boolean;
  readonly message?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div className={styles.spinnerContainer}>
      <div className={styles.spinner} />
      <p className={styles.message}></p>
    </div>
  );
};

export default LoadingSpinner;
